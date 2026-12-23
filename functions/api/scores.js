/**
 * Cloudflare Pages Function: `/api/scores`
 *
 * Hardened Edge D1 Score Submission Endpoint ($0.00 Forever Tier):
 *  - Fail-closed HTTP 503 when D1 or required edge secrets (`RUN_HMAC_SECRET`, `RATE_LIMIT_SALT`)
 *    are unset on Cloudflare / non-local hosts (local dev / `ALLOW_EPHEMERAL_FALLBACK=true` preserved).
 *  - Optional Cloudflare Turnstile human check whenever `env.TURNSTILE_SECRET_KEY` is bound.
 *  - Verifies stateless HMAC `runToken` (`{ jti, gameId, deviceId, issuedAt }`) and enforces
 *    `jti` anti-replay inside D1 `run_tokens` at score submission time: one run may only ever raise its own score.
 *  - Leetspeak/homoglyph/separator-normalized profanity filter for Kid-Safe leaderboards.
 *  - Atomic single-query D1 rate limiting (20/hr/IP, IPv6 /64 normalized), periodic 30-day
 *    `scores` retention pruning, and immediate `caches.default` purge when Top 10/25 changes.
 */

import catalogLimits from '../../shared/catalog-limits.json' with { type: 'json' };
import {
  BLOCKED_NAME_RE,
  base64UrlToBytes,
  checkAndIncrementRateLimit,
  containsBlockedName,
  corsHeadersForOrigin,
  enforceEdgeSecrets,
  fallbackBestDailyScores,
  fallbackBestScores,
  fallbackRunTokens,
  fallbackScores,
  getClientIp,
  getRunHmacSecret,
  hashClientIp,
  isAllowedOrigin,
  isProductionEdgeRequest,
  jsonResponse,
  optionsPreflightResponse,
  purgeLeaderboardCaches,
  readBodyWithLimit,
  resetAllEdgeFallbacksForTests,
  stripControlAndMarkup,
  verifyHmacSha256Base64Url,
  verifyTurnstileChallenge
} from '../../shared/edge-security.js';

export const CATALOG_LIMITS = catalogLimits;
export const MAX_SCORE_SUBMISSIONS_PER_HOUR = Number(catalogLimits.maxScoreSubmissionsPerHour) || 20;
export const MAX_SCORE_VALUE = Number(catalogLimits.defaultMaxScore) || 1000000;
export const MIN_DURATION_MS_FOR_SCORE = Number(catalogLimits.minRunDurationMs) || 1500;
export const MAX_DURATION_MS_FOR_SCORE = Number(catalogLimits.maxRunDurationMs) || 86400000;
export const SCORE_RETENTION_DAYS = Number(catalogLimits.scoreRetentionDays) || 30;
const SCORE_RETENTION_MS = SCORE_RETENTION_DAYS * 86400000;
const MAX_REQUEST_BODY_BYTES = 8 * 1024;
const DEFAULT_MAX_PPS = Number(catalogLimits.defaultMaxPps) || 1000;
const DEVICE_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const JTI_RE = /^[A-Za-z0-9_-]{12,64}$/;

export { BLOCKED_NAME_RE };

export const GAME_SCORE_CEILINGS = Object.freeze(
  Object.fromEntries(
    Object.entries(catalogLimits.games || {}).map(([id, cfg]) => [id, Number(cfg.maxScore) || MAX_SCORE_VALUE])
  )
);

export const GAME_MAX_PPS = Object.freeze(
  Object.fromEntries(
    Object.entries(catalogLimits.games || {}).map(([id, cfg]) => [id, Number(cfg.maxPps) || DEFAULT_MAX_PPS])
  )
);

export function sanitizePlayerName(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = stripControlAndMarkup(raw).slice(0, 24);
  if (!cleaned) return '';
  if (containsBlockedName(cleaned)) return 'Player';
  return cleaned;
}

