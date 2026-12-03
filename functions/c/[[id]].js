/**
 * Cloudflare Pages Function: `/c/[[id]]`
 *
 * Serves the SPA shell for `/c/:id` shared AI cartridges while injecting dynamic
 * `<title>`, OpenGraph, and Twitter Card metadata from Cloudflare D1 when bound.
 */

const VALID_ID_RE = /^[a-zA-Z0-9_-]{6,32}$/;

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getIdParam(context) {
  const param = context?.params?.id;
  if (Array.isArray(param)) return String(param[0] || '').trim();
  if (typeof param === 'string') return param.trim();
  try {
    const url = new URL(context.request.url);
    const segs = url.pathname.replace(/^\/c\/?/, '').split('/').filter(Boolean);
    return segs[0] || '';
  } catch (_) {
    return '';
  }
}

export async function onRequestGet(context) {
  const req = context.request;
  const reqUrl = new URL(req.url);
  const id = getIdParam(context);

  const shellUrl = new URL('/index.html', reqUrl.origin);
  let assetRes = null;
  if (context?.env?.ASSETS && typeof context.env.ASSETS.fetch === 'function') {
    assetRes = await context.env.ASSETS.fetch(new Request(shellUrl.toString(), { method: 'GET' }));
  } else {
    return new Response('Missing ASSETS binding.', { status: 500 });
  }

  let title = 'AI Game Deck | NexoraPlay';
  let description = 'Play single-file AI HTML5 & 3D WebGL games inside NexoraPlay\'s private offline sandbox.';

  const db = context?.env?.DB || null;
  if (db && VALID_ID_RE.test(id)) {
    try {
      const row = await db
        .prepare('SELECT title, author FROM cartridges WHERE id = ?')
        .bind(id)
        .first();
      if (row && row.title) {
        const cleanTitle = String(row.title).trim().slice(0, 80);
        const cleanAuthor = String(row.author || 'Community Creator').trim().slice(0, 60);
        title = `${cleanTitle} by ${cleanAuthor} | NexoraPlay AI Game Deck`;
        description = `Play "${cleanTitle}" by ${cleanAuthor} instantly on NexoraPlay inside a private offline sandbox.`;
      }
    } catch (_) {}
  }

  const canonicalUrl = `${reqUrl.origin}${reqUrl.pathname}`;

  if (typeof HTMLRewriter === 'function') {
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
    headers.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=600');
    return new Response(rewritten.body, { status: rewritten.status, headers });
  }

  // Fallback string rewrite for Node test environments without HTMLRewriter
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

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, stale-while-revalidate=600'
    }
  });
}
