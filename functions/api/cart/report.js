/**
 * Cloudflare Pages Function: `/api/cart/report`
 *
 * Two-Stage Community Moderation & Review Queue Endpoint:
 *  - Stage 1 (>= 3 unique reporter IP hashes): Enqueues cartridge in `cartridge_review_queue`
 *            (`status = 'review'`) while keeping the cartridge active (prevents 3-IP censorship).
 *  - Stage 2 (>= 5 unique reporter IP hashes): Transitions `cartridges.status = 'quarantined'`,
 *            updates `cartridge_review_queue` to `'quarantined'`, and immediately purges
 *            `caches.default` for `/api/cart/:id` and `/c/:id`.
 *  - Enforces fail-closed 503 when D1 or `RATE_LIMIT_SALT` is unset on Cloudflare/non-local hosts,
 *    optional Cloudflare Turnstile verification when `env.TURNSTILE_SECRET_KEY` is bound, and
 *    IPv6 /64 normalized salted IP deduplication.
 */

import catalogLimits from '../../../shared/catalog-limits.json' with { type: 'json' };
import {
  checkAndIncrementRateLimit,
  corsHeadersForOrigin,
  enforceEdgeSecrets,
  fallbackCartridgeReports,
  fallbackCartridges,
  getCartridgeCacheUrls,
  getClientIp,
  hashClientIp,
  isAllowedOrigin,
  jsonResponse,
  optionsPreflightResponse,
  purgeEdgeCacheUrls,
  readBodyWithLimit,
  stripControlAndMarkup,
  verifyTurnstileChallenge
} from '../../../shared/edge-security.js';

export const REPORT_REVIEW_THRESHOLD = 3;
export const REPORT_QUARANTINE_THRESHOLD = Number(catalogLimits.reportQuarantineThreshold) || 5;
export const MAX_REPORTS_PER_HOUR = 15;
const MAX_REPORT_BODY_BYTES = 4096;
const VALID_ID_RE = /^[a-zA-Z0-9_-]{6,32}$/;

export async function onRequestOptions(context) {
  return optionsPreflightResponse(context?.request, context?.env, 'POST, OPTIONS');
}

export async function onRequestGet() {
  return jsonResponse(
    { error: 'Method not allowed. Use POST /api/cart/report.' },
    405,
    { Allow: 'POST, OPTIONS' }
  );
}

