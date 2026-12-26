/**
 * Cloudflare Pages Function: `/api/builds`
 *
 * Roads and traps built by players, open to everybody. A build comes in only with a finished run on it, so
 * each one is known to be possible. The circuits of Sunset Micro-Drift are here from the start, each with the
 * fastest lap in the world and its ghost. Results come from the game in the browser: good for bragging, not for prizes.
 *
 *  GET  ?game=neon-drift-3d&sort=new|liked&page=0     a page of them
 *  GET  ?newest=1                                     the newest road, room, trap and hidden word, for the home page
 *  GET  ?id=abcdefgh                                  one, with the best driver's ghost car
 *  POST { do: 'add', game, plan, result, ghost?, deviceId, playerName }
 *  POST { do: 'done', id, result, ghost?, deviceId, playerName }      a finished run on somebody's build
 *  POST { do: 'mine', deviceId }                                       what this device has put up
 *  POST { do: 'like' | 'unlike' | 'flag' | 'remove', id, deviceId }
 */

import {
  checkAndIncrementRateLimit,
  corsHeadersForOrigin,
  enforceEdgeSecrets,
  getClientIp,
  isAllowedOrigin,
  jsonResponse,
  matchEdgeCache,
  optionsPreflightResponse,
  purgeEdgeCacheUrls,
  putEdgeCache,
  readBodyWithLimit
} from '../../shared/edge-security.js';
import { beats, BUILD_ID_RE, BUILD_KINDS, cleanGhost, cleanPlan, cleanResult, hiddenWord, lapIsTrue, NOT_FOUND, roomIsTrue, wordClues } from '../../shared/builds.js';
import { everydayWords } from '../../shared/everyday-words.js';
import { randomId } from '../../shared/games-core.js';
import { sanitizePlayerName } from './scores.js';

export const PAGE_SIZE = 24;
export const MAX_BUILDS = 40;
export const FLAGS_TO_HIDE = 3;
const LIMITS = { add: 12, done: 120, like: 90, flag: 20, mine: 90 };
const FRESH = 'public, max-age=30, s-maxage=60';
const DEVICE_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const HOME_KINDS = ['neon-drift-3d', 'glitch-dungeon', 'draw-to-smash', 'laser-path', 'word-block'];
const SHOWN = 'id, game_id AS game, plan, player_name AS by, made_at AS at, best, best_name AS bestBy, finished, likes';

export async function onRequestOptions(context) {
  return optionsPreflightResponse(context?.request, context?.env, 'GET, POST, OPTIONS');
}

export async function onRequestGet(context) {
  const { request: req, env = {} } = context;
  const url = new URL(req.url);
  const db = env.DB;
  if (!db) return jsonResponse({ error: 'The server has no database.' }, 503);
  // The builds somebody holds a record on, to see whether it still stands
  if (url.searchParams.has('ids')) {
    const ids = [...new Set(url.searchParams.get('ids').split(','))].filter((x) => BUILD_ID_RE.test(x)).slice(0, 20);
    if (!ids.length) return jsonResponse({ ok: true, builds: [] });
    try {
      const { results = [] } = await db.prepare(`SELECT ${SHOWN} FROM builds WHERE id IN (${ids.map(() => '?').join(',')}) AND state != 2`).bind(...ids).all();
      return jsonResponse({ ok: true, builds: results }, 200, { 'Cache-Control': 'private, max-age=60' });
    } catch (err) {
      console.error(JSON.stringify({ level: 'error', event: 'builds_error', error: String(err?.message || err) }));
      return jsonResponse({ error: 'Unable to read the builds.' }, 503);
    }
  }
  const id = url.searchParams.get('id') || '';
  const game = url.searchParams.get('game') || '';
  const liked = url.searchParams.get('sort') === 'liked';
  const page = Math.min(40, Math.max(0, Math.floor(Number(url.searchParams.get('page')) || 0)));
  const newest = url.searchParams.has('newest');
  if (!newest && (id ? !BUILD_ID_RE.test(id) : !BUILD_KINDS[game])) return jsonResponse({ error: 'No such build.' }, 404);

  // One question a minute for each page, however many people look at it
  const key = cacheUrl(url.origin, newest ? 'newest' : id || `${game}-${liked ? 'liked' : 'new'}-${page}`);
  const had = await matchEdgeCache(env, key);
  if (had) return had;
  try {
    let body;
    if (newest) {
      const each = await db.batch(HOME_KINDS.map((kind) => db.prepare(
        `SELECT ${SHOWN} FROM builds WHERE game_id = ? AND state IN (0, 3) ORDER BY made_at DESC LIMIT 1`
      ).bind(kind)));
      body = { ok: true, builds: each.flatMap((r) => r.results || []) };
    } else if (id) {
      const build = await db.prepare(`SELECT ${SHOWN}, ghost FROM builds WHERE id = ? AND state != 2`).bind(id).first();
      if (!build) return jsonResponse({ error: 'No such build.' }, 404);
      body = { ok: true, build };
    } else {
      const { results = [] } = await db.prepare(
        `SELECT ${SHOWN} FROM builds WHERE game_id = ? AND state IN (0, 3) ORDER BY ${liked ? 'likes DESC, finished DESC' : 'made_at DESC'} LIMIT ? OFFSET ?`
      ).bind(game, PAGE_SIZE + 1, page * PAGE_SIZE).all();
      body = { ok: true, builds: results.slice(0, PAGE_SIZE), more: results.length > PAGE_SIZE };
    }
    const res = jsonResponse(body, 200, { 'Cache-Control': FRESH });
    await putEdgeCache(context, key, res.clone());
    return res;
  } catch (err) {
    console.error(JSON.stringify({ level: 'error', event: 'builds_error', error: String(err?.message || err) }));
    return jsonResponse({ error: 'Unable to read the builds.' }, 503);
  }
}

