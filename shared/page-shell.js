/**
 * Serves the single-page app shell with page-specific title, description and robots meta,
 * so links shared on chat apps and social sites show the right preview.
 */

import { matchEdgeCache, putEdgeCache } from './edge-security.js';

export const SHELL_CSP =
  "default-src 'self'; script-src 'self' 'sha256-llLjQDsWkviCYJcUckTp39lQCa/R8oElGYYMXFhqgYA='; style-src 'self' 'unsafe-inline'; " +
  "font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob:; " +
  "frame-src 'self'; connect-src 'self' data: blob:; worker-src 'self' blob:; " +
  "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self';";

// The way back, in the words the app uses (cplay.all_games).
const ALL_GAMES = {
  es: 'Todos los juegos',
  'pt-br': 'Todos os jogos',
  de: 'Alle Spiele',
  fr: 'Tous les jeux',
  tr: 'Tüm oyunlar',
  ar: 'كل الألعاب',
  ja: 'すべてのゲーム',
  hi: 'सभी गेम'
};

// The portal's other languages. Each has its own built home page, so its own ready-made shell.
const SHELL_LANGUAGES = ['es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi'];

/** `/de/g/abc` -> { lang: 'de', path: '/g/abc' }; an address without a language has lang ''. */
export function splitLanguage(pathname) {
  const m = String(pathname || '').match(/^\/([a-z]{2}(?:-[a-z]{2})?)(\/.*)?$/i);
  const lang = m ? m[1].toLowerCase() : '';
  return SHELL_LANGUAGES.includes(lang) ? { lang, path: m[2] || '/' } : { lang: '', path: pathname };
}

export function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** "1 play", "12 plays". */
export function countOf(n, word) {
  const count = Number(n) || 0;
  return `${count} ${word}${count === 1 ? '' : 's'}`;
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
  const { origin, pathname } = new URL(context.request.url);
  const { lang } = splitLanguage(pathname);
  const assets = context?.env?.ASSETS;
  if (assets && typeof assets.fetch === 'function') {
    try {
      const res = await assets.fetch(new Request(`${origin}${lang ? `/${lang}` : ''}/404`, { method: 'GET' }));
      if (res && res.ok) {
        return new Response(await res.text(), { status: 404, headers: headersFor('no-store', 'noindex, nofollow') });
      }
    } catch (_) {}
  }
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="robots" content="noindex, nofollow"><title>Not found | NexoraPlay</title></head><body><main><h1>Not found</h1><p>${escapeHtmlAttr(message)}</p><p><a href="/">Back to NexoraPlay</a></p></main></body></html>`;
  return new Response(html, { status: 404, headers: headersFor('no-store', 'noindex, nofollow') });
}

/**
 * What someone who opens a shared game link sees before any script has run: the way back, and the
 * game's own stage with its cover and name, in the place and size the real stage takes over.
 */
export function gameStageMarkup({ title, author, cover, lang = '' }) {
  const t = escapeHtmlAttr(title);
  const src = cover ? escapeHtmlAttr(cover) : '';
  return `
    <div class="cartridge-top-bar">
      <a href="/${lang}" class="player-back-link">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        <span>${ALL_GAMES[lang] || 'All games'}</span>
      </a>
    </div>
    <div class="iframe-container cartridge-iframe-container shell-stage">
      ${src ? `<img class="shell-stage-back" src="${src}" alt="" width="640" height="360" fetchpriority="high">
      <img class="shell-stage-cover" src="${src}" alt="" width="640" height="360">` : ''}
      <p class="shell-stage-name">${t}</p>
      ${author ? `<p class="shell-stage-by">${escapeHtmlAttr(author)}</p>` : ''}
      <span class="shell-stage-bar" aria-hidden="true"></span>
    </div>`;
}

/** Replaces head meta in the shell HTML. Works without HTMLRewriter (tests, local preview). */
export function applyMeta(html, { title, description, url, robots, image, jsonLd, prerender, ogType, page, early }) {
  const t = escapeHtmlAttr(title);
  const d = escapeHtmlAttr(description);
  const u = escapeHtmlAttr(url);
  const r = escapeHtmlAttr(robots);
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${t}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"/i, () => `<meta name="description" content="${d}"`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"/i, () => `<meta property="og:title" content="${t}"`)
    .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"/i, () => `<meta name="twitter:title" content="${t}"`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"/i, () => `<meta property="og:description" content="${d}"`)
    .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"/i, () => `<meta name="twitter:description" content="${d}"`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"/i, () => `<meta property="og:url" content="${u}"`)
    .replace(/<meta\s+name="twitter:url"\s+content="[^"]*"/i, () => `<meta name="twitter:url" content="${u}"`)
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"/i, () => `<link rel="canonical" href="${u}"`);
  if (image) {
    const img = escapeHtmlAttr(image);
    out = out
      .replace(/<meta\s+property="og:image"\s+content="[^"]*"/i, () => `<meta property="og:image" content="${img}"`)
      .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"/i, () => `<meta name="twitter:image" content="${img}"`);
  }
  if (ogType) {
    out = out.replace(/<meta\s+property="og:type"\s+content="[^"]*"/i, () => `<meta property="og:type" content="${escapeHtmlAttr(ogType)}"`);
  }
  if (jsonLd) {
    // JSON in a script tag: escape "<" so no value can close the tag early.
    const json = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
    out = out.replace(
      /<script type="application\/ld\+json" id="seo-schema-dynamic">(?:\{\})?<\/script>/i,
      () => `<script type="application/ld+json" id="seo-schema-dynamic">${json}</script>`
    );
  }
  // What the page's code would ask the server for first, see getGame() in portal/creator/gamesApi.js
  if (early) {
    out = out.replace(/<\/head>/i, (end) => `  <link rel="preload" as="fetch" crossorigin href="${escapeHtmlAttr(early.file)}">
  <script type="application/json" id="nexora-early">${JSON.stringify(early.data).replace(/</g, '\\u003c')}</script>
${end}`);
  }
  // Real text for crawlers and link checkers that do not run scripts. The app replaces it with
  // the full page as soon as it starts. The built shell is the prerendered home page, so its
  // home content is always swapped out here: a game or maker page must never carry the home
  // page's headings and game list (duplicate content), even when it has no text of its own.
  const body = prerender || '';
  const isGame = page === 'game';
  const wrapClass = isGame ? 'page-container player-wrapper cartridge-player-wrapper shell-prerender' : 'page-container shell-prerender';
  if (/<div id="app-viewport-mount"[^>]*>[\s\S]*?<\/div>\s*<div id="portal-footer-mount"/i.test(out)) {
    out = out.replace(
      /(<div id="app-viewport-mount"[^>]*>)[\s\S]*?(<\/div>\s*<div id="portal-footer-mount")/i,
      (_, open, close) => `${open}<div class="${wrapClass}">${body}</div>${close}`
    );
  } else if (body) {
    out = out.replace(
      /<main class="shell-content-skeleton">[\s\S]*?<\/main>/i,
      () => `<main class="shell-content-skeleton shell-prerender">${body}</main>`
    );
  }
  // The home page asks early for its own code. The build lists the other pages' files beside it
  // (scripts/generate-seo.js), so each page asks for the file it needs instead.
  out = out.replace(/[ \t]*<link rel="modulepreload"[^>]*data-page-code[^>]*>\n?/i, link => {
    if (page === 'home') return link; // an invite opens on the home page
    const href = page ? (link.match(new RegExp(`data-${page}="([^"]+)"`)) || [])[1] : '';
    return href ? `  <link rel="modulepreload" crossorigin href="${href}">\n` : '';
  });
  // The app hides the phone header and bottom bar on game pages; say so before it starts.
  if (isGame) {
    out = /<body[^>]*\sclass="/i.test(out)
      ? out.replace(/(<body[^>]*\sclass=")/i, (_, open) => `${open}on-game-page `)
      : out.replace(/<body/i, () => '<body class="on-game-page"');
  }
  // The home page's nav marks Home as the current page; on any other page it is not.
  out = out.replace(/(class="header-nav-pill active") aria-current="page"/, () => 'class="header-nav-pill"')
    .replace(/(class="mobile-nav-item) active("[^>]*?) aria-current="page"/, (_, a, b) => a + b);
  if (/<meta\s+name="robots"\s+content="[^"]*"/i.test(out)) {
    out = out.replace(/<meta\s+name="robots"\s+content="[^"]*"/i, () => `<meta name="robots" content="${r}"`);
  } else {
    out = out.replace(/<\/head>/i, () => `  <meta name="robots" content="${r}">\n</head>`);
  }
  return out;
}