export function sanitizeSeedInput(raw) {
  if (raw === undefined || raw === null) return { valid: true, value: '' };
  if (typeof raw !== 'string') return { valid: false, error: 'Invalid seed (must be a string).' };
  const cleaned = stripControlAndMarkup(raw);
  if (cleaned.length > 64) {
    return { valid: false, error: 'Invalid seed (must be <= 64 characters).' };
  }
  return { valid: true, value: cleaned };
}

export function sanitizeDeviceId(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { valid: false, error: 'Invalid deviceId (must be a string).' };
  }
  const trimmed = raw.trim();
  if (!DEVICE_ID_RE.test(trimmed)) {
    return { valid: false, error: 'Invalid deviceId (must match [a-zA-Z0-9_-]{8,64}).' };
  }
  return { valid: true, value: trimmed };
}

async function verifyRunTokenEnvelope(rawToken, secret, expectedGameId, explicitDeviceId, maxPps, score) {
  if (typeof rawToken !== 'string') {
    return { valid: false, status: 401, error: 'Invalid runToken format.' };
  }
  const parts = rawToken.trim().split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, status: 401, error: 'Malformed runToken.' };
  }

  const [payloadB64, sigB64] = parts;
  const sigOk = await verifyHmacSha256Base64Url(secret, payloadB64, sigB64);
  if (!sigOk) {
    return { valid: false, status: 401, error: 'Invalid or tampered runToken signature.' };
  }

  let payload;
  try {
    const jsonText = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    payload = JSON.parse(jsonText);
  } catch (_) {
    return { valid: false, status: 401, error: 'Corrupted runToken payload.' };
  }

  const jti = typeof payload?.jti === 'string' ? payload.jti : '';
  const tokGameId = typeof payload?.gameId === 'string' ? payload.gameId : '';
  const tokDeviceId = typeof payload?.deviceId === 'string' ? payload.deviceId : '';
  const issuedAt = Number(payload?.issuedAt ?? payload?.startedAt);
  const explicitExpiresAt = payload?.expiresAt !== undefined ? Number(payload.expiresAt) : null;

  if (!JTI_RE.test(jti) || tokGameId !== expectedGameId || !DEVICE_ID_RE.test(tokDeviceId) || !Number.isFinite(issuedAt)) {
    return { valid: false, status: 403, error: 'runToken scope mismatch.' };
  }
  if (explicitDeviceId && explicitDeviceId !== tokDeviceId) {
    return { valid: false, status: 403, error: 'runToken deviceId mismatch.' };
  }

  const now = Date.now();
  if (issuedAt > now + 5000) {
    return { valid: false, status: 401, error: 'runToken timestamp is in the future.' };
  }
  if (explicitExpiresAt !== null && (!Number.isFinite(explicitExpiresAt) || now > explicitExpiresAt)) {
    return { valid: false, status: 401, error: 'runToken has expired.' };
  }

  const serverElapsedMs = now - issuedAt;
  if (serverElapsedMs < MIN_DURATION_MS_FOR_SCORE) {
    return { valid: false, status: 400, error: 'Run completed faster than server minimum duration.' };
  }
  if (serverElapsedMs > MAX_DURATION_MS_FOR_SCORE) {
    return { valid: false, status: 401, error: 'runToken has expired.' };
  }

  if ((score / (serverElapsedMs / 1000)) > maxPps) {
    return { valid: false, status: 400, error: 'Score rate exceeds server-measured run duration limit.' };
  }

  return {
    valid: true,
    jti,
    deviceId: tokDeviceId,
    startedAt: issuedAt,
    serverElapsedMs
  };
}

/**
 * Periodically prunes raw `scores` rows older than 30 days, expired `run_tokens`, and this game's
 * daily boards older than 30 days (one game at a time, so the index does the work and a busy day
 * does not read the whole table). All-time bests stay.
 */
