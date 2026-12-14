/**
 * Cloudflare Pages Function: `/api/cart/[[id]]`
 *
 * Zero-Ops Tier 2 Content-Addressed AI Cartridge Persistence:
 *  - POST /api/cart       : Fail-closed 503 on unbound D1 / missing `RATE_LIMIT_SALT`, strict Origin
 *                           check, streaming 66 KB body guard, optional Turnstile verification, strict
 *                           HTML security validation + tag stripping (`<iframe`, `<object`, `<embed`,
 *                           external `<img src="http...">`), 16-char SHA-256 deduplication BEFORE
 *                           rate-limit writes, O(1) `meta_counters` check, atomic D1 rate limit
 *                           (5/hr/IP), and deflate-raw compression (`NXZ1`).
 *  - GET  /api/cart/:id   : Fetches & inflates `status = 'active'` cartridge using `caches.default`
 *                           (300s TTL, zero `stale-while-revalidate`, immediately purged on quarantine).
 */

import { normalizeCdnLibraries } from '../../../shared/cdn-libraries.js';
import catalogLimits from '../../../shared/catalog-limits.json' with { type: 'json' };
import {
  checkAndIncrementRateLimit,
  corsHeadersForOrigin,
  enforceEdgeSecrets,
  extractRouteIdParam,
  fallbackCartridges,
  getCartridgeCacheUrls,
  getClientIp,
  isAllowedOrigin,
  jsonResponse,
  matchEdgeCache,
  optionsPreflightResponse,
  putEdgeCache,
  readBodyWithLimit,
  resetAllEdgeFallbacksForTests,
  sha256Base64Url,
  stripControlAndMarkup,
  verifyTurnstileChallenge
} from '../../../shared/edge-security.js';

export const MAX_EDGE_PAYLOAD_BYTES = 64 * 1024;
export const MAX_EDGE_REQUEST_BYTES = MAX_EDGE_PAYLOAD_BYTES + 2048;
export const MAX_UPLOADS_PER_HOUR = 5;
export const MAX_TOTAL_CARTRIDGES = 25000;
export const CARTRIDGE_ID_LENGTH = 16;
const CARTRIDGE_TTL_SECONDS = Number(catalogLimits.cartridgeCacheTtlSeconds) || 300;
export const CARTRIDGE_CACHE_CONTROL = `public, max-age=${CARTRIDGE_TTL_SECONDS}, s-maxage=${CARTRIDGE_TTL_SECONDS}`;

const MAX_FALLBACK_ENTRIES = 64;
const MAGIC_NXZ1 = [0x4e, 0x58, 0x5a, 0x31]; // 'NXZ1'
const VALID_ID_RE = /^[a-zA-Z0-9_-]{6,32}$/;

function sanitizeMetaText(raw, fallback, maxLen = 80) {
  if (!raw || typeof raw !== 'string') return fallback;
  const cleaned = stripControlAndMarkup(raw);
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

export async function compressPayloadBytes(rawUtf8Bytes) {
  if (typeof CompressionStream !== 'function') return rawUtf8Bytes;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    const [compressedBuf] = await Promise.all([
      new Response(cs.readable).arrayBuffer(),
      writer.write(rawUtf8Bytes),
      writer.close()
    ]);
    const compressed = new Uint8Array(compressedBuf);
    // Raw bytes that happen to start with the magic must be stored compressed, or a read would
    // mistake them for a compressed payload.
    const startsWithMagic = rawUtf8Bytes.byteLength >= 4 && MAGIC_NXZ1.every((b, i) => rawUtf8Bytes[i] === b);
    if (startsWithMagic || compressed.byteLength + 4 < rawUtf8Bytes.byteLength) {
      const out = new Uint8Array(4 + compressed.byteLength);
      out.set(MAGIC_NXZ1, 0);
      out.set(compressed, 4);
      return out;
    }
  } catch (_) {}
  return rawUtf8Bytes;
}

export async function decompressPayloadBytes(rawBytes) {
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
    const [inflatedBuf] = await Promise.all([
      new Response(ds.readable).arrayBuffer(),
      writer.write(rawBytes.subarray(4)),
      writer.close()
    ]);
    const inflated = new Uint8Array(inflatedBuf);
    return new TextDecoder().decode(inflated);
  }
  return new TextDecoder().decode(rawBytes);
}

