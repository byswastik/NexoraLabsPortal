/**
 * Cloudflare Pages Function: `/api/admin/*` — moderation for creator games.
 *
 * Protected by the `ADMIN_TOKEN` secret (set with `wrangler pages secret put ADMIN_TOKEN`).
 * With no token configured every request is refused.
 *
 *  GET  /api/admin/games?state=pending|changed|reported|listed   review queue (changed: gallery games
 *                                                  no moderator has seen as they are now; listed: games to pick from)
 *  GET  /api/admin/games?find=ID                  any one game, in the gallery or not, taken down or not
 *  GET  /api/admin/makers                          do makers come back? (see makerReturn)
 *  POST /api/admin/games/:id  { action }          approve | seen | reject | unlist | remove | restore | block | unblock
 *                                                  (block: this game's maker can publish nothing more)
 *  GET  /api/admin/scores?game=&scope=all|daily    the top 25 of a board, to take a row out
 *  POST /api/admin/scores { game, device }         takes that player's scores off that game's boards
 *  GET  /api/admin/builds                          players' roads and traps that somebody reported
 *  POST /api/admin/builds { id, action }           keep | names (hide them) | undo (back to the maker's run) | down
 */

import { cacheUrl } from '../builds.js';
import { BUILD_ID_RE } from '../../../shared/builds.js';
import { isAllowedOrigin, jsonResponse, purgeEdgeCacheUrls, purgeLeaderboardCaches, readBodyWithLimit } from '../../../shared/edge-security.js';
import { BUILTIN_GAME_IDS } from '../../../shared/builtin-games.js';
import { currentJam, pastJams } from '../../../shared/jams.js';
import {
  GAME_ID_RE,
  PUBLIC_GAME_COLUMNS,
  SINGLE_GAME_COLUMNS,
  galleryCacheUrls,
  gameCacheUrls,
  gameFileCacheUrls,
  publicGame,
  safeEqual,
  cleanText,
  PICK_NOTE_MAX,
  utcDay,
  DATABASE_LIMIT_BYTES,
  blockedMakerKey,
  goneFileKey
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

  if (p.length === 1 && p[0] === 'makers' && method === 'GET') {
    const size = (await db.prepare('SELECT 1').all())?.meta?.size_after;
    return jsonResponse({ ok: true, storage: { used: Number(size) || 0, limit: DATABASE_LIMIT_BYTES }, ...(await makerReturn(db, Date.now())) });
  }

  if (p.length === 1 && p[0] === 'games' && method === 'GET') {
    const find = new URL(req.url).searchParams.get('find');
    if (find !== null) {
      const row = GAME_ID_RE.test(find)
        ? await db.prepare(`SELECT ${SINGLE_GAME_COLUMNS}, report_count FROM games WHERE id = ?`).bind(find).first()
        : null;
      return jsonResponse({ ok: true, games: row ? [await foundGame(db, row)] : [], waiting: await waitingCounts(db) });
    }
    const wanted = new URL(req.url).searchParams.get('state');
    const state = ['reported', 'changed', 'listed'].includes(wanted) ? wanted : 'pending';
    const sql = {
      reported: `SELECT ${SINGLE_GAME_COLUMNS}, report_count FROM games WHERE status = 'active' AND report_count > 0 ORDER BY report_count DESC, updated_at DESC LIMIT 100`,
      pending: `SELECT ${SINGLE_GAME_COLUMNS}, report_count FROM games WHERE status = 'active' AND visibility = 'pending' ORDER BY updated_at ASC LIMIT 100`,
      changed: `SELECT ${SINGLE_GAME_COLUMNS}, report_count FROM games WHERE status = 'active' AND visibility = 'listed' AND COALESCE(changed_at, listed_at, 0) > COALESCE(looked_at, 0) ORDER BY COALESCE(changed_at, listed_at, 0) ASC LIMIT 100`,
      // Not yet picked first, newest first: the games waiting for someone to play them.
      listed: `SELECT ${SINGLE_GAME_COLUMNS}, report_count FROM games WHERE status = 'active' AND visibility = 'listed' ORDER BY (picked_at IS NOT NULL), listed_at DESC LIMIT 100`
    }[state];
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
    return jsonResponse({ ok: true, state, games: games.map(g => ({ ...g, reasons: (reasons[g.id] || []).slice(0, 5) })), waiting: await waitingCounts(db) });
  }

  if (p.length === 2 && p[0] === 'games' && GAME_ID_RE.test(p[1]) && method === 'POST') {
    if (!isAllowedOrigin(req, env)) return jsonResponse({ error: 'Cross-origin requests are not permitted.' }, 403);
    const id = p[1];
    const body = await readBodyWithLimit(req, 2048);
    if (!body.ok) return jsonResponse({ error: body.error }, body.status);
    let action = '';
    let note = '';
    try {
      const parsed = JSON.parse(body.text);
      action = String(parsed?.action || '');
      note = cleanText(parsed?.note, PICK_NOTE_MAX);
    } catch (_) {}
    if (action === 'pick' && !note) return jsonResponse({ error: 'Say in one line why this game is worth playing.' }, 400);
    if (action === 'block' || action === 'unblock') return blockMaker(db, id, action === 'block');
    const now = Date.now();
    const statements = {
      approve: ["UPDATE games SET visibility = 'listed', listed_at = COALESCE(listed_at, ?), looked_at = ?, report_count = 0 WHERE id = ? AND status = 'active'", [now, now, id]],
      seen: ["UPDATE games SET looked_at = ? WHERE id = ? AND status = 'active'", [now, id]],
      reject: ["UPDATE games SET visibility = 'rejected', picked_at = NULL, pick_note = NULL WHERE id = ? AND status = 'active'", [id]],
      unlist: ["UPDATE games SET visibility = 'unlisted', picked_at = NULL, pick_note = NULL WHERE id = ? AND status = 'active'", [id]],
      remove: ["UPDATE games SET status = 'removed', visibility = 'rejected', picked_at = NULL, pick_note = NULL WHERE id = ?", [id]],
      restore: ["UPDATE games SET report_count = 0 WHERE id = ? AND status = 'active'", [id]],
      // Only a listed game can be picked; unlisting or removing a game drops its pick.
      pick: ["UPDATE games SET picked_at = COALESCE(picked_at, ?), pick_note = ?, looked_at = ? WHERE id = ? AND status = 'active' AND visibility = 'listed'", [now, note, now, id]],
      unpick: ["UPDATE games SET picked_at = NULL, pick_note = NULL WHERE id = ?", [id]]
    };
    const stmt = statements[action];
    if (!stmt) return jsonResponse({ error: 'Unknown action.' }, 400);
    const before = await db.prepare('SELECT id, build_hash, cover_version FROM games WHERE id = ?').bind(id).first();
    const res = await db.prepare(stmt[0]).bind(...stmt[1]).run();
    // What was taken away is gone for good: the file, its picture and its scores
    if (action === 'remove') {
      await db.batch([
        db.prepare('DELETE FROM game_files WHERE game_id = ?').bind(id),
        db.prepare('DELETE FROM game_covers WHERE game_id = ?').bind(id),
        db.prepare('DELETE FROM best_daily_scores WHERE game_id = ?').bind(`u:${id}`),
        // The very same file does not come back under another name
        ...(before ? [db.prepare('INSERT OR REPLACE INTO meta_counters (key, val) VALUES (?, 1)').bind(goneFileKey(before.build_hash))] : [])
      ]);
    }
    if (action === 'approve' || action === 'restore') {
      await db.prepare('DELETE FROM game_reports WHERE game_id = ?').bind(id).run();
    }
    const origin = new URL(req.url).origin;
    const row = await db.prepare(`SELECT ${PUBLIC_GAME_COLUMNS} FROM games WHERE id = ?`).bind(id).first();
    const creatorUrl = row?.creator_id ? [`${origin}/api/creators/${encodeURIComponent(row.creator_id)}`] : [];
    // The gallery page's crawlable copy leads with Picks, and the game page shows its pick.
    const pages = [`${origin}/explore`, `${origin}/g/${encodeURIComponent(id)}`];
    const files = action === 'remove' && before ? gameFileCacheUrls(origin, before) : [];
    await purgeEdgeCacheUrls(env, [...files, ...Object.values(gameCacheUrls(origin, id)), ...galleryCacheUrls(origin, [row?.tool]), ...creatorUrl, ...pages]);
    return jsonResponse({ ok: Number(res?.meta?.changes || 0) > 0, action, game: publicGame(row) });
  }

  if (p.length === 1 && p[0] === 'scores') return scoreBoards(context, db, method);
  if (p.length === 1 && p[0] === 'builds') return builds(context, db, method);

  return jsonResponse({ error: 'Not found.' }, 404);
}

