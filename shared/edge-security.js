/**
 * Shared Cloudflare Pages Edge Security, Origin, Rate-Limit, Streaming, Cache, Turnstile & Crypto Utilities
 * Used across `/api/scores`, `/api/leaderboard`, `/api/run/start`, `/api/cart/*`, `/api/privacy/delete`, and `/c/*`.
 */

import catalogLimits from './catalog-limits.json' with { type: 'json' };
import { onlySeen } from './plain-line.js';

export const DEV_FALLBACK_RATE_SALT = 'nexora-dev-rate-limit-salt-local-only';
export const DEV_FALLBACK_RUN_SECRET = 'nexora-dev-run-hmac-secret-local-only';

export const fallbackRateLimits = new Map();
export const fallbackCartridges = new Map();
export const fallbackCartridgeReports = new Map();
export const fallbackRunTokens = new Map();
export const fallbackScores = [];
export const fallbackBestScores = new Map();
export const fallbackBestDailyScores = new Map();

export function resetAllEdgeFallbacksForTests() {
  fallbackRateLimits.clear();
  fallbackCartridges.clear();
  fallbackCartridgeReports.clear();
  fallbackRunTokens.clear();
  fallbackScores.length = 0;
  fallbackBestScores.clear();
  fallbackBestDailyScores.clear();
}

export class EdgeSecretMissingError extends Error {
  constructor(secretName) {
    super(`Missing required edge secret: ${secretName}`);
    this.name = 'EdgeSecretMissingError';
    this.code = 'MISSING_EDGE_SECRET';
    this.secretName = secretName;
  }
}

export function isLocalHostname(hostname) {
  const h = String(hostname || '').toLowerCase();
  return h === '127.0.0.1' || h === 'localhost' || h === '::1' || h === '[::1]';
}

/**
 * Determines whether a request runs in production / Cloudflare edge mode where
 * ephemeral hardcoded dev secrets MUST NOT be used.
 */
export function isProductionEdgeRequest(req, env = {}) {
  if (env?.ALLOW_EPHEMERAL_FALLBACK === 'true') return false;
  if (env?.CF_PAGES === '1' || env?.CF_PAGES === true) return true;
  if (req?.headers?.get('CF-Connecting-IP')) return true;
  if (req?.url) {
    try {
      const u = new URL(req.url);
      return !isLocalHostname(u.hostname);
    } catch (_) {
      return true;
    }
  }
  return false;
}

export function getRateLimitSalt(env = {}, req = null) {
  const configured = typeof env?.RATE_LIMIT_SALT === 'string' ? env.RATE_LIMIT_SALT.trim() : '';
  if (configured) return configured;
  if (isProductionEdgeRequest(req, env)) {
    throw new EdgeSecretMissingError('RATE_LIMIT_SALT');
  }
  return DEV_FALLBACK_RATE_SALT;
}

export function getRunHmacSecret(env = {}, req = null) {
  const configured = typeof env?.RUN_HMAC_SECRET === 'string' ? env.RUN_HMAC_SECRET.trim() : '';
  if (configured) return configured;
  if (isProductionEdgeRequest(req, env)) {
    throw new EdgeSecretMissingError('RUN_HMAC_SECRET');
  }
  return DEV_FALLBACK_RUN_SECRET;
}

/**
 * Fails closed with HTTP 503 `{ ok: false, fallback: true, error }` when required secrets
 * are missing on production / non-local / CF edge requests.
 */
export function enforceEdgeSecrets(req, env = {}, { runHmac = false, rateSalt = false } = {}) {
  try {
    if (runHmac) getRunHmacSecret(env, req);
    if (rateSalt) getRateLimitSalt(env, req);
    return null;
  } catch (err) {
    if (err instanceof EdgeSecretMissingError) {
      return jsonResponse(
        {
          ok: false,
          fallback: true,
          error: `Edge security secret ${err.secretName} is not configured.`
        },
        503
      );
    }
    throw err;
  }
}

/**
 * Strictly prefers `CF-Connecting-IP`. Never trusts spoofable `X-Forwarded-For` on
 * Cloudflare or non-local hosts.
 */
