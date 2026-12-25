/**
 * Cloudflare Pages Function: `/api/privacy/delete`
 *
 * GDPR / User Data Deletion Endpoint:
 *  - POST /api/privacy/delete : Validates Origin, `RATE_LIMIT_SALT`, and `{ deviceId }`,
 *    rate-limits per IP (10/hr/IP), deletes all user score rows associated with `deviceId`
 *    across `best_scores` and `best_daily_scores`, and purges affected
 *    `caches.default` leaderboard cache entries immediately.
 */

import {
  checkAndIncrementRateLimit,
  corsHeadersForOrigin,
  enforceEdgeSecrets,
  fallbackBestDailyScores,
  fallbackBestScores,
  fallbackScores,
  getClientIp,
  isAllowedOrigin,
  jsonResponse,
  optionsPreflightResponse,
  purgeLeaderboardCaches,
  readBodyWithLimit
} from '../../../shared/edge-security.js';

const DEVICE_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const MAX_DELETE_BODY_BYTES = 2048;
export const MAX_PRIVACY_DELETES_PER_HOUR = 10;

export async function onRequestOptions(context) {
  return optionsPreflightResponse(context?.request, context?.env, 'POST, OPTIONS');
}

export async function onRequestGet() {
  return jsonResponse(
    { error: 'Method not allowed. Use POST /api/privacy/delete.' },
    405,
    { Allow: 'POST, OPTIONS' }
  );
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context?.env || {};
  const db = env?.DB || null;
  const allowFallback = env?.ALLOW_EPHEMERAL_FALLBACK === 'true';

  if (!isAllowedOrigin(req, env)) {
    return jsonResponse({ error: 'Origin not authorized for privacy deletion.' }, 403);
  }

  const secretError = enforceEdgeSecrets(req, env, { rateSalt: true });
  if (secretError) {
    return secretError;
  }

  if (!db && !allowFallback) {
    return jsonResponse(
      { ok: false, fallback: true, error: 'Privacy deletion D1 binding is not configured.' },
      503
    );
  }

  const bodyResult = await readBodyWithLimit(req, MAX_DELETE_BODY_BYTES);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }

  let parsed = null;
  try {
    parsed = JSON.parse(bodyResult.text);
  } catch (_) {
    return jsonResponse({ error: 'Malformed JSON body.' }, 400);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return jsonResponse({ error: 'JSON body must be an object.' }, 400);
  }

  const deviceId = typeof parsed.deviceId === 'string' ? parsed.deviceId.trim() : '';
  if (!DEVICE_ID_RE.test(deviceId)) {
    return jsonResponse({ error: 'Invalid or missing deviceId (must match [a-zA-Z0-9_-]{8,64}).' }, 400);
  }

  const clientIp = getClientIp(req, env);
  let rate;
  try {
    rate = await checkAndIncrementRateLimit(db, clientIp, env, {
      scope: 'privacy_delete',
      maxPerHour: MAX_PRIVACY_DELETES_PER_HOUR,
      req
    });
  } catch (_) {
    return jsonResponse({ ok: false, fallback: true, error: 'Rate-limit storage unavailable.' }, 503);
  }

  if (!rate.allowed) {
    return jsonResponse(
      { error: `Rate limit exceeded (max ${MAX_PRIVACY_DELETES_PER_HOUR} deletion requests per hour per IP).` },
      429,
      { 'Retry-After': '3600' }
    );
  }

  if (db) {
    try {
      const affectedBest = await db
        .prepare('SELECT DISTINCT game_id FROM best_scores WHERE device_id = ?')
        .bind(deviceId)
        .all();
      const affectedDaily = await db
        .prepare('SELECT DISTINCT game_id, seed FROM best_daily_scores WHERE device_id = ?')
        .bind(deviceId)
        .all();

      const stmts = [
        db.prepare('DELETE FROM best_scores WHERE device_id = ?').bind(deviceId),
        db.prepare('DELETE FROM best_daily_scores WHERE device_id = ?').bind(deviceId)
      ];

      let results;
      if (typeof db.batch === 'function') {
        results = await db.batch(stmts);
      } else {
        results = [];
        for (const stmt of stmts) {
          results.push(await stmt.run());
        }
      }

      await db.prepare('DELETE FROM crew_members WHERE device_id = ?').bind(deviceId).run().catch(() => {});
      // What it built, its marks on other builds, and its name on the records it holds there
      for (const sql of [
        "UPDATE builds SET best_name = 'Player', ghost = '' WHERE id IN (SELECT m.build FROM build_marks m JOIN builds b ON b.id = m.build WHERE m.device_id = ? AND m.result = b.best)",
        'DELETE FROM build_marks WHERE build IN (SELECT id FROM builds WHERE device_id = ?)',
        'DELETE FROM builds WHERE device_id = ?',
        'DELETE FROM build_marks WHERE device_id = ?'
      ]) await db.prepare(sql).bind(deviceId).run().catch(() => {});

      const deleted = {
        bestScores: Number(results[0]?.meta?.changes || 0),
        bestDailyScores: Number(results[1]?.meta?.changes || 0)
      };

      const reqOrigin = new URL(req.url).origin;
      const allGames = new Set((affectedBest?.results || []).map(r => r.game_id).filter(Boolean));
      const dailyPairs = (affectedDaily?.results || []).filter(r => r.game_id && r.seed);

      await Promise.all([
        ...[...allGames].map((gid) =>
          purgeLeaderboardCaches(env, reqOrigin, gid, { includeAll: true, top10All: true })
        ),
        ...dailyPairs.map((row) =>
          purgeLeaderboardCaches(env, reqOrigin, row.game_id, {
            includeAll: false,
            dailySeed: row.seed,
            top10Daily: true
          })
        )
      ]);

      return jsonResponse(
        {
          ok: true,
          mode: 'd1',
          deviceId,
          deleted
        },
        200,
        corsHeadersForOrigin(req, env)
      );
    } catch (err) {
      if (!allowFallback) {
        return jsonResponse(
          { ok: false, fallback: true, error: 'Unable to delete user records from Cloudflare D1.' },
          503
        );
      }
    }
  }

  let memScoresDeleted = 0;
  for (let i = fallbackScores.length - 1; i >= 0; i--) {
    if (fallbackScores[i]?.device_id === deviceId) {
      fallbackScores.splice(i, 1);
      memScoresDeleted++;
    }
  }
  let memBestDeleted = 0;
  for (const [key, val] of fallbackBestScores.entries()) {
    if (val?.device_id === deviceId) {
      fallbackBestScores.delete(key);
      memBestDeleted++;
    }
  }
  let memDailyDeleted = 0;
  for (const [key, val] of fallbackBestDailyScores.entries()) {
    if (val?.device_id === deviceId) {
      fallbackBestDailyScores.delete(key);
      memDailyDeleted++;
    }
  }

  return jsonResponse(
    {
      ok: true,
      mode: 'ephemeral-fallback',
      deviceId,
      deleted: {
        scores: memScoresDeleted,
        bestScores: memBestDeleted,
        bestDailyScores: memDailyDeleted
      }
    },
    200,
    corsHeadersForOrigin(req, env)
  );
}