async function upsertReviewQueue(db, cartridgeId, uniqueReports, queueStatus, reason, timestamp) {
  try {
    await db
      .prepare(
        'INSERT INTO cartridge_review_queue (cartridge_id, report_count, status, latest_reason, flagged_at, updated_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?) ' +
        'ON CONFLICT(cartridge_id) DO UPDATE SET ' +
        'report_count = excluded.report_count, ' +
        'status = excluded.status, ' +
        'latest_reason = excluded.latest_reason, ' +
        'updated_at = excluded.updated_at'
      )
      .bind(cartridgeId, uniqueReports, queueStatus, reason, timestamp, timestamp)
      .run();
  } catch (err) {
    if (!String(err?.message || '').toLowerCase().includes('no such table')) {
      throw err;
    }
  }
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context?.env || {};
  const db = env?.DB || null;
  const allowFallback = env?.ALLOW_EPHEMERAL_FALLBACK === 'true';

  if (!isAllowedOrigin(req, env)) {
    return jsonResponse({ error: 'Cross-origin cartridge reports are not permitted.' }, 403);
  }

  const secretError = enforceEdgeSecrets(req, env, { rateSalt: true });
  if (secretError) {
    return secretError;
  }

  if (!db && !allowFallback) {
    return jsonResponse(
      { ok: false, fallback: true, error: 'Cloud edge moderation database is not configured.' },
      503
    );
  }

  const bodyResult = await readBodyWithLimit(req, MAX_REPORT_BODY_BYTES);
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

  const cartridgeId = String(parsed.cartridgeId || parsed.id || '').trim();
  if (!VALID_ID_RE.test(cartridgeId)) {
    return jsonResponse({ error: 'Invalid or missing cartridgeId.' }, 400);
  }

  const reason = stripControlAndMarkup(parsed.reason || 'Abuse or policy report').slice(0, 200) || 'Abuse report';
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

  let rate;
  try {
    rate = await checkAndIncrementRateLimit(db, clientIp, env, {
      scope: 'report',
      maxPerHour: MAX_REPORTS_PER_HOUR,
      req
    });
  } catch (_) {
    return jsonResponse({ ok: false, fallback: true, error: 'Rate-limit storage unavailable.' }, 503);
  }

  if (!rate.allowed) {
    return jsonResponse(
      { error: `Rate limit exceeded (max ${MAX_REPORTS_PER_HOUR} reports per hour per IP).` },
      429,
      { 'Retry-After': '3600' }
    );
  }

  // Time-invariant salted IP hash ensures the same IP/subnet cannot report the same cartridge multiple times
  const reporterIpHash = await hashClientIp(clientIp, env, {
    scope: 'reporter',
    includeHour: false,
    req
  });
  const createdAt = Date.now();
  const reqOrigin = new URL(req.url).origin;

  if (db) {
    try {
      const target = await db
        .prepare('SELECT id, status FROM cartridges WHERE id = ?')
        .bind(cartridgeId)
        .first();
      if (!target) {
        return jsonResponse({ error: 'Cartridge not found.' }, 404);
      }

      await db
        .prepare(
          'INSERT OR IGNORE INTO cartridge_reports (cartridge_id, ip_hash, reason, created_at) VALUES (?, ?, ?, ?)'
        )
        .bind(cartridgeId, reporterIpHash, reason, createdAt)
        .run();

      const countRow = await db
        .prepare('SELECT COUNT(*) AS cnt FROM cartridge_reports WHERE cartridge_id = ?')
        .bind(cartridgeId)
        .first();
      const uniqueReports = Number(countRow?.cnt || 0);

      let status = target.status || 'active';
      let reviewQueued = false;
      let queueStatus = null;

      if (uniqueReports >= REPORT_QUARANTINE_THRESHOLD) {
        if (status === 'active') {
          await db
            .prepare("UPDATE cartridges SET status = 'quarantined' WHERE id = ? AND status = 'active'")
            .bind(cartridgeId)
            .run();
          status = 'quarantined';
        }
        queueStatus = status === 'quarantined' ? 'quarantined' : status;
        reviewQueued = true;
        await upsertReviewQueue(db, cartridgeId, uniqueReports, queueStatus, reason, createdAt);
        const { apiUrl, pageUrl } = getCartridgeCacheUrls(reqOrigin, cartridgeId);
        await purgeEdgeCacheUrls(env, [apiUrl, pageUrl]);
      } else if (uniqueReports >= REPORT_REVIEW_THRESHOLD) {
        queueStatus = 'review';
        reviewQueued = true;
        await upsertReviewQueue(db, cartridgeId, uniqueReports, 'review', reason, createdAt);
      }

      return jsonResponse(
        {
          ok: true,
          cartridgeId,
          uniqueReports,
          reviewQueued,
          queueStatus,
          quarantined: status === 'quarantined',
          status
        },
        200,
        corsHeadersForOrigin(req, env)
      );
    } catch (_) {
      if (!allowFallback) {
        return jsonResponse(
          { ok: false, fallback: true, error: 'Unable to record moderation report.' },
          503
        );
      }
    }
  }

  const target = fallbackCartridges.get(cartridgeId);
  if (!target) {
    return jsonResponse({ error: 'Cartridge not found.' }, 404);
  }
  if (!fallbackCartridgeReports.has(cartridgeId)) {
    fallbackCartridgeReports.set(cartridgeId, new Set());
  }
  const reporters = fallbackCartridgeReports.get(cartridgeId);
  reporters.add(reporterIpHash);
  const uniqueReports = reporters.size;

  let reviewQueued = false;
  let queueStatus = null;
  if (uniqueReports >= REPORT_QUARANTINE_THRESHOLD) {
    target.status = 'quarantined';
    reviewQueued = true;
    queueStatus = 'quarantined';
    const { apiUrl, pageUrl } = getCartridgeCacheUrls(reqOrigin, cartridgeId);
    await purgeEdgeCacheUrls(env, [apiUrl, pageUrl]);
  } else if (uniqueReports >= REPORT_REVIEW_THRESHOLD) {
    reviewQueued = true;
    queueStatus = 'review';
  }

  return jsonResponse(
    {
      ok: true,
      cartridgeId,
      uniqueReports,
      reviewQueued,
      queueStatus,
      quarantined: target.status === 'quarantined',
      status: target.status || 'active'
    },
    200,
    corsHeadersForOrigin(req, env)
  );
}
