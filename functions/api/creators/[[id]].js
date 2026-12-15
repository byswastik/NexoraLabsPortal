/**
 * Cloudflare Pages Function: `GET /api/creators/:creatorId`
 *
 * Public creator page data: the creator's name (from their newest game) and their
 * gallery-approved games. Unlisted games stay private to their link.
 */

import { jsonResponse, matchEdgeCache, putEdgeCache } from '../../../shared/edge-security.js';
import { BROWSER_NO_STORE_COPY, CREATOR_ID_RE, GALLERY_CACHE_SECONDS, PUBLIC_GAME_COLUMNS, forBrowser, publicGame } from '../../../shared/games-core.js';

export async function onRequestGet(context) {
  const { request: req, env } = context;
  const raw = context?.params?.id;
  const creatorId = Array.isArray(raw) ? (raw.length === 1 ? String(raw[0]) : '') : String(raw || '');
  if (!CREATOR_ID_RE.test(creatorId)) return jsonResponse({ error: 'Creator not found.' }, 404);
  const db = env?.DB;
  if (!db) return jsonResponse({ error: 'The game database is not set up on this server yet.' }, 503);

  const origin = new URL(req.url).origin;
  const cacheKey = `${origin}/api/creators/${creatorId}`;
  const cached = await matchEdgeCache(env, cacheKey);
  if (cached) return forBrowser(cached);

  const res = await db
    .prepare(`SELECT ${PUBLIC_GAME_COLUMNS} FROM games WHERE creator_id = ? AND status = 'active' ORDER BY updated_at DESC LIMIT 200`)
    .bind(creatorId)
    .all();
  const rows = res?.results || [];
  if (rows.length === 0) return jsonResponse({ error: 'Creator not found.' }, 404);
  const listed = rows.filter(r => r.visibility === 'listed');
  const body = {
    ok: true,
    creatorId,
    name: rows[0].author,
    totalPlays: listed.reduce((n, r) => n + (Number(r.plays) || 0), 0),
    games: listed.map(publicGame)
  };
  const cc = `public, max-age=${GALLERY_CACHE_SECONDS}, s-maxage=${GALLERY_CACHE_SECONDS}`;
  await putEdgeCache(context, cacheKey, jsonResponse(body, 200, { 'Cache-Control': cc }));
  return jsonResponse(body, 200, { 'Cache-Control': BROWSER_NO_STORE_COPY });
}