function findNextHtmlTagEnd(html, startIdx) {
  let quote = '';
  for (let i = startIdx + 1; i < html.length; i++) {
    const ch = html[i];
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
  }
  return -1;
}

function getTagAttr(tagText, attrName) {
  const re = new RegExp(`(?:^|[\\s/])${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + '`' + `]+))`, 'i');
  const m = tagText.match(re);
  if (!m) return '';
  return (m[1] ?? m[2] ?? m[3] ?? '').trim();
}

function isExternalOrUnsafeUrl(rawVal) {
  const cleaned = String(rawVal || '').trim().replace(/[\x00-\x20]/g, '');
  if (!cleaned) return false;
  return /^(?:https?:|\/\/|javascript:|vbscript:|data:text\/html)/i.test(cleaned);
}

function findMatchingClosingTagEnd(html, tagName, searchStart) {
  let cursor = searchStart;
  let depth = 1;
  while (cursor < html.length) {
    const lt = html.indexOf('<', cursor);
    if (lt === -1) return -1;
    if (html.startsWith('<!--', lt)) {
      const endComment = html.indexOf('-->', lt + 4);
      cursor = endComment === -1 ? html.length : endComment + 3;
      continue;
    }
    const m = html.slice(lt).match(/^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9:-]*)/);
    if (!m) {
      cursor = lt + 1;
      continue;
    }
    const gt = findNextHtmlTagEnd(html, lt);
    if (gt === -1) return -1;
    cursor = gt + 1;
    if (m[2].toLowerCase() === tagName) {
      if (m[1] === '/') {
        depth--;
        if (depth === 0) return cursor;
      } else if (!html.slice(lt, gt + 1).endsWith('/>')) {
        depth++;
      }
    }
  }
  return -1;
}

/**
 * Context-aware static HTML security checks & sanitization prior to edge persistence.
 * Rejects <base>, <meta refresh/CSP>, external <script src>, external <link>, and external <form action>.
 * Strips <iframe...>, <object...>, <embed...>, and external/unsafe <img src="http..."> before writing to D1.
 */
