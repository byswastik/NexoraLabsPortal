/**
 * Cloudflare Pages Function: `/u/:creatorId` — a creator's public page.
 */

import { CREATOR_ID_RE, GALLERY_CACHE_SECONDS } from '../../shared/games-core.js';
import { countOf, escapeHtmlAttr, keptPage, notFoundShell, serveShell } from '../../shared/page-shell.js';

export async function onRequestGet(context) {
  const raw = context?.params?.id;
  const id = Array.isArray(raw) ? (raw.length === 1 ? String(raw[0]) : '') : String(raw || '');
  if (!CREATOR_ID_RE.test(id)) return notFoundShell(context, 'This creator link is not valid.');
  const db = context?.env?.DB;
  if (!db) return notFoundShell(context, 'Creator pages are not available on this server yet.');
  const origin = new URL(context.request.url).origin;
  const kept = await keptPage(context, `${origin}/u/${id}`);
  if (kept) return kept;

  const row = await db
    .prepare("SELECT author, SUM(CASE WHEN visibility = 'listed' THEN 1 ELSE 0 END) AS listed, COUNT(*) AS n FROM games WHERE creator_id = ? AND status = 'active'")
    .bind(id)
    .first();
  if (!row || !Number(row.n)) return notFoundShell(context, 'This creator has no games here.');
  const listed = Number(row.listed) || 0;
  let games = [];
  if (listed) {
    try {
      const res = await db
        .prepare("SELECT id, title, tool, plays FROM games WHERE creator_id = ? AND visibility = 'listed' AND status = 'active' ORDER BY plays DESC, listed_at DESC LIMIT 30")
        .bind(id)
        .all();
      games = res?.results || [];
    } catch (_) {
      games = [];
    }
  }
  const e = escapeHtmlAttr;
  const prerender = `
    <article class="prerender-page">
      <h1>${e(row.author)}'s games</h1>
      <p>Games ${e(row.author)} made with AI tools. Play any of them free in your browser.</p>
      ${games.length ? `<ul>${games.map(g => `<li><a href="/g/${e(g.id)}">${e(g.title)}</a> · made with <a href="/made-with/${e(g.tool)}">${e(g.tool)}</a> · ${countOf(g.plays, 'play')}</li>`).join('')}</ul>` : ''}
      <p><a href="/explore">Browse every AI game</a></p>
    </article>`;
  return serveShell(context, {
    cacheKey: `${origin}/u/${id}`,
    cacheControl: `public, max-age=${GALLERY_CACHE_SECONDS}, s-maxage=${GALLERY_CACHE_SECONDS}`,
    title: `${row.author}'s games | NexoraPlay`,
    description: `${listed} game${listed === 1 ? '' : 's'} by ${row.author}, made with AI tools. Play free in your browser.`,
    robots: listed > 0 ? 'index, follow' : 'noindex, nofollow',
    ogType: 'profile',
    jsonLd: listed > 0 ? {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: `${origin}/u/${id}`,
      mainEntity: { '@type': 'Person', name: row.author, url: `${origin}/u/${id}` }
    } : undefined,
    prerender,
    page: 'maker'
  });
}
