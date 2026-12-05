/**
 * Cloudflare Pages Function: `/api/cart/report`
 *
 * Community Moderation & Automated Quarantine Endpoint:
 *  - POST /api/cart/report : Accepts `{ cartridgeId, reason }`, records salted, IPv6-/64-normalized
 *                            unique reporter hash in `cartridge_reports`, and automatically sets
 *                            `cartridges.status = 'quarantined'` once 3 unique reporter IP hashes
 *                            flag the cartridge.
 */

import {
  checkAndIncrementRateLimit,
  corsHeadersForOrigin,
  fallbackCartridgeReports,
  fallbackCartridges,
  getClientIp,
  hashClientIp,
  isAllowedOrigin,
  jsonResponse,
  optionsPreflightResponse,
  readBodyWithLimit,
  stripControlAndMarkup
} from '../../../shared/edge-security.js';

export const REPORT_QUARANTINE_THRESHOLD = 3;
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

export async function onRequestPost(context) {
  const req = context.request;
  const env = context?.env || {};
  const db = env?.DB || null;
  const allowFallback = env?.ALLOW_EPHEMERAL_FALLBACK === 'true';

  if (!isAllowedOrigin(req, env)) {
    return jsonResponse({ error: 'Cross-origin cartridge reports are not permitted.' }, 403);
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
  const clientIp = getClientIp(req);

  let rate;
  try {
    rate = await checkAndIncrementRateLimit(db, clientIp, env, {
      scope: 'report',
      maxPerHour: MAX_REPORTS_PER_HOUR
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
    includeHour: false
  });
  const createdAt = Date.now();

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
      if (uniqueReports >= REPORT_QUARANTINE_THRESHOLD && status === 'active') {
        await db
          .prepare("UPDATE cartridges SET status = 'quarantined' WHERE id = ? AND status = 'active'")
          .bind(cartridgeId)
          .run();
        status = 'quarantined';
      }

      return jsonResponse(
        {
          ok: true,
          cartridgeId,
          uniqueReports,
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
  if (uniqueReports >= REPORT_QUARANTINE_THRESHOLD) {
    target.status = 'quarantined';
  }

  return jsonResponse(
    {
      ok: true,
      cartridgeId,
      uniqueReports,
      quarantined: target.status === 'quarantined',
      status: target.status || 'active'
    },
    200,
    corsHeadersForOrigin(req, env)
  );
}