export function validateEdgeCartridgeHtml(rawHtml, maxBytes = MAX_EDGE_PAYLOAD_BYTES) {
  if (typeof rawHtml !== 'string') {
    return { valid: false, error: 'HTML payload must be a string.' };
  }
  const trimmed = rawHtml.trim();
  if (!trimmed) {
    return { valid: false, error: 'Cartridge HTML cannot be empty.' };
  }
  // Same library swap as the browser validator, so a game posted straight to the API matches.
  rawHtml = normalizeCdnLibraries(rawHtml).html;
  const initialByteSize = new TextEncoder().encode(rawHtml).byteLength;
  if (initialByteSize > maxBytes) {
    return { valid: false, error: `Cartridge exceeds maximum ${Math.round(maxBytes / 1024)} KB edge limit (${initialByteSize} bytes).` };
  }
  if (!/<(?:!doctype\s+html|html|head|body|canvas|script|div|svg)\b/i.test(trimmed)) {
    return { valid: false, error: 'Payload does not appear to be a valid HTML5 game cartridge.' };
  }

  const rawTextContainers = new Set(['script', 'style', 'title', 'textarea', 'xmp', 'noscript']);
  const keptChunks = [];
  let lastAppended = 0;
  let cursor = 0;

  while (cursor < rawHtml.length) {
    const lt = rawHtml.indexOf('<', cursor);
    if (lt === -1) break;

    if (rawHtml.startsWith('<!--', lt)) {
      const endComment = rawHtml.indexOf('-->', lt + 4);
      cursor = endComment === -1 ? rawHtml.length : endComment + 3;
      continue;
    }

    if (rawHtml.startsWith('<!', lt) || rawHtml.startsWith('<?', lt)) {
      const gt = findNextHtmlTagEnd(rawHtml, lt);
      cursor = gt === -1 ? rawHtml.length : gt + 1;
      continue;
    }

    const tagMatch = rawHtml.slice(lt).match(/^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9:-]*)/);
    if (!tagMatch) {
      cursor = lt + 1;
      continue;
    }

    const isClose = tagMatch[1] === '/';
    const tagName = tagMatch[2].toLowerCase();
    const gt = findNextHtmlTagEnd(rawHtml, lt);
    if (gt === -1) break;

    const tagText = rawHtml.slice(lt, gt + 1);
    cursor = gt + 1;

    if (tagName === 'iframe' || tagName === 'object') {
      keptChunks.push(rawHtml.slice(lastAppended, lt));
      if (!isClose && !tagText.endsWith('/>')) {
        const closeEnd = findMatchingClosingTagEnd(rawHtml, tagName, cursor);
        if (closeEnd !== -1) {
          cursor = closeEnd;
        }
      }
      lastAppended = cursor;
      continue;
    }

    if (tagName === 'embed') {
      keptChunks.push(rawHtml.slice(lastAppended, lt));
      lastAppended = cursor;
      continue;
    }

    if (!isClose) {
      if (tagName === 'img') {
        const imgSrc = getTagAttr(tagText, 'src');
        const imgSrcset = getTagAttr(tagText, 'srcset');
        const hasUnsafeSrc = Boolean(imgSrc && isExternalOrUnsafeUrl(imgSrc));
        const hasExternalSrcset = Boolean(imgSrcset && /(?:https?:|\/\/|javascript:|vbscript:)/i.test(imgSrcset));
        if (hasUnsafeSrc || hasExternalSrcset) {
          keptChunks.push(rawHtml.slice(lastAppended, lt));
          lastAppended = cursor;
          continue;
        }
      }

      if (tagName === 'base') {
        return { valid: false, error: 'Disallowed <base> tag detected.' };
      }

      if (tagName === 'meta') {
        const httpEquiv = getTagAttr(tagText, 'http-equiv').toLowerCase();
        if (httpEquiv === 'refresh') {
          return { valid: false, error: 'Disallowed <meta http-equiv="refresh"> tag detected.' };
        }
        if (httpEquiv === 'content-security-policy') {
          return { valid: false, error: 'Disallowed <meta http-equiv="Content-Security-Policy"> tag detected.' };
        }
      }

      if (tagName === 'script') {
        const src = getTagAttr(tagText, 'src');
        if (src) {
          const allowedLocalSrc = src.startsWith('/vendor/') || src.startsWith('/games/shared/') || src.startsWith('blob:');
          if (isExternalOrUnsafeUrl(src) || !allowedLocalSrc) {
            return { valid: false, error: 'Disallowed external or unsupported <script src> detected.' };
          }
        }
      }

      if (tagName === 'link') {
        const rel = getTagAttr(tagText, 'rel').toLowerCase();
        const href = getTagAttr(tagText, 'href');
        if (rel === 'dns-prefetch' || rel === 'preconnect') {
          return { valid: false, error: `Disallowed <link rel="${rel}"> prefetch hint detected.` };
        }
        if (href && isExternalOrUnsafeUrl(href)) {
          return { valid: false, error: `Disallowed external <link href> (${rel || 'resource'}) detected.` };
        }
      }

      if (tagName === 'form') {
        const action = getTagAttr(tagText, 'action');
        if (action && isExternalOrUnsafeUrl(action)) {
          return { valid: false, error: 'Disallowed external <form action> detected.' };
        }
      }

      if (tagName === 'button' || tagName === 'input') {
        const formAction = getTagAttr(tagText, 'formaction');
        if (formAction && isExternalOrUnsafeUrl(formAction)) {
          return { valid: false, error: 'Disallowed external formaction attribute detected.' };
        }
      }

      if (rawTextContainers.has(tagName)) {
        const closeRe = new RegExp(`<\\/\\s*${tagName}\\b[^>]*>`, 'i');
        const cm = rawHtml.slice(cursor).match(closeRe);
        cursor = cm ? cursor + cm.index + cm[0].length : rawHtml.length;
      }
    }
  }

  const sanitizedHtml = keptChunks.join('') + rawHtml.slice(lastAppended);
  const sanitizedTrimmed = sanitizedHtml.trim();
  if (!sanitizedTrimmed || !/<(?:!doctype\s+html|html|head|body|canvas|script|div|svg)\b/i.test(sanitizedTrimmed)) {
    return { valid: false, error: 'Payload contains no valid HTML5 game markup after sanitization.' };
  }

  const byteSize = new TextEncoder().encode(sanitizedHtml).byteLength;
  return { valid: true, byteSize, html: sanitizedHtml };
}