/**
 * The page as it lies at the edge, or null. Asked before anything else, so that a page many people open
 * reads the database once a minute and not once a visit; serveShell() puts it there.
 */
export async function keptPage(context, cacheKey) {
  if (splitLanguage(new URL(context.request.url).pathname).lang) return null;
  return matchEdgeCache(context?.env || {}, cacheKey);
}

export async function serveShell(context, { cacheKey, cacheControl, title, description, robots, image, jsonLd, prerender, ogType, page, early }) {
  const reqUrl = new URL(context.request.url);
  const { lang, path } = splitLanguage(reqUrl.pathname);
  const env = context?.env || {};
  // Only the plain address is kept at the edge: a taken-down game is purged there by its one
  // address, and a copy per language would outlive it.
  const assets = env.ASSETS;
  if (!assets || typeof assets.fetch !== 'function') {
    return new Response('Missing ASSETS binding.', { status: 500, headers: headersFor('no-store', 'noindex, nofollow') });
  }
  // Pages answers /index.html with a redirect to /, so ask for / directly.
  const shell = await assets.fetch(new Request(`${reqUrl.origin}/${lang ? `${lang}/` : ''}`, { method: 'GET' }));
  if (!shell || !shell.ok) {
    return new Response('The page could not be loaded right now.', { status: 502, headers: headersFor('no-store', 'noindex, nofollow') });
  }
  const html = applyMeta(await shell.text(), {
    title,
    description,
    url: `${reqUrl.origin}${path}`,
    robots,
    image: image || `${reqUrl.origin}/assets/logos/og-image.jpg`,
    jsonLd,
    prerender,
    ogType,
    page,
    early
  });
  const res = new Response(html, { status: 200, headers: headersFor(cacheControl, robots) });
  if (!lang) await putEdgeCache(context, cacheKey, res);
  return res;
}
