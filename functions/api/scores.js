/**
 * Cloudflare Pages Function: `/api/scores`
 *
 * Hardened Edge D1 Score Submission Endpoint ($0.00 Forever Tier):
 *  - POST /api/scores : Strictly validates active catalog `gameId`, per-game realistic max scores,
 *                       minimum run duration,profanity-clean `playerName`, optional `seed`, and same-origin
 *                       Origin check; enforces 20 submissions/hour/IP rate limit + stale window pruning.
 */

export const MAX_SCORE_SUBMISSIONS_PER_HOUR = 20;
export const MAX_SCORE_VALUE = 1000000;
const MAX_REQUEST_BODY_BYTES = 8 * 1024;
const MIN_DURATION_MS_FOR_SCORE = 1500;

// Exact 16 curated active game slugs + realistic per-game ceilings
export const GAME_SCORE_CEILINGS = Object.freeze({
  'neon-drift-3d': 500000,
  'neon-knight': 500000,
  'draw-to-smash': 250000,
  'pixel-gridiron': 200000,
  'neon-chess': 50000,
  'retro-blocks': 1000000,
  'laser-path': 250000,
  'cyber-rogue': 500000,
  'glitch-dungeon': 250000,
  'grid-overload': 1000000,
  'synthwave-tennis': 50000,
  'cyber-drifter-2099': 500000,
  'quantum-pinball': 1000000,
  'stickman-rope': 500000,
  'water-sort': 250000,
  'word-block': 250000
});

const BLOCKED_NAME_RE = /\b(?:fuck|shit|bitch|cunt|nigg(?:er|a)|faggot|kike|chink|spic|tranny|whore|slut|rape|nazi|hitler|porn|xxx)\b/i;

const fallbackRateLimits = new Map();

function isAllowedOrigin(req) {
  const origin = req.headers.get('Origin');
  if (!origin) return true;
  try {
    const u = new URL(origin);
    if (u.origin === 'https://nexoraplay.pages.dev') return true;
    if (/^https:\/\/[a-z0-9-]+\.nexoraplay\.pages\.dev$/i.test(u.origin)) return true;
    if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') return true;
    return u.origin === new URL(req.url).origin;
  } catch (_) {
    return false;
  }
}

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function sha256Base64Url(text, length = 24) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return bytesToBase64Url(new Uint8Array(digest)).slice(0, length);
}

function stripControlAndMarkup(raw) {
  return raw
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\x00-\x1F\x7F-\x9F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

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

async function checkAndIncrementRateLimit(db, ip) {
  const windowHour = Math.floor(Date.now() / 3600000);
  const ipHash = await sha256Base64Url(`nx-ip:${ip || 'local'}:${windowHour}`, 24);
  const rateKey = `score:${ipHash}`;

  if (db) {
    try {
      if (Math.random() < 0.05) {
        db.prepare('DELETE FROM cart_rate_limits WHERE window_hour < ?').bind(windowHour - 24).run().catch(() => {});
      }
      const existing = await db
        .prepare('SELECT count FROM cart_rate_limits WHERE ip_hash = ? AND window_hour = ?')
        .bind(rateKey, windowHour)
        .first();
      const current = Number(existing?.count || 0);
      if (current >= MAX_SCORE_SUBMISSIONS_PER_HOUR) {
        return { allowed: false, remaining: 0, rateKey };
      }
      await db
        .prepare(
          'INSERT INTO cart_rate_limits (ip_hash, window_hour, count) VALUES (?, ?, 1) ' +
          'ON CONFLICT(ip_hash, window_hour) DO UPDATE SET count = count + 1'
        )
        .bind(rateKey, windowHour)
        .run();
      return {
        allowed: true,
        remaining: Math.max(0, MAX_SCORE_SUBMISSIONS_PER_HOUR - (current + 1)),
        rateKey
      };
    } catch (err) {
      console.error(JSON.stringify({
        level: 'error',
        event: 'score_rate_limit_d1_error',
        error: String(err?.message || err)
      }));
    }
  }

  const memKey = `${rateKey}:${windowHour}`;
  const current = fallbackRateLimits.get(memKey) || 0;
  if (current >= MAX_SCORE_SUBMISSIONS_PER_HOUR) {
    return { allowed: false, remaining: 0, rateKey };
  }
  fallbackRateLimits.set(memKey, current + 1);
  if (fallbackRateLimits.size > 1024) {
    const oldestKey = fallbackRateLimits.keys().next().value;
    fallbackRateLimits.delete(oldestKey);
  }
  return {
    allowed: true,
    remaining: Math.max(0, MAX_SCORE_SUBMISSIONS_PER_HOUR - (current + 1)),
    rateKey
  };
}

export async function onRequestOptions(context) {
  const req = context?.request;
  const reqOrigin = req?.headers?.get('Origin') || 'https://nexoraplay.pages.dev';
  const allow = (req && isAllowedOrigin(req)) ? reqOrigin : 'https://nexoraplay.pages.dev';
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': allow,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin'
    }
  });
}

