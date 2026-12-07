/**
 * Cloudflare Pages Function: `/api/run/start`
 *
 * Issues stateless short-lived HMAC-SHA256 signed time-windowed run tokens
 * (`{ jti, gameId, deviceId, issuedAt, startedAt, expiresAt }`) with ZERO D1 writes
 * and ZERO `cart_rate_limits` writes. Single-use `jti` anti-replay is enforced
 * strictly on `POST /api/scores`.
 */

import catalogLimits from '../../../shared/catalog-limits.json' with { type: 'json' };
import {
  bytesToBase64Url,
  corsHeadersForOrigin,
  enforceEdgeSecrets,
  getRunHmacSecret,
  hmacSha256Base64Url,
  isAllowedOrigin,
  jsonResponse,
  optionsPreflightResponse,
  readBodyWithLimit
} from '../../../shared/edge-security.js';

const DEVICE_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const MAX_START_BODY_BYTES = 4096;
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

  const secretError = enforceEdgeSecrets(req, env, { runHmac: true });
  if (secretError) {
    return secretError;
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

  const jtiBytes = new Uint8Array(16);
  crypto.getRandomValues(jtiBytes);
  const jti = bytesToBase64Url(jtiBytes);
  const issuedAt = Date.now();
  const expiresAt = issuedAt + MAX_RUN_DURATION_MS;

  const secret = getRunHmacSecret(env, req);
  const payload = {
    jti,
    gameId,
    deviceId,
    issuedAt,
    startedAt: issuedAt,
    expiresAt
  };
  const payloadB64Url = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sigB64Url = await hmacSha256Base64Url(secret, payloadB64Url);
  const runToken = `${payloadB64Url}.${sigB64Url}`;

  return jsonResponse(
    {
      ok: true,
      stateless: true,
      runToken,
      jti,
      gameId,
      deviceId,
      issuedAt,
      startedAt: issuedAt,
      expiresAt
    },
    200,
    corsHeadersForOrigin(req, env)
  );
}
