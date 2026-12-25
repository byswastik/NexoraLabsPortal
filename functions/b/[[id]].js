/**
 * Cloudflare Pages Function: `/b/:id`, the link to somebody's road or trap. A chat shows who built it and what
 * there is to beat; whoever opens it goes straight on to the game. `?l=de` names the sender's language.
 */

import { escapeHtmlAttr } from '../../shared/page-shell.js';
import { matchEdgeCache, putEdgeCache } from '../../shared/edge-security.js';
import { BUILD_ID_RE } from '../../shared/builds.js';
import { buildPreview, PREVIEW_LANGS } from '../../shared/build-preview.js';

export async function onRequestGet(context) {
  const { env = {}, params, request } = context;
  const url = new URL(request.url);
  const id = String((Array.isArray(params?.id) ? params.id[0] : params?.id) || '');
  const asked = url.searchParams.get('l') || '';
  const lang = PREVIEW_LANGS.includes(asked) ? asked : 'en';
  const base = lang === 'en' ? '' : `/${lang}`;
  const known = BUILD_ID_RE.test(id);
  const key = `${url.origin}/b/${known ? id : 'none'}?l=${lang}`;
  const had = await matchEdgeCache(env, key);
  if (had) return had;
  let build = null;
  let asleep = !env.DB;
  if (known && env.DB) {
    build = await env.DB.prepare('SELECT game_id AS game, player_name AS "by", best, best_name AS bestBy FROM builds WHERE id = ? AND state != 2').bind(id).first().catch(() => { asleep = true; return null; });
  }
  // Gone, or never there: the gallery has others. A store that does not answer sends nobody away for long.
  if (!build) return new Response(null, { status: 302, headers: { Location: `${base}/builds`, 'Cache-Control': asleep ? 'no-store' : 'public, max-age=60' } });
  const { title, line } = buildPreview(lang, build);
  const to = `${base}/game/${build.game}?b=${id}`;
  const t = escapeHtmlAttr(title), d = escapeHtmlAttr(line), picture = `${url.origin}/og/${build.game}.jpg`;
  const res = new Response(`<!DOCTYPE html>
<html lang="${lang === 'pt-br' ? 'pt-BR' : lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
<meta name="robots" content="noindex">
<meta property="og:type" content="website">
<meta property="og:site_name" content="NexoraPlay">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:image" content="${picture}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="${url.origin}/b/${id}${lang === 'en' ? '' : `?l=${lang}`}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="${picture}">
<meta http-equiv="refresh" content="0;url=${to}">
<meta name="color-scheme" content="dark">
</head>
<body><p><a href="${to}">${t}</a></p></body>
</html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=300', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' } });
  await putEdgeCache(context, key, res.clone());
  return res;
}
