/**
 * Cloudflare Pages Function: `/best-ai-for-games` — the AI tools in the order of how much the games
 * made with them are played, with its own title, words and a plain-HTML list for search engines.
 */
import { coverUrlFor, rankingCacheSeconds } from '../../shared/games-core.js';
import { countOf, escapeHtmlAttr, keptPage, serveShell } from '../../shared/page-shell.js';
import { RANKING_INTRO, RANKING_PATH, RANKING_SQL, RANKING_TITLE, rankTools } from '../../shared/tool-ranking.js';
import { toolPage, toolPageHeading } from '../../shared/tool-pages.js';

export async function onRequestGet(context) {
  const origin = new URL(context.request.url).origin;
  const kept = await keptPage(context, `${origin}${RANKING_PATH}`);
  if (kept) return kept;
  const rows = await context?.env?.DB?.prepare(RANKING_SQL).all().then((r) => r?.results || []).catch(() => []) || [];
  const tools = rankTools(rows, (row) => row).filter((t) => toolPage(t.id));
  const keep = rankingCacheSeconds(tools);
  const e = escapeHtmlAttr;
  const first = tools[0];
  const description = first?.plays
    ? `${toolPage(first.id).name} leads with ${countOf(first.plays, 'play')} of ${countOf(first.games, 'game')}. ${RANKING_INTRO}`
    : RANKING_INTRO;
  const cover = tools.map((t) => coverUrlFor(t.top)).find(Boolean);
  return serveShell(context, {
    cacheKey: `${origin}${RANKING_PATH}`,
    cacheControl: `public, max-age=${keep}, s-maxage=${keep}`,
    title: `${RANKING_TITLE} | NexoraPlay`,
    description,
    robots: tools.length > 1 ? 'index, follow, max-image-preview:large' : 'noindex, follow',
    image: cover ? `${origin}${cover}` : undefined,
    ogType: 'website',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: RANKING_TITLE,
      url: `${origin}${RANKING_PATH}`,
      description: RANKING_INTRO,
      numberOfItems: tools.length,
      itemListElement: tools.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: `${origin}/made-with/${t.id}`, name: toolPage(t.id).name }))
    },
    prerender: `
    <article class="prerender-page">
      <h1>${e(RANKING_TITLE)}</h1>
      <p>${e(RANKING_INTRO)}</p>
      ${tools.length
        ? `<ol>${tools.map((t) => `<li><a href="/made-with/${e(t.id)}">${e(toolPageHeading(t.id))}</a>: ${countOf(t.games, 'game')}, ${countOf(t.plays, 'play')}, ${countOf(t.likes, 'like')}. Most played: <a href="/g/${e(t.top.id)}">${e(t.top.title)}</a> by ${e(t.top.author)}</li>`).join('')}</ol>`
        : '<p>No games to count yet. <a href="/">Add yours</a>.</p>'}
      <p><a href="/explore">Browse every AI game</a></p>
    </article>`,
    page: 'list'
  });
}