export async function onRequestPost(context) {
  const { request: req, env = {} } = context;
  const answer = (body, status = 200) => jsonResponse(body, status, corsHeadersForOrigin(req, env));
  if (!isAllowedOrigin(req, env)) return jsonResponse({ error: 'Origin not authorized.' }, 403);
  const secretError = enforceEdgeSecrets(req, env, { rateSalt: true });
  if (secretError) return secretError;
  const db = env.DB;
  if (!db) return answer({ error: 'The server has no database.' }, 503);

  const read = await readBodyWithLimit(req, 4096);
  if (!read.ok) return answer({ error: read.error }, read.status);
  let said;
  try { said = JSON.parse(read.text); } catch (_) { said = null; }
  if (!said || typeof said !== 'object') return answer({ error: 'Malformed JSON body.' }, 400);

  const what = String(said.do || '');
  const device = typeof said.deviceId === 'string' ? said.deviceId.trim() : '';
  if (!DEVICE_ID_RE.test(device)) return answer({ error: 'Invalid or missing deviceId.' }, 400);
  if (!['add', 'done', 'like', 'unlike', 'flag', 'remove', 'mine'].includes(what)) return answer({ error: 'Unknown request.' }, 400);
  const id = typeof said.id === 'string' ? said.id : '';
  if (what !== 'add' && what !== 'mine' && !BUILD_ID_RE.test(id)) return answer({ error: 'No such build.' }, 404);
  const name = sanitizePlayerName(said.playerName) || 'Player';
  const origin = new URL(req.url).origin;

  try {
    const scope = what === 'unlike' ? 'like' : what === 'remove' ? 'add' : what;
    const rate = await checkAndIncrementRateLimit(db, getClientIp(req, env), env, { scope: `build_${scope}`, maxPerHour: LIMITS[scope], req });
    if (!rate.allowed) return answer({ error: 'Too many requests. Please try again in an hour.' }, 429);

    if (what === 'mine') {
      const { results = [] } = await db.prepare(`SELECT ${SHOWN} FROM builds WHERE device_id = ? AND state != 2 ORDER BY made_at DESC LIMIT ${MAX_BUILDS}`).bind(device).all();
      return answer({ ok: true, builds: results });
    }

    if (what === 'add') {
      const game = String(said.game || '');
      if (BUILD_KINDS[game]?.kind === 'lap') return answer({ error: 'Nobody adds circuits.' }, 400);
      const plan = cleanPlan(game, said.plan);
      // Whoever hides a word knows it: nobody has found it yet
      const hidden = BUILD_KINDS[game]?.kind === 'word';
      if (hidden && plan && ![hiddenWord(plan), ...wordClues(plan)].every((w) => everydayWords().has(w))) return answer({ error: 'Only everyday words can be hidden.' }, 400);
      const result = plan ? (hidden ? NOT_FOUND : cleanResult(game, plan, said.result)) : null;
      const way = cleanGhost(game, said.ghost);
      if (result === null || (BUILD_KINDS[game].kind === 'room' && !(way && roomIsTrue(plan, result, way)))) return answer({ error: 'A build needs a finished run.' }, 400);
      const twin = await db.prepare('SELECT id, state FROM builds WHERE game_id = ? AND plan = ?').bind(game, plan).first();
      if (twin) return twin.state === 2 ? answer({ error: 'This build was taken down.' }, 403) : answer({ ok: true, id: twin.id, twin: true });
      const mine = await db.prepare('SELECT COUNT(*) AS n FROM builds WHERE device_id = ?').bind(device).first();
      if (Number(mine?.n) >= MAX_BUILDS) return answer({ error: `You can show up to ${MAX_BUILDS} builds.` }, 409);
      const fresh = randomId(8);
      await db.batch([
        db.prepare('INSERT INTO builds (id, game_id, plan, device_id, player_name, made_at, best, best_name, ghost, first, first_ghost, finished) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?7, ?9, ?10)')
          .bind(fresh, game, plan, device, name, Date.now(), result, name, way, hidden ? 0 : 1),
        db.prepare('INSERT INTO build_marks (build, device_id, result) VALUES (?, ?, ?)').bind(fresh, device, result)
      ]);
      await purgeEdgeCacheUrls(env, [cacheUrl(origin, `${game}-new-0`), cacheUrl(origin, 'newest')]);
      return answer({ ok: true, id: fresh });
    }

    const build = await db.prepare('SELECT game_id, plan, device_id, best, best_name, finished, likes, flags, state FROM builds WHERE id = ?').bind(id).first();
    if (!build || build.state === 2) return answer({ error: 'No such build.' }, 404);
    const mark = await db.prepare('SELECT result, liked, flagged FROM build_marks WHERE build = ? AND device_id = ?').bind(id, device).first();
    const one = [cacheUrl(origin, id)];

    if (what === 'done') {
      const result = cleanResult(build.game_id, build.plan, said.result);
      const ghost = cleanGhost(build.game_id, said.ghost);
      // A lap and a run through a room bring the way they went, and it has to fit
      const wayIsTrue = { lap: lapIsTrue, room: roomIsTrue }[BUILD_KINDS[build.game_id].kind];
      if (result === null || (wayIsTrue && !(ghost && wayIsTrue(build.plan, result, ghost)))) return answer({ error: 'That result cannot be.' }, 400);
      const first = mark?.result === null || mark?.result === undefined;
      // A word is found once, and not by the one who hid it
      if (BUILD_KINDS[build.game_id].kind === 'word' && (result >= NOT_FOUND || !first || build.device_id === device)) {
        return answer({ ok: true, record: false, yours: first || build.device_id === device ? null : mark.result, best: build.best, bestBy: build.best_name, finished: Number(build.finished) });
      }
      const record = beats(build.game_id, result, build.best);
      const better = beats(build.game_id, result, mark?.result);
      // Nothing is written for a run that changes nothing
      if (better) {
        const steps = [
          db.prepare('INSERT INTO build_marks (build, device_id, result) VALUES (?, ?, ?) ON CONFLICT (build, device_id) DO UPDATE SET result = excluded.result').bind(id, device, result)
        ];
        if (record) steps.push(db.prepare('UPDATE builds SET best = ?, best_name = ?, ghost = ?, finished = finished + ? WHERE id = ?').bind(result, name, ghost, first ? 1 : 0, id));
        else if (first) steps.push(db.prepare('UPDATE builds SET finished = finished + 1 WHERE id = ?').bind(id));
        await db.batch(steps);
        if (record) await purgeEdgeCacheUrls(env, one);
      }
      return answer({
        ok: true, record, yours: better ? result : mark.result,
        best: record ? result : build.best, bestBy: record ? name : build.best_name, finished: Number(build.finished) + (first ? 1 : 0)
      });
    }

    if (what === 'like' || what === 'unlike') {
      const on = what === 'like' ? 1 : 0;
      const changed = Number(mark?.liked || 0) !== on;
      if (changed) {
        await db.batch([
          db.prepare('INSERT INTO build_marks (build, device_id, liked) VALUES (?, ?, ?) ON CONFLICT (build, device_id) DO UPDATE SET liked = excluded.liked').bind(id, device, on),
          db.prepare('UPDATE builds SET likes = MAX(0, likes + ?) WHERE id = ?').bind(on ? 1 : -1, id)
        ]);
        await purgeEdgeCacheUrls(env, one);
      }
      return answer({ ok: true, liked: Boolean(on), likes: Math.max(0, Number(build.likes) + (changed ? (on ? 1 : -1) : 0)) });
    }

    if (what === 'flag') {
      if (!mark?.flagged) {
        const flags = Number(build.flags) + 1;
        await db.batch([
          db.prepare('INSERT INTO build_marks (build, device_id, flagged) VALUES (?, ?, 1) ON CONFLICT (build, device_id) DO UPDATE SET flagged = 1').bind(id, device),
          // A few different people hide it from the lists until a person has looked; one already looked at stays
          db.prepare('UPDATE builds SET flags = flags + 1, state = ? WHERE id = ?').bind(build.state === 0 && flags >= FLAGS_TO_HIDE ? 1 : build.state, id)
        ]);
      }
      return answer({ ok: true });
    }

    // remove: only its maker
    if (build.device_id !== device) return answer({ error: 'Only its maker can take it down.' }, 403);
    await db.batch([
      db.prepare('DELETE FROM build_marks WHERE build = ?').bind(id),
      db.prepare('DELETE FROM builds WHERE id = ?').bind(id)
    ]);
    await purgeEdgeCacheUrls(env, [...one, cacheUrl(origin, 'newest'), cacheUrl(origin, `${build.game_id}-new-0`), cacheUrl(origin, `${build.game_id}-liked-0`)]);
    return answer({ ok: true });
  } catch (err) {
    console.error(JSON.stringify({ level: 'error', event: 'builds_error', error: String(err?.message || err) }));
    return answer({ error: 'Unable to save that.' }, 503);
  }
}

export const cacheUrl = (origin, what) => `${origin}/api/builds?of=${what}`;
