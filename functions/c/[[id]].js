/**
 * Cloudflare Pages Function: `/c/[[id]]`
 *
 * Serves the SPA shell for active `/c/:id` shared AI cartridges while injecting dynamic
 * `<title>`, OpenGraph, Twitter Card, and `noindex, nofollow` metadata from Cloudflare D1,
 * cached in `caches.default` (300s TTL, zero `stale-while-revalidate`, immediately purged on quarantine).
 * Returns HTTP 404 + `X-Robots-Tag: noindex, nofollow` + strict CSP for malformed, missing,
 * or quarantined cartridge IDs.
 */

import catalogLimits from '../../shared/catalog-limits.json' with { type: 'json' };
import {
  extractRouteIdParam,
  fallbackCartridges,
  getCartridgeCacheUrls,
  matchEdgeCache,
  putEdgeCache
} from '../../shared/edge-security.js';

const VALID_ID_RE = /^[a-zA-Z0-9_-]{6,32}$/;
const CARTRIDGE_TTL_SECONDS = Number(catalogLimits.cartridgeCacheTtlSeconds) || 300;
export const CARTRIDGE_PAGE_CACHE_CONTROL = `public, max-age=${CARTRIDGE_TTL_SECONDS}, s-maxage=${CARTRIDGE_TTL_SECONDS}`;

export const CARTRIDGE_SHELL_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
  "font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob:; " +
  "frame-src 'self'; connect-src 'self' data: blob:; worker-src 'self' blob:; " +
  "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self';";