export async function onRequestOptions(context) {
  return optionsPreflightResponse(context?.request, context?.env, 'GET, POST, OPTIONS');
}

export async function onRequestGet(context) {
  const id = extractRouteIdParam(context, /^\/api\/cart\/?/);
  if (!VALID_ID_RE.test(id)) {
    return jsonResponse({ error: 'Invalid cartridge ID.' }, 400);
  }

  const req = context.request;
  const reqOrigin = new URL(req.url).origin;
  const env = context?.env || {};
  const db = env?.DB || null;
  const allowFallback = env?.ALLOW_EPHEMERAL_FALLBACK === 'true';

  if (!db && !allowFallback) {
    return jsonResponse(
      { ok: false, fallback: true, error: 'Cloud edge short-link database is not configured.' },
      503
    );
  }

  const { apiUrl } = getCartridgeCacheUrls(reqOrigin, id);
  if (db) {
    const cached = await matchEdgeCache(env, apiUrl);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set('Cache-Control', CARTRIDGE_CACHE_CONTROL);
      headers.set('X-Cache', 'HIT');
      return new Response(cached.body, { status: cached.status, headers });
    }
  }

  let row = null;
  if (db) {
    try {
      row = await db
        .prepare('SELECT id, title, author, payload, byte_size, created_at, status FROM cartridges WHERE id = ?')
        .bind(id)
        .first();
    } catch (_) {
      if (!allowFallback) {
        return jsonResponse(
          { ok: false, fallback: true, error: 'Unable to query edge cartridge storage.' },
          503
        );
      }
      row = null;
    }
  } else if (fallbackCartridges.has(id)) {
    row = fallbackCartridges.get(id);
  }

  if (!row || (row.status && row.status !== 'active')) {
    return jsonResponse({ error: 'Cartridge not found.' }, 404);
  }

  let html = '';
  try {
    if (typeof row.payload === 'string') {
      html = row.payload;
    } else if (row.payload instanceof ArrayBuffer) {
      html = await decompressPayloadBytes(new Uint8Array(row.payload));
    } else if (ArrayBuffer.isView(row.payload)) {
      html = await decompressPayloadBytes(
        new Uint8Array(row.payload.buffer, row.payload.byteOffset, row.payload.byteLength)
      );
    } else if (Array.isArray(row.payload)) {
      html = await decompressPayloadBytes(new Uint8Array(row.payload));
    }
  } catch (_) {
    return jsonResponse({ error: 'Corrupted cartridge payload.' }, 500);
  }

  const payload = {
    id: row.id,
    title: row.title,
    author: row.author,
    html,
    byteSize: Number(row.byte_size) || html.length,
    createdAt: Number(row.created_at) || Date.now()
  };

  if (db) {
    await putEdgeCache(
      context,
      apiUrl,
      jsonResponse(payload, 200, { 'Cache-Control': CARTRIDGE_CACHE_CONTROL })
    );
  }

  return jsonResponse(
    payload,
    200,
    {
      'Cache-Control': db ? CARTRIDGE_CACHE_CONTROL : 'no-store',
      'X-Cache': db ? 'MISS' : 'BYPASS'
    }
  );
}

