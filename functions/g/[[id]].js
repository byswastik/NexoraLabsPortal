/**
 * Cloudflare Pages Function: `/g/:id` — a creator game's own page.
 * Serves the app shell with the game's title, description, cover picture and VideoGame structured
 * data for link previews and search engines, plus a short plain-HTML version of the page (title,
 * maker, how to play, more games made with the same tool) for crawlers that do not run scripts.
 * Gallery games are indexable; unlisted games are not.
 */

import { GAME_ID_RE, GAME_META_CACHE_SECONDS, SINGLE_GAME_COLUMNS, coverUrlFor, dayBoard, family, previewUrlFor, publicGame, utcDay } from '../../shared/games-core.js';
import { countOf, escapeHtmlAttr, gameStageMarkup, keptPage, notFoundShell, serveShell, splitLanguage } from '../../shared/page-shell.js';

/** Cuts `text` to at most `max` characters at a word break, with an ellipsis when cut. */
function clampText(text, max) {
  const t = String(text).replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, '')}…`;
}

export const TOOL_NAMES = {
  claude: 'Claude', chatgpt: 'ChatGPT', gemini: 'Gemini', cursor: 'Cursor',
  antigravity: 'Antigravity', grok: 'Grok', copilot: 'Copilot', lovable: 'Lovable', bolt: 'Bolt', v0: 'v0', replit: 'Replit', base44: 'Base44', rork: 'Rork', manus: 'Manus', deepseek: 'DeepSeek', kimi: 'Kimi', qwen: 'Qwen', websim: 'Websim', other: 'AI'
};

export async function onRequestGet(context) {
  const raw = context?.params?.id;
  const id = Array.isArray(raw) ? (raw.length === 1 ? String(raw[0]) : '') : String(raw || '');
  if (!GAME_ID_RE.test(id)) return notFoundShell(context, 'This game link is not valid.');
  const db = context?.env?.DB;
  if (!db) return notFoundShell(context, 'Games are not available on this server yet.');
  const origin = new URL(context.request.url).origin;
  const pageUrl = `${origin}/g/${id}`;
  const kept = await keptPage(context, pageUrl);
  if (kept) return kept;

  const row = await db
    .prepare(`SELECT ${SINGLE_GAME_COLUMNS} FROM games WHERE id = ?`)
    .bind(id)
    .first();
  if (!row || row.status !== 'active') return notFoundShell(context, 'This game was deleted or never existed.');

  const listed = row.visibility === 'listed';
  const tool = TOOL_NAMES[row.tool] || 'AI';
  const title = `${row.title} by ${row.author} | Made with ${tool} | NexoraPlay`;
  const baseDescription = row.description
    ? row.description
    : `Play "${row.title}", a game ${row.author} made with ${tool}. Free, in your browser, no install.`;
  // A picked game says why in its link preview: the reason is real and written by a person.
  const description = row.picked_at && row.pick_note
    ? clampText(`Picked by Nexora: ${String(row.pick_note).replace(/[.!?]?$/, '.')} ${baseDescription}`, 200)
    : baseDescription;
  const cover = coverUrlFor(row);
  const preview = previewUrlFor(row);
  const image = preview ? `${origin}${preview}` : undefined;

  let more = [];
  if (listed) {
    try {
      const res = await db
        .prepare("SELECT id, title, author FROM games WHERE visibility = 'listed' AND status = 'active' AND tool = ? AND id != ? ORDER BY plays DESC, listed_at DESC LIMIT 8")
        .bind(row.tool, id)
        .all();
      more = res?.results || [];
    } catch (_) {
      more = [];
    }
  }

  const kin = await family(db, row).catch(() => null);
  const from = kin?.remixOf;
  const day = utcDay();
  const board = row.has_scores ? await dayBoard(db, id, day).then((scores) => ({ ok: true, day, scores })).catch(() => undefined) : undefined;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: row.title,
    url: pageUrl,
    description,
    ...(image ? { image } : {}),
    author: { '@type': 'Person', name: row.author, url: `${origin}/u/${row.creator_id}` },
    publisher: { '@type': 'Organization', name: 'NexoraPlay', url: origin },
    genre: 'Browser game',
    gamePlatform: ['Web browser', 'Desktop', 'Mobile'],
    applicationCategory: 'Game',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    ...(from ? { isBasedOn: `${origin}/g/${from.id}` } : {}),
    dateCreated: new Date(Number(row.created_at) || Date.now()).toISOString(),
    dateModified: new Date(Number(row.updated_at) || Date.now()).toISOString(),
    keywords: `AI game, made with ${tool}, ${tool} game, HTML5 game, free online game`,
    interactionStatistic: [
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/PlayAction', userInteractionCount: Number(row.plays) || 0 },
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/LikeAction', userInteractionCount: Number(row.likes) || 0 }
    ]
  };

  const e = escapeHtmlAttr;
  const prerender = `
    ${gameStageMarkup({ title: row.title, author: `by ${row.author}`, cover, lang: splitLanguage(new URL(context.request.url).pathname).lang })}
    <article class="prerender-page">
      <h1>${e(row.title)}</h1>
      <p>A free browser game by <a href="/u/${e(row.creator_id)}">${e(row.author)}</a>, made with ${e(tool)}.</p>
      ${row.picked_at && row.pick_note ? `<p><strong>Picked by Nexora:</strong> ${e(row.pick_note)}</p>` : ''}
      ${row.description ? `<p>${e(row.description)}</p>` : ''}
      ${from ? `<p>Remix of <a href="/g/${e(from.id)}">${e(from.title)}</a> by ${e(from.author)}.</p>` : ''}
      ${row.prompt ? `<h2>How it was made</h2><p>The prompt ${e(row.author)} gave ${e(tool)}:</p><pre>${e(row.prompt)}</pre>` : ''}
      <p><a href="/g/${e(id)}">Play ${e(row.title)}</a> · ${countOf(row.plays, 'play')} · ${countOf(row.likes, 'like')}</p>
      ${more.length ? `<h2>More games made with ${e(tool)}</h2><ul>${more.map(g => `<li><a href="/g/${e(g.id)}">${e(g.title)}</a> by ${e(g.author)}</li>`).join('')}</ul>` : ''}
      <p><a href="/made-with/${e(row.tool)}">All games made with ${e(tool)}</a> · <a href="/explore">Browse every AI game</a></p>
    </article>`;

  return serveShell(context, {
    cacheKey: pageUrl,
    // Never from the browser's own copy: it carries the game's facts, and its maker may just have changed them
    cacheControl: `public, max-age=0, must-revalidate, s-maxage=${GAME_META_CACHE_SECONDS}`,
    title,
    description,
    robots: listed ? 'index, follow, max-image-preview:large' : 'noindex, nofollow',
    image,
    ogType: 'website',
    jsonLd: listed ? jsonLd : undefined,
    prerender,
    // The page's own code would ask for these next: they come along, and the game's file is on its way already
    ...(kin && { early: { file: `/api/games/${id}/payload?b=${encodeURIComponent(row.build_hash)}`, data: { game: { ...publicGame(row), ...kin }, board } } }),
    page: 'game'
  });
}