function buildSecurityHeaders(cacheControl) {
  return {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': cacheControl,
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Content-Security-Policy': CARTRIDGE_SHELL_CSP
  };
}

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function renderErrorShell(context, reqUrl, status, heading, message) {
  if (status === 404 && context?.env?.ASSETS && typeof context.env.ASSETS.fetch === 'function') {
    try {
      const notFoundAsset = await context.env.ASSETS.fetch(
        // Pages serves /404.html as a redirect to /404, so ask for the pretty URL directly.
        new Request(new URL('/404', reqUrl.origin).toString(), { method: 'GET' })
      );
      if (notFoundAsset && notFoundAsset.ok) {
        const html = await notFoundAsset.text();
        return new Response(html, {
          status: 404,
          headers: buildSecurityHeaders('no-store')
        });
      }
    } catch (_) {}
  }

  const safeHeading = escapeHtmlAttr(heading);
  const safeMsg = escapeHtmlAttr(message);
  const fallbackHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>${safeHeading} | NexoraPlay</title>
</head>
<body>
  <main>
    <h1>${safeHeading}</h1>
    <p>${safeMsg}</p>
    <p><a href="/" target="_top">Return to NexoraPlay</a></p>
  </main>
</body>
</html>`;

  return new Response(fallbackHtml, {
    status,
    headers: buildSecurityHeaders('no-store')
  });
}

export async function onRequestGet(context) {
  const req = context.request;
  const reqUrl = new URL(req.url);
  const id = extractRouteIdParam(context, /^\/c\/?/);

  if (!VALID_ID_RE.test(id)) {
    return renderErrorShell(
      context,
      reqUrl,
      404,
      'Cartridge Not Found',
      'The requested cartridge link is malformed or does not exist.'
    );
  }

  const env = context?.env || {};
  const db = env?.DB || null;
  const allowFallback = env?.ALLOW_EPHEMERAL_FALLBACK === 'true';

  if (!db && !allowFallback) {
    return renderErrorShell(
      context,
      reqUrl,
      503,
      'Service Temporarily Unavailable',
      'The edge cartridge catalog database is currently unavailable.'
    );
  }

  const { pageUrl } = getCartridgeCacheUrls(reqUrl.origin, id);
  if (db) {
    const cached = await matchEdgeCache(env, pageUrl);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set('Cache-Control', CARTRIDGE_PAGE_CACHE_CONTROL);
      headers.set('X-Cache', 'HIT');
      return new Response(cached.body, { status: cached.status, headers });
    }
  }

  let row = null;
  if (db) {
    try {
      row = await db
        .prepare('SELECT title, author, status FROM cartridges WHERE id = ?')
        .bind(id)
        .first();
    } catch (_) {
      if (!allowFallback) {
        return renderErrorShell(
          context,
          reqUrl,
          503,
          'Service Temporarily Unavailable',
          'Unable to load cartridge metadata from edge storage.'
        );
      }
      row = null;
    }
  } else {
    row = fallbackCartridges.get(id) || null;
  }

  if (!row || (row.status && row.status !== 'active')) {
    return renderErrorShell(
      context,
      reqUrl,
      404,
      'Cartridge Not Found',
      'This shared cartridge could not be found or has been removed.'
    );
  }

  // Pages answers /index.html with a 308 redirect to /, which would be rewritten and served as the page.
  const shellUrl = new URL('/', reqUrl.origin);
  let assetRes = null;
  if (env?.ASSETS && typeof env.ASSETS.fetch === 'function') {
    assetRes = await env.ASSETS.fetch(new Request(shellUrl.toString(), { method: 'GET' }));
  } else {
    return new Response('Missing ASSETS binding.', {
      status: 500,
      headers: buildSecurityHeaders('no-store')
    });
  }
  if (!assetRes || !assetRes.ok) {
    return renderErrorShell(
      context,
      reqUrl,
      502,
      'Cartridge Unavailable',
      'This shared cartridge could not be loaded right now. Please try again shortly.'
    );
  }

  const cleanTitle = String(row.title || 'Untitled AI Cartridge').trim().slice(0, 80);
  const cleanAuthor = String(row.author || 'Community Creator').trim().slice(0, 60);
  const title = `${cleanTitle} by ${cleanAuthor} | NexoraPlay AI Game Deck`;
  const description = `Play "${cleanTitle}" by ${cleanAuthor} instantly on NexoraPlay inside a private offline sandbox.`;
  const canonicalUrl = `${reqUrl.origin}${reqUrl.pathname}`;
  const cacheControl = db ? CARTRIDGE_PAGE_CACHE_CONTROL : 'no-store';
  const secHeaders = buildSecurityHeaders(cacheControl);

  let finalResponse;
  if (typeof HTMLRewriter === 'function') {
    let sawRobotsMeta = false;
    const rewritten = new HTMLRewriter()
      .on('title', {
        element(el) {
          el.setInnerContent(title);
        }
      })
      .on('link[rel="canonical"]', {
        element(el) {
          el.setAttribute('href', canonicalUrl);
        }
      })
      .on('meta[name="robots"]', {
        element(el) {
          sawRobotsMeta = true;
          el.setAttribute('content', 'noindex, nofollow');
        }
      })
      .on('head', {
        element(el) {
          // Decide at </head>, after any existing robots meta has been seen, so it is never duplicated.
          el.onEndTag(endTag => {
            if (!sawRobotsMeta) {
              endTag.before('<meta name="robots" content="noindex, nofollow">', { html: true });
            }
          });
        }
      })
      .on('meta[name="description"]', {
        element(el) {
          el.setAttribute('content', description);
        }
      })
      .on('meta[property="og:title"], meta[name="twitter:title"]', {
        element(el) {
          el.setAttribute('content', title);
        }
      })
      .on('meta[property="og:description"], meta[name="twitter:description"]', {
        element(el) {
          el.setAttribute('content', description);
        }
      })
      .on('meta[property="og:url"], meta[name="twitter:url"]', {
        element(el) {
          el.setAttribute('content', canonicalUrl);
        }
      })
      .transform(assetRes);

    const headers = new Headers(rewritten.headers);
    for (const [k, v] of Object.entries(secHeaders)) {
      headers.set(k, v);
    }
    finalResponse = new Response(rewritten.body, { status: rewritten.status, headers });
  } else {
    let html = await assetRes.text();
    const safeTitle = escapeHtmlAttr(title);
    const safeDesc = escapeHtmlAttr(description);
    const safeUrl = escapeHtmlAttr(canonicalUrl);
    html = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
      .replace(/<meta\s+name="description"\s+content="[^"]*"/i, `<meta name="description" content="${safeDesc}"`)
      .replace(/<meta\s+property="og:title"\s+content="[^"]*"/i, `<meta property="og:title" content="${safeTitle}"`)
      .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"/i, `<meta name="twitter:title" content="${safeTitle}"`)
      .replace(/<meta\s+property="og:description"\s+content="[^"]*"/i, `<meta property="og:description" content="${safeDesc}"`)
      .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"/i, `<meta name="twitter:description" content="${safeDesc}"`)
      .replace(/<meta\s+property="og:url"\s+content="[^"]*"/i, `<meta property="og:url" content="${safeUrl}"`)
      .replace(/<meta\s+name="twitter:url"\s+content="[^"]*"/i, `<meta name="twitter:url" content="${safeUrl}"`);

    if (/<meta\s+name="robots"\s+content="[^"]*"/i.test(html)) {
      html = html.replace(/<meta\s+name="robots"\s+content="[^"]*"/i, '<meta name="robots" content="noindex, nofollow"');
    } else {
      html = html.replace(/<\/head>/i, '  <meta name="robots" content="noindex, nofollow">\n</head>');
    }

    finalResponse = new Response(html, {
      status: 200,
      headers: secHeaders
    });
  }

  if (db && finalResponse.status === 200) {
    await putEdgeCache(context, pageUrl, finalResponse);
  }

  const outHeaders = new Headers(finalResponse.headers);
  outHeaders.set('X-Cache', db ? 'MISS' : 'BYPASS');
  return new Response(finalResponse.body, { status: finalResponse.status, headers: outHeaders });
}
