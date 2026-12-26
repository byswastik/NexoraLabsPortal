/**
 * Cloudflare Pages Function: `/made-with/:tool` — landing page for games made with one AI tool
 * ("games made with Claude", "ChatGPT games", ...). These are the searches people actually type,
 * so each page carries its own title, description, CollectionPage structured data and a plain-HTML
 * list of the most played approved games for crawlers that do not run scripts. The SPA view at the
 * same address shows the same heading and words.
 */

import { GALLERY_CACHE_SECONDS, coverUrlFor } from '../../shared/games-core.js';
import { countOf, escapeHtmlAttr, keptPage, notFoundShell, serveShell } from '../../shared/page-shell.js';
import { TOOL_PAGES, toolPage, toolPageHeading, toolPageTitle } from '../../shared/tool-pages.js';

const LIST_SIZE = 30;

export async function onRequestGet(context) {
  const raw = context?.params?.tool;
  const id = (Array.isArray(raw) ? (raw.length === 1 ? String(raw[0]) : '') : String(raw || '')).toLowerCase();
  if (!toolPage(id)) return notFoundShell(context, 'There is no page for that tool.');
  return serveGalleryPage(context, id);
}

const ALL_TOOLS_PAGE = Object.freeze({
  name: 'AI',
  intro: 'Every game here was made by someone with Claude, ChatGPT, Gemini, Cursor or another AI tool. Play any of them free in your browser, with no download and no account.'
});

/**
 * Serves the gallery shell with its own words and a plain-HTML list of the most played approved
 * games: for one tool (`/made-with/:tool`) or for every tool (`/explore`, when `id` is empty).
 */
export async function serveGalleryPage(context, id) {
  const page = id ? toolPage(id) : ALL_TOOLS_PAGE;
  const origin = new URL(context.request.url).origin;
  const pageUrl = id ? `${origin}/made-with/${id}` : `${origin}/explore`;
  const kept = await keptPage(context, pageUrl);
  if (kept) return kept;
  let games = [];
  const db = context?.env?.DB;
  if (db) {
    try {
      const res = await db
        .prepare(`SELECT id, title, author, plays, cover_version FROM games WHERE visibility = 'listed' AND status = 'active'${id ? ' AND tool = ?' : ''} ORDER BY plays DESC, listed_at DESC LIMIT ?`)
        .bind(...(id ? [id, LIST_SIZE] : [LIST_SIZE]))
        .all();
      games = res?.results || [];
    } catch (_) {
      games = [];
    }
  }
  // The all-tools gallery leads with Picks: games a person played and chose, with the reason.
  let picks = [];
  if (db && !id) {
    try {
      const res = await db
        .prepare("SELECT id, title, author, pick_note, cover_version FROM games WHERE visibility = 'listed' AND status = 'active' AND picked_at IS NOT NULL ORDER BY picked_at DESC LIMIT ?")
        .bind(LIST_SIZE)
        .all();
      picks = res?.results || [];
    } catch (_) {
      picks = [];
    }
  }
  const PICKS_HEADING = 'AI games worth your five minutes';
  const PICKS_INTRO = 'Picks are games made with AI that a person played on a phone and chose, each with a line on why.';

  const heading = id ? toolPageHeading(id) : (picks.length ? PICKS_HEADING : 'Games people made with AI');
  const description = games.length
    ? `${page.intro} ${games.length >= LIST_SIZE ? `${LIST_SIZE}+` : games.length} game${games.length === 1 ? '' : 's'} so far.`
    : page.intro;
  const firstCover = [...picks, ...games].map(coverUrlFor).find(Boolean);

  // The list for search engines follows the page: picks first, then the most played games.
  const pickIds = new Set(picks.map(g => g.id));
  const listed = [...picks, ...games.filter(g => !pickIds.has(g.id))];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: heading,
    url: pageUrl,
    description: page.intro,
    isPartOf: { '@type': 'WebSite', name: 'NexoraPlay', url: origin },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: listed.length,
      itemListElement: listed.map((g, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${origin}/g/${g.id}`,
        name: g.title
      }))
    }
  };

  const e = escapeHtmlAttr;
  const others = Object.keys(TOOL_PAGES).filter(t => t !== id);
  const othersHeading = id ? 'Games made with other AI tools' : 'Games by AI tool';
  const prerender = `
    <article class="prerender-page">
      <h1>${e(heading)}</h1>
      ${picks.length ? `
        <p>${e(PICKS_INTRO)}</p>
        <ol>${picks.map(g => `<li><a href="/g/${e(g.id)}">${e(g.title)}</a> by ${e(g.author)}: ${e(g.pick_note || '')}</li>`).join('')}</ol>
        <h2>Most played games made with AI</h2>` : ''}
      <p>${e(page.intro)}</p>
      ${games.length
        ? `<ol>${games.map(g => `<li><a href="/g/${e(g.id)}">${e(g.title)}</a> by ${e(g.author)} · ${countOf(g.plays, 'play')}</li>`).join('')}</ol>`
        : `<p>No games ${id ? `from ${e(page.name)} ` : ''}in the gallery yet. <a href="/">Add yours</a>.</p>`}
      <h2>${e(othersHeading)}</h2>
      <ul>${others.map(t => `<li><a href="/made-with/${e(t)}">${e(toolPageHeading(t))}</a></li>`).join('')}</ul>
      ${id ? '<p><a href="/explore">Browse every AI game</a></p>' : ''}
    </article>`;

  return serveShell(context, {
    cacheKey: pageUrl,
    cacheControl: `public, max-age=${GALLERY_CACHE_SECONDS}, s-maxage=${GALLERY_CACHE_SECONDS}`,
    title: id
      ? toolPageTitle(id)
      : (picks.length ? 'AI games worth your five minutes: hand-picked games made with AI | NexoraPlay' : 'Games made with AI: play free browser games by creators | NexoraPlay'),
    description: picks.length ? `${PICKS_INTRO} ${page.intro}` : description,
    robots: games.length || !id ? 'index, follow, max-image-preview:large' : 'noindex, follow',
    image: firstCover ? `${origin}${firstCover}` : undefined,
    ogType: 'website',
    jsonLd,
    prerender,
    page: 'list'
  });
}