export function getClientIp(req, env = {}) {
  const cfIp = req?.headers?.get('CF-Connecting-IP')?.trim();
  if (cfIp) return cfIp;

  let isLocalHost = false;
  if (req?.url) {
    try {
      isLocalHost = isLocalHostname(new URL(req.url).hostname);
    } catch (_) {}
  }
  const isCfPages = env?.CF_PAGES === '1' || env?.CF_PAGES === true;

  if (!isCfPages && isLocalHost) {
    return req?.headers?.get('X-Forwarded-For')?.split(',')[0]?.trim() || '127.0.0.1';
  }
  return '0.0.0.0';
}

/**
 * Normalizes IPv4 cleanly and truncates IPv6 addresses to their /64 subnet prefix
 * (RFC 4291 full expansion) so SLAAC interface-ID rotation cannot bypass rate limits.
 */
export function normalizeIpForRateLimit(ip) {
  const raw = String(ip || '127.0.0.1').trim().split('%')[0];
  if (!raw) return '127.0.0.1';
  if (!raw.includes(':')) return raw;

  let working = raw;
  const lastColon = raw.lastIndexOf(':');
  const tail = raw.slice(lastColon + 1);
  if (tail.includes('.')) {
    const octets = tail.split('.').map(n => Number.parseInt(n, 10));
    if (octets.length === 4 && octets.every(p => Number.isInteger(p) && p >= 0 && p <= 255)) {
      const hi = ((octets[0] << 8) | octets[1]).toString(16);
      const lo = ((octets[2] << 8) | octets[3]).toString(16);
      working = `${raw.slice(0, lastColon)}:${hi}:${lo}`;
    }
  }

  const halves = working.split('::');
  if (halves.length > 2) return raw.toLowerCase();

  const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return raw.toLowerCase();

  const full = halves.length === 2
    ? [...left, ...Array(missing).fill('0'), ...right]
    : left;
  if (full.length !== 8) return raw.toLowerCase();

  const prefix64 = full
    .slice(0, 4)
    .map(h => h.padStart(4, '0').toLowerCase())
    .join(':');
  return `${prefix64}::/64`;
}

/**
 * Strict same-origin / authorized-origin validator for mutating edge endpoints.
 * Rejects missing `Origin` in production (`CF-Connecting-IP` present or non-local host),
 * allowing missing `Origin` only in explicit local dev / test harnesses without edge IP.
 */
export function isAllowedOrigin(req, env = {}) {
  if (!req) return false;
  const secFetchSite = (req.headers.get('Sec-Fetch-Site') || '').toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }

  let reqUrl;
  try {
    reqUrl = new URL(req.url);
  } catch (_) {
    return false;
  }

  const origin = req.headers.get('Origin');
  const hasEdgeIp = Boolean(req.headers.get('CF-Connecting-IP'));
  const isLocalReq = isLocalHostname(reqUrl.hostname);
  const allowDevNoOrigin = !hasEdgeIp && (
    isLocalReq ||
    env?.ALLOW_MISSING_ORIGIN === 'true' ||
    env?.ALLOW_EPHEMERAL_FALLBACK === 'true'
  );

  if (!origin) {
    return allowDevNoOrigin;
  }

  try {
    const u = new URL(origin);
    if (Array.isArray(catalogLimits.allowedOrigins) && catalogLimits.allowedOrigins.includes(u.origin)) {
      return true;
    }
    if (/^https:\/\/[a-z0-9-]+\.nexoraplay\.pages\.dev$/i.test(u.origin)) {
      return true;
    }
    if (isLocalHostname(u.hostname)) {
      return isLocalReq || env?.ALLOW_LOCAL_ORIGINS === 'true' || env?.ALLOW_EPHEMERAL_FALLBACK === 'true';
    }
    if (typeof env?.ALLOWED_ORIGIN === 'string' && env.ALLOWED_ORIGIN.trim() === u.origin) {
      return true;
    }
    return u.origin === reqUrl.origin;
  } catch (_) {
    return false;
  }
}

