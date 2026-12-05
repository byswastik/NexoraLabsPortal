/**
 * Cloudflare Pages Function: `/api/run/start`
 *
 * Issues short-lived HMAC-SHA256 signed run tokens (`jti`, `gameId`, `deviceId`, `startedAt`)
 * persisted in Cloudflare D1 `run_tokens` for single-use score submission anti-cheat verification.
 */

import catalogLimits from '../../../shared/catalog-limits.json' with { type: 'json' };
import {
  DEV_FALLBACK_RUN_SECRET,
  bytesToBase64Url,
  checkAndIncrementRateLimit,
  corsHeadersForOrigin,
  fallbackRunTokens,
  getClientIp,
  hmacSha256Base64Url,
  isAllowedOrigin,
  jsonResponse,
  optionsPreflightResponse,
  readBodyWithLimit
} from '../../../shared/edge-security.js';

const DEVICE_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const MAX_START_BODY_BYTES = 4096;
const MAX_RUN_STARTS_PER_HOUR = Number(catalogLimits.maxRunStartsPerHour) || 60;
const MAX_RUN_DURATION_MS = Number(catalogLimits.maxRunDurationMs) || 86400000;

export async function onRequestOptions(context) {
  return optionsPreflightResponse(context?.request, context?.env, 'POST, OPTIONS');
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context?.env || {};
  const db = env?.DB || null;
  const allowFallback = env?.ALLOW_EPHEMERAL_FALLBACK === 'true';

  if (!isAllowedOrigin(req, env)) {
    return jsonResponse({ error: 'Origin not authorized for run token issuance.' }, 403);
  }

  if (!db && !allowFallback) {
    return jsonResponse(
      { ok: false, fallback: true, error: 'Global leaderboard D1 binding is not configured.' },
      503
    );
  }

  const bodyResult = await readBodyWithLimit(req, MAX_START_BODY_BYTES);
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
  if (!Object.prototype.hasOwnProperty.call(catalogLimits.games || {}, gameId)) {
    return jsonResponse({ error: 'Invalid or unknown gameId.' }, 400);
  }

  let deviceId = '';
  if (parsed.deviceId !== undefined && parsed.deviceId !== null && parsed.deviceId !== '') {
    if (typeof parsed.deviceId !== 'string' || !DEVICE_ID_RE.test(parsed.deviceId.trim())) {
      return jsonResponse({ error: 'Invalid deviceId format (must match [a-zA-Z0-9_-]{8,64}).' }, 400);
    }
    deviceId = parsed.deviceId.trim();
  } else {
    const rnd = new Uint8Array(12);
    crypto.getRandomValues(rnd);
    deviceId = `dev_${bytesToBase64Url(rnd)}`;
  }

  const clientIp = getClientIp(req);
  let rate;
  try {
    rate = await checkAndIncrementRateLimit(db, clientIp, env, {
      scope: 'run',
      maxPerHour: MAX_RUN_STARTS_PER_HOUR
    });
  } catch (_) {
    return jsonResponse({ ok: false, fallback: true, error: 'Rate-limit storage unavailable.' }, 503);
  }

  if (!rate.allowed) {
    return jsonResponse(
      { error: `Rate limit exceeded (max ${MAX_RUN_STARTS_PER_HOUR} run starts per hour per IP).` },
      429,
      { 'Retry-After': '3600' }
    );
  }

  const jtiBytes = new Uint8Array(16);
  crypto.getRandomValues(jtiBytes);
  const jti = bytesToBase64Url(jtiBytes);
  const startedAt = Date.now();
  const expiresAt = startedAt + MAX_RUN_DURATION_MS;

  const secret = (typeof env?.RUN_HMAC_SECRET === 'string' && env.RUN_HMAC_SECRET.trim())
    ? env.RUN_HMAC_SECRET.trim()
    : DEV_FALLBACK_RUN_SECRET;

  const payload = { jti, gameId, deviceId, startedAt };
  const payloadB64Url = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sigB64Url = await hmacSha256Base64Url(secret, payloadB64Url);
  const runToken = `${payloadB64Url}.${sigB64Url}`;

  if (db) {
    try {
      if (Math.random() < 0.05) {
        db.prepare('DELETE FROM run_tokens WHERE started_at < ?')
          .bind(startedAt - MAX_RUN_DURATION_MS)
          .run()
          .catch(() => {});
      }
      await db
        .prepare('INSERT INTO run_tokens (jti, game_id, device_id, started_at, used_at) VALUES (?, ?, ?, ?, NULL)')
        .bind(jti, gameId, deviceId, startedAt)
        .run();
    } catch (err) {
      if (!allowFallback) {
        return jsonResponse(
          { ok: false, fallback: true, error: 'Unable to issue run token in edge storage.' },
          503
        );
      }
    }
  } else {
    fallbackRunTokens.set(jti, {
      jti,
      game_id: gameId,
      device_id: deviceId,
      started_at: startedAt,
      used_at: null
    });
    if (fallbackRunTokens.size > 1024) {
      const oldestKey = fallbackRunTokens.keys().next().value;
      fallbackRunTokens.delete(oldestKey);
    }
  }

  return jsonResponse(
    {
      ok: true,
      runToken,
      jti,
      gameId,
      deviceId,
      startedAt,
      expiresAt,
      remainingStartsThisHour: rate.remaining
    },
    200,
    corsHeadersForOrigin(req, env)
  );
}