export async function pruneExpiredScoreData(db, nowMs = Date.now(), gameId = '') {
  if (!db) return { prunedScores: 0, prunedTokens: 0 };
  const scoreCutoff = nowMs - SCORE_RETENTION_MS;
  const tokenCutoff = nowMs - MAX_DURATION_MS_FOR_SCORE - 60000;
  let prunedScores = 0;
  let prunedTokens = 0;

  try {
    const scoreRes = await db.prepare('DELETE FROM scores WHERE created_at < ?').bind(scoreCutoff).run();
    prunedScores = Number(scoreRes?.meta?.changes || 0);
  } catch (_) {}

  try {
    const tokRes = await db.prepare('DELETE FROM run_tokens WHERE started_at < ?').bind(tokenCutoff).run();
    prunedTokens = Number(tokRes?.meta?.changes || 0);
  } catch (_) {}

  if (gameId) {
    const oldest = new Date(scoreCutoff).toISOString().slice(0, 10);
    await db.prepare('DELETE FROM best_daily_scores WHERE game_id = ? AND seed < ?').bind(gameId, oldest).run().catch(() => {});
  }

  return { prunedScores, prunedTokens };
}

async function invalidateLeaderboardCachesIfRanked(db, env, reqUrlOrigin, gameId, seed, deviceId) {
  if (!db) return;
  let top10All = false;
  let top25All = false;
  let top10Daily = false;
  let top25Daily = false;

  try {
    const allRes = await db
      .prepare('SELECT device_id FROM best_scores WHERE game_id = ? ORDER BY score DESC, achieved_at ASC LIMIT 25')
      .bind(gameId)
      .all();
    const allRows = Array.isArray(allRes?.results) ? allRes.results : [];
    const idxAll = allRows.findIndex(r => r.device_id === deviceId);
    if (idxAll !== -1) {
      top25All = true;
      top10All = idxAll < 10;
    }
  } catch (_) {
    top10All = true;
    top25All = true;
  }

  if (seed) {
    try {
      const dailyRes = await db
        .prepare('SELECT device_id FROM best_daily_scores WHERE game_id = ? AND seed = ? ORDER BY score DESC, achieved_at ASC LIMIT 25')
        .bind(gameId, seed)
        .all();
      const dailyRows = Array.isArray(dailyRes?.results) ? dailyRes.results : [];
      const idxDaily = dailyRows.findIndex(r => r.device_id === deviceId);
      if (idxDaily !== -1) {
        top25Daily = true;
        top10Daily = idxDaily < 10;
      }
    } catch (_) {
      top10Daily = true;
      top25Daily = true;
    }
  }

  if (top25All || top25Daily) {
    await purgeLeaderboardCaches(env, reqUrlOrigin, gameId, {
      includeAll: top25All,
      top10All,
      dailySeed: top25Daily ? seed : '',
      top10Daily
    });
  }
}

