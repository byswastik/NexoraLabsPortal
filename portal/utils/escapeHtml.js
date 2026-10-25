/**
 * Nexora Universal Security Sanitization & Encoding Suite
 * Provides context-aware escaping for HTML body text, attributes, URIs, and search highlights.
 */

const HTML_ENTITY_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
  '/': '&#x2F;',
  '=': '&#x3D;'
};

/**
 * Escapes all 8 dangerous HTML characters for safe body text interpolation.
 * @param {any} s - Untrusted input
 * @returns {string} Escaped HTML string
 */
export function escapeHtml(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/[&<>"'`\/=]/g, c => HTML_ENTITY_MAP[c]);
}

/**
 * Strictly escapes text for insertion into double-quoted or single-quoted HTML attributes.
 * @param {any} s - Untrusted input
 * @returns {string} Attribute-safe string
 */
export function escapeAttribute(s) {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/[&<>"'`\/=\x00-\x1F\x7F-\x9F]/g, c => HTML_ENTITY_MAP[c] || `&#x${c.charCodeAt(0).toString(16)};`);
}

/**
 * Validates and sanitizes URLs to prevent javascript: and data: XSS vectors.
 * Only permits http:, https:, mailto:, and relative paths.
 * @param {string} url - Candidate URL string
 * @param {string} [fallback='#'] - Fallback URL if invalid
 * @returns {string} Sanitized URL
 */
export function sanitizeUrl(url, fallback = '#') {
  if (!url || typeof url !== 'string') return fallback;
  const clean = url.trim();

  // SEC-05: Block protocol-relative (//) and backslash (/\, \\) bypasses
  if (/^(?:\/\\|\/\/|\\\\)/.test(clean)) {
    return fallback;
  }

  // Allow strictly relative paths starting with a single slash or relative dot notation
  if (/^\/(?!\/|\\)/.test(clean) || clean.startsWith('./') || clean.startsWith('../')) {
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