/** Players' roads and traps that somebody reported: keep one, hide the names on it, or take it down for good. */
async function builds(context, db, method) {
  const { request: req, env } = context;
  if (method === 'GET') {
    const { results = [] } = await db.prepare(
      'SELECT id, game_id AS game, plan, player_name AS "by", best, best_name AS bestBy, finished, likes, flags, state FROM builds WHERE flags > 0 AND state != 2 ORDER BY (state = 1) DESC, flags DESC LIMIT 100'
    ).all();
    return jsonResponse({ ok: true, builds: results, waiting: await waitingCounts(db) });
  }
  if (method !== 'POST') return jsonResponse({ error: 'Not found.' }, 404);
  if (!isAllowedOrigin(req, env)) return jsonResponse({ error: 'Cross-origin requests are not permitted.' }, 403);
  const body = await readBodyWithLimit(req, 1024);
  if (!body.ok) return jsonResponse({ error: body.error }, body.status);
  let said = {};
  try { said = JSON.parse(body.text) || {}; } catch (_) {}
  const id = String(said.id || '');
  const change = { keep: 'state = 3, flags = 0', names: "player_name = CASE WHEN device_id = '*nexoraplay' THEN player_name ELSE 'Player' END, best_name = 'Player'", undo: 'best = first, best_name = player_name, ghost = first_ghost', down: "state = 2, ghost = ''" }[said.action];
  if (!BUILD_ID_RE.test(id) || !change) return jsonResponse({ error: 'Unknown action.' }, 400);
  const row = await db.prepare('SELECT game_id FROM builds WHERE id = ?').bind(id).first();
  if (!row) return jsonResponse({ error: 'No such build.' }, 404);
  await db.prepare(`UPDATE builds SET ${change} WHERE id = ?`).bind(id).run();
  // Whoever cheated may drive again, and their made-up run no longer counts as theirs
  if (said.action === 'undo') await db.prepare('DELETE FROM build_marks WHERE build = ? AND device_id != (SELECT device_id FROM builds WHERE id = ?)').bind(id, id).run();
  const origin = new URL(req.url).origin;
  await purgeEdgeCacheUrls(env, [id, `${row.game_id}-new-0`, `${row.game_id}-liked-0`].map((of) => cacheUrl(origin, of)));
  return jsonResponse({ ok: true });
}

