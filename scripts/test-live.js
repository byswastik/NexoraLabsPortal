/** Live rooms: how two devices find each other, against real SQLite and every migration. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPost, MAX_ROOMS_PER_HOUR, ROOM_MS } from '../functions/api/live.js';

const ORIGIN = 'https://nexoraplay.pages.dev';
const sqlite = new DatabaseSync(':memory:');
for (const f of fs.readdirSync(new URL('../migrations/', import.meta.url)).sort()) sqlite.exec(fs.readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8'));
const statement = (sql, binds = []) => ({
  bind: (...b) => statement(sql, b),
  first: async () => sqlite.prepare(sql).get(...binds) || null,
  all: async () => ({ results: sqlite.prepare(sql).all(...binds) }),
  run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...binds).changes) } }),
  _go: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...binds).changes) } })
});
const DB = { prepare: (sql) => statement(sql), batch: (list) => Promise.all(list.map((s) => s._go())) };
const env = { DB, RATE_LIMIT_SALT: 'a-salt-for-the-live-test-0123456789' };
let ip = 0;
const ask = async (body, opts = {}) => {
  ip += 1;
  const res = await onRequestPost({ env, request: new Request(`${ORIGIN}/api/live`, { method: 'POST', headers: { Origin: opts.origin || ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': opts.ip || `198.51.100.${ip % 250}` }, body: JSON.stringify(body) }) });
  return { status: res.status, ...(await res.json()) };
};
const OFFER = 'v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\n';

const room = await ask({ do: 'open', game: 'retro-blocks', name: 'Ann <b>' });
assert.equal(room.status, 200);
assert.match(room.code, /^[A-Za-z0-9_-]{10}$/);
assert.match(room.key, /^[A-Za-z0-9_-]{20}$/);
assert.deepEqual(await ask({ do: 'host', code: room.code, key: room.key }), { status: 200, ok: true });

const ben = await ask({ do: 'join', code: room.code, name: 'Ben', offer: OFFER });
assert.equal(ben.game, 'retro-blocks');
assert.ok(ben.host.startsWith('Ann') && !ben.host.includes('<'));
assert.deepEqual(await ask({ do: 'guest', code: room.code, key: ben.key }), { status: 200, ok: true });

// Only the host's key reads who came
assert.equal((await ask({ do: 'host', code: room.code, key: ben.key })).status, 404);
const seen = await ask({ do: 'host', code: room.code, key: room.key });
assert.deepEqual([seen.name, seen.offer, seen.guest], ['Ben', OFFER, ben.key]);

// Ben reloads: his first try no longer counts, and an answer to it reaches nobody
const again = await ask({ do: 'join', code: room.code, name: 'Ben', offer: OFFER });
assert.equal((await ask({ do: 'answer', code: room.code, key: room.key, guest: ben.key, answer: OFFER })).taken, false);
assert.equal((await ask({ do: 'guest', code: room.code, key: ben.key })).status, 404);
assert.equal((await ask({ do: 'answer', code: room.code, key: ben.key, guest: again.key, answer: OFFER })).taken, false);
assert.equal((await ask({ do: 'answer', code: room.code, key: room.key, guest: again.key, answer: OFFER })).taken, true);
assert.deepEqual(await ask({ do: 'host', code: room.code, key: room.key }), { status: 200, ok: true });
assert.equal((await ask({ do: 'guest', code: room.code, key: again.key })).answer, OFFER);

// Both have what they need: no address is left in the store, and the link still opens the room
const left = sqlite.prepare('SELECT * FROM live_rooms WHERE code = ?').get(room.code);
assert.deepEqual([left.offer, left.answer, left.guest_name, left.guest_key], ['', '', '', '']);
assert.equal((await ask({ do: 'join', code: room.code, name: 'Ben', offer: OFFER })).status, 200);

// What is no offer, no code or no game is turned away
assert.equal((await ask({ do: 'join', code: room.code, name: 'Ben', offer: '<script>' })).status, 400);
assert.equal((await ask({ do: 'join', code: room.code, name: 'Ben', offer: `v=0${'x'.repeat(6001)}` })).status, 400);
assert.equal((await ask({ do: 'join', code: '0123456789', name: 'Ben', offer: OFFER })).status, 404);
assert.equal((await ask({ do: 'open', game: '../x', name: 'A' })).status, 400);
assert.equal((await ask({ do: 'dance' })).status, 400);
assert.equal((await ask({ do: 'open', game: 'retro-blocks' }, { origin: 'https://elsewhere.example' })).status, 403);

// After an hour an invitation is over, and the next room sweeps it out
sqlite.prepare('UPDATE live_rooms SET made_at = made_at - ? WHERE code = ?').run(ROOM_MS + 1000, room.code);
assert.equal((await ask({ do: 'join', code: room.code, name: 'Ben', offer: OFFER })).status, 404);
const next = await ask({ do: 'open', game: 'stickman-rope', name: '' });
assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM live_rooms').get().n, 1);
assert.equal((await ask({ do: 'close', code: next.code, key: room.key })).status, 200);
assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM live_rooms').get().n, 1);
await ask({ do: 'close', code: next.code, key: next.key });
assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM live_rooms').get().n, 0);

// The relay for closed networks: nothing without the owner's key, its passes with it, and never a way that is not Cloudflare's
assert.deepEqual(await ask({ do: 'ways', code: '0123456789' }), { status: 200, ok: true });
{
  const { relayWays } = await import('../functions/api/live.js');
  const keyed = { TURN_KEY_ID: 'a'.repeat(32), TURN_KEY_API_TOKEN: 'k1-secret' }, asked = [];
  const says = (body, status = 201) => async (url, opts) => { asked.push([url, opts]); return new Response(JSON.stringify(body), { status }); };
  const theirs = { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478'] }, { urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turn:turn.cloudflare.com:80?transport=tcp', 'turns:turn.cloudflare.com:443?transport=tcp', 'turn:elsewhere.example:3478?transport=udp'], username: 'u', credential: 'c' }] };
  assert.equal(await relayWays({}, says(theirs)), null);
  assert.equal(asked.length, 0);
  assert.deepEqual(await relayWays(keyed, says(theirs)), [{ urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turns:turn.cloudflare.com:443?transport=tcp'], username: 'u', credential: 'c' }]);
  assert.match(asked[0][0], /^https:\/\/rtc\.live\.cloudflare\.com\/v1\/turn\/keys\/a{32}\//);
  assert.equal(asked[0][1].headers.Authorization, 'Bearer k1-secret');
  const quiet = console.error; console.error = () => {};
  assert.equal(await relayWays(keyed, says({}, 403)), null);
  assert.equal(await relayWays(keyed, async () => { throw new Error('no line'); }), null);
  console.error = quiet;
}

let last;
for (let i = 0; i <= MAX_ROOMS_PER_HOUR; i++) last = await ask({ do: 'open', game: 'retro-blocks', name: 'A' }, { ip: '203.0.113.9' });
assert.equal(last.status, 429);
// Games people made (NexoraCartridge.live): two pages, a line that takes its time, and the rounds in between
const { MadeLive, newer } = await import('../portal/creator/liveMade.js');
const way = [[], []], told = [[], []];
const sides = [0, 1].map((i) => {
  const side = new MadeLive({ id: 'abcdefghij', title: 'Tag', link: `${ORIGIN}/g/abcdefghij`, focus() {}, post: (p) => told[i].push(p) });
  side.play.seat = i;
  side.play.names = ['Ann', 'Ben'];
  return side;
});
const carry = () => [0, 1].forEach((i) => way[i].splice(0).forEach((w) => sides[i].hearLive(w.m)));
const lastStart = (i) => told[i].filter((p) => p.start).at(-1).start;
sides[0].fromGame({ uses: true });
sides.forEach((s, i) => { s.play.line = { say: (w) => way[1 - i].push(structuredClone(w)), close() {} }; s.beginLive(); });
carry();
assert.equal(told[1].length, 0, 'a game that has not loaded yet is told nothing');
sides[1].fromGame({ uses: true });
assert.deepEqual([lastStart(0).player, lastStart(1).player, lastStart(0).names], [0, 1, ['Ann', 'Ben']]);
assert.deepEqual([lastStart(0).seed, lastStart(0).round], [lastStart(1).seed, lastStart(1).round]);
const first = lastStart(0).round;
sides[0].fromGame({ say: '{"x":1}', round: first });
carry();
assert.deepEqual(told[1].at(-1), { say: '{"x":1}', round: first });
// Both press "again" at the same moment: one round comes of it, and words of the old one are dropped
sides[1].fromGame({ say: '"late"', round: first });
sides[0].fromGame({ rematch: true, round: first });
sides[1].fromGame({ rematch: true, round: first });
const before = told[0].length;
carry();
assert.equal(told[0].length, before, 'the one who invited keeps the round they began');
assert.deepEqual([lastStart(0).seed, lastStart(0).round], [lastStart(1).seed, lastStart(1).round]);
assert.notEqual(lastStart(0).round, first);
// A game that loads itself again in the middle takes the friend along
sides[1].toldAt -= 5000;
sides[1].fromGame({ uses: true });
carry();
assert.equal(lastStart(0).round, lastStart(1).round);
assert.equal(lastStart(0).round, '3.1');
sides[0].fromGame({ say: 'x'.repeat(3600), round: '3.1' });
sides[1].hearLive({ r: { n: 9, by: 7, seed: 1 } });
assert.deepEqual([way[1].length, sides[1].round.n], [0, 3]);
assert.ok(newer({ n: 2, by: 0 }, { n: 2, by: 1 }) && !newer({ n: 2, by: 1 }, { n: 2, by: 0 }));
sides[0].endLive();
assert.deepEqual(told[0].at(-1), { end: true });
console.log('[PASS] live rooms, and rounds in games people made');
process.exit(0);
