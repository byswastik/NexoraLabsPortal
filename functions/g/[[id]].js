/**
 * Cloudflare Pages Function: `/g/:id` — a creator game's own page.
 * Serves the app shell with the game's title and description for link previews.
 * Gallery games are indexable; unlisted games are not.
 */

import { GAME_ID_RE, GAME_META_CACHE_SECONDS } from '../../shared/games-core.js';
import { notFoundShell, serveShell } from '../../shared/page-shell.js';

const TOOL_NAMES = {
  claude: 'Claude', chatgpt: 'ChatGPT', gemini: 'Gemini', cursor: 'Cursor',
  antigravity: 'Antigravity', grok: 'Grok', copilot: 'Copilot', other: 'AI'
};

export async function onRequestGet(context) {
  const raw = context?.params?.id;
  const id = Array.isArray(raw) ? (raw.length === 1 ? String(raw[0]) : '') : String(raw || '');
  if (!GAME_ID_RE.test(id)) return notFoundShell(context, 'This game link is not valid.');
  const db = context?.env?.DB;
  if (!db) return notFoundShell(context, 'Games are not available on this server yet.');

  const row = await db
    .prepare('SELECT title, author, tool, description, visibility, status FROM games WHERE id = ?')
    .bind(id)
    .first();
  if (!row || row.status !== 'active') return notFoundShell(context, 'This game was deleted or never existed.');

  const tool = TOOL_NAMES[row.tool] || 'AI';
  const title = `${row.title} by ${row.author} | Made with ${tool} | NexoraPlay`;
  const description = row.description
    ? row.description
    : `Play "${row.title}", a game ${row.author} made with ${tool}. Free, in your browser, no install.`;
  const origin = new URL(context.request.url).origin;
  return serveShell(context, {
    cacheKey: `${origin}/g/${id}`,
    cacheControl: `public, max-age=${GAME_META_CACHE_SECONDS}, s-maxage=${GAME_META_CACHE_SECONDS}`,
    title,
    description,
    robots: row.visibility === 'listed' ? 'index, follow' : 'noindex, nofollow'
  });
}