export async function onRequestPost(context) {
  const req = context.request;
  const env = context?.env || {};
  const db = env?.DB || null;
  const allowFallback = env?.ALLOW_EPHEMERAL_FALLBACK === 'true';

  if (!isAllowedOrigin(req, env)) {
    return jsonResponse({ error: 'Cross-origin cartridge uploads are not permitted.' }, 403);
  }

  const secretError = enforceEdgeSecrets(req, env, { rateSalt: true });
  if (secretError) {
    return secretError;
  }

  if (!db && !allowFallback) {
    return jsonResponse(
      {
        ok: false,
        fallback: true,
        error: 'Cloud edge short-link database is not configured yet; export a portable .nxcart file or Tier-1 URL instead.'
      },
      503
    );
  }

  // Enforce strict streaming 66 KB ceiling BEFORE reading full request body into Worker RAM
  const bodyResult = await readBodyWithLimit(req, MAX_EDGE_REQUEST_BYTES);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status);
  }
  const rawBody = bodyResult.text;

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

  const check = validateEdgeCartridgeHtml(parsed?.html);
  if (!check.valid) {
    return jsonResponse({ error: check.error }, 400);
  }

  const id = await sha256Base64Url(check.html, CARTRIDGE_ID_LENGTH);

  // Check existing content-addressed row BEFORE consuming rate limit
  if (db) {
    try {
      const existing = await db
        .prepare('SELECT id, title, author, byte_size, status FROM cartridges WHERE id = ?')
        .bind(id)
        .first();
      if (existing) {
        if (existing.status && existing.status !== 'active') {
          return jsonResponse(
            { ok: false, error: 'This cartridge has been quarantined and cannot be published.' },
            403
          );
        }
        return jsonResponse(
          {
            ok: true,
            id: existing.id,
            title: existing.title,
            author: existing.author,
            byteSize: Number(existing.byte_size) || check.byteSize,
            storedBytes: Number(existing.byte_size) || check.byteSize,
            url: `/c/${existing.id}`,
            storage: 'd1',
            deduplicated: true
          },
          200,
          corsHeadersForOrigin(req, env)
        );
      }
    } catch (_) {
      if (!allowFallback) {
        return jsonResponse(
          { ok: false, fallback: true, error: 'Unable to query edge cartridge storage.' },
          503
        );
      }
    }
  } else if (fallbackCartridges.has(id)) {
    const existing = fallbackCartridges.get(id);
    if (existing.status && existing.status !== 'active') {
      return jsonResponse(
        { ok: false, error: 'This cartridge has been quarantined and cannot be published.' },
        403
      );
    }
    return jsonResponse(
      {
        ok: true,
        id: existing.id,
        title: existing.title,
        author: existing.author,
        byteSize: Number(existing.byte_size) || check.byteSize,
        storedBytes: Number(existing.byte_size) || check.byteSize,
        url: `/c/${existing.id}`,
        storage: 'ephemeral-fallback',
        deduplicated: true
      },
      200,
      corsHeadersForOrigin(req, env)
    );
  }

  // O(1) capacity check via `meta_counters` before allocating rate-limit budget
  if (db) {
    try {
      const countRow = await db
        .prepare("SELECT val FROM meta_counters WHERE key = 'cartridges_total'")
        .first();
      if (Number(countRow?.val || 0) >= MAX_TOTAL_CARTRIDGES) {
        return jsonResponse(
          { ok: false, fallback: true, error: 'Edge cartridge capacity reached; export as .nxcart file.' },
          507
        );
      }
    } catch (_) {}
  }

  // Enforce atomic 5 uploads/hr/IP rate limit (IPv6 /64 normalized & salted)
  let rate;
  try {
    rate = await checkAndIncrementRateLimit(db, clientIp, env, {
      scope: 'cart',
      maxPerHour: MAX_UPLOADS_PER_HOUR,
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
      { error: 'Rate limit exceeded (max 5 shared cartridges per hour per IP).' },
      429,
      { 'Retry-After': '3600' }
    );
  }

  const titleMatch = check.html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = sanitizeMetaText(parsed?.title || titleMatch?.[1], 'Untitled AI Cartridge', 80);
  const author = sanitizeMetaText(parsed?.author, 'Anonymous Creator', 60);
  const createdAt = Date.now();
  const utf8Bytes = new TextEncoder().encode(check.html);
  const payloadBytes = await compressPayloadBytes(utf8Bytes);

  let storage = 'ephemeral-fallback';
  if (db) {
    try {
      await db
        .prepare(
          "INSERT OR IGNORE INTO cartridges (id, title, author, payload, byte_size, created_at, status) VALUES (?, ?, ?, ?, ?, ?, 'active')"
        )
        .bind(id, title, author, payloadBytes, check.byteSize, createdAt)
        .run();
      storage = 'd1';
    } catch (_) {
      if (!allowFallback) {
        return jsonResponse(
          { ok: false, fallback: true, error: 'Unable to persist cartridge to edge storage; export as .nxcart file.' },
          503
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
      created_at: createdAt,
      status: 'active'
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
    corsHeadersForOrigin(req, env)
  );
}

/**
 * Helper for tests to reset isolate fallback state cleanly.
 */
export function __resetFallbackForTests() {
  resetAllEdgeFallbacksForTests();
}