export async function onRequestOptions(context) {
  return optionsPreflightResponse(context?.request, context?.env, 'POST, OPTIONS');
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context?.env || {};
  const db = env?.DB || null;
  const allowFallback = env?.ALLOW_EPHEMERAL_FALLBACK === 'true';

  if (!isAllowedOrigin(req, env)) {
    return jsonResponse({ error: 'Origin not authorized for score submission.' }, 403);
  }

  const secretError = enforceEdgeSecrets(req, env, { runHmac: true, rateSalt: true });
  if (secretError) {
    return secretError;
  }

  if (!db && !allowFallback) {
    return jsonResponse(
      { ok: false, fallback: true, error: 'Global leaderboard D1 binding is not configured.' },
      503
    );
  }

  const bodyResult = await readBodyWithLimit(req, MAX_REQUEST_BODY_BYTES);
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

  const gameId = typeof parsed.gameId === 'string' ? parsed.gameId.trim() : '';
  if (!Object.prototype.hasOwnProperty.call(GAME_SCORE_CEILINGS, gameId)) {
    return jsonResponse({ error: 'Invalid or unknown gameId.' }, 400);
  }

  const maxScoreForGame = GAME_SCORE_CEILINGS[gameId] || MAX_SCORE_VALUE;
  const score = parsed.score;
  if (
    typeof score !== 'number' ||
    !Number.isFinite(score) ||
    !Number.isInteger(score) ||
    score < 1 ||
    score > maxScoreForGame
  ) {
    return jsonResponse({ error: `Invalid score (must be an integer between 1 and ${maxScoreForGame}).` }, 400);
  }

  // Mandatory durationMs anti-cheat validation (prevents duration omission bypass)
  const rawDuration = parsed.durationMs;
  if (
    typeof rawDuration !== 'number' ||
    !Number.isFinite(rawDuration) ||
    rawDuration < MIN_DURATION_MS_FOR_SCORE ||
    rawDuration > MAX_DURATION_MS_FOR_SCORE
  ) {
    return jsonResponse(
      { error: `Invalid or missing durationMs (must be between ${MIN_DURATION_MS_FOR_SCORE} and ${MAX_DURATION_MS_FOR_SCORE} ms).` },
      400
    );
  }
  const durationMs = Math.floor(rawDuration);

  // Per-game maximum points-per-second enforcement
  // GAME_MAX_PPS used to be an array of pairs, so every game silently got DEFAULT_MAX_PPS. The per-game
  // ceilings below the default (neon-drift-3d at 200, for example) were never enforced or checked against
  // real play, so for now they only raise the ceiling; lowering one needs tuning against real runs first.
  const maxPpsForGame = Math.max(GAME_MAX_PPS[gameId] || DEFAULT_MAX_PPS, DEFAULT_MAX_PPS);
  const actualPps = score / (durationMs / 1000);
  if (actualPps > maxPpsForGame) {
    return jsonResponse(
      { error: `Implausible score rate (${Math.round(actualPps)} pts/s exceeds ${maxPpsForGame} pts/s ceiling for ${gameId}).` },
      400
    );
  }

  const playerName = sanitizePlayerName(parsed.playerName);
  if (playerName.length < 1 || playerName.length > 24) {
    return jsonResponse({ error: 'Invalid playerName (1..24 characters required).' }, 400);
  }

  const seedCheck = sanitizeSeedInput(parsed.seed);
  if (!seedCheck.valid) {
    return jsonResponse({ error: seedCheck.error }, 400);
  }
  const seed = seedCheck.value;

  const deviceCheck = sanitizeDeviceId(parsed.deviceId);
  if (!deviceCheck.valid) {
    return jsonResponse({ error: deviceCheck.error }, 400);
  }

  const clientIp = getClientIp(req, env);
  const turnstile = await verifyTurnstileChallenge(req, env, parsed, clientIp);
  if (!turnstile.ok) {
    return jsonResponse(
      {
        ok: false,
        error: turnstile.error,
        ...(turnstile.turnstileRequired ? { turnstileRequired: true } : {})
      },
      turnstile.status
    );
  }

  const configuredRunSecret = typeof env?.RUN_HMAC_SECRET === 'string' ? env.RUN_HMAC_SECRET.trim() : '';
  const isProd = isProductionEdgeRequest(req, env);
  const hasRunToken = parsed.runToken !== undefined && parsed.runToken !== null && parsed.runToken !== '';
  if ((configuredRunSecret || isProd) && !hasRunToken) {
    return jsonResponse({ error: 'Missing required runToken.' }, 401);
  }

  let verifiedRun = null;
  if (hasRunToken) {
    const activeSecret = getRunHmacSecret(env, req);
    verifiedRun = await verifyRunTokenEnvelope(
      parsed.runToken,
      activeSecret,
      gameId,
      deviceCheck.value,
      maxPpsForGame,
      score
    );
    if (!verifiedRun.valid) {
      return jsonResponse({ error: verifiedRun.error }, verifiedRun.status);
    }
    if (durationMs > verifiedRun.serverElapsedMs + 5000) {
      return jsonResponse({ error: 'Reported durationMs exceeds verified server run window.' }, 400);
    }
  }

  let metadataObj = {};
  if (parsed.metadata !== undefined && parsed.metadata !== null) {
    if (typeof parsed.metadata === 'object' && !Array.isArray(parsed.metadata)) {
      const serialized = JSON.stringify(parsed.metadata);
      if (serialized.length <= 512) {
        metadataObj = { ...parsed.metadata };
      }
    }
  }
  metadataObj.durationMs = durationMs;

  let rate;
  try {
    rate = await checkAndIncrementRateLimit(db, clientIp, env, {
      scope: 'score',
      maxPerHour: MAX_SCORE_SUBMISSIONS_PER_HOUR,
      req
    });
  } catch (_) {
    return jsonResponse(
      { ok: false, fallback: true, error: 'Rate-limit storage unavailable.' },
      503
    );
  }

  if (!rate.allowed) {
    return jsonResponse(
      { error: `Rate limit exceeded (max ${MAX_SCORE_SUBMISSIONS_PER_HOUR} score submissions per hour per IP).` },
      429,
      { 'Retry-After': '3600' }
    );
  }

  let deviceId = deviceCheck.value || verifiedRun?.deviceId || '';
  if (!deviceId) {
    const legacyHash = await hashClientIp(`${clientIp}:${playerName.toLowerCase()}`, env, {
      scope: 'device',
      includeHour: false,
      req
    });
    deviceId = `legacy_${legacyHash.slice(0, 20)}`;
  }

  const createdAt = Date.now();
  // The daily leaderboard is read by UTC date (see leaderboard.js), so daily bests are keyed by
  // that date rather than by the client's run seed, which can be any string.
  const dailyKey = new Date(createdAt).toISOString().slice(0, 10);

  if (verifiedRun) {
    if (db) {
      try {
        const claimed = await db
          .prepare(
            'INSERT INTO run_tokens (jti, game_id, device_id, started_at, used_at) ' +
            'VALUES (?, ?, ?, ?, ?) ' +
            'ON CONFLICT(jti) DO UPDATE SET used_at = excluded.used_at ' +
            'WHERE run_tokens.used_at IS NULL ' +
            'AND run_tokens.game_id = excluded.game_id ' +
            'AND run_tokens.device_id = excluded.device_id ' +
            'RETURNING jti'
          )
          .bind(verifiedRun.jti, gameId, verifiedRun.deviceId, verifiedRun.startedAt, createdAt)
          .first();
        if (!claimed || !claimed.jti) {
          // One run may report again while its score rises: a finished stage first, the end of the run later.
          // The same or a lower score is a replay.
          const mine = await db
            .prepare('SELECT jti FROM run_tokens WHERE jti = ? AND game_id = ? AND device_id = ?')
            .bind(verifiedRun.jti, gameId, verifiedRun.deviceId)
            .first();
          const best = mine && await db
            .prepare('SELECT MAX(score) AS score FROM best_daily_scores WHERE game_id = ? AND seed IN (?, ?) AND device_id = ?')
            .bind(gameId, dailyKey, new Date(verifiedRun.startedAt).toISOString().slice(0, 10), verifiedRun.deviceId)
            .first();
          if (!mine || score <= (Number(best?.score) || 0)) {
            return jsonResponse({ error: 'runToken has already been redeemed or was not issued.' }, 409);
          }
        }
      } catch (_) {
        return jsonResponse({ ok: false, fallback: true, error: 'Unable to verify runToken state.' }, 503);
      }
    } else {
      const memTok = fallbackRunTokens.get(verifiedRun.jti);
      const spent = memTok && memTok.used_at !== null && score <= (memTok.score || 0);
      if (memTok && (spent || memTok.game_id !== gameId || memTok.device_id !== verifiedRun.deviceId)) {
        return jsonResponse({ error: 'runToken has already been redeemed or was not issued.' }, 409);
      }
      fallbackRunTokens.set(verifiedRun.jti, {
        jti: verifiedRun.jti,
        game_id: gameId,
        device_id: verifiedRun.deviceId,
        started_at: verifiedRun.startedAt,
        used_at: createdAt,
        score
      });
      if (fallbackRunTokens.size > 1024) {
        const oldestKey = fallbackRunTokens.keys().next().value;
        fallbackRunTokens.delete(oldestKey);
      }
    }
  }

  const metadataJson = JSON.stringify(metadataObj).slice(0, 600);
  let saved = 'ephemeral-fallback';

  if (db) {
    try {
      const stmts = [
        db
          .prepare(
            'INSERT INTO scores (game_id, device_id, player_name, score, seed, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
          )
          .bind(gameId, deviceId, playerName, score, seed, metadataJson, createdAt),
        db
          .prepare(
            'INSERT INTO best_scores (game_id, device_id, player_name, score, seed, achieved_at) ' +
            'VALUES (?, ?, ?, ?, ?, ?) ' +
            'ON CONFLICT(game_id, device_id) DO UPDATE SET ' +
            'player_name = excluded.player_name, ' +
            'score = excluded.score, ' +
            'seed = excluded.seed, ' +
            'achieved_at = excluded.achieved_at ' +
            'WHERE excluded.score > best_scores.score'
          )
          .bind(gameId, deviceId, playerName, score, seed, createdAt)
      ];

      {
        stmts.push(
          db
            .prepare(
              'INSERT INTO best_daily_scores (game_id, seed, device_id, player_name, score, achieved_at) ' +
              'VALUES (?, ?, ?, ?, ?, ?) ' +
              'ON CONFLICT(game_id, seed, device_id) DO UPDATE SET ' +
              'player_name = excluded.player_name, ' +
              'score = excluded.score, ' +
              'achieved_at = excluded.achieved_at ' +
              'WHERE excluded.score > best_daily_scores.score'
            )
            .bind(gameId, dailyKey, deviceId, playerName, score, createdAt)
        );
      }

      if (typeof db.batch === 'function') {
        await db.batch(stmts);
      } else {
        for (const stmt of stmts) {
          await stmt.run();
        }
      }
      saved = 'd1';

      if (Math.random() < 0.05) {
        // Keep the isolate alive until the prune finishes instead of letting it be cut off after the response.
        const prune = pruneExpiredScoreData(db, createdAt, gameId).catch(() => {});
        if (typeof context?.waitUntil === 'function') context.waitUntil(prune);
      }

      const reqOrigin = new URL(req.url).origin;
      await invalidateLeaderboardCachesIfRanked(db, env, reqOrigin, gameId, dailyKey, deviceId);
    } catch (err) {
      console.error(JSON.stringify({
        level: 'error',
        event: 'score_insert_d1_error',
        gameId,
        error: String(err?.message || err)
      }));
      if (!allowFallback) {
        return jsonResponse(
          { ok: false, fallback: true, error: 'Unable to persist score to Cloudflare D1.' },
          503
        );
      }
      saved = 'ephemeral-fallback';
    }
  } else {
    fallbackScores.push({ game_id: gameId, device_id: deviceId, player_name: playerName, score, seed, created_at: createdAt });
    const bestKey = `${gameId}:${deviceId}`;
    const prevBest = fallbackBestScores.get(bestKey);
    if (!prevBest || score > prevBest.score) {
      fallbackBestScores.set(bestKey, { game_id: gameId, device_id: deviceId, player_name: playerName, score, seed, achieved_at: createdAt });
    }
    {
      const fallbackDailyKey = `${gameId}:${dailyKey}:${deviceId}`;
      const prevDaily = fallbackBestDailyScores.get(fallbackDailyKey);
      if (!prevDaily || score > prevDaily.score) {
        fallbackBestDailyScores.set(fallbackDailyKey, { game_id: gameId, seed: dailyKey, device_id: deviceId, player_name: playerName, score, achieved_at: createdAt });
      }
    }
  }

  return jsonResponse(
    {
      ok: true,
      saved,
      gameId,
      deviceId,
      playerName,
      score,
      seed,
      durationMs,
      createdAt,
      remainingThisHour: rate.remaining
    },
    200,
    corsHeadersForOrigin(req, env)
  );
}

/**
 * Helper for tests to reset isolate fallback rate-limit and token state cleanly.
 */
export function __resetFallbackForTests() {
  resetAllEdgeFallbacksForTests();
}
