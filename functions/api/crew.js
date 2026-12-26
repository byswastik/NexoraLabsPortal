/**
 * Cloudflare Pages Function: `POST /api/crew`
 *
 * A crew is a handful of friends with their own table for today's game. Nobody has an account: the code in
 * the link lets a device in, and leaving is one press.
 *
 *  { do: 'make', deviceId, playerName }          a new crew, named after its maker
 *  { do: 'join', crew, deviceId, playerName }    in, or a new name for somebody who is
 *  { do: 'see', crew, deviceId, playerName }     the tables for a member; name and size for anybody with the link
 *  { do: 'leave', crew, deviceId }
 */

import {
  checkAndIncrementRateLimit,
  corsHeadersForOrigin,
  enforceEdgeSecrets,
  getClientIp,
  isAllowedOrigin,
  jsonResponse,
  optionsPreflightResponse,
  readBodyWithLimit
} from '../../shared/edge-security.js';
import { randomId } from '../../shared/games-core.js';
import { lastWeek, weekSoFar } from '../../shared/today-order.js';
import { weekTable } from '../../shared/crew-table.js';
import { sanitizePlayerName } from './scores.js';

export const MAX_CREW = 30;
export const MAX_CREW_CHANGES_PER_HOUR = 20;
const CODE_RE = /^[A-Za-z0-9_-]{10}$/;
const DEVICE_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

export async function onRequestOptions(context) {
  return optionsPreflightResponse(context?.request, context?.env, 'POST, OPTIONS');
}

export async function onRequestGet() {
  return jsonResponse({ error: 'Method not allowed. Use POST /api/crew.' }, 405, { Allow: 'POST, OPTIONS' });
}

export async function onRequestPost(context) {
  const { request: req, env = {} } = context;
  const answer = (body, status = 200) => jsonResponse(body, status, corsHeadersForOrigin(req, env));
  if (!isAllowedOrigin(req, env)) return jsonResponse({ error: 'Origin not authorized.' }, 403);
  const secretError = enforceEdgeSecrets(req, env, { rateSalt: true });
  if (secretError) return secretError;
  const db = env.DB;
  if (!db) return answer({ error: 'The server has no database.' }, 503);

  const read = await readBodyWithLimit(req, 1024);
  if (!read.ok) return answer({ error: read.error }, read.status);
  let said;
  try { said = JSON.parse(read.text); } catch (_) { said = null; }
  if (!said || typeof said !== 'object') return answer({ error: 'Malformed JSON body.' }, 400);

  const what = String(said.do || '');
  const device = typeof said.deviceId === 'string' ? said.deviceId.trim() : '';
  if (!DEVICE_ID_RE.test(device)) return answer({ error: 'Invalid or missing deviceId.' }, 400);
  if (!['make', 'join', 'see', 'leave'].includes(what)) return answer({ error: 'Unknown request.' }, 400);
  const name = sanitizePlayerName(said.playerName) || 'Player';
  let code = typeof said.crew === 'string' ? said.crew : '';
  if (what !== 'make' && !CODE_RE.test(code)) return answer({ error: 'No such crew.' }, 404);

  try {
    if (what !== 'see') {
      const rate = await checkAndIncrementRateLimit(db, getClientIp(req, env), env, { scope: 'crew', maxPerHour: MAX_CREW_CHANGES_PER_HOUR, req });
      if (!rate.allowed) return answer({ error: 'Too many requests. Please try again in an hour.' }, 429);
    }
    const now = Date.now();
    if (what === 'make') {
      code = randomId(10);
      await db.batch([
        db.prepare('INSERT INTO crews (code, name, created_at) VALUES (?, ?, ?)').bind(code, name, now),
        db.prepare('INSERT INTO crew_members (crew, device_id, player_name, joined_at) VALUES (?, ?, ?, ?)').bind(code, device, name, now)
      ]);
      return answer(await tables(db, code, name, device));
    }
    if (what === 'leave') {
      await db.prepare('DELETE FROM crew_members WHERE crew = ? AND device_id = ?').bind(code, device).run();
      return answer({ ok: true });
    }

    const crew = await db.prepare('SELECT name FROM crews WHERE code = ?').bind(code).first();
    if (!crew) return answer({ error: 'No such crew.' }, 404);
    const mine = await db.prepare('SELECT player_name FROM crew_members WHERE crew = ? AND device_id = ?').bind(code, device).first();
    if (what === 'join' && !mine) {
      // Counted in the same step, so two friends at once cannot both take the last place
      const res = await db.prepare(
        'INSERT INTO crew_members (crew, device_id, player_name, joined_at) SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM crew_members WHERE crew = ?) < ?'
      ).bind(code, device, name, now, code, MAX_CREW).run();
      if (!Number(res?.meta?.changes)) return answer({ error: `A crew has room for ${MAX_CREW} players.` }, 409);
    } else if (mine && mine.player_name !== name && said.playerName) {
      await db.prepare('UPDATE crew_members SET player_name = ? WHERE crew = ? AND device_id = ?').bind(name, code, device).run();
    } else if (!mine) {
      const size = await db.prepare('SELECT COUNT(*) AS n FROM crew_members WHERE crew = ?').bind(code).first();
      return answer({ ok: true, member: false, crew: { code, name: crew.name, size: Number(size?.n) || 0 } });
    }
    return answer(await tables(db, code, crew.name, device));
  } catch (err) {
    console.error(JSON.stringify({ level: 'error', event: 'crew_error', error: String(err?.message || err) }));
    return answer({ error: 'Unable to read the crew.' }, 503);
  }
}