/** How many games wait in each queue, for the numbers on the tabs. */
async function waitingCounts(db) {
  const row = await db.prepare(
    "SELECT SUM(visibility = 'pending') AS pending, SUM(report_count > 0) AS reported, "
    + "SUM(visibility = 'listed' AND COALESCE(changed_at, listed_at, 0) > COALESCE(looked_at, 0)) AS changed "
    + "FROM games WHERE status = 'active' AND (visibility IN ('pending', 'listed') OR report_count > 0)"
  ).first();
  const builds = await db.prepare('SELECT COUNT(*) AS n FROM builds WHERE flags > 0 AND state != 2').first();
  return { pending: Number(row?.pending) || 0, changed: Number(row?.changed) || 0, reported: Number(row?.reported) || 0, builds: Number(builds?.n) || 0 };
}

/** One game a moderator asked for by its link, with what is needed to decide about its maker. */
async function foundGame(db, row) {
  const others = await db.prepare("SELECT id FROM games WHERE creator_id = ? AND status = 'active' AND id != ? ORDER BY updated_at DESC LIMIT 200").bind(row.creator_id, row.id).all();
  const blocked = await db.prepare('SELECT val FROM meta_counters WHERE key = ?').bind(blockedMakerKey(row.creator_id)).first();
  return {
    ...publicGame(row),
    reports: Number(row.report_count) || 0,
    removed: row.status !== 'active',
    blocked: Boolean(Number(blocked?.val)),
    otherGames: (others?.results || []).map((g) => g.id)
  };
}

/** A blocked maker keeps what is up until a moderator removes it, and can publish nothing new. */
async function blockMaker(db, id, block) {
  const row = await db.prepare('SELECT creator_id FROM games WHERE id = ?').bind(id).first();
  if (!row) return jsonResponse({ error: 'Game not found.' }, 404);
  const key = blockedMakerKey(row.creator_id);
  if (block) await db.prepare('INSERT OR REPLACE INTO meta_counters (key, val) VALUES (?, 1)').bind(key).run();
  else await db.prepare('DELETE FROM meta_counters WHERE key = ?').bind(key).run();
  return jsonResponse({ ok: true, action: block ? 'block' : 'unblock' });
}