export async function onRequestPost(context) {
  const req = context.request;
  const db = context?.env?.DB || null;

  if (!isAllowedOrigin(req)) {
    return jsonResponse({ error: 'Origin not authorized for score submission.' }, 403);
  }

  let rawBody = '';
  try {
    rawBody = await req.text();
  } catch (_) {
    return jsonResponse({ error: 'Unable to read request body.' }, 400);
  }

  const bodyBytes = new TextEncoder().encode(rawBody).byteLength;
  if (bodyBytes > MAX_REQUEST_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload exceeds 8 KB maximum limit.' }, 413);
  }

  let parsed = null;
  try {
    parsed = JSON.parse(rawBody);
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

  if (parsed.durationMs !== undefined && parsed.durationMs !== null) {
    const dur = Number(parsed.durationMs);
    if (!Number.isFinite(dur) || dur < MIN_DURATION_MS_FOR_SCORE) {
      return jsonResponse({ error: `Implausible run duration (< ${MIN_DURATION_MS_FOR_SCORE} ms).` }, 400);
    }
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

  let metadataJson = '{}';
  if (parsed.metadata !== undefined && parsed.metadata !== null) {
    if (typeof parsed.metadata === 'object' && !Array.isArray(parsed.metadata)) {
      const serialized = JSON.stringify(parsed.metadata);
      if (serialized.length <= 512) {
        metadataJson = serialized;
      }
    }
  }

  const clientIp = req.headers.get('CF-Connecting-IP')
    || req.headers.get('X-Forwarded-For')?.split(',')[0]?.trim()
    || '127.0.0.1';
  const rate = await checkAndIncrementRateLimit(db, clientIp);
  if (!rate.allowed) {
    return jsonResponse(
      { error: 'Rate limit exceeded (max 20 score submissions per hour per IP).' },
      429,
      { 'Retry-After': '3600' }
    );
  }

  const createdAt = Date.now();
  let saved = 'local-fallback';

  if (db) {
    try {
      await db
        .prepare(
          'INSERT INTO scores (game_id, player_name, score, seed, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .bind(gameId, playerName, score, seed, metadataJson, createdAt)
        .run();
      saved = 'd1';
    } catch (err) {
      console.error(JSON.stringify({
        level: 'error',
        event: 'score_insert_d1_error',
        gameId,
        error: String(err?.message || err)
      }));
      saved = 'local-fallback';
    }
  }

  const reqOrigin = req.headers.get('Origin');
  const corsHeaders = reqOrigin && isAllowedOrigin(req)
    ? { 'Access-Control-Allow-Origin': reqOrigin, Vary: 'Origin' }
    : {};

  return jsonResponse({
    ok: true,
    saved,
    gameId,
    playerName,
    score,
    seed,
    createdAt,
    remainingThisHour: rate.remaining
  }, 200, corsHeaders);
}

/**
 * Helper for tests to reset isolate fallback rate-limit state cleanly.
 */
export function __resetFallbackForTests() {
  fallbackRateLimits.clear();
}
