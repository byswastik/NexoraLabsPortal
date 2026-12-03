/**
 * Cloudflare Pages Function: `/api/cart/[[id]]`
 *
 * Zero-Ops Tier 2 Content-Addressed AI Cartridge Persistence:
 *  - POST /api/cart       : Validates Origin + payload <= 64 KB + static HTML safety checks BEFORE
 *                           any D1 rate-limit write, enforces 5 uploads/hour/IP + 25k total row cap,
 *                           deflate-raw compresses HTML (`NXZ1` prefix), computes SHA-256 ID, and stores
 *                           immutably in D1 (returns HTTP 503 `{ fallback: true }` when `env.DB` is unbound
 *                           unless `ALLOW_EPHEMERAL_FALLBACK === 'true'` for local tests).
 *  - GET  /api/cart/:id   : Fetches & inflates cartridge by SHA-256 ID with immutable 1-year edge cache.
 */

export const MAX_EDGE_PAYLOAD_BYTES = 64 * 1024;
export const MAX_UPLOADS_PER_HOUR = 5;
export const MAX_TOTAL_CARTRIDGES = 25000;
const MAX_FALLBACK_ENTRIES = 64;
const MAGIC_NXZ1 = [0x4e, 0x58, 0x5a, 0x31]; // 'NXZ1'

const fallbackCartridges = new Map();
const fallbackRateLimits = new Map();

function isAllowedPostOrigin(req) {
  const origin = req.headers.get('Origin');
  if (!origin) return true; // Non-CORS / test Request without Origin header
  try {
    const u = new URL(origin);
    if (u.origin === 'https://nexoraplay.pages.dev') return true;
    if (/^https:\/\/[a-z0-9-]+\.nexoraplay\.pages\.dev$/i.test(u.origin)) return true;
    if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') return true;
    const reqOrigin = new URL(req.url).origin;
    return u.origin === reqOrigin;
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

async function sha256Base64Url(text, length = 12) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return bytesToBase64Url(new Uint8Array(digest)).slice(0, length);
}

function sanitizeMetaText(raw, fallback, maxLen = 80) {
  if (!raw || typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/<[^>]*>/g, '')
    .replace(/[\x00-\x1F\x7F-\x9F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

async function compressPayloadBytes(rawUtf8Bytes) {
  if (typeof CompressionStream !== 'function') return rawUtf8Bytes;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(rawUtf8Bytes);
    writer.close();
    const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
    if (compressed.byteLength + 4 < rawUtf8Bytes.byteLength) {
      const out = new Uint8Array(4 + compressed.byteLength);
      out.set(MAGIC_NXZ1, 0);
      out.set(compressed, 4);
      return out;
    }
  } catch (_) {}
  return rawUtf8Bytes;
}

async function decompressPayloadBytes(rawBytes) {
  if (
    rawBytes.byteLength > 4 &&
    rawBytes[0] === MAGIC_NXZ1[0] &&
    rawBytes[1] === MAGIC_NXZ1[1] &&
    rawBytes[2] === MAGIC_NXZ1[2] &&
    rawBytes[3] === MAGIC_NXZ1[3]
  ) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('DecompressionStream unavailable');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(rawBytes.subarray(4));
    writer.close();
    const inflated = new Uint8Array(await new Response(ds.readable).arrayBuffer());
    return new TextDecoder().decode(inflated);
  }
  return new TextDecoder().decode(rawBytes);
}

/**
 * Performs static HTML safety checks prior to edge persistence.
 */
export function validateEdgeCartridgeHtml(rawHtml) {
  if (typeof rawHtml !== 'string') {
    return { valid: false, error: 'HTML payload must be a string.' };
  }
  const trimmed = rawHtml.trim();
  if (!trimmed) {
    return { valid: false, error: 'Cartridge HTML cannot be empty.' };
  }
  const byteSize = new TextEncoder().encode(rawHtml).byteLength;
  if (byteSize > MAX_EDGE_PAYLOAD_BYTES) {
    return { valid: false, error: `Cartridge exceeds maximum 64 KB edge limit (${byteSize} bytes).` };
  }
  if (!/<(?:!doctype\s+html|html|head|body|canvas|script|div|svg)\b/i.test(trimmed)) {
    return { valid: false, error: 'Payload does not appear to be a valid HTML5 game cartridge.' };
  }
  if (/<\s*base\b/i.test(trimmed)) {
    return { valid: false, error: 'Disallowed <base> tag detected.' };
  }
  if (/<meta\b[^>]*\bhttp-equiv\s*=\s*["']?\s*refresh\s*["']?/i.test(trimmed)) {
    return { valid: false, error: 'Disallowed <meta http-equiv="refresh"> tag detected.' };
  }
  return { valid: true, byteSize, html: rawHtml };
}

async function checkAndIncrementRateLimit(db, ip) {
  const windowHour = Math.floor(Date.now() / 3600000);
  const ipHash = await sha256Base64Url(`nx-ip:${ip || 'local'}:${windowHour}`, 24);

  if (db) {
    try {
      // Opportunistically prune stale windows > 24h old to keep table bounded on D1 Free Tier
      if (Math.random() < 0.05) {
        db.prepare('DELETE FROM cart_rate_limits WHERE window_hour < ?').bind(windowHour - 24).run().catch(() => {});
      }

      const existing = await db
        .prepare('SELECT count FROM cart_rate_limits WHERE ip_hash = ? AND window_hour = ?')
        .bind(ipHash, windowHour)
        .first();
      const current = Number(existing?.count || 0);
      if (current >= MAX_UPLOADS_PER_HOUR) {
        return { allowed: false, remaining: 0 };
      }
      await db
        .prepare(
          'INSERT INTO cart_rate_limits (ip_hash, window_hour, count) VALUES (?, ?, 1) ' +
          'ON CONFLICT(ip_hash, window_hour) DO UPDATE SET count = count + 1'
        )
        .bind(ipHash, windowHour)
        .run();
      return { allowed: true, remaining: Math.max(0, MAX_UPLOADS_PER_HOUR - (current + 1)) };
    } catch (_) {
      // Fall through to in-memory isolate rate limiter if migration has not run yet
    }
  }

  const key = `${ipHash}:${windowHour}`;
  const current = fallbackRateLimits.get(key) || 0;
  if (current >= MAX_UPLOADS_PER_HOUR) {
    return { allowed: false, remaining: 0 };
  }
  fallbackRateLimits.set(key, current + 1);
  if (fallbackRateLimits.size > 512) {
    const firstKey = fallbackRateLimits.keys().next().value;
    fallbackRateLimits.delete(firstKey);
  }
  return { allowed: true, remaining: Math.max(0, MAX_UPLOADS_PER_HOUR - (current + 1)) };
}

function getIdParam(context) {
  const param = context?.params?.id;
  if (Array.isArray(param)) return String(param[0] || '').trim();
  if (typeof param === 'string') return param.trim();
  try {
    const url = new URL(context.request.url);
    const segs = url.pathname.replace(/^\/api\/cart\/?/, '').split('/').filter(Boolean);
    return segs[0] || '';
  } catch (_) {
    return '';
  }
}

export async function onRequestOptions(context) {
  const req = context?.request;
  const reqOrigin = req?.headers?.get('Origin') || 'https://nexoraplay.pages.dev';
  const allowedOrigin = (req && isAllowedPostOrigin(req)) ? reqOrigin : 'https://nexoraplay.pages.dev';
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin'
    }
  });
}

