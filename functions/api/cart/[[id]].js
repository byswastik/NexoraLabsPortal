/**
 * Cloudflare Pages Function: `/api/cart/[[id]]`
 *
 * Zero-Ops Tier 2 Content-Addressed AI Cartridge Persistence:
 *  - POST /api/cart       : Validates payload <= 64 KB, performs static HTML safety checks,
 *                           enforces 5 uploads/hour/IP rate limit, computes deterministic
 *                           SHA-256 ID, stores immutably in D1 (or graceful local fallback if DB unbound).
 *  - GET  /api/cart/:id   : Fetches cartridge by SHA-256 ID with immutable 1-year edge cache
 *                           (`Cache-Control: public, max-age=31536000, immutable`).
 */

export const MAX_EDGE_PAYLOAD_BYTES = 64 * 1024;
export const MAX_UPLOADS_PER_HOUR = 5;
const MAX_FALLBACK_ENTRIES = 64;

const fallbackCartridges = new Map();
const fallbackRateLimits = new Map();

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
  if (/<meta\b(?=[^>]*\bhttp-equiv\s*=\s*["']?\s*refresh\s*["']?)[^>]*>/i.test(trimmed)) {
    return { valid: false, error: 'Disallowed <meta http-equiv="refresh"> tag detected.' };
  }
  return { valid: true, byteSize, html: rawHtml };
}

async function checkAndIncrementRateLimit(db, ip) {
  const windowHour = Math.floor(Date.now() / 3600000);
  const ipHash = await sha256Base64Url(`nx-ip:${ip || 'local'}:${windowHour}`, 24);

  if (db) {
    try {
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

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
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
  if (typeof row.payload === 'string') {
    html = row.payload;
  } else if (row.payload instanceof ArrayBuffer) {
    html = new TextDecoder().decode(new Uint8Array(row.payload));
  } else if (ArrayBuffer.isView(row.payload)) {
    html = new TextDecoder().decode(row.payload);
  } else if (Array.isArray(row.payload)) {
    html = new TextDecoder().decode(new Uint8Array(row.payload));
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

  // Enforce hard 64 KB request ceiling before JSON parse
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

  const id = await sha256Base64Url(check.html, 12);
  const titleMatch = check.html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = sanitizeMetaText(parsed?.title || titleMatch?.[1], 'Untitled AI Cartridge', 80);
  const author = sanitizeMetaText(parsed?.author, 'Anonymous Creator', 60);
  const createdAt = Date.now();
  const payloadBytes = new TextEncoder().encode(check.html);

  let storage = 'ephemeral-fallback';
  if (db) {
    try {
      await db
        .prepare(
          'INSERT OR IGNORE INTO cartridges (id, title, author, payload, byte_size, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .bind(id, title, author, payloadBytes, check.byteSize, createdAt)
        .run();
      storage = 'd1';
    } catch (_) {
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
