/**
 * Cloudflare Pages Function: `/feed.xml` — an Atom feed of the newest approved gallery games.
 *
 * A second way in besides search: feed readers, Discord and Slack feed bots and aggregators can
 * follow new AI-made games without visiting the site. Only approved games appear, newest listed
 * first, each with its maker, tool, cover and (when it entered one) its weekly theme.
 */

import { coverUrlFor } from '../shared/games-core.js';
import { escapeHtmlAttr } from '../shared/page-shell.js';
import { JAM_THEME_WORDS_EN, jamById } from '../shared/jams.js';
import { TOOL_PAGES } from '../shared/tool-pages.js';

const FEED_SIZE = 40;
const CACHE_SECONDS = 900;

function iso(ms) {
  const n = Number(ms);
  return new Date(Number.isFinite(n) && n > 0 ? n : Date.now()).toISOString();
}

const FEED_PROMPT_CHARS = 1500;

export function onRequestGet(context) {
  return buildFeed(context, false);
}

/**
 * The Atom feed: the newest gallery games (`/feed.xml`), or Picks (`/picks.xml`, picked games
 * newest pick first, each with the line on why it was picked).
 */
export async function buildFeed(context, picked) {
  const origin = new URL(context.request.url).origin;
  const db = context?.env?.DB;
  let games = [];
  if (db) {
    try {
      const res = await db
        .prepare(`SELECT id, title, author, tool, description, prompt, creator_id, listed_at, updated_at, cover_version, jam, picked_at, pick_note FROM games WHERE visibility = 'listed' AND status = 'active'${picked ? ' AND picked_at IS NOT NULL ORDER BY picked_at DESC' : ' ORDER BY listed_at DESC'} LIMIT ?`)
        .bind(FEED_SIZE)
        .all();
      games = res?.results || [];
    } catch (_) {
      games = [];
    }
  }
  const e = escapeHtmlAttr;
  const now = Date.now();
  const when = g => Number(picked ? g.picked_at : g.listed_at) || 0;
  const updated = games.reduce((m, g) => Math.max(m, when(g)), 0);
  const entries = games.map((g) => {
    const tool = TOOL_PAGES[g.tool]?.name || 'AI';
    const jam = g.jam ? jamById(String(g.jam), now) : null;
    const cover = coverUrlFor(g);
    const lines = [
      ...(picked && g.pick_note ? [`Picked by Nexora: ${g.pick_note}`] : []),
      `${g.title} by ${g.author}, made with ${tool}. Free to play in your browser.`,
      jam ? `Entered in the weekly theme: ${JAM_THEME_WORDS_EN[jam.theme]?.title || jam.theme}.` : '',
      g.description ? `How to play: ${g.description}` : ''
    ].filter(Boolean);
    // The shared prompt goes in the full content only, trimmed so 40 entries stay a light read.
    const prompt = g.prompt ? (g.prompt.length > FEED_PROMPT_CHARS ? `${g.prompt.slice(0, FEED_PROMPT_CHARS).trimEnd()}…` : g.prompt) : '';
    const html = `${lines.map(l => `<p>${e(l)}</p>`).join('')}${prompt ? `<p>How it was made, the prompt given to ${e(tool)}:</p><pre>${e(prompt)}</pre>` : ''}${cover ? `<p><img src="${e(origin + cover)}" alt=""></p>` : ''}`;
    return `  <entry>
    <id>${e(origin)}/g/${e(g.id)}</id>
    <title>${e(g.title)}</title>
    <link rel="alternate" type="text/html" href="${e(origin)}/g/${e(g.id)}"/>
    <author><name>${e(g.author)}</name><uri>${e(origin)}/u/${e(g.creator_id)}</uri></author>
    <published>${iso(when(g))}</published>
    <updated>${iso(Math.max(when(g), Number(g.updated_at) || 0))}</updated>
    <category term="${e(g.tool)}" label="${e(tool)}"/>
    <summary>${e(lines.join(' '))}</summary>
    <content type="html">${e(html)}</content>
  </entry>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${e(origin)}/${picked ? 'picks' : 'feed'}.xml</id>
  <title>${picked ? 'NexoraPlay Picks: AI games worth your five minutes' : 'NexoraPlay: new games made with AI'}</title>
  <subtitle>${picked ? 'Games made with AI that a person played on a phone and chose, each with a line on why.' : 'Free browser games people made with Claude, ChatGPT, Gemini and other AI tools.'}</subtitle>
  <link rel="self" type="application/atom+xml" href="${e(origin)}/${picked ? 'picks' : 'feed'}.xml"/>
  <link rel="alternate" type="text/html" href="${e(origin)}/explore"/>
  <updated>${iso(updated || now)}</updated>
${entries.join('\n')}
</feed>
`;
  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/atom+xml; charset=utf-8',
      'Cache-Control': `public, max-age=${CACHE_SECONDS}, s-maxage=${CACHE_SECONDS}`,
      'X-Content-Type-Options': 'nosniff'
    }
  });
}
