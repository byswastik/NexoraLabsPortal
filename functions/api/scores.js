/**
 * Cloudflare Pages Function: `/api/scores`
 *
 * Hardened Edge D1 Score Submission Endpoint ($0.00 Forever Tier):
 *  - POST /api/scores : Enforces honest 503 when DB is unbound, strict Origin validation,
 *                       streaming 8 KB body limit, single-source `shared/catalog-limits.json`
 *                       ceilings + per-game maxPps, mandatory `durationMs` (1500..86400000),
 *                       HMAC `runToken` verification & single-use replay protection when
 *                       `RUN_HMAC_SECRET` is configured (or when a token is provided),
 *                       atomic single-query D1 rate limiting (20/hr/IP with IPv6 /64 & salted hash),
 *                       `deviceId` identity upsert into `best_scores` (+ `best_daily_scores`)
 *                       with exact `achieved_at` tiebreak, and backwards-compatible `scores` insert.
 */

import catalogLimits from '../../shared/catalog-limits.json' with { type: 'json' };
import {
  DEV_FALLBACK_RUN_SECRET,
  base64UrlToBytes,
  checkAndIncrementRateLimit,
  corsHeadersForOrigin,
  fallbackRunTokens,
  getClientIp,
  hashClientIp,
  isAllowedOrigin,
  jsonResponse,
  optionsPreflightResponse,
  readBodyWithLimit,
  resetAllEdgeFallbacksForTests,
  stripControlAndMarkup,
  verifyHmacSha256Base64Url
} from '../../shared/edge-security.js';

export const CATALOG_LIMITS = catalogLimits;
export const MAX_SCORE_SUBMISSIONS_PER_HOUR = Number(catalogLimits.maxScoreSubmissionsPerHour) || 20;
export const MAX_SCORE_VALUE = Number(catalogLimits.defaultMaxScore) || 1000000;
export const MIN_DURATION_MS_FOR_SCORE = Number(catalogLimits.minRunDurationMs) || 1500;
export const MAX_DURATION_MS_FOR_SCORE = Number(catalogLimits.maxRunDurationMs) || 86400000;
const MAX_REQUEST_BODY_BYTES = 8 * 1024;
const DEFAULT_MAX_PPS = Number(catalogLimits.defaultMaxPps) || 1000;
const DEVICE_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const JTI_RE = /^[A-Za-z0-9_-]{12,64}$/;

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

const BLOCKED_NAME_RE = /\b(?:fuck|shit|bitch|cunt|nigg(?:er|a)|faggot|kike|chink|spic|tranny|whore|slut|rape|nazi|hitler|porn|xxx)\b/i;

export function sanitizePlayerName(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = stripControlAndMarkup(raw).slice(0, 24);
  if (!cleaned) return '';
  if (BLOCKED_NAME_RE.test(cleaned)) return 'Player';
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
  const startedAt = Number(payload?.startedAt);

  if (!JTI_RE.test(jti) || tokGameId !== expectedGameId || !DEVICE_ID_RE.test(tokDeviceId) || !Number.isFinite(startedAt)) {
    return { valid: false, status: 403, error: 'runToken scope mismatch.' };
  }
  if (explicitDeviceId && explicitDeviceId !== tokDeviceId) {
    return { valid: false, status: 403, error: 'runToken deviceId mismatch.' };
  }

  const now = Date.now();
  if (startedAt > now + 5000) {
    return { valid: false, status: 401, error: 'runToken timestamp is in the future.' };
  }

  const serverElapsedMs = now - startedAt;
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
    startedAt,
    serverElapsedMs
  };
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
  const maxPpsForGame = GAME_MAX_PPS[gameId] || DEFAULT_MAX_PPS;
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

  const configuredRunSecret = typeof env?.RUN_HMAC_SECRET === 'string' ? env.RUN_HMAC_SECRET.trim() : '';
  const hasRunToken = parsed.runToken !== undefined && parsed.runToken !== null && parsed.runToken !== '';
  if (configuredRunSecret && !hasRunToken) {
    return jsonResponse({ error: 'Missing required runToken.' }, 401);
  }

  let verifiedRun = null;
  if (hasRunToken) {
    const activeSecret = configuredRunSecret || DEV_FALLBACK_RUN_SECRET;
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

  const clientIp = getClientIp(req);
  let rate;
  try {
    rate = await checkAndIncrementRateLimit(db, clientIp, env, {
      scope: 'score',
      maxPerHour: MAX_SCORE_SUBMISSIONS_PER_HOUR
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
      includeHour: false
    });
    deviceId = `legacy_${legacyHash.slice(0, 20)}`;
  }

  const createdAt = Date.now();

  if (verifiedRun) {
    if (db) {
      try {
        const claimed = await db
          .prepare(
            'UPDATE run_tokens SET used_at = ? ' +
            'WHERE jti = ? AND game_id = ? AND device_id = ? AND used_at IS NULL ' +
            'RETURNING jti'
          )
          .bind(createdAt, verifiedRun.jti, gameId, verifiedRun.deviceId)
          .first();
        if (!claimed || !claimed.jti) {
          return jsonResponse({ error: 'runToken has already been redeemed or was not issued.' }, 409);
        }
      } catch (_) {
        return jsonResponse({ ok: false, fallback: true, error: 'Unable to verify runToken state.' }, 503);
      }
    } else {
      const memTok = fallbackRunTokens.get(verifiedRun.jti);
      if (
        !memTok ||
        memTok.used_at !== null ||
        memTok.game_id !== gameId ||
        memTok.device_id !== verifiedRun.deviceId
      ) {
        return jsonResponse({ error: 'runToken has already been redeemed or was not issued.' }, 409);
      }
      memTok.used_at = createdAt;
    }
  }

  const metadataJson = JSON.stringify(metadataObj).slice(0, 600);
  let saved = 'ephemeral-fallback';

  if (db) {
    try {
      const stmts = [
        db
          .prepare(
            'INSERT INTO scores (game_id, player_name, score, seed, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)'
          )
          .bind(gameId, playerName, score, seed, metadataJson, createdAt),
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

      if (seed) {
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
            .bind(gameId, seed, deviceId, playerName, score, createdAt)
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