export async function onRequestGet(context) {
  const id = getIdParam(context);
  if (!/^[a-zA-Z0-9_-]{6,32}$/.test(id)) {
    return jsonResponse({ error: 'Invalid cartridge ID.' }, 400);
  }

  const db = context?.env?.DB || null;
  let row = null;

  if (db) {
    try {
      row = await db
        .prepare('SELECT id, title, author, payload, byte_size, created_at FROM cartridges WHERE id = ?')
        .bind(id)
        .first();
    } catch (_) {
      row = null;
    }
  }

  if (!row && fallbackCartridges.has(id)) {
    row = fallbackCartridges.get(id);
  }

  if (!row) {
    return jsonResponse({ error: 'Cartridge not found.' }, 404, {
      'Cache-Control': 'no-store'
    });
  }

  let html = '';
  try {
    if (typeof row.payload === 'string') {
      html = row.payload;
    } else if (row.payload instanceof ArrayBuffer) {
      html = await decompressPayloadBytes(new Uint8Array(row.payload));
    } else if (ArrayBuffer.isView(row.payload)) {
      html = await decompressPayloadBytes(new Uint8Array(row.payload.buffer, row.payload.byteOffset, row.payload.byteLength));
    } else if (Array.isArray(row.payload)) {
      html = await decompressPayloadBytes(new Uint8Array(row.payload));
    }
  } catch (_) {
    return jsonResponse({ error: 'Corrupted cartridge payload.' }, 500, { 'Cache-Control': 'no-store' });
  }

  return jsonResponse(
    {
      id: row.id,
      title: row.title,
      author: row.author,
      html,
      byteSize: Number(row.byte_size) || html.length,
      createdAt: Number(row.created_at) || Date.now()
    },
    200,
    {
      'Cache-Control': 'public, max-age=31536000, immutable'
    }
  );
}