/** Today's places and the week's, without naming any device: only the asker's own row is marked. */
async function tables(db, code, crewName, device) {
  const days = weekSoFar();
  const before = lastWeek();
  const [who, ...scores] = await db.batch([
    db.prepare('SELECT device_id AS id, player_name AS name FROM crew_members WHERE crew = ? ORDER BY joined_at LIMIT ?').bind(code, MAX_CREW),
    // CROSS JOIN keeps this order: the crew's few devices first, then each one's score. The other way round reads everybody's day.
    ...[...before, ...days].map((d) => db.prepare(
      'SELECT b.device_id AS id, b.score AS score, b.achieved_at AS at FROM crew_members m CROSS JOIN best_daily_scores b WHERE m.crew = ? AND b.game_id = ? AND b.seed = ? AND b.device_id = m.device_id'
    ).bind(code, d.gameId, d.key))
  ]);
  const members = who.results || [];
  const plain = (list) => list.map((r) => (r.results || []).map((s) => ({ id: s.id, score: Number(s.score) || 0 })));
  const played = scores.slice(before.length);
  const past = weekTable(members, plain(scores.slice(0, before.length)));
  const names = new Map(members.map((m) => [m.id, m.name]));
  const today = (played[played.length - 1].results || []).slice().sort((a, b) => b.score - a.score || a.at - b.at);
  const seen = new Set(today.map((s) => s.id));
  const mark = (id) => (id === device ? { you: true } : {});
  return {
    ok: true,
    member: true,
    crew: { code, name: crewName, size: members.length },
    today: {
      gameId: days[days.length - 1].gameId,
      places: today.map((s) => ({ name: names.get(s.id), score: Number(s.score) || 0, ...mark(s.id) })),
      waiting: members.filter((m) => !seen.has(m.id)).map((m) => ({ name: m.name, ...mark(m.id) }))
    },
    week: {
      from: days[0].key,
      places: weekTable(members, plain(played))
        .map(({ id, name, points, days: count, won }) => ({ name, points, days: count, won, ...mark(id) })),
      // Somebody has won a week once at least two played in it
      last: past[1]?.points ? { name: past[0].name, points: past[0].points, ...mark(past[0].id) } : null
    }
  };
}
