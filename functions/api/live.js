/**
 * Cloudflare Pages Function: `POST /api/live`
 *
 * Playing a friend on another device. The server only introduces the two: the guest leaves an offer in the
 * host's room, the host leaves an answer, and the browsers connect to each other (WebRTC). No move of the
 * game ever comes through here.
 *
 *  { do: 'open', game, name }                 a room and the key that only its host knows
 *  { do: 'join', code, name, offer }          the guest is at the door; a second try replaces the first
 *  { do: 'host', code, key }                  has somebody come? their name and offer
 *  { do: 'answer', code, key, guest, answer } for that guest and no other
 *  { do: 'guest', code, key }                 the host's answer, once: the room is then empty again
 *  { do: 'close', code, key }                 the host has gone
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
import { sanitizePlayerName } from './scores.js';

export const ROOM_MS = 3_600_000;
export const MAX_ROOMS_PER_HOUR = 30;
export const MAX_JOINS_PER_HOUR = 60;
const MAX_SDP = 6000;
const CODE_RE = /^[A-Za-z0-9_-]{10}$/;
const KEY_RE = /^[A-Za-z0-9_-]{20}$/;
const GAME_RE = /^[A-Za-z0-9_-]{3,40}$/;
const sdp = (text) => (typeof text === 'string' && text.length <= MAX_SDP && text.startsWith('v=0') && !/[^\r\n\x20-\x7e]/.test(text) ? text : '');

export async function onRequestOptions(context) {
  return optionsPreflightResponse(context?.request, context?.env, 'POST, OPTIONS');
}

export async function onRequestGet() {
  return jsonResponse({ error: 'Method not allowed. Use POST /api/live.' }, 405, { Allow: 'POST, OPTIONS' });
}

export async function onRequestPost(context) {
  const { request: req, env = {} } = context;
  const answer = (body, status = 200) => jsonResponse(body, status, corsHeadersForOrigin(req, env));
  if (!isAllowedOrigin(req, env)) return jsonResponse({ error: 'Origin not authorized.' }, 403);
  const secretError = enforceEdgeSecrets(req, env, { rateSalt: true });
  if (secretError) return secretError;
  const db = env.DB;
  if (!db) return answer({ error: 'The server has no database.' }, 503);

  const read = await readBodyWithLimit(req, 8192);
  if (!read.ok) return answer({ error: read.error }, read.status);
  let said;
  try { said = JSON.parse(read.text); } catch (_) { said = null; }
  if (!said || typeof said !== 'object') return answer({ error: 'Malformed JSON body.' }, 400);

  const what = String(said.do || '');
  if (!['open', 'join', 'host', 'answer', 'guest', 'close'].includes(what)) return answer({ error: 'Unknown request.' }, 400);
  const code = typeof said.code === 'string' && CODE_RE.test(said.code) ? said.code : '';
  const key = typeof said.key === 'string' && KEY_RE.test(said.key) ? said.key : '';
  const name = sanitizePlayerName(said.name) || 'Player';
  const now = Date.now();
  const gone = () => answer({ error: 'This invitation is over.' }, 404);

  try {
    if (what === 'open' || what === 'join') {
      const rate = await checkAndIncrementRateLimit(db, getClientIp(req, env), env, { scope: `live-${what}`, maxPerHour: what === 'open' ? MAX_ROOMS_PER_HOUR : MAX_JOINS_PER_HOUR, req });
      if (!rate.allowed) return answer({ error: 'Too many requests. Please try again in an hour.' }, 429);
    }
    if (what === 'open') {
      const game = String(said.game || '');
      if (!GAME_RE.test(game)) return answer({ error: 'Unknown game.' }, 400);
      const room = { code: randomId(10), key: randomId(20) };
      await db.batch([
        db.prepare('DELETE FROM live_rooms WHERE made_at < ?').bind(now - ROOM_MS),
        db.prepare('INSERT INTO live_rooms (code, host_key, game_id, host_name, made_at) VALUES (?, ?, ?, ?, ?)').bind(room.code, room.key, game, name, now)
      ]);
      return answer({ ok: true, ...room });
    }
    if (!code) return gone();

    if (what === 'join') {
      const offer = sdp(said.offer);
      if (!offer) return answer({ error: 'Malformed offer.' }, 400);
      const guest = randomId(20);
      const room = await db.prepare(
        "UPDATE live_rooms SET guest_name = ?, guest_key = ?, offer = ?, answer = '' WHERE code = ? AND made_at >= ? RETURNING game_id, host_name"
      ).bind(name, guest, offer, code, now - ROOM_MS).first();
      return room ? answer({ ok: true, key: guest, game: room.game_id, host: room.host_name }) : gone();
    }
    if (!key) return gone();

    if (what === 'host') {
      const room = await db.prepare('SELECT guest_name, guest_key, offer, answer FROM live_rooms WHERE code = ? AND host_key = ? AND made_at >= ?').bind(code, key, now - ROOM_MS).first();
      if (!room) return gone();
      return answer(room.offer && !room.answer ? { ok: true, guest: room.guest_key, name: room.guest_name, offer: room.offer } : { ok: true });
    }
    if (what === 'answer') {
      const reply = sdp(said.answer);
      const guest = typeof said.guest === 'string' && KEY_RE.test(said.guest) ? said.guest : '';
      if (!reply || !guest) return answer({ error: 'Malformed answer.' }, 400);
      // Another guest, or the same one again, may have come in the meantime: this answer is not theirs
      const res = await db.prepare('UPDATE live_rooms SET answer = ? WHERE code = ? AND host_key = ? AND guest_key = ?').bind(reply, code, key, guest).run();
      return answer({ ok: true, taken: Number(res?.meta?.changes) > 0 });
    }
    if (what === 'guest') {
      const room = await db.prepare('SELECT answer FROM live_rooms WHERE code = ? AND guest_key = ?').bind(code, key).first();
      if (!room) return gone();
      if (!room.answer) return answer({ ok: true });
      // The addresses of both have done their work; the invitation itself holds, should the line break
      await db.prepare("UPDATE live_rooms SET offer = '', answer = '', guest_key = '', guest_name = '' WHERE code = ? AND guest_key = ?").bind(code, key).run();
      return answer({ ok: true, answer: room.answer });
    }
    await db.prepare('DELETE FROM live_rooms WHERE code = ? AND host_key = ?').bind(code, key).run();
    return answer({ ok: true });
  } catch (err) {
    console.error(JSON.stringify({ level: 'error', event: 'live_error', error: String(err?.message || err) }));
    return answer({ error: 'Unable to reach the room.' }, 503);
  }
}