export function corsHeadersForOrigin(req, env = {}) {
  const reqOrigin = req?.headers?.get('Origin');
  if (reqOrigin && isAllowedOrigin(req, env)) {
    return { 'Access-Control-Allow-Origin': reqOrigin, Vary: 'Origin' };
  }
  return {};
}

export function optionsPreflightResponse(req, env = {}, methods = 'POST, OPTIONS') {
  const reqOrigin = req?.headers?.get('Origin') || 'https://nexoraplay.pages.dev';
  const allowedOrigin = (req && isAllowedOrigin(req, env)) ? reqOrigin : 'https://nexoraplay.pages.dev';
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': methods,
      'Access-Control-Allow-Headers': 'Content-Type, CF-Turnstile-Response, X-Turnstile-Token',
      Vary: 'Origin'
    }
  });
}

export function extractRouteIdParam(context, prefixRegex) {
  const param = context?.params?.id;
  if (Array.isArray(param)) {
    return param.length === 1 ? String(param[0] || '').trim() : '';
  }
  if (typeof param === 'string') return param.trim();
  try {
    const url = new URL(context.request.url);
    const segs = url.pathname.replace(prefixRegex, '').split('/').filter(Boolean);
    return segs.length === 1 ? segs[0] : '';
  } catch (_) {
    return '';
  }
}

export function jsonResponse(body, status = 200, extraHeaders = {}) {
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

export function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlToBytes(b64url) {
  const normalized = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

export async function sha256Base64Url(text, length = 24) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return bytesToBase64Url(new Uint8Array(digest)).slice(0, length);
}

async function importHmacKey(secret, usage) {
  const keyBytes = new TextEncoder().encode(String(secret));
  return crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage]
  );
}

export async function hmacSha256Base64Url(secret, message) {
  const key = await importHmacKey(secret, 'sign');
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return bytesToBase64Url(new Uint8Array(sig));
}

export async function verifyHmacSha256Base64Url(secret, message, sigB64Url) {
  if (!sigB64Url || typeof sigB64Url !== 'string' || !/^[A-Za-z0-9_-]{40,64}$/.test(sigB64Url)) {
    return false;
  }
  try {
    const key = await importHmacKey(secret, 'verify');
    const sigBytes = base64UrlToBytes(sigB64Url);
    return await crypto.subtle.verify('HMAC', key, sigBytes, new TextEncoder().encode(message));
  } catch (_) {
    return false;
  }
}

