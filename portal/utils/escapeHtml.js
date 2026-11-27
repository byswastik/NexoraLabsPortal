/**
 * Nexora Universal Security Sanitization & Encoding Suite
 * Provides context-aware escaping for HTML body text, attributes, URIs, and search highlights.
 */

const HTML_BODY_ENTITY_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;'
};

/**
 * Strips non-printable ASCII control characters (preserving tab/newline when benign or removing all in attrs)
 * and Unicode BiDi override characters that can spoof displayed strings.
 */
function stripUnsafeControls(s) {
  return String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u202A-\u202E\u2066-\u2069]/g, '');
}

/**
 * Escapes dangerous HTML body characters (&, <, >, ", ', `) for safe body interpolation
 * while preserving URL delimiters (/ and =) so links/tokens remain uncorrupted (DEF-23-12).
 * @param {any} s - Untrusted input
 * @returns {string} Escaped HTML string
 */
export function escapeHtml(s) {
  if (s === null || s === undefined) return '';
  return stripUnsafeControls(s).replace(/[&<>"'`]/g, c => HTML_BODY_ENTITY_MAP[c]);
}

/**
 * Strictly escapes text for insertion into quoted HTML attributes.
 * Preserves URL path/query delimiters (/ and =) while neutralizing attribute breakout
 * quotes, backticks, angle brackets, ampersands, and control characters.
 * @param {any} s - Untrusted input
 * @returns {string} Attribute-safe string
 */
export function escapeAttribute(s) {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/[\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[&<>"'`\x00-\x1F\x7F-\x9F]/g, c => HTML_BODY_ENTITY_MAP[c] || `&#x${c.charCodeAt(0).toString(16)};`);
}

/**
 * Validates and sanitizes URLs to prevent javascript:, vbscript:, and data: XSS vectors.
 * Only permits http:, https:, mailto:, and safe relative paths.
 * @param {string} url - Candidate URL string
 * @param {string} [fallback='#'] - Fallback URL if invalid
 * @returns {string} Sanitized URL
 */
export function sanitizeUrl(url, fallback = '#') {
  if (!url || typeof url !== 'string') return fallback;
  const clean = url.replace(/[\x00-\x1F\x7F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '').trim();
  if (!clean) return fallback;

  // SEC-05: Block protocol-relative (//) and backslash (/\, \\) bypasses
  if (/^(?:\/\\|\/\/|\\\\)/.test(clean)) {
    return fallback;
  }

  // Allow strictly relative paths starting with a single slash or relative dot notation
  if ((/^\/(?!\/|\\)/.test(clean) || clean.startsWith('./') || clean.startsWith('../')) && !/[<>"'`]/.test(clean)) {
    return clean;
  }
  try {
    const origin = (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null')
      ? window.location.origin
      : 'https://nexoraplay.com';
    const parsed = new URL(clean, origin);
    const protocol = parsed.protocol.toLowerCase();
    if (['http:', 'https:', 'mailto:'].includes(protocol)) {
      return parsed.href;
    }
    return fallback;
  } catch (_) {
    return fallback;
  }
}

/**
 * Safely highlights matching substrings without corrupting HTML entities.
 * Slices raw text first, then escapes the constituent parts.
 * @param {string} text - Raw text to highlight
 * @param {string} query - Substring to match
 * @returns {string} HTML string with safely highlighted span
 */
export function safeHighlight(text, query) {
  const rawText = String(text || '');
  const rawQuery = String(query || '').trim();
  if (!rawQuery) return escapeHtml(rawText);

  const idx = rawText.toLowerCase().indexOf(rawQuery.toLowerCase());
  if (idx === -1) return escapeHtml(rawText);

  const before = escapeHtml(rawText.slice(0, idx));
  const match = escapeHtml(rawText.slice(idx, idx + rawQuery.length));
  const after = escapeHtml(rawText.slice(idx + rawQuery.length));

  return `${before}<span style="color: var(--accent-cyan); text-shadow: var(--glow-cyan-sm);">${match}</span>${after}`;
}