export async function onRequestPost(context) {
  const req = context.request;
  const db = context?.env?.DB || null;

  if (!isAllowedPostOrigin(req)) {
    return jsonResponse({ error: 'Cross-origin cartridge uploads are not permitted.' }, 403);
  }

  const allowFallback = context?.env?.ALLOW_EPHEMERAL_FALLBACK === 'true';
  if (!db && !allowFallback) {
    return jsonResponse(
      {
        ok: false,
        fallback: true,
        error: 'Cloud edge short-link database is not configured yet; export a portable .nxcart file or Tier-1 URL instead.'
      },
      503,
      { 'Cache-Control': 'no-store' }
    );
  }

  // Enforce hard 64 KB request ceiling & static HTML check BEFORE consuming D1 rate-limit writes
  const rawBody = await req.text();
  const bodyBytes = new TextEncoder().encode(rawBody).byteLength;
  if (bodyBytes > MAX_EDGE_PAYLOAD_BYTES + 2048) {
    return jsonResponse({ error: 'Request payload exceeds 64 KB maximum limit.' }, 413);
  }

  let parsed = null;
  const contentType = (req.headers.get('Content-Type') || '').toLowerCase();
  if (contentType.includes('application/json') || rawBody.trim().startsWith('{')) {
    try {
      parsed = JSON.parse(rawBody);
    } catch (_) {
      return jsonResponse({ error: 'Malformed JSON body.' }, 400);
    }
  } else {
    parsed = { html: rawBody };
  }

  const check = validateEdgeCartridgeHtml(parsed?.html);
  if (!check.valid) {
    return jsonResponse({ error: check.error }, 400);
  }

  // Enforce 5 uploads/hr/IP rate limit
  const clientIp = req.headers.get('CF-Connecting-IP')
    || req.headers.get('X-Forwarded-For')?.split(',')[0]?.trim()
    || '127.0.0.1';
  const rate = await checkAndIncrementRateLimit(db, clientIp);
  if (!rate.allowed) {
    return jsonResponse(
      { error: 'Rate limit exceeded (max 5 shared cartridges per hour per IP).' },
      429,
      { 'Retry-After': '3600' }
    );
  }

  const id = await sha256Base64Url(check.html, 12);
  const titleMatch = check.html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = sanitizeMetaText(parsed?.title || titleMatch?.[1], 'Untitled AI Cartridge', 80);
  const author = sanitizeMetaText(parsed?.author, 'Anonymous Creator', 60);
  const createdAt = Date.now();
  const utf8Bytes = new TextEncoder().encode(check.html);
  const payloadBytes = await compressPayloadBytes(utf8Bytes);

  let storage = 'ephemeral-fallback';
  if (db) {
    try {
      // Protect $0.00 D1 free-tier quota from unbounded growth
      try {
        const countRow = await db.prepare('SELECT COUNT(*) AS cnt FROM cartridges').first();
        if (Number(countRow?.cnt || 0) >= MAX_TOTAL_CARTRIDGES) {
          return jsonResponse(
            { ok: false, fallback: true, error: 'Edge cartridge capacity reached; export as .nxcart file.' },
            507,
            { 'Cache-Control': 'no-store' }
          );
        }
      } catch (_) {}

      await db
        .prepare(
          'INSERT OR IGNORE INTO cartridges (id, title, author, payload, byte_size, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .bind(id, title, author, payloadBytes, check.byteSize, createdAt)
        .run();
      storage = 'd1';
    } catch (_) {
      if (!allowFallback) {
        return jsonResponse(
          { ok: false, fallback: true, error: 'Unable to persist cartridge to edge storage; export as .nxcart file.' },
          503,
          { 'Cache-Control': 'no-store' }
        );
      }
      storage = 'ephemeral-fallback';
    }
  }

  if (storage !== 'd1') {
    if (fallbackCartridges.size >= MAX_FALLBACK_ENTRIES) {
      const oldestKey = fallbackCartridges.keys().next().value;
      fallbackCartridges.delete(oldestKey);
    }
    fallbackCartridges.set(id, {
      id,
      title,
      author,
      payload: payloadBytes,
      byte_size: check.byteSize,
      created_at: createdAt
    });
  }

  return jsonResponse(
    {
      ok: true,
      id,
      title,
      author,
      byteSize: check.byteSize,
      storedBytes: payloadBytes.byteLength,
      url: `/c/${id}`,
      storage,
      remainingUploadsThisHour: rate.remaining
    },
    201,
    { 'Cache-Control': 'no-store' }
  );
}

/**
 * Helper for tests to reset isolate fallback state cleanly.
 */
export function __resetFallbackForTests() {
  fallbackCartridges.clear();
  fallbackRateLimits.clear();
}