export function stripControlAndMarkup(raw) {
  return onlySeen(raw)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\x00-\x1F\x7F-\x9F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const CONFUSABLE_MAP = {
  // Cyrillic & Greek homoglyphs
  '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p', '\u0441': 'c',
  '\u0445': 'x', '\u0443': 'y', '\u0456': 'i', '\u0455': 's', '\u043a': 'k',
  '\u043c': 'm', '\u0442': 't', '\u057d': 's', '\u0578': 'n', '\u0570': 'h',
  '\u0575': 'y', '\u057e': 'v', '\u0585': 'o', '\u0561': 'a', '\u0574': 'm',
  '\u03b1': 'a', '\u03b5': 'e', '\u03bf': 'o', '\u03c1': 'p', '\u03b9': 'i',
  '\u03ba': 'k', '\u03bd': 'v', '\u03c7': 'x',
  // Leetspeak substitutions
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b',
  '@': 'a', '$': 's', '!': 'i', '+': 't'
};

export const BLOCKED_NAME_RE = /\b(?:fuck(?:er|ing|ed|s)?|fvck(?:er|ing)?|phuck(?:er|ing)?|fack(?:er|ing|ed|s)?|fuk(?:er|ing|s)?|fck|fuq|shit(?:ty|ting|s)?|shyt|bitch(?:es|ing|y)?|cunt(?:s)?|nigg(?:er|ers|a|as|uh)|faggot(?:s)?|fag(?:s|got)?|kike(?:s)?|chink(?:s)?|spic(?:s)?|tranny|whore(?:s)?|slut(?:s|ty)?|slvt|rape(?:d|r|s|ist)?|nazi(?:s)?|hitler|porn(?:hub|o)?|xxx|cock(?:sucker|head|s)?|dick(?:head|s)?|pussy|penis|asshole(?:s)?|retard(?:ed|s)?|motherfucker(?:s)?|puta(?:s)?|mierda|pendejo|maricon|scheisse|arschloch|salope|connard|kurwa|blyat|suka)\b/i;

const SEVERE_SUBSTRING_RE = /(?:fuck|fvck|phuck|nigger|nigga|faggot|bitch|whore|hitler|motherfucker|asshole|pornhub)/i;

function collapseSpacedSingles(str) {
  return str.replace(/(?:^| )([a-z](?: [a-z]){2,})(?= |$)/g, (_, seq) => ` ${seq.replace(/ /g, '')}`);
}

export function normalizeProfanityText(raw, { leetOneAsL = false } = {}) {
  const base = String(raw || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  let mapped = '';
  for (let i = 0; i < base.length; i++) {
    const ch = base[i];
    if (leetOneAsL && ch === '1') {
      mapped += 'l';
    } else {
      mapped += CONFUSABLE_MAP[ch] || ch;
    }
  }
  return mapped;
}

/**
 * Detects obfuscated profanity across underscores, dots, dashes, spaces, repeated
 * characters, unicode confusables, and leetspeak while avoiding Scunthorpe false positives.
 */
export function containsBlockedName(raw) {
  const cleaned = stripControlAndMarkup(raw).replace(/[\u200C\u200D]/g, '');
  if (!cleaned) return false;
  if (BLOCKED_NAME_RE.test(cleaned)) return true;

  for (const leetOneAsL of [false, true]) {
    const norm = normalizeProfanityText(cleaned, { leetOneAsL });

    // Variant 1: Treat separators as spaces & collapse spaced single-letter runs (`f.u.c.k`, `f u c k`, `x_fuck_x`)
    const spaced = collapseSpacedSingles(
      norm.replace(/[._\-*+~'|/\\]+/g, ' ').replace(/\s+/g, ' ').trim()
    ).trim();
    if (BLOCKED_NAME_RE.test(spaced) || SEVERE_SUBSTRING_RE.test(spaced)) return true;

    // Variant 2: Strip intra-word punctuation while preserving space boundaries (`f_u_c_k`, `f.u.c.k`, `s*h*1*t`)
    const intraJoined = collapseSpacedSingles(
      norm.replace(/[._\-*+~'|/\\]+/g, '').replace(/\s+/g, ' ').trim()
    ).trim();
    if (BLOCKED_NAME_RE.test(intraJoined) || SEVERE_SUBSTRING_RE.test(intraJoined)) return true;

    // Variant 3: Collapse stretched letters (`fuuuuck` -> `fuck`, `shiiit` -> `shit`)
    const squashed = intraJoined.replace(/([a-z])\1+/g, '$1');
    if (BLOCKED_NAME_RE.test(squashed) || SEVERE_SUBSTRING_RE.test(squashed)) return true;
  }

  return false;
}

/**
 * Reads an HTTP request body strictly within `maxBytes` to prevent Worker isolate OOM DoS.
 * Rejects oversized `Content-Length` before touching the stream, and aborts streaming reads
 * the moment cumulative bytes exceed `maxBytes`.
 */
export async function readBodyWithLimit(req, maxBytes) {
  const declaredRaw = req?.headers?.get('Content-Length');
  if (declaredRaw !== null && declaredRaw !== '') {
    const declaredLen = Number(declaredRaw);
    if (!Number.isFinite(declaredLen) || declaredLen < 0) {
      return { ok: false, status: 400, error: 'Invalid Content-Length header.' };
    }
    if (declaredLen > maxBytes) {
      return { ok: false, status: 413, error: `Request payload exceeds ${Math.round(maxBytes / 1024)} KB maximum limit.` };
    }
  }

  if (!req?.body || typeof req.body.getReader !== 'function') {
    return { ok: false, status: 400, error: 'Empty request body.' };
  }

  const reader = req.body.getReader();
  const chunks = [];
  let totalRead = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        totalRead += value.byteLength;
        if (totalRead > maxBytes) {
          await reader.cancel().catch(() => {});
          return { ok: false, status: 413, error: `Request payload exceeds ${Math.round(maxBytes / 1024)} KB maximum limit.` };
        }
        chunks.push(value);
      }
    }
  } catch (_) {
    await reader.cancel().catch(() => {});
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }

  if (totalRead === 0) {
    return { ok: false, status: 400, error: 'Empty request body.' };
  }

  const merged = new Uint8Array(totalRead);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return {
    ok: true,
    text: new TextDecoder().decode(merged),
    byteLength: totalRead
  };
}

export async function hashClientIp(ip, env = {}, { scope = 'ip', windowHour = null, includeHour = true, req = null } = {}) {
  const salt = getRateLimitSalt(env, req);
  const normalized = normalizeIpForRateLimit(ip);
  const material = includeHour
    ? `${salt}:${scope}:${normalized}:${windowHour}`
    : `${salt}:${scope}:${normalized}`;
  return sha256Base64Url(material, 24);
}

/**
 * Single-query atomic D1 rate limiter (`INSERT ... ON CONFLICT DO UPDATE ... WHERE count < ? RETURNING count`).
 * Eliminates check-then-increment race conditions in 1 SQL round-trip.
 */
export async function checkAndIncrementRateLimit(db, ip, env = {}, { scope = 'score', maxPerHour = 20, req = null } = {}) {
  const windowHour = Math.floor(Date.now() / 3600000);
  const ipHash = await hashClientIp(ip, env, { scope, windowHour, includeHour: true, req });
  const rateKey = `${scope}:${ipHash}`;

  if (db) {
    try {
      if (Math.random() < 0.05) {
        db.prepare('DELETE FROM cart_rate_limits WHERE window_hour < ?')
          .bind(windowHour - 24)
          .run()
          .catch(() => {});
      }

      const row = await db
        .prepare(
          'INSERT INTO cart_rate_limits (ip_hash, window_hour, count) VALUES (?, ?, 1) ' +
          'ON CONFLICT(ip_hash, window_hour) DO UPDATE SET count = count + 1 ' +
          'WHERE cart_rate_limits.count < ? RETURNING count'
        )
        .bind(rateKey, windowHour, maxPerHour)
        .first();

      if (!row || row.count === undefined || row.count === null) {
        return { allowed: false, remaining: 0, rateKey };
      }

      const currentCount = Number(row.count);
      return {
        allowed: true,
        remaining: Math.max(0, maxPerHour - currentCount),
        rateKey
      };
    } catch (err) {
      if (env?.ALLOW_EPHEMERAL_FALLBACK !== 'true') {
        throw err;
      }
    }
  }

  const memKey = `${rateKey}:${windowHour}`;
  const current = fallbackRateLimits.get(memKey) || 0;
  if (current >= maxPerHour) {
    return { allowed: false, remaining: 0, rateKey };
  }
  const nextCount = current + 1;
  fallbackRateLimits.set(memKey, nextCount);
  if (fallbackRateLimits.size > 1024) {
    const oldestKey = fallbackRateLimits.keys().next().value;
    fallbackRateLimits.delete(oldestKey);
  }
  return {
    allowed: true,
    remaining: Math.max(0, maxPerHour - nextCount),
    rateKey
  };
}

/**
 * Returns Cloudflare `caches.default` (or test-injected `env.EDGE_CACHE`) when available.
 */
export function getEdgeCache(env = {}) {
  if (env?.EDGE_CACHE && typeof env.EDGE_CACHE.match === 'function') {
    return env.EDGE_CACHE;
  }
  if (typeof caches !== 'undefined' && caches?.default && typeof caches.default.match === 'function') {
    return caches.default;
  }
  return null;
}

export async function matchEdgeCache(env, cacheKeyUrl) {
  const cache = getEdgeCache(env);
  if (!cache) return null;
  try {
    return (await cache.match(new Request(cacheKeyUrl, { method: 'GET' }))) || null;
  } catch (_) {
    return null;
  }
}

export async function putEdgeCache(context, cacheKeyUrl, response) {
  const cache = getEdgeCache(context?.env);
  if (!cache || !response || response.status !== 200) return;
  try {
    await cache.put(new Request(cacheKeyUrl, { method: 'GET' }), response.clone());
  } catch (_) {}
}

export async function purgeEdgeCacheUrls(env, urls = []) {
  const cache = getEdgeCache(env);
  if (!cache || !Array.isArray(urls) || urls.length === 0) return;
  await Promise.all(
    urls.map((u) => cache.delete(new Request(u, { method: 'GET' })).catch(() => false))
  );
}

export function getLeaderboardCacheUrl(origin, gameId, scope = 'all', limitBucket = 10, utcDate = '') {
  const normalizedScope = scope === 'daily' ? 'daily' : 'all';
  const bucket = Number(limitBucket) > 10 ? 25 : 10;
  const base = `${origin}/api/leaderboard?gameId=${encodeURIComponent(gameId)}&scope=${normalizedScope}&limit=${bucket}`;
  if (normalizedScope === 'daily') {
    const datePart = utcDate || new Date().toISOString().slice(0, 10);
    return `${base}&date=${encodeURIComponent(datePart)}`;
  }
  return base;
}

export async function purgeLeaderboardCaches(env, origin, gameId, { includeAll = true, top10All = true, dailySeed = '', top10Daily = true } = {}) {
  const urls = [];
  if (includeAll) {
    if (top10All) urls.push(getLeaderboardCacheUrl(origin, gameId, 'all', 10));
    urls.push(getLeaderboardCacheUrl(origin, gameId, 'all', 25));
  }
  if (dailySeed) {
    if (top10Daily) urls.push(getLeaderboardCacheUrl(origin, gameId, 'daily', 10, dailySeed));
    urls.push(getLeaderboardCacheUrl(origin, gameId, 'daily', 25, dailySeed));
  }
  if (urls.length > 0) {
    await purgeEdgeCacheUrls(env, urls);
  }
}

export function getCartridgeCacheUrls(origin, cartridgeId) {
  const encoded = encodeURIComponent(cartridgeId);
  return {
    apiUrl: `${origin}/api/cart/${encoded}`,
    pageUrl: `${origin}/c/${encoded}`
  };
}

/**
 * Verifies Cloudflare Turnstile challenges whenever `env.TURNSTILE_SECRET_KEY` is bound.
 * Cleanly skips when unset so unit tests and unconfigured local previews continue working.
 */
export async function verifyTurnstileChallenge(req, env = {}, parsedBody = null, clientIp = '') {
  const secret = typeof env?.TURNSTILE_SECRET_KEY === 'string' ? env.TURNSTILE_SECRET_KEY.trim() : '';
  if (!secret) {
    return { ok: true, skipped: true };
  }

  const token = String(
    parsedBody?.turnstileToken ??
    parsedBody?.['cf-turnstile-response'] ??
    req?.headers?.get('CF-Turnstile-Response') ??
    req?.headers?.get('X-Turnstile-Token') ??
    ''
  ).trim();

  if (!token || token.length < 10 || token.length > 2048) {
    return {
      ok: false,
      status: 403,
      error: 'Turnstile verification token is required.',
      turnstileRequired: true
    };
  }

  const fetchFn = typeof env?.TURNSTILE_FETCH === 'function'
    ? env.TURNSTILE_FETCH
    : (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn) {
    return {
      ok: false,
      status: 503,
      error: 'Turnstile verification runtime unavailable.'
    };
  }

  const verifyUrl = typeof env?.TURNSTILE_VERIFY_URL === 'string' && env.TURNSTILE_VERIFY_URL.trim()
    ? env.TURNSTILE_VERIFY_URL.trim()
    : 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

  try {
    const res = await fetchFn(verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret,
        response: token,
        remoteip: clientIp || undefined
      })
    });
    if (!res || !res.ok) {
      return {
        ok: false,
        status: 503,
        error: 'Turnstile verification service error.'
      };
    }
    const outcome = await res.json();
    if (!outcome || outcome.success !== true) {
      return {
        ok: false,
        status: 403,
        error: 'Turnstile human verification failed.'
      };
    }
    return { ok: true, skipped: false };
  } catch (_) {
    return {
      ok: false,
      status: 503,
      error: 'Unable to reach Turnstile verification service.'
    };
  }
}
