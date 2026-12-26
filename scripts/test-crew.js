/** Crews: friends with their own table for today's game, against real SQLite and every migration. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPost, MAX_CREW } from '../functions/api/crew.js';
import { onRequestGet as inviteGet } from '../functions/crew/[[code]].js';
import { weekTable } from '../shared/crew-table.js';
import { lastWeek, weekSoFar, todaysGameId, DAY } from '../shared/today-order.js';

const ORIGIN = 'https://nexoraplay.pages.dev';
const sqlite = new DatabaseSync(':memory:');
for (const f of fs.readdirSync(new URL('../migrations/', import.meta.url)).sort()) sqlite.exec(fs.readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8'));
const statement = (sql, binds = []) => ({
  bind: (...b) => statement(sql, b),
  first: async () => sqlite.prepare(sql).get(...binds) || null,
  all: async () => ({ results: sqlite.prepare(sql).all(...binds) }),
  run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...binds).changes) } }),
  _go: async () => (/^\s*SELECT/i.test(sql) ? { results: sqlite.prepare(sql).all(...binds) } : { meta: { changes: Number(sqlite.prepare(sql).run(...binds).changes) } })
});
const DB = { prepare: (sql) => statement(sql), batch: (list) => Promise.all(list.map((s) => s._go())) };
const env = { DB, RATE_LIMIT_SALT: 'a-salt-for-the-crew-test-0123456789' };
let ip = 0;
const ask = async (body, opts = {}) => {
  ip += 1;
  const res = await onRequestPost({ env, request: new Request(`${ORIGIN}/api/crew`, { method: 'POST', headers: { Origin: opts.origin || ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': opts.ip || `198.51.100.${ip % 250}` }, body: JSON.stringify(body) }) });
  return { status: res.status, ...(await res.json()) };
};
const ANA = 'device-ana-0001';
const BEN = 'device-ben-0002';
const score = (device, day, n) => sqlite.prepare('INSERT OR REPLACE INTO best_daily_scores (game_id, seed, device_id, player_name, score, achieved_at) VALUES (?, ?, ?, ?, ?, ?)').run(day.gameId, day.key, device, 'x', n, Date.now());

// The week begins on Monday and has today as its last day
const thursday = Date.UTC(2026, 11, 24, 9);
assert.deepEqual(weekSoFar(thursday).map((d) => d.key), ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']);
assert.equal(weekSoFar(Date.UTC(2026, 11, 21)).length, 1);
assert.equal(weekSoFar(Date.UTC(2026, 11, 27, 23)).length, 7);
assert.equal(weekSoFar(thursday).at(-1).gameId, todaysGameId(thursday));
assert.deepEqual([lastWeek(thursday)[0].key, lastWeek(thursday)[6].key, lastWeek(thursday).length], ['2026-12-14', '2026-12-20', 7]);
assert.equal(todaysGameId(thursday + 11 * DAY), todaysGameId(thursday));

// One point for playing, one for everyone beaten, nothing for a tie or for playing alone
const three = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Ben' }, { id: 'c', name: 'Cem' }];
const table = weekTable(three, [[{ id: 'a', score: 50 }, { id: 'b', score: 70 }, { id: 'c', score: 50 }], [{ id: 'a', score: 9 }], [{ id: 'gone', score: 99 }]]);
assert.deepEqual(table.map((r) => [r.name, r.points, r.days, r.won]), [['Ben', 3, 1, 1], ['Ana', 2, 2, 0], ['Cem', 1, 1, 0]]);

const made = await ask({ do: 'make', deviceId: ANA, playerName: 'Ana' });
assert.equal(made.status, 200);
const { code } = made.crew;
assert.match(code, /^[A-Za-z0-9_-]{10}$/);
assert.deepEqual([made.crew.name, made.crew.size, made.today.waiting], ['Ana', 1, [{ name: 'Ana', you: true }]]);

// The link a friend gets: the inviter's name for a chat, the home page's own code, not for search engines
const SHELL = '<html><head><title>x</title><meta property="og:title" content="x"><meta property="og:image" content="x"><meta name="robots" content="index"><link rel="modulepreload" crossorigin href="/assets/view-home.a.js" data-page-code data-game="/assets/b.js"></head><body><div id="app-viewport-mount">home</div><div id="portal-footer-mount"></div></body></html>';
const invite = async (path, at) => (await inviteGet({ env: { ...env, ASSETS: { fetch: async () => new Response(SHELL) } }, params: { code: [at] }, waitUntil() {}, request: new Request(`${ORIGIN}${path}/crew/${at}`) })).text();
const page = await invite('', code);
assert.match(page, /og:title" content="Join Ana's crew \| NexoraPlay"/);
assert.match(page, /og:image" content="https:\/\/nexoraplay\.pages\.dev\/og\/[a-z0-9-]+\.jpg"/);
assert.match(page, /view-home\.a\.js/);
assert.match(page, /noindex, nofollow/);
assert.match(await invite('/de', code), /Komm in die Crew von Ana/);
assert.match(await invite('', 'nosuchcode'), /<title>Play with friends/);

const look = await ask({ do: 'see', crew: code, deviceId: BEN });
assert.deepEqual([look.member, look.crew.size, look.today], [false, 1, undefined], 'a stranger sees the name and the size only');
await ask({ do: 'join', crew: code, deviceId: BEN, playerName: 'Ben' });
await ask({ do: 'join', crew: code, deviceId: BEN, playerName: 'Ben' });

const today = weekSoFar().at(-1);
score(ANA, today, 120);
score(BEN, today, 300);
score('device-stranger', today, 900);
const seen = await ask({ do: 'see', crew: code, deviceId: ANA, playerName: 'Ana B' });
assert.deepEqual(seen.today.places, [{ name: 'Ben', score: 300 }, { name: 'Ana B', score: 120, you: true }]);
assert.deepEqual([seen.today.gameId, seen.today.waiting, seen.crew.size], [today.gameId, [], 2]);
assert.deepEqual(seen.week.places.at(-1).you, true);
assert.equal(seen.week.last, null, 'nobody played last week');
score(BEN, lastWeek()[2], 40);
assert.equal((await ask({ do: 'see', crew: code, deviceId: ANA })).week.last, null, 'playing alone wins no week');
score(ANA, lastWeek()[4], 10);
score(ANA, lastWeek()[5], 10);
assert.deepEqual((await ask({ do: 'see', crew: code, deviceId: ANA })).week.last, { name: 'Ana B', points: 2, you: true });
assert(!JSON.stringify(seen).includes(BEN), 'no device is named');

assert.equal((await ask({ do: 'see', crew: 'nosuchcode', deviceId: ANA })).status, 404);
assert.equal((await ask({ do: 'see', crew: code, deviceId: 'x' })).status, 400);
assert.equal((await ask({ do: 'make', deviceId: ANA }, { origin: 'https://evil.example' })).status, 403);
assert.equal((await ask({ do: 'join', crew: code, deviceId: 'device-rude-0009', playerName: 'fuck' })).week.places.some((p) => p.name === 'fuck'), false);

for (let i = 0; i < MAX_CREW - 3; i += 1) await ask({ do: 'join', crew: code, deviceId: `device-more-${String(i).padStart(4, '0')}`, playerName: `P${i}` });
const late = await ask({ do: 'join', crew: code, deviceId: 'device-late-0001', playerName: 'Late' });
assert.equal(late.status, 409, 'a crew is full at thirty');
await ask({ do: 'leave', crew: code, deviceId: BEN });
assert.equal((await ask({ do: 'join', crew: code, deviceId: 'device-late-0001', playerName: 'Late' })).status, 200);

const plan = sqlite.prepare('EXPLAIN QUERY PLAN SELECT b.device_id FROM crew_members m CROSS JOIN best_daily_scores b WHERE m.crew = ? AND b.game_id = ? AND b.seed = ? AND b.device_id = m.device_id').all('a', 'b', 'c').map((r) => r.detail).join(' | ');
assert.match(plan, /^SEARCH m USING PRIMARY KEY \(crew=\?\) \| SEARCH b USING .*device_id=\?/, plan);

let refused = 0;
for (let i = 0; i < 22; i += 1) if ((await ask({ do: 'make', deviceId: ANA }, { ip: '203.0.113.7' })).status === 429) refused += 1;
assert.equal(refused, 2);

console.log('✔ Crews: made, joined, full, left; the day and the week add up');
