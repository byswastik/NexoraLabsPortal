/**
 * Cloudflare Pages Function: `/api/admin/*` — moderation for creator games.
 *
 * Protected by the `ADMIN_TOKEN` secret (set with `wrangler pages secret put ADMIN_TOKEN`).
 * With no token configured every request is refused.
 *
 *  GET  /api/admin/games?state=pending|reported   review queue
 *  POST /api/admin/games/:id  { action }          approve | reject | unlist | remove | restore
 */

import { isAllowedOrigin, jsonResponse, purgeEdgeCacheUrls, readBodyWithLimit } from '../../../shared/edge-security.js';
import {
  GAME_ID_RE,
  PUBLIC_GAME_COLUMNS,
  galleryCacheUrls,
  gameCacheUrls,
  publicGame,
  safeEqual
} from '../../../shared/games-core.js';

function authorized(req, env) {
  const token = typeof env?.ADMIN_TOKEN === 'string' ? env.ADMIN_TOKEN.trim() : '';
  if (token.length < 24) return false;
  const header = req.headers.get('Authorization') || '';
  const given = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  return safeEqual(given, token);
}

function parts(context) {
  const p = context?.params?.path;
  if (Array.isArray(p)) return p.map(String);
  return new URL(context.request.url).pathname.replace(/^\/api\/admin\/?/, '').split('/').filter(Boolean);
}

export async function onRequest(context) {
  const { request: req, env } = context;
  if (!authorized(req, env)) return jsonResponse({ error: 'Not authorized.' }, 401);
  const db = env?.DB;
  if (!db) return jsonResponse({ error: 'The game database is not set up on this server yet.' }, 503);
  const p = parts(context);
  const method = req.method.toUpperCase();

  // Per-campaign banner numbers for a sponsor's report: last 90 days, by day and placement.
  if (p.length === 1 && p[0] === 'sponsors' && method === 'GET') {
    const campaign = new URL(req.url).searchParams.get('campaign') || '';
    if (campaign && !/^[a-z0-9][a-z0-9-]{1,39}$/.test(campaign)) return jsonResponse({ error: 'Unknown campaign.' }, 400);
    const since = new Date(Date.now() - 89 * 86400000).toISOString().slice(0, 10);
    const res = campaign
      ? await db.prepare('SELECT day, campaign, placement, views, clicks FROM sponsor_stats WHERE campaign = ? AND day >= ? ORDER BY day DESC, placement').bind(campaign, since).all()
      : await db.prepare('SELECT campaign, placement, SUM(views) AS views, SUM(clicks) AS clicks FROM sponsor_stats WHERE day >= ? GROUP BY campaign, placement ORDER BY views DESC').bind(since).all();
    const rows = (res?.results || []).map(r => ({ ...r, views: Number(r.views) || 0, clicks: Number(r.clicks) || 0 }));
    return jsonResponse({ ok: true, since, campaign: campaign || null, rows });
  }

  if (p.length === 1 && p[0] === 'games' && method === 'GET') {
    const state = new URL(req.url).searchParams.get('state') === 'reported' ? 'reported' : 'pending';
    const sql = state === 'reported'
      ? `SELECT ${PUBLIC_GAME_COLUMNS}, report_count FROM games WHERE status = 'active' AND report_count > 0 ORDER BY report_count DESC, updated_at DESC LIMIT 100`
      : `SELECT ${PUBLIC_GAME_COLUMNS}, report_count FROM games WHERE status = 'active' AND visibility = 'pending' ORDER BY updated_at ASC LIMIT 100`;
    const res = await db.prepare(sql).all();
    const games = (res?.results || []).map(r => ({ ...publicGame(r), reports: Number(r.report_count) || 0 }));
    let reasons = {};
    if (games.length) {
      const ids = games.map(g => g.id);
      const rr = await db
        .prepare(`SELECT game_id, reason FROM game_reports WHERE game_id IN (${ids.map(() => '?').join(',')}) AND reason != '' ORDER BY created_at DESC LIMIT 300`)
        .bind(...ids)
        .all();
      for (const r of rr?.results || []) {
        (reasons[r.game_id] ||= []).push(r.reason);
      }
    }
    return jsonResponse({ ok: true, state, games: games.map(g => ({ ...g, reasons: (reasons[g.id] || []).slice(0, 5) })) });
  }

  if (p.length === 2 && p[0] === 'games' && GAME_ID_RE.test(p[1]) && method === 'POST') {
    if (!isAllowedOrigin(req, env)) return jsonResponse({ error: 'Cross-origin requests are not permitted.' }, 403);
    const id = p[1];
    const body = await readBodyWithLimit(req, 2048);
    if (!body.ok) return jsonResponse({ error: body.error }, body.status);
    let action = '';
    try { action = String(JSON.parse(body.text)?.action || ''); } catch (_) {}
    const now = Date.now();
    const statements = {
      approve: ["UPDATE games SET visibility = 'listed', listed_at = COALESCE(listed_at, ?), report_count = 0 WHERE id = ? AND status = 'active'", [now, id]],
      reject: ["UPDATE games SET visibility = 'rejected' WHERE id = ? AND status = 'active'", [id]],
      unlist: ["UPDATE games SET visibility = 'unlisted' WHERE id = ? AND status = 'active'", [id]],
      remove: ["UPDATE games SET status = 'removed', visibility = 'rejected', payload = x'' WHERE id = ?", [id]],
      restore: ["UPDATE games SET report_count = 0 WHERE id = ? AND status = 'active'", [id]]
    };
    const stmt = statements[action];
    if (!stmt) return jsonResponse({ error: 'Unknown action.' }, 400);
    const res = await db.prepare(stmt[0]).bind(...stmt[1]).run();
    if (action === 'approve' || action === 'restore') {
      await db.prepare('DELETE FROM game_reports WHERE game_id = ?').bind(id).run();
    }
    const origin = new URL(req.url).origin;
    const row = await db.prepare(`SELECT ${PUBLIC_GAME_COLUMNS} FROM games WHERE id = ?`).bind(id).first();
    const creatorUrl = row?.creator_id ? [`${origin}/api/creators/${encodeURIComponent(row.creator_id)}`] : [];
    await purgeEdgeCacheUrls(env, [...Object.values(gameCacheUrls(origin, id)), ...galleryCacheUrls(origin), ...creatorUrl]);
    return jsonResponse({ ok: Number(res?.meta?.changes || 0) > 0, action, game: publicGame(row) });
  }

  return jsonResponse({ error: 'Not found.' }, 404);
}
