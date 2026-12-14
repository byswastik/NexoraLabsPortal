/**
 * Serves the single-page app shell with page-specific title, description and robots meta,
 * so links shared on chat apps and social sites show the right preview.
 */

import { matchEdgeCache, putEdgeCache } from './edge-security.js';

export const SHELL_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
  "font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob:; " +
  "frame-src 'self'; connect-src 'self' data: blob:; worker-src 'self' blob:; " +
  "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self';";

export function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function headersFor(cacheControl, robots) {
  return {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': cacheControl,
    'X-Robots-Tag': robots,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Content-Security-Policy': SHELL_CSP
  };
}

export async function notFoundShell(context, message = 'This page could not be found.') {
  const origin = new URL(context.request.url).origin;
  const assets = context?.env?.ASSETS;
  if (assets && typeof assets.fetch === 'function') {
    try {
      const res = await assets.fetch(new Request(`${origin}/404`, { method: 'GET' }));
      if (res && res.ok) {
        return new Response(await res.text(), { status: 404, headers: headersFor('no-store', 'noindex, nofollow') });
      }
    } catch (_) {}
  }
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="robots" content="noindex, nofollow"><title>Not found | NexoraPlay</title></head><body><main><h1>Not found</h1><p>${escapeHtmlAttr(message)}</p><p><a href="/">Back to NexoraPlay</a></p></main></body></html>`;
  return new Response(html, { status: 404, headers: headersFor('no-store', 'noindex, nofollow') });
}

/** Replaces head meta in the shell HTML. Works without HTMLRewriter (tests, local preview). */
export function applyMeta(html, { title, description, url, robots }) {
  const t = escapeHtmlAttr(title);
  const d = escapeHtmlAttr(description);
  const u = escapeHtmlAttr(url);
  const r = escapeHtmlAttr(robots);
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${t}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"/i, `<meta name="description" content="${d}"`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"/i, `<meta property="og:title" content="${t}"`)
    .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"/i, `<meta name="twitter:title" content="${t}"`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"/i, `<meta property="og:description" content="${d}"`)
    .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"/i, `<meta name="twitter:description" content="${d}"`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"/i, `<meta property="og:url" content="${u}"`)
    .replace(/<meta\s+name="twitter:url"\s+content="[^"]*"/i, `<meta name="twitter:url" content="${u}"`)
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"/i, `<link rel="canonical" href="${u}"`);
  if (/<meta\s+name="robots"\s+content="[^"]*"/i.test(out)) {
    out = out.replace(/<meta\s+name="robots"\s+content="[^"]*"/i, `<meta name="robots" content="${r}"`);
  } else {
    out = out.replace(/<\/head>/i, `  <meta name="robots" content="${r}">\n</head>`);
  }
  return out;
}

export async function serveShell(context, { cacheKey, cacheControl, title, description, robots }) {
  const reqUrl = new URL(context.request.url);
  const env = context?.env || {};
  const cached = await matchEdgeCache(env, cacheKey);
  if (cached) return cached;

  const assets = env.ASSETS;
  if (!assets || typeof assets.fetch !== 'function') {
    return new Response('Missing ASSETS binding.', { status: 500, headers: headersFor('no-store', 'noindex, nofollow') });
  }
  // Pages answers /index.html with a redirect to /, so ask for / directly.
  const shell = await assets.fetch(new Request(`${reqUrl.origin}/`, { method: 'GET' }));
  if (!shell || !shell.ok) {
    return new Response('The page could not be loaded right now.', { status: 502, headers: headersFor('no-store', 'noindex, nofollow') });
  }
  const html = applyMeta(await shell.text(), {
    title,
    description,
    url: `${reqUrl.origin}${reqUrl.pathname}`,
    robots
  });
  const res = new Response(html, { status: 200, headers: headersFor(cacheControl, robots) });
  await putEdgeCache(context, cacheKey, res);
  return res;
}