/** A board of a built-in game by its slug, or today's board of a maker's game by its id. */
async function scoreBoards(context, db, method) {
  const { request: req, env } = context;
  const url = new URL(req.url);
  const known = (game) => (BUILTIN_GAME_IDS.has(game) ? game : GAME_ID_RE.test(game) ? `u:${game}` : '');

  if (method === 'GET') {
    const board = known(url.searchParams.get('game') || '');
    if (!board) return jsonResponse({ error: 'Unknown game.' }, 400);
    const daily = board.startsWith('u:') || url.searchParams.get('scope') === 'daily';
    const res = daily
      ? await db.prepare('SELECT device_id, player_name, score, achieved_at FROM best_daily_scores WHERE game_id = ? AND seed = ? ORDER BY score DESC, achieved_at ASC LIMIT 25').bind(board, utcDay()).all()
      : await db.prepare('SELECT device_id, player_name, score, achieved_at FROM best_scores WHERE game_id = ? ORDER BY score DESC, achieved_at ASC LIMIT 25').bind(board).all();
    return jsonResponse({
      ok: true,
      scope: daily ? 'daily' : 'all',
      rows: (res?.results || []).map((r, i) => ({ rank: i + 1, device: r.device_id, name: r.player_name, score: Number(r.score) || 0, at: Number(r.achieved_at) || 0 }))
    });
  }

  if (method === 'POST') {
    if (!isAllowedOrigin(req, env)) return jsonResponse({ error: 'Cross-origin requests are not permitted.' }, 403);
    const body = await readBodyWithLimit(req, 1024);
    if (!body.ok) return jsonResponse({ error: body.error }, body.status);
    let parsed = null;
    try { parsed = JSON.parse(body.text); } catch (_) {}
    const board = known(String(parsed?.game || ''));
    const device = String(parsed?.device || '');
    if (!board || !/^[\w-]{8,64}$/.test(device)) return jsonResponse({ error: 'Unknown score.' }, 400);
    const gone = await db.batch(['best_scores', 'best_daily_scores'].map((table) =>
      db.prepare(`DELETE FROM ${table} WHERE game_id = ? AND device_id = ?`).bind(board, device)));
    if (board.startsWith('u:')) {
      const kept = gameCacheUrls(url.origin, board.slice(2));
      await purgeEdgeCacheUrls(env, [`${kept.board}?day=${utcDay()}`, kept.page]);
    } else {
      await purgeLeaderboardCaches(env, url.origin, board, { dailySeed: utcDay() });
    }
    return jsonResponse({ ok: true, removed: gone.reduce((n, r) => n + Number(r?.meta?.changes || 0), 0) });
  }

  return jsonResponse({ error: 'Method not allowed.' }, 405);
}

const DAY_MS = 86400000;

/**
 * The numbers that say whether Nexora is working, from rows it already keeps (no visitor tracking):
 *  - makers: everyone who published a game;
 *  - back_after_7_days / back_after_30_days: makers who published another game at least 7 or 30
 *    days after their first one ("does anyone come back with a second piece of work?");
 *  - old_game_likes_30d: likes given in the last 30 days to games made more than 30 days before
 *    the like (do players still pick up older games?);
 *  - shared_prompts / makers_sharing_prompts: games that show their prompt, and their makers
 *    (do makers give something back to the community, beyond the game?);
 *  - themes: entries and distinct makers for the last 8 weekly themes.
 * Visits and plays are left out on purpose: they are easy to inflate and say little.
 */
export async function makerReturn(db, now) {
  const m = await db.prepare(
    `SELECT COUNT(*) AS makers,
            SUM(CASE WHEN last_at - first_at >= ? THEN 1 ELSE 0 END) AS back7,
            SUM(CASE WHEN last_at - first_at >= ? THEN 1 ELSE 0 END) AS back30,
            SUM(CASE WHEN games >= 2 THEN 1 ELSE 0 END) AS two_or_more
       FROM (SELECT creator_id, MIN(created_at) AS first_at, MAX(created_at) AS last_at, COUNT(*) AS games
               FROM games WHERE status = 'active' GROUP BY creator_id)`
  ).bind(7 * DAY_MS, 30 * DAY_MS).first();
  const l = await db.prepare(
    `SELECT COUNT(*) AS n FROM game_likes gl JOIN games g ON g.id = gl.game_id
      WHERE gl.created_at >= ? AND gl.created_at - g.created_at >= ?`
  ).bind(now - 30 * DAY_MS, 30 * DAY_MS).first();
  const p = await db.prepare(
    "SELECT COUNT(*) AS games, COUNT(DISTINCT creator_id) AS makers FROM games WHERE status = 'active' AND COALESCE(prompt, '') <> ''"
  ).first();
  const weeks = [currentJam(now), ...pastJams(now, 7)].filter(Boolean);
  const themes = [];
  for (const w of weeks) {
    const r = await db.prepare(
      "SELECT COUNT(*) AS entries, COUNT(DISTINCT creator_id) AS makers FROM games WHERE jam = ? AND status = 'active'"
    ).bind(w.id).first();
    themes.push({ id: w.id, theme: w.theme, entries: Number(r?.entries) || 0, makers: Number(r?.makers) || 0 });
  }
  return {
    makers: Number(m?.makers) || 0,
    made_two_or_more: Number(m?.two_or_more) || 0,
    back_after_7_days: Number(m?.back7) || 0,
    back_after_30_days: Number(m?.back30) || 0,
    old_game_likes_30d: Number(l?.n) || 0,
    shared_prompts: Number(p?.games) || 0,
    makers_sharing_prompts: Number(p?.makers) || 0,
    themes
  };
}
