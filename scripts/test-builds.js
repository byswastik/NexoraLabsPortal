/** Roads and traps built by players, open to everybody: against real SQLite and every migration. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestGet, onRequestPost, FLAGS_TO_HIDE, PAGE_SIZE } from '../functions/api/builds.js';
import { onRequestGet as linkGet } from '../functions/b/[[id]].js';
import { onRequest as adminRoute } from '../functions/api/admin/[[path]].js';
import { cleanGhost, cleanPlan, cleanResult, hiddenWord, LAP_TRACKS, lapIsTrue, NOT_FOUND, roomIsTrue, roadFacts, trapFacts, wordClues } from '../shared/builds.js';
import { everydayWords } from '../shared/everyday-words.js';
import { buildPicture } from '../portal/components/buildPicture.js';

const ORIGIN = 'https://nexoraplay.pages.dev';
const sqlite = new DatabaseSync(':memory:');
for (const f of fs.readdirSync(new URL('../migrations/', import.meta.url)).sort()) sqlite.exec(fs.readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8'));
const statement = (sql, binds = []) => ({
  reads: /^\s*SELECT/i.test(sql),
  bind: (...b) => statement(sql, b),
  first: async () => sqlite.prepare(sql).get(...binds) || null,
  all: async () => ({ results: sqlite.prepare(sql).all(...binds) }),
  run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...binds).changes) } })
});
const DB = { prepare: (sql) => statement(sql), batch: async (list) => { const out = []; for (const s of list) out.push(s.reads ? await s.all() : await s.run()); return out; } };
const env = { DB, RATE_LIMIT_SALT: 'a-salt-for-the-builds-test-0123456789' };
let ip = 0;
const ask = async (body, opts = {}) => {
  ip += 1;
  const res = await onRequestPost({ env, request: new Request(`${ORIGIN}/api/builds`, { method: 'POST', headers: { Origin: opts.origin || ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': opts.ip || `198.51.100.${ip % 250}` }, body: JSON.stringify(body) }) });
  return { status: res.status, ...(await res.json()) };
};
const see = async (query) => {
  const res = await onRequestGet({ env, waitUntil() {}, request: new Request(`${ORIGIN}/api/builds?${query}`) });
  return { status: res.status, ...(await res.json()) };
};
const ROAD = 'neon-drift-3d', TRAP = 'draw-to-smash', LAP = 'cyber-drifter-2099', PUZZLE = 'laser-path', ROOM = 'glitch-dungeon', WORD = 'word-block';
const [ANA, BEN, CEM, DEE] = ['ana-0001', 'ben-0002', 'cem-0003', 'dee-0004'].map((d) => `device-${d}`);

// What a plan may be
assert.equal(cleanPlan(ROAD, '0134652'), '0134652');
for (const bad of ['', '0000', '012', '01234567890123456', '01a4', '<b>1</b>']) assert.equal(cleanPlan(ROAD, bad), '', bad);
const trap = '0,500,957,55,90,0;2,500,763,380,42,0';
assert.equal(cleanPlan(TRAP, trap), trap);
for (const bad of ['2,500,763,380,42,0;1,500,763,380,42,0', '0,500,957,55,90,0', '0,1500,957,55,90,0;1,1,1,20,20,0', '99,1,1,20,20,0;0,1,1,20,20,0', 'x', `${'0,1,1,20,20,0;'.repeat(41)}`]) assert.equal(cleanPlan(TRAP, bad), '', bad.slice(0, 30));
const puzzle = '0,90,110,0,1;1,500,300,0,3;3,760,110,1620,0;3,760,490,180,0';
assert.equal(cleanPlan(PUZZLE, puzzle), puzzle);
assert.equal(cleanPlan(PUZZLE, puzzle.split(';').reverse().join(';')), puzzle, 'the same puzzle is written the same way');
for (const bad of ['', '0,90,110,0,1;1,500,300,0,3', '1,500,300,0,3;3,760,110,1620,0', '0,90,110,0,4;1,500,300,0,3;3,760,110,0,0', '0,90,110,3600,1;1,500,300,0,3;3,760,110,0,0', '0,90,110,0,1;1,500,600,0,3;3,760,110,0,0', '7,90,110,0,1;' + puzzle, `${puzzle};${'3,500,100,0,0;'.repeat(5)}3,1,1,0,0`, '<b>']) assert.equal(cleanPlan(PUZZLE, bad), '', bad);
assert.deepEqual([0, 1, 2, 3, 4].map((n) => cleanResult(PUZZLE, puzzle, n)), [null, 1, 2, 3, null], 'the maker used two pieces, one more lies ready');
const room = '0,28,18,2;1,12,17,5;7,18,18,3;12,31,17,1;16,8,19,3;19,3,0,1';
assert.equal(cleanPlan(ROOM, room), room);
assert.equal(cleanPlan(ROOM, room.split(';').reverse().join(';')), room);
for (const bad of ['', '0,28,18,2', '1,12,17,5;7,18,18,3', '0,28,18,2;0,10,18,2', '0,28,18,3;1,12,17,5', '0,28,18,2;1,20,17,12', '0,28,18,2;1,0,17,5', '0,28,18,2;12,5,17,1', '0,28,18,2;16,8,18,3', '0,28,18,2;19,7,0,1', '0,28,18,2;20,1,1,1', '0,28,18,2;1,12,17,5<b>']) assert.equal(cleanPlan(ROOM, bad), '', bad);
assert.deepEqual([100, 176, 180, 900, 12001].map((n) => cleanResult(ROOM, room, n)), [null, 176, 180, 900, null], 'nobody runs that fast');
assert.equal(cleanPlan('neon-chess', '0134'), '');
assert.equal(cleanResult(ROAD, '0134652', 800), null, 'faster than the road allows');
assert.equal(cleanResult(ROAD, '0134652', 3350), 3350);
assert.equal(cleanResult(TRAP, trap, 100), null);
assert.equal(cleanResult(TRAP, trap, 0), 0);
assert.equal(cleanGhost(ROAD, 'd.<script>alert(1)'), '');
assert.deepEqual(roadFacts('0134671'), { pieces: 7, hairpins: 2, tunnels: 1, drops: 1 });
assert.deepEqual(trapFacts(trap), { pieces: 2, eggs: 1 });
for (const [g, p] of [[ROAD, '0134652789'], [TRAP, trap], [PUZZLE, puzzle], [ROOM, room], [WORD, 'SYGATDG;7;MOVIE,BUTTER'], ...LAP_TRACKS.map((t) => [LAP, t])]) { const svg = buildPicture(g, p); assert.match(svg, /^<svg class="build-picture"/); assert.doesNotMatch(svg, /NaN|undefined/); }

const seeds = (await see(`game=${ROAD}`)).builds.length;
const made = await ask({ do: 'add', game: ROAD, plan: '0143652', result: 3350, ghost: 'd.abcdefghij', deviceId: ANA, playerName: 'Ana' });
assert.equal(made.status, 200);
assert.match(made.id, /^[A-Za-z0-9_-]{8}$/);
// Nothing without a finished run, from another site, or in place of a plan
assert.equal((await ask({ do: 'add', game: ROAD, plan: '01436522', deviceId: ANA })).status, 400);
assert.equal((await ask({ do: 'add', game: ROAD, plan: 'hello', result: 3350, deviceId: ANA })).status, 400);
assert.equal((await ask({ do: 'add', game: ROAD, plan: '01436522', result: 3350, deviceId: ANA }, { origin: 'https://evil.example' })).status, 403);
assert.equal((await ask({ do: 'add', game: ROAD, plan: '01436522', result: 3350 })).status, 400);
// The same road twice is the road that is there
const twin = await ask({ do: 'add', game: ROAD, plan: '0143652', result: 3000, deviceId: BEN, playerName: 'Ben' });
assert.deepEqual([twin.id, twin.twin], [made.id, true]);

let one = (await see(`id=${made.id}`)).build;
assert.deepEqual([one.game, one.plan, one.by, one.best, one.bestBy, one.ghost, one.finished, one.likes], [ROAD, '0143652', 'Ana', 3350, 'Ana', 'd.abcdefghij', 1, 0]);
assert.equal(JSON.stringify(one).includes('device'), false, 'no device ids go out');
const list = await see(`game=${ROAD}`);
assert.equal(list.builds.length, seeds + 1);
assert.equal('ghost' in list.builds[0], false);
assert.equal((await see('game=neon-chess')).status, 404);
assert.equal((await see("id=a'--bcde")).status, 404);

// The link for a chat: the maker and the result to beat, then straight on to the game
const link = async (id, q = '') => linkGet({ env, params: { id: [id] }, waitUntil() {}, request: new Request(`${ORIGIN}/b/${id}${q}`) });
const sent = await (await link(made.id)).text();
assert.match(sent, /og:title" content="Ana built this road\. Can you beat 33\.50 s\?"/);
assert.match(sent, new RegExp(`url=/game/neon-drift-3d\\?b=${made.id}"`));
assert.match(await (await link(made.id, '?l=hi')).text(), /url=\/hi\/game\/neon-drift-3d/);
assert.equal((await link('nosuchid', '?l=de')).headers.get('Location'), '/de/builds');

// A slower run counts as finished, a faster one takes the record and leaves its ghost
let run = await ask({ do: 'done', id: made.id, result: 4000, deviceId: BEN, playerName: 'Ben' });
assert.deepEqual([run.record, run.best, run.bestBy, run.finished, run.yours], [false, 3350, 'Ana', 2, 4000]);
run = await ask({ do: 'done', id: made.id, result: 3200, ghost: 'r.klmnopqrst', deviceId: BEN, playerName: 'Ben' });
assert.deepEqual([run.record, run.best, run.bestBy, run.finished], [true, 3200, 'Ben', 2]);
run = await ask({ do: 'done', id: made.id, result: 5000, deviceId: BEN, playerName: 'Ben' });
assert.deepEqual([run.record, run.yours], [false, 3200]);
assert.equal((await ask({ do: 'done', id: made.id, result: 100, deviceId: BEN })).status, 400);
one = (await see(`id=${made.id}`)).build;
assert.deepEqual([one.best, one.bestBy, one.ghost, one.finished], [3200, 'Ben', 'r.klmnopqrst', 2]);

// For traps more ink saved is better
const t1 = await ask({ do: 'add', game: TRAP, plan: trap, result: 40, deviceId: ANA, playerName: 'Ana' });
assert.equal((await ask({ do: 'done', id: t1.id, result: 30, deviceId: BEN })).record, false);
assert.equal((await ask({ do: 'done', id: t1.id, result: 55, deviceId: BEN, playerName: 'Ben' })).record, true);

// A like is one like, however often it is pressed
assert.equal((await ask({ do: 'like', id: made.id, deviceId: BEN })).likes, 1);
assert.equal((await ask({ do: 'like', id: made.id, deviceId: BEN })).likes, 1);
assert.equal((await ask({ do: 'like', id: made.id, deviceId: CEM })).likes, 2);
assert.equal((await ask({ do: 'unlike', id: made.id, deviceId: CEM })).likes, 1);
assert.equal((await see(`game=${ROAD}&sort=liked`)).builds[0].id, made.id);

// One person cannot hide a build, a few different people do; its link still works and a kept one stays
for (const d of [BEN, BEN, BEN, CEM]) await ask({ do: 'flag', id: made.id, deviceId: d });
assert.equal((await see(`game=${ROAD}`)).builds.length, seeds + 1);
assert.equal(FLAGS_TO_HIDE, 3);
await ask({ do: 'flag', id: made.id, deviceId: DEE });
assert.equal((await see(`game=${ROAD}`)).builds.length, seeds);
assert.equal((await see(`id=${made.id}`)).status, 200);
const TOKEN = 'admin-token-for-tests-0123456789abcdef';
const admin = async (body, token = TOKEN) => {
  const res = await adminRoute({ env: { ...env, ADMIN_TOKEN: TOKEN }, params: { path: ['builds'] }, request: new Request(`${ORIGIN}/api/admin/builds`, { method: body ? 'POST' : 'GET', headers: { Origin: ORIGIN, Authorization: `Bearer ${token}` }, ...(body && { body: JSON.stringify(body) }) }) });
  return { status: res.status, ...(await res.json()) };
};
assert.equal((await admin(null, 'wrong')).status, 401);
const queue = await admin();
assert.deepEqual([queue.builds.length, queue.builds[0].by, queue.builds[0].flags, queue.waiting.builds], [1, 'Ana', 3, 1]);
await admin({ id: made.id, action: 'names' });
assert.equal((await see(`id=${made.id}`)).build.bestBy, 'Player');
await admin({ id: made.id, action: 'keep' });
assert.equal((await admin()).builds.length, 0);
await ask({ do: 'flag', id: made.id, deviceId: 'device-eve-0005' });
assert.equal((await see(`game=${ROAD}`)).builds.length, seeds + 1);
assert.equal((await admin({ id: made.id, action: 'down' })).ok, true);
assert.equal((await see(`id=${made.id}`)).status, 404);
assert.equal((await ask({ do: 'add', game: ROAD, plan: '0143652', result: 3350, deviceId: ANA })).status, 403, 'what was taken down stays down');

// What a device has put up, for the page of its own things
const own1 = await ask({ do: 'mine', deviceId: ANA });
assert.deepEqual([own1.builds.map((b) => b.id), own1.builds[0].bestBy, JSON.stringify(own1).includes('device')], [[t1.id], 'Ben', false]);
assert.deepEqual((await ask({ do: 'mine', deviceId: DEE })).builds, []);

// Only its maker takes it down, with everything that belongs to it
assert.equal((await ask({ do: 'remove', id: t1.id, deviceId: BEN })).status, 403);
assert.equal((await ask({ do: 'remove', id: t1.id, deviceId: ANA })).ok, true);
assert.equal((await see(`id=${t1.id}`)).status, 404);
assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM build_marks WHERE build = ?').get(t1.id).n, 0);

// Pages
for (let i = 0; i < PAGE_SIZE + 2; i++) await ask({ do: 'add', game: TRAP, plan: `0,${100 + i},957,55,90,0;2,500,763,380,42,0`, result: 40, deviceId: `device-many-${i}` });
const p0 = await see(`game=${TRAP}`), p1 = await see(`game=${TRAP}&page=1`);
assert.deepEqual([p0.builds.length, p0.more, p1.more], [PAGE_SIZE, true, false]);
assert.ok(p1.builds.length >= 2 && !p1.builds.some((b) => p0.builds.some((a) => a.id === b.id)));

// Someone pouring builds in is stopped
let stopped = 0;
for (let i = 0; i < 16; i++) stopped += (await ask({ do: 'add', game: ROAD, plan: `1234${String(i).padStart(3, '0')}`, result: 3350, deviceId: ANA }, { ip: '203.0.113.9' })).status === 429 ? 1 : 0;
assert.ok(stopped >= 3, `stopped ${stopped}`);

// For puzzles fewer pieces are better
const pz = await ask({ do: 'add', game: PUZZLE, plan: puzzle, result: 2, deviceId: CEM, playerName: 'Cem' }, { ip: '203.0.113.31' });
assert.ok(pz.id, JSON.stringify(pz));
assert.equal((await ask({ do: 'done', id: pz.id, result: 3, deviceId: BEN, playerName: 'Ben' })).record, false);
assert.equal((await ask({ do: 'done', id: pz.id, result: 1, deviceId: BEN, playerName: 'Ben' })).record, true);

// A hidden word: only everyday words, found once by each, and not by the one who hid it
const inCipher = (w) => [...w].map((c, i) => String.fromCharCode(65 + (c.charCodeAt(0) - 65 + (i * 7 + 3) % 26) % 26)).join('');
const lantern = `${inCipher('LANTERN')};5;LIGHT,NIGHT`;
assert.equal(hiddenWord(lantern), 'LANTERN');
assert.equal(cleanPlan(WORD, lantern), lantern);
for (const bad of ['', 'ABC;5;LIGHT', `${inCipher('LANTERN')};5`, `${inCipher('LANTERN')};500;LIGHT`, `${inCipher('LANTERN')};5;LANTERN`, `${inCipher('LANTERN')};5;LIGHT,LIGHT`, `${inCipher('LANTERN')};5;<b>`]) assert.equal(cleanPlan(WORD, bad), '', bad);
const hide = (plan, who = CEM, ip = '203.0.113.32') => ask({ do: 'add', game: WORD, plan, result: 1, deviceId: who, playerName: 'Cem' }, { ip });
assert.equal((await hide(`${inCipher('QWRTZXC')};5;LIGHT`)).status, 400);
assert.equal((await hide(`${inCipher('LANTERN')};5;XQXQX`)).status, 400);
const wd = await hide(lantern);
assert.ok(wd.id, JSON.stringify(wd));
const wordNow = async () => { const b = (await see(`id=${wd.id}`)).build; return [b.best, b.bestBy, b.finished]; };
assert.deepEqual(await wordNow(), [NOT_FOUND, 'Cem', 0]);
assert.match(await (await link(wd.id)).text(), /og:title" content="Cem hid a word for you\. Can you find it\?"/);
const find = (who, name, result) => ask({ do: 'done', id: wd.id, result, deviceId: who, playerName: name }, { ip: '203.0.113.33' });
assert.deepEqual([(await find(CEM, 'Cem', 1)).record, await wordNow()], [false, [NOT_FOUND, 'Cem', 0]], 'the one who hid it found it');
assert.deepEqual([(await find(BEN, 'Ben', 6)).record, await wordNow()], [true, [6, 'Ben', 1]]);
assert.deepEqual([(await find(BEN, 'Ben', 1)).yours, await wordNow()], [6, [6, 'Ben', 1]], 'a word was found twice');
assert.deepEqual([(await find(DEE, 'Dee', 4)).record, await wordNow()], [true, [4, 'Dee', 2]]);
const gameWords = fs.readFileSync(new URL('../games/active/word-block/index.html', import.meta.url), 'utf8').match(/const COMMON_PACKED = "([^"]+)"/)[1];
assert.ok(fs.readFileSync(new URL('../shared/everyday-words.js', import.meta.url), 'utf8').includes(`'${gameWords}'`), 'the game and the server have different lists of everyday words');
assert.equal(everydayWords().size, 8678);

// What we built ourselves is whole, and says so
const own = sqlite.prepare("SELECT * FROM builds WHERE device_id = '*nexoraplay'").all();
assert.equal(own.length, 52);
assert.equal((await ask({ do: 'remove', id: own[0].id, deviceId: '*nexoraplay' })).status, 400, 'nobody can pass for us');
for (const b of own) {
  assert.equal(cleanPlan(b.game_id, b.plan), b.plan, b.id);
  assert.equal(cleanResult(b.game_id, b.plan, b.best), b.best, b.id);
  if (b.game_id === WORD) assert.deepEqual([b.best, b.finished, [hiddenWord(b.plan), ...wordClues(b.plan)].filter((w) => !everydayWords().has(w))], [NOT_FOUND, 0, []], b.id);
  assert.equal(b.player_name, 'NexoraPlay');
}

// The fastest lap on each circuit: nobody adds circuits, and a lap that was never driven is no record
const laps = (await see(`game=${LAP}`)).builds;
assert.deepEqual(laps.map((l) => l.plan), LAP_TRACKS);
const canyon = (await see(`id=${laps[0].id}`)).build, alpine = (await see(`id=${laps[2].id}`)).build;
assert.equal((await ask({ do: 'add', game: LAP, plan: 'canyon', result: 700, ghost: canyon.ghost, deviceId: ANA })).status, 400);
for (const l of laps) { const b = (await see(`id=${l.id}`)).build; assert.ok(lapIsTrue(b.plan, b.best, b.ghost), `${b.plan} was driven`); }
const told = (time, ghost) => ghost.replace(/^1\.[a-z0-9]+/, `1.${(time * 10).toString(36)}`);
for (const [why, result, ghost] of [['no ghost', 700, ''], ['another time in the ghost', 700, canyon.ghost], ['a ghost too short for its time', 560, told(560, canyon.ghost)], ['a lap somewhere else', alpine.best - 1, told(alpine.best - 1, alpine.ghost)], ['faster than the car', 300, told(300, canyon.ghost)]]) {
  assert.equal((await ask({ do: 'done', id: canyon.id, result, ghost, deviceId: BEN })).status, 400, why);
}
const quick = await ask({ do: 'done', id: canyon.id, result: canyon.best - 20, ghost: told(canyon.best - 20, canyon.ghost), deviceId: BEN, playerName: 'Ben' });
assert.deepEqual([quick.record, quick.bestBy], [true, 'Ben']);
// Reports do not take a circuit out of its list; a made-up record goes back to the first one
for (const d of [ANA, CEM, DEE]) await ask({ do: 'flag', id: canyon.id, deviceId: d });
assert.equal((await see(`game=${LAP}`)).builds.length, LAP_TRACKS.length);
assert.equal((await admin()).builds[0].id, canyon.id);
await admin({ id: canyon.id, action: 'undo' });
const again = (await see(`id=${canyon.id}`)).build;
assert.deepEqual([again.best, again.bestBy, again.ghost], [canyon.best, 'NexoraPlay', canyon.ghost]);

// A room brings the way through it, and the way has to fit
const den = (await see(`game=${ROOM}`)).builds.at(-1), { ghost: trod } = (await see(`id=${den.id}`)).build;
for (const b of own.filter((x) => x.game_id === ROOM)) assert.ok(roomIsTrue(b.plan, b.best, b.ghost), `${b.id} was run`);
const retold = (n) => trod.replace(/^1\.[a-z0-9]+/, `1.${(n * 10).toString(36)}`);
for (const [why, result, ghost] of [['no way', den.best - 10, ''], ['another time in it', den.best - 10, trod], ['a way that ends in the middle', den.best, trod.slice(0, -40)], ['a way too long for its time', den.best - 90, retold(den.best - 90)]]) {
  assert.equal((await ask({ do: 'done', id: den.id, result, ghost, deviceId: BEN })).status, 400, why);
}
assert.equal((await ask({ do: 'done', id: den.id, result: den.best - 5, ghost: retold(den.best - 5), deviceId: BEN, playerName: 'Ben' })).record, true);
assert.equal((await ask({ do: 'add', game: ROOM, plan: room, result: 400, deviceId: ANA }, { ip: '203.0.113.44' })).status, 400, 'a room nobody got out of');

// The home page asks once for the newest of each kind
const homeShelf = (await see('newest=1')).builds;
assert.deepEqual(homeShelf.map((b) => b.game), ['neon-drift-3d', 'glitch-dungeon', 'draw-to-smash', 'laser-path', 'word-block']);
for (const b of homeShelf) assert.equal((await see(`game=${b.game}&sort=new&page=0`)).builds[0].id, b.id, `${b.game}: another one is newer`);

// Somebody who holds records asks how they stand; at most twenty, and nothing taken down
const held = (await see(`ids=${pz.id},${canyon.id},nonsense!,${own[0].id}`)).builds;
assert.deepEqual(held.map((b) => b.id).sort(), [pz.id, canyon.id, own[0].id].sort());
assert.equal(held.find((b) => b.id === pz.id).bestBy, 'Ben');
assert.ok(held.every((b) => !('ghost' in b)));
assert.deepEqual((await see(`ids=${encodeURIComponent("' OR 1=1 --")}`)).builds, []);
assert.equal((await see(`ids=${own.map((b) => b.id).join(',')}`)).builds.length, 20);

console.log('Builds: plans, results, records with ghosts, likes, reports, removal and pages work.');
