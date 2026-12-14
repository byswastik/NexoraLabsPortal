/**
 * Cloudflare Pages Function: `/u/:creatorId` — a creator's public page.
 */

import { CREATOR_ID_RE, GALLERY_CACHE_SECONDS } from '../../shared/games-core.js';
import { notFoundShell, serveShell } from '../../shared/page-shell.js';

export async function onRequestGet(context) {
  const raw = context?.params?.id;
  const id = Array.isArray(raw) ? (raw.length === 1 ? String(raw[0]) : '') : String(raw || '');
  if (!CREATOR_ID_RE.test(id)) return notFoundShell(context, 'This creator link is not valid.');
  const db = context?.env?.DB;
  if (!db) return notFoundShell(context, 'Creator pages are not available on this server yet.');

  const row = await db
    .prepare("SELECT author, SUM(CASE WHEN visibility = 'listed' THEN 1 ELSE 0 END) AS listed, COUNT(*) AS n FROM games WHERE creator_id = ? AND status = 'active'")
    .bind(id)
    .first();
  if (!row || !Number(row.n)) return notFoundShell(context, 'This creator has no games here.');
  const listed = Number(row.listed) || 0;
  const origin = new URL(context.request.url).origin;
  return serveShell(context, {
    cacheKey: `${origin}/u/${id}`,
    cacheControl: `public, max-age=${GALLERY_CACHE_SECONDS}, s-maxage=${GALLERY_CACHE_SECONDS}`,
    title: `${row.author}'s games | NexoraPlay`,
    description: `${listed} game${listed === 1 ? '' : 's'} by ${row.author}, made with AI tools. Play free in your browser.`,
    robots: listed > 0 ? 'index, follow' : 'noindex, nofollow'
  });
}
