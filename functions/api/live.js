/**
 * Cloudflare Pages Function: `POST /api/live`
 *
 * Playing a friend on another device. The server only introduces the two: the guest leaves an offer in the
 * host's room, the host leaves an answer, and the browsers connect to each other (WebRTC). No move of the
 * game ever comes through here.
 *
 *  { do: 'open', game, name }                 a room and the key that only its host knows
 *  { do: 'ways', code }                       for the guest: a relay for networks that let nobody in, if there is one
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
const RELAY_SECONDS = 4 * 3600; // an hour of waiting, and a long evening of play

/**
 * Some networks let no visitor in, so two devices there never meet by themselves. With a TURN key of the
 * owner's (docs/deployment-guide.md, optional) both also get a way over Cloudflare's relay, which browsers
 * take only when the direct one fails. Without a key, or on any trouble, the direct way is the only one.
 */
export async function relayWays(env, ask = fetch) {
  const id = String(env.TURN_KEY_ID || ''), token = String(env.TURN_KEY_API_TOKEN || '');
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(id) || !token) return null;
  try {
    const res = await ask(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: RELAY_SECONDS }),
      signal: AbortSignal.timeout(2500)
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const relay = (await res.json())?.iceServers?.find((s) => s.username && s.credential);
    // One quick way and one that looks like any secure page: more only makes the start slower
    const urls = (relay?.urls || []).filter((u) => /^turns?:turn\.cloudflare\.com:(3478\?transport=udp|443\?transport=tcp)$/.test(u));
    return urls.length ? [{ urls, username: relay.username, credential: relay.credential }] : null;
  } catch (err) {
    console.error(JSON.stringify({ level: 'warn', event: 'live_relay', error: String(err?.message || err) }));
    return null;
  }
}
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
  if (!['open', 'ways', 'join', 'host', 'answer', 'guest', 'close'].includes(what)) return answer({ error: 'Unknown request.' }, 400);
  const code = typeof said.code === 'string' && CODE_RE.test(said.code) ? said.code : '';
  const key = typeof said.key === 'string' && KEY_RE.test(said.key) ? said.key : '';
  const name = sanitizePlayerName(said.name) || 'Player';
  if (what === 'ways' && !env.TURN_KEY_ID) return answer({ ok: true }); // no relay: nothing to look up
  const now = Date.now();
  const gone = () => answer({ error: 'This invitation is over.' }, 404);

  try {
    if (what === 'open' || what === 'ways' || what === 'join') {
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
      const ways = await relayWays(env);
      return answer({ ok: true, ...room, ...(ways && { ways }) });
    }
    if (!code) return gone();

    if (what === 'ways') {
      const room = await db.prepare('SELECT game_id FROM live_rooms WHERE code = ? AND made_at >= ?').bind(code, now - ROOM_MS).first();
      if (!room) return gone();
      const ways = await relayWays(env);
      return answer({ ok: true, ...(ways && { ways }) });
    }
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
