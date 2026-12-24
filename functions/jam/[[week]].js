/**
 * Cloudflare Pages Function: `/jam` and `/jam/:week` — the weekly theme page, served with its own
 * title, words, CollectionPage structured data and a plain-HTML list of the entries (most liked
 * first) for crawlers and AI readers that do not run scripts. The SPA view (portal/pages/Jam.js)
 * shows the same theme, dates and entries.
 */

import { GALLERY_CACHE_SECONDS, coverUrlFor } from '../../shared/games-core.js';
import { countOf, escapeHtmlAttr, keptPage, notFoundShell, serveShell } from '../../shared/page-shell.js';
import { JAM_THEME_WORDS_EN, currentJam, jamById, pastJamsWithEntries } from '../../shared/jams.js';

const LIST_SIZE = 30;

function dateLabel(ms) {
  return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export async function onRequestGet(context) {
  const raw = context?.params?.week;
  const segs = Array.isArray(raw) ? raw.map(String) : (raw ? [String(raw)] : []);
  const now = Date.now();
  if (segs.length > 1) return notFoundShell(context, 'There is no theme at that address.');
  const current = currentJam(now);
  const jam = segs.length ? jamById(segs[0], now) : current;
  if (!jam) return notFoundShell(context, 'That week has not started, or there was no theme then.');
  const isCurrent = Boolean(current && jam.id === current.id);

  const origin = new URL(context.request.url).origin;
  const pageUrl = isCurrent && !segs.length ? `${origin}/jam` : `${origin}/jam/${jam.id}`;
  const kept = await keptPage(context, pageUrl);
  if (kept) return kept;
  const words = JAM_THEME_WORDS_EN[jam.theme] || { title: jam.theme, brief: '' };
  const dates = `${dateLabel(jam.startsAt)} to ${dateLabel(jam.endsAt - 1)}`;

  let games = [];
  const db = context?.env?.DB;
  if (db) {
    try {
      const res = await db
        .prepare("SELECT id, title, author, likes, cover_version FROM games WHERE jam = ? AND visibility = 'listed' AND status = 'active' ORDER BY likes DESC, plays DESC, listed_at ASC LIMIT ?")
        .bind(jam.id, LIST_SIZE)
        .all();
      games = res?.results || [];
    } catch (_) {
      games = [];
    }
  }

  const heading = `${words.title}: ${isCurrent ? "this week's" : 'a past'} theme for AI-made games`;
  const intro = `${words.brief} Makers publish a game they made with an AI tool and tick the theme box. Entries are listed by likes from players. ${dates}.`;
  const firstCover = games.map(coverUrlFor).find(Boolean);
  const e = escapeHtmlAttr;
  const past = (db ? await pastJamsWithEntries(db, now).catch(() => []) : []).filter(p => p.id !== jam.id);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: heading,
    url: pageUrl,
    description: intro,
    isPartOf: { '@type': 'WebSite', name: 'NexoraPlay', url: origin },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: games.length,
      itemListElement: games.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: `${origin}/g/${g.id}`, name: g.title }))
    }
  };

  const prerender = `
    <article class="prerender-page">
      <h1>${e(heading)}</h1>
      <p>${e(intro)}</p>
      ${games.length
        ? `<ol>${games.map(g => `<li><a href="/g/${e(g.id)}">${e(g.title)}</a> by ${e(g.author)} · ${countOf(g.likes, 'like')}</li>`).join('')}</ol>`
        : `<p>${isCurrent ? 'No entries yet. <a href="/">Add yours</a>.' : 'Nobody entered a game that week.'}</p>`}
      ${past.length ? `<h2>Earlier themes</h2><ul>${past.map(p => `<li><a href="/jam/${e(p.id)}">${e(JAM_THEME_WORDS_EN[p.theme]?.title || p.theme)}</a></li>`).join('')}</ul>` : ''}
      <p><a href="/explore">Browse every AI game</a></p>
    </article>`;

  return serveShell(context, {
    cacheKey: pageUrl,
    cacheControl: `public, max-age=${isCurrent ? 60 : GALLERY_CACHE_SECONDS}, s-maxage=${isCurrent ? 60 : GALLERY_CACHE_SECONDS}`,
    title: `${words.title}: weekly AI game theme | NexoraPlay`,
    description: intro,
    // An empty past week has nothing for a search engine; this week's page is worth indexing either way.
    robots: games.length || isCurrent ? 'index, follow, max-image-preview:large' : 'noindex, follow',
    image: firstCover ? `${origin}${firstCover}` : undefined,
    ogType: 'website',
    jsonLd,
    prerender,
    page: 'jam'
  });
}
