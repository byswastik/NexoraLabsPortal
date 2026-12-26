/**
 * Creator games API suite: `/api/games/*`, `/api/creators/:id`, `/api/admin/*`.
 *
 * Runs the real Pages Function handlers against a real SQLite database built from every
 * migration file, with an in-memory edge cache. No network, no browser.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { onRequest as gamesRoute, __resetGamesStateForTests } from '../functions/api/games/[[path]].js';
import { onRequestGet as creatorGet } from '../functions/api/creators/[[id]].js';
import { onRequest as adminRoute } from '../functions/api/admin/[[path]].js';
import { onRequestGet as gamePageGet } from '../functions/g/[[id]].js';
import { onRequestGet as creatorPageGet } from '../functions/u/[[id]].js';
import { onRequestGet as madeWithGet } from '../functions/made-with/[[tool]].js';
import { onRequestGet as rankingGet } from '../functions/best-ai-for-games/index.js';
import { onRequestGet as jamPageGet } from '../functions/jam/[[week]].js';
import { onRequestGet as exploreGet } from '../functions/explore/index.js';
import { onRequestGet as sitemapGet } from '../functions/sitemap-games.xml.js';
import { onRequestGet as feedGet } from '../functions/feed.xml.js';
import { onRequestGet as picksFeedGet } from '../functions/picks.xml.js';
import { bytesToBase64Url } from '../shared/edge-security.js';
import { deriveCreatorIdentity, MAX_GAME_HTML_BYTES, EXACT_PLAY_COUNT_LIMIT, signRunTicket } from '../shared/games-core.js';
import { createEdgeCache, createSqliteD1 } from './lib/edge-test-harness.js';
import { readPack } from '../portal/creator/coverPack.js';
import { currentJam, jamById, jamByIndex, pastJams, weekIndexAt, JAM_THEMES, JAM_THEME_WORDS_EN, JAM_EPOCH, WEEK_MS } from '../shared/jams.js';

const ORIGIN = 'https://nexoraplay.pages.dev';
const ADMIN_TOKEN = 'admin-token-for-tests-0123456789abcdef';
const KEY_A = 'creatorKeyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const KEY_B = 'creatorKeyBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB';

let db;
let cache;
let env;
let ipCounter = 10;

function freshEnv(extra = {}) {
  db = createSqliteD1();
  cache = createEdgeCache();
  env = {
    DB: db,
    EDGE_CACHE: cache,
    RATE_LIMIT_SALT: 'test-salt-creator-games',
    RUN_HMAC_SECRET: 'test-run-secret-creator-games',
    ADMIN_TOKEN,
    ...extra
  };
  __resetGamesStateForTests();
}

function nextIp() {
  ipCounter++;
  return `203.0.113.${ipCounter % 250}`;
}

function ctx(method, pathParts, body, { ip = '198.51.100.7', origin = ORIGIN, headers = {}, query = '' } = {}) {
  const url = `${ORIGIN}/api/games${pathParts.length ? '/' + pathParts.join('/') : ''}${query}`;
  const init = {
    method,
    headers: { 'CF-Connecting-IP': ip, ...(origin ? { Origin: origin } : {}), ...headers }
  };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  return { request: new Request(url, init), env, params: { path: pathParts }, waitUntil() {} };
}

async function call(method, pathParts, body, opts) {
  env.EDGE_CACHE.calls = 0;
  const res = await gamesRoute(ctx(method, pathParts, body, opts));
  assert.ok(env.EDGE_CACHE.calls <= 20, `${method} asks the cache ${env.EDGE_CACHE.calls} times; the free plan allows one request 50`);
  const type = res.headers.get('Content-Type') || '';
  const json = type.includes('json') ? await res.json() : null;
  return { res, json };
}

async function adminCall(method, pathParts, body, { token = ADMIN_TOKEN, query = '' } = {}) {
  const init = {
    method,
    headers: { Origin: ORIGIN, 'CF-Connecting-IP': '198.51.100.9', ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  const res = await adminRoute({
    request: new Request(`${ORIGIN}/api/admin/${pathParts.join('/')}${query}`, init),
    env,
    params: { path: pathParts },
    waitUntil() {}
  });
  return { res, json: await res.json() };
}

async function deflate(text) {
  const cs = new CompressionStream('deflate-raw');
  const w = cs.writable.getWriter();
  const [buf] = await Promise.all([new Response(cs.readable).arrayBuffer(), w.write(new TextEncoder().encode(text)), w.close()]);
  const out = new Uint8Array(buf.byteLength + 4);
  out.set([0x4e, 0x58, 0x5a, 0x31], 0);
  out.set(new Uint8Array(buf), 4);
  return out;
}

async function inflate(bytes) {
  const ds = new DecompressionStream('deflate-raw');
  const w = ds.writable.getWriter();
  const [buf] = await Promise.all([new Response(ds.readable).arrayBuffer(), w.write(bytes.subarray(4)), w.close()]);
  return new TextDecoder().decode(buf);
}

const GAME_HTML = '<!doctype html><html><head><title>Comet Hop</title></head><body><canvas id="c"></canvas><script>let s=0;setInterval(()=>{s++;window.NexoraCartridge&&window.NexoraCartridge.reportScore(s)},500)</script></body></html>';

async function publish(extra = {}, opts = {}) {
  return call('POST', [], { creatorKey: KEY_A, title: 'Comet Hop', author: 'Sas', tool: 'claude', html: GAME_HTML, ...extra }, { ip: nextIp(), ...opts });
}

let passed = 0;
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`✔ [PASS] ${name}`);
  } catch (err) {
    console.error(`✖ [FAIL] ${name}`);
    console.error(err);
    process.exit(1);
  }
}

console.log('==============================================================');
console.log('  NEXORA: CREATOR GAMES API (publish, edit, gallery, boards)  ');
console.log('==============================================================\n');

await check('creator key derives a stable public id and a hash, and rejects short keys', async () => {
  const a1 = await deriveCreatorIdentity(KEY_A);
  const a2 = await deriveCreatorIdentity(KEY_A);
  const b = await deriveCreatorIdentity(KEY_B);
  assert.deepEqual(a1, a2);
  assert.notEqual(a1.creatorId, b.creatorId);
  assert.equal(a1.creatorId.length, 12);
  assert.ok(!a1.keyHash.includes(KEY_A));
  assert.equal(await deriveCreatorIdentity('short'), null);
});

await check('publish stores an unlisted game with tool, title and compressed payload; key is never returned', async () => {
  freshEnv();
  const { res, json } = await publish();
  assert.equal(res.status, 201);
  assert.equal(json.game.title, 'Comet Hop');
  assert.equal(json.game.tool, 'claude');
  assert.equal(json.game.visibility, 'unlisted');
  assert.match(json.game.id, /^[A-Za-z0-9_-]{10}$/);
  assert.ok(!JSON.stringify(json).includes(KEY_A));
  const row = db.sqlite.prepare('SELECT f.payload, g.creator_key_hash FROM games g JOIN game_files f ON f.game_id = g.id WHERE g.id = ?').get(json.game.id);
  assert.deepEqual(Array.from(row.payload.slice(0, 4)), [0x4e, 0x58, 0x5a, 0x31]);
  assert.ok(!row.creator_key_hash.includes(KEY_A));
});

await check('publish accepts a 300 KB game sent compressed (above the old 64 KB share cap)', async () => {
  freshEnv();
  const filler = Array.from({ length: 9000 }, (_, i) => `const v${i}=${i}*Math.random();`).join('\n');
  const big = `<!doctype html><html><head><title>Big</title></head><body><canvas></canvas><script>${filler}</script></body></html>`;
  const size = new TextEncoder().encode(big).byteLength;
  assert.ok(size > 250 * 1024 && size < MAX_GAME_HTML_BYTES, `size ${size}`);
  const payload = bytesToBase64Url(await deflate(big));
  const { res, json } = await call('POST', [], { creatorKey: KEY_A, payload, tool: 'gemini' }, { ip: nextIp() });
  assert.equal(res.status, 201, JSON.stringify(json));
  assert.equal(json.game.byteSize, size);
  assert.equal(json.game.title, 'Big');
  const p = await gamesRoute(ctx('GET', [json.game.id, 'payload'], undefined, { query: `?b=${json.game.build}` }));
  assert.equal(p.status, 200);
  assert.match(p.headers.get('Cache-Control'), /immutable/);
  assert.equal(await inflate(new Uint8Array(await p.arrayBuffer())), big);
});

await check('publish refuses games over 512 KB, compressed bombs, raw uploads over 128 KB and external scripts', async () => {
  freshEnv();
  const bomb = bytesToBase64Url(await deflate('<div>' + 'a'.repeat(MAX_GAME_HTML_BYTES + 10) + '</div>'));
  let r = await call('POST', [], { creatorKey: KEY_A, payload: bomb }, { ip: nextIp() });
  assert.equal(r.res.status, 413);
  r = await call('POST', [], { creatorKey: KEY_A, html: '<div>' + 'b'.repeat(140 * 1024) + '</div>' }, { ip: nextIp() });
  assert.equal(r.res.status, 413);
  r = await call('POST', [], { creatorKey: KEY_A, html: '<html><body><script src="https://evil.example/x.js"></script></body></html>' }, { ip: nextIp() });
  assert.equal(r.res.status, 400);
  r = await call('POST', [], { creatorKey: KEY_A, payload: 'not-deflate-data' }, { ip: nextIp() });
  assert.equal(r.res.status, 400);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM games').get().n, 0);
});

await check('publish needs a creator key, a same-site origin and the rate-limit secret in production', async () => {
  freshEnv();
  let r = await call('POST', [], { html: GAME_HTML }, { ip: nextIp() });
  assert.equal(r.res.status, 401);
  r = await publish({}, { origin: 'https://evil.example' });
  assert.equal(r.res.status, 403);
  env.RATE_LIMIT_SALT = '';
  r = await publish();
  assert.equal(r.res.status, 503);
});

await check('publish is limited to 10 per hour per address', async () => {
  freshEnv();
  for (let i = 0; i < 10; i++) {
    const r = await publish({ title: `G${i}` }, { ip: '198.51.100.50' });
    assert.equal(r.res.status, 201);
  }
  const r = await publish({ title: 'G11' }, { ip: '198.51.100.50' });
  assert.equal(r.res.status, 429);
});

await check('owner edits details and the file (version goes up), other keys get 403', async () => {
  freshEnv();
  const { json } = await publish();
  const id = json.game.id;
  let r = await call('PUT', [id], { creatorKey: KEY_B, title: 'Stolen' }, { ip: nextIp() });
  assert.equal(r.res.status, 403);
  r = await call('PUT', [id], { creatorKey: KEY_A, title: 'Comet Hop 2', description: 'Now with <b>moons</b>' }, { ip: nextIp() });
  assert.equal(r.res.status, 200);
  assert.equal(r.json.game.title, 'Comet Hop 2');
  assert.equal(r.json.game.description, 'Now with moons');
  assert.equal(r.json.game.version, 1);
  r = await call('PUT', [id], { creatorKey: KEY_A, html: GAME_HTML.replace('s++', 's+=2') }, { ip: nextIp() });
  assert.equal(r.json.game.version, 2);
  assert.notEqual(r.json.game.build, json.game.build);
  const meta = await call('GET', [id]);
  assert.equal(meta.json.game.version, 2);
});

await check('"my games" lists only the caller\'s games, including unlisted ones', async () => {
  freshEnv();
  await publish({ title: 'Mine 1' });
  await publish({ title: 'Mine 2', requestListing: true });
  await call('POST', [], { creatorKey: KEY_B, html: GAME_HTML, title: 'Theirs' }, { ip: nextIp() });
  const r = await call('POST', ['mine'], { creatorKey: KEY_A });
  assert.equal(r.res.status, 200);
  assert.deepEqual(r.json.games.map(g => g.title).sort(), ['Mine 1', 'Mine 2']);
  assert.ok(r.json.games.some(g => g.visibility === 'pending'));
});

await check('gallery shows only approved games; approval by a moderator lists it and refreshes the cache', async () => {
  freshEnv();
  const pending = (await publish({ title: 'Wants In', requestListing: true })).json.game;
  await publish({ title: 'Private' });
  let g = await call('GET', [], undefined, { query: '?sort=new' });
  assert.equal(g.json.games.length, 0);
  assert.equal(g.res.headers.get('X-Cache'), 'MISS');
  g = await call('GET', [], undefined, { query: '?sort=new' });
  assert.equal(g.res.headers.get('X-Cache'), 'HIT');

  const queue = await adminCall('GET', ['games'], undefined, { query: '?state=pending' });
  assert.deepEqual(queue.json.games.map(x => x.title), ['Wants In']);
  const ok = await adminCall('POST', ['games', pending.id], { action: 'approve' });
  assert.equal(ok.json.game.visibility, 'listed');

  g = await call('GET', [], undefined, { query: '?sort=new' });
  assert.deepEqual(g.json.games.map(x => x.title), ['Wants In']);
  const byTool = await call('GET', [], undefined, { query: '?sort=popular&tool=gemini' });
  assert.equal(byTool.json.games.length, 0);
});

await check('a game that turns out to be made with another tool leaves the one list and joins the other at once', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const lists = async () => Promise.all(['claude', 'rork', ''].map(async (tool) => (await call('GET', [], undefined, { query: `?sort=new${tool ? `&tool=${tool}` : ''}` })).json.games.length));
  assert.deepEqual(await lists(), [0, 0, 0]);
  const game = (await publish({ title: 'Pocket Frog', requestListing: true })).json.game;
  assert.deepEqual(await lists(), [1, 0, 1]);
  await call('PUT', [game.id], { creatorKey: KEY_A, title: 'Pocket Frog', author: 'Sas', tool: 'rork' }, { ip: nextIp() });
  assert.deepEqual(await lists(), [0, 1, 1]);
  await call('DELETE', [game.id], { creatorKey: KEY_A }, { ip: nextIp() });
  assert.deepEqual(await lists(), [0, 0, 0]);
});

await check('a gallery game nobody has seen as it is now waits for a look, whoever let it in', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const { id } = (await publish({ title: 'Straight in', requestListing: true })).json.game;
  await publish({ title: 'Private' });
  const waiting = async () => (await adminCall('GET', ['games'], undefined, { query: '?state=changed' })).json.games.map((g) => g.title);
  assert.deepEqual(await waiting(), ['Straight in']);
  const later = async (fn) => { const now = Date.now; Date.now = () => now() + 5000; try { return await fn(); } finally { Date.now = now; } };
  await later(() => adminCall('POST', ['games', id], { action: 'seen' }));
  assert.deepEqual(await waiting(), []);
  const wait = Date.now; Date.now = () => wait() + 60000;
  try {
    await call('PUT', [id], { creatorKey: KEY_A, hasScores: true }, { ip: nextIp() });
    assert.deepEqual(await waiting(), [], 'a setting visitors do not see needs no second look');
    await call('PUT', [id], { creatorKey: KEY_A, html: GAME_HTML.replace('Comet', 'Other') }, { ip: nextIp() });
    assert.deepEqual(await waiting(), ['Straight in']);
    assert.equal((await call('GET', [id])).json.game.visibility, 'listed', 'it stays in the gallery meanwhile');
  } finally { Date.now = wait; }
});

await check('a removed game leaves no file, picture or scores behind', async () => {
  freshEnv();
  const { id } = (await publish()).json.game;
  db.sqlite.prepare("INSERT INTO game_covers (game_id, mime, bytes, updated_at) VALUES (?, 'image/webp', x'00', 1)").run(id);
  db.sqlite.prepare("INSERT INTO best_daily_scores (game_id, seed, device_id, player_name, score, achieved_at) VALUES (?, '2026-01-01', 'device-one', 'A', 5, 1)").run(`u:${id}`);
  const first = await call('GET', [id, 'payload'], undefined, { query: `?b=${(await call('GET', [id])).json.game.build}` });
  assert.equal(first.res.status, 200);
  const build = first.res.headers.get('X-Game-Build');
  await adminCall('POST', ['games', id], { action: 'remove' });
  assert.equal((await call('GET', [id, 'payload'], undefined, { query: `?b=${build}` })).res.status, 404, 'not from the edge either');
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM game_covers').get().n, 0);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM game_files').get().n, 0);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM best_daily_scores').get().n, 0);
});

await check('a blocked maker publishes nothing more, and a file taken down does not come back', async () => {
  freshEnv();
  const { id } = (await publish({ title: 'Bad one' })).json.game;
  const second = (await publish({ title: 'Second', html: GAME_HTML.replace('Comet', 'Second') })).json.game.id;
  const find = async (q) => (await adminCall('GET', ['games'], undefined, { query: `?find=${q}` })).json;
  let got = (await find(id)).games[0];
  assert.deepEqual([got.title, got.removed, got.blocked, got.otherGames], ['Bad one', false, false, [second]], 'a game outside the gallery can be looked up');
  assert.deepEqual((await find('nope')).games, []);
  await adminCall('POST', ['games', id], { action: 'remove' });
  got = (await find(id)).games[0];
  assert.equal(got.removed, true);
  assert.deepEqual((await call('POST', ['mine'], { creatorKey: KEY_A })).json.takenDown, ['Bad one'], 'its maker is told');
  const again = await publish({ title: 'New name' }, { ip: nextIp() });
  assert.equal(again.res.status, 403);
  assert.match(again.json.error, /took this game down/);
  const swapped = await call('PUT', [second], { creatorKey: KEY_A, html: GAME_HTML }, { ip: nextIp() });
  assert.equal(swapped.res.status, 403, 'nor as an update of another game');
  const other = () => publish({ title: 'Third', html: GAME_HTML.replace('Comet', 'Third') }, { ip: nextIp() });
  await adminCall('POST', ['games', id], { action: 'block' });
  assert.equal((await find(second)).games[0].blocked, true);
  assert.match((await other()).json.error, /closed publishing/);
  await adminCall('POST', ['games', id], { action: 'unblock' });
  assert.equal((await other()).res.status, 201);
});

await check('a database that fills up takes no more games, long before scores and likes would fail', async () => {
  freshEnv();
  const prepare = db.prepare;
  let size = 449 * 1048576;
  db.prepare = function (sql) {
    const st = prepare.call(this, sql);
    const all = st.all;
    st.all = async function () { const r = await all.apply(this, arguments); return { ...r, meta: { ...r.meta, size_after: size } }; };
    const bind = st.bind;
    if (bind) st.bind = function () { const b = bind.apply(this, arguments); if (b !== st) { const a = b.all; b.all = async function () { const r = await a.apply(this, arguments); return { ...r, meta: { ...r.meta, size_after: size } }; }; } return b; };
    return st;
  };
  try {
    assert.equal((await publish({ title: 'Fits' })).res.status, 201);
    assert.equal((await adminCall('GET', ['makers'])).json.storage.used, size);
    size = 451 * 1048576;
    const full = await publish({ title: 'Too much', html: GAME_HTML.replace('Comet', 'Late') });
    assert.equal(full.res.status, 507);
    assert.match(full.json.error, /server is full/);
  } finally { db.prepare = prepare; }
});

await check('the queue tells how many games wait', async () => {
  freshEnv();
  await publish({ title: 'Wants In', requestListing: true });
  const id = (await publish({ title: 'Quiet', html: GAME_HTML.replace('Comet', 'Quiet') })).json.game.id;
  await call('POST', [id, 'report'], { reason: 'broken' }, { ip: nextIp() });
  const res = await adminCall('GET', ['games'], undefined, { query: '?state=pending' });
  assert.deepEqual(res.json.waiting, { pending: 1, changed: 0, reported: 1, builds: 0 });
});

await check('a moderator can take one player off a board, and only that one', async () => {
  freshEnv();
  const add = db.sqlite.prepare('INSERT INTO best_scores (game_id, device_id, player_name, score, seed, achieved_at) VALUES (?, ?, ?, ?, ?, 1)');
  add.run('water-sort', 'cheater-1', 'Cheat', 999999, '');
  add.run('water-sort', 'honest-01', 'Honest', 1200, '');
  add.run('word-block', 'cheater-1', 'Cheat', 50, '');
  const board = async (game) => (await adminCall('GET', ['scores'], undefined, { query: `?game=${game}&scope=all` })).json.rows?.map((r) => r.name);
  assert.deepEqual(await board('water-sort'), ['Cheat', 'Honest']);
  const r = await adminCall('POST', ['scores'], { game: 'water-sort', device: 'cheater-1' });
  assert.equal(r.json.removed, 1);
  assert.deepEqual(await board('water-sort'), ['Honest']);
  assert.deepEqual(await board('word-block'), ['Cheat']);
  assert.equal((await adminCall('GET', ['scores'], undefined, { query: '?game=nope' })).res.status, 400);
  assert.equal((await adminCall('POST', ['scores'], { game: 'water-sort', device: 'x' })).res.status, 400);
  assert.equal((await adminCall('GET', ['scores'], undefined, { query: '?game=water-sort', token: '' })).res.status, 401);
});

await check('AUTO_APPROVE_LISTINGS=true lists games straight away', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const r = await publish({ requestListing: true });
  assert.equal(r.json.game.visibility, 'listed');
  const g = await call('GET', []);
  assert.equal(g.json.games.length, 1);
});

await check('admin makers report counts makers who came back, from stored rows only', async () => {
  freshEnv();
  const DAY = 86400000;
  const a1 = (await publish({ title: 'First', prompt: 'Make a tiny platformer.' })).json.game.id;
  await publish({ title: 'Second', prompt: 'Make a tiny racer.' });
  await call('POST', [], { creatorKey: KEY_B, title: 'Only one', author: 'B', tool: 'gemini', html: GAME_HTML }, { ip: nextIp() });
  // Pretend maker A's first game is 40 days old and got a like today.
  db.sqlite.prepare('UPDATE games SET created_at = created_at - ? WHERE id = ?').run(40 * DAY, a1);
  await call('POST', [a1, 'like'], { deviceId: 'device-old-like-1' }, { ip: nextIp() });
  const r = await adminCall('GET', ['makers']);
  assert.equal(r.res.status, 200);
  assert.equal(r.json.makers, 2);
  assert.equal(r.json.made_two_or_more, 1);
  assert.equal(r.json.back_after_7_days, 1);
  assert.equal(r.json.back_after_30_days, 1);
  assert.equal(r.json.old_game_likes_30d, 1);
  assert.equal(r.json.shared_prompts, 2);
  assert.equal(r.json.makers_sharing_prompts, 1);
  assert.ok(Array.isArray(r.json.themes) && r.json.themes.length >= 1);
  assert.equal((await adminCall('GET', ['makers'], undefined, { token: '' })).res.status, 401);
});

await check('admin endpoints refuse a missing or wrong token', async () => {
  freshEnv();
  assert.equal((await adminCall('GET', ['games'], undefined, { token: '' })).res.status, 401);
  assert.equal((await adminCall('GET', ['games'], undefined, { token: 'wrong-token-wrong-token-wrong' })).res.status, 401);
  env.ADMIN_TOKEN = '';
  assert.equal((await adminCall('GET', ['games'], undefined, { token: '' })).res.status, 401);
});

await check('plays count exactly, ignore repeats from one address, and are sampled after 1,000', async () => {
  freshEnv();
  const id = (await publish()).json.game.id;
  await call('POST', [id, 'play'], {}, { ip: '198.51.100.70' });
  await call('POST', [id, 'play'], {}, { ip: '198.51.100.70' });
  await call('POST', [id, 'play'], {}, { ip: '198.51.100.71' });
  assert.equal(db.sqlite.prepare('SELECT plays FROM games WHERE id = ?').get(id).plays, 2);
  db.sqlite.prepare('UPDATE games SET plays = ? WHERE id = ?').run(EXACT_PLAY_COUNT_LIMIT, id);
  const origRandom = Math.random;
  try {
    Math.random = () => 0.5;
    await call('POST', [id, 'play'], {}, { ip: '198.51.100.72' });
    assert.equal(db.sqlite.prepare('SELECT plays FROM games WHERE id = ?').get(id).plays, EXACT_PLAY_COUNT_LIMIT);
    Math.random = () => 0.01;
    await call('POST', [id, 'play'], {}, { ip: '198.51.100.73' });
    assert.equal(db.sqlite.prepare('SELECT plays FROM games WHERE id = ?').get(id).plays, EXACT_PLAY_COUNT_LIMIT + 10);
  } finally {
    Math.random = origRandom;
  }
});

await check('likes count once per device and address', async () => {
  freshEnv();
  const id = (await publish()).json.game.id;
  let r = await call('POST', [id, 'like'], { deviceId: 'device-aaaa-1111' }, { ip: '198.51.100.80' });
  assert.equal(r.json.likes, 1);
  r = await call('POST', [id, 'like'], { deviceId: 'device-aaaa-1111' }, { ip: '198.51.100.80' });
  assert.equal(r.json.added, false);
  assert.equal(r.json.likes, 1);
  r = await call('POST', [id, 'like'], { deviceId: 'device-bbbb-2222' }, { ip: '198.51.100.81' });
  assert.equal(r.json.likes, 2);
  r = await call('POST', [id, 'like'], { deviceId: 'x' }, { ip: '198.51.100.81' });
  assert.equal(r.res.status, 400);
});

await check('three reports take a listed game out of the gallery for review but keep it playable; nothing is deleted', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const id = (await publish({ requestListing: true })).json.game.id;
  for (const ip of ['198.51.100.91', '198.51.100.92']) {
    await call('POST', [id, 'report'], { reason: 'spam' }, { ip });
  }
  const dup = await call('POST', [id, 'report'], { reason: 'spam' }, { ip: '198.51.100.92' });
  assert.equal(dup.json.duplicate, true);
  assert.equal((await call('GET', [])).json.games.length, 1);
  const third = await call('POST', [id, 'report'], { reason: 'not a game' }, { ip: '198.51.100.93' });
  assert.equal(third.json.sentToReview, true);
  assert.equal((await call('GET', [])).json.games.length, 0);
  const meta = await call('GET', [id]);
  assert.equal(meta.res.status, 200);
  assert.equal(meta.json.game.visibility, 'pending');
  const reported = await adminCall('GET', ['games'], undefined, { query: '?state=reported' });
  assert.equal(reported.json.games[0].reports, 3);
  assert.ok(reported.json.games[0].reasons.includes('not a game'));
  await adminCall('POST', ['games', id], { action: 'approve' });
  assert.equal((await call('GET', [])).json.games.length, 1);
});

await check('moderator removal hides the game and its file', async () => {
  freshEnv();
  const id = (await publish()).json.game.id;
  await adminCall('POST', ['games', id], { action: 'remove' });
  assert.equal((await call('GET', [id])).res.status, 404);
  const p = await gamesRoute(ctx('GET', [id, 'payload']));
  assert.equal(p.status, 404);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM game_files WHERE game_id = ?').get(id).n, 0);
});

// A run that started ten seconds ago, signed with the test secret, so score checks don't wait.
async function ticketFor(id, deviceId, ageMs = 10000) {
  return signRunTicket(env.RUN_HMAC_SECRET, id, deviceId, Date.now() - ageMs);
}
async function postScore(id, body, ageMs) {
  return call('POST', [id, 'score'], { ...body, ticket: await ticketFor(id, body.deviceId, ageMs) }, { ip: nextIp() });
}

await check('daily board keeps each device\'s best score and only works for games that report scores', async () => {
  freshEnv();
  const noScores = (await publish()).json.game.id;
  let r = await postScore(noScores, { score: 10, deviceId: 'device-aaaa-1111', name: 'Ana' });
  assert.equal(r.res.status, 404);

  const id = (await publish({ hasScores: true })).json.game.id;
  await postScore(id, { score: 120, deviceId: 'device-aaaa-1111', name: 'Ana' });
  const low = await postScore(id, { score: 50, deviceId: 'device-aaaa-1111', name: 'Ana' });
  assert.equal(low.json.improved, false);
  await postScore(id, { score: 300, deviceId: 'device-bbbb-2222', name: 'Ben' });
  r = await postScore(id, { score: 1.5, deviceId: 'device-bbbb-2222', name: 'Ben' });
  assert.equal(r.res.status, 400);
  const board = await call('GET', [id, 'board']);
  assert.deepEqual(board.json.scores.map(s => [s.name, s.score]), [['Ben', 300], ['Ana', 120]]);
  await postScore(id, { score: 900, deviceId: 'device-aaaa-1111', name: 'Ana' });
  const again = await call('GET', [id, 'board']);
  assert.equal(again.json.scores[0].score, 900, 'board cache is refreshed after a better score');
});

await check('scores need a run ticket the server signed for this game, device and a real run', async () => {
  freshEnv();
  const id = (await publish({ hasScores: true })).json.game.id;
  const other = (await publish({ hasScores: true })).json.game.id;
  const dev = 'device-cccc-3333';
  const start = await call('POST', [id, 'run'], { deviceId: dev }, { ip: nextIp() });
  assert.equal(start.res.status, 200);
  assert.match(start.json.ticket, /^v1\./);
  // The play that is counted when a game opens brings the ticket along, also when it counts for nothing again
  const ip = nextIp();
  for (const counted of [true, false]) {
    const play = await call('POST', [id, 'play'], { deviceId: dev }, { ip });
    assert.equal(play.json.counted, counted);
    assert.match(play.json.ticket, /^v1\./);
  }
  assert.equal((await call('POST', [id, 'play'], {}, { ip: nextIp() })).json.ticket, undefined);
  assert.equal((await call('POST', [(await publish()).json.game.id, 'play'], { deviceId: dev }, { ip: nextIp() })).json.ticket, undefined, 'no board, no ticket');
  const tooSoon = await call('POST', [id, 'score'], { score: 5, deviceId: dev, ticket: start.json.ticket }, { ip: nextIp() });
  assert.equal(tooSoon.res.status, 403, 'a score the instant the run starts is refused');
  const none = await call('POST', [id, 'score'], { score: 5, deviceId: dev }, { ip: nextIp() });
  assert.equal(none.res.status, 403, 'no ticket, no score');
  const otherGame = await call('POST', [id, 'score'], { score: 5, deviceId: dev, ticket: await ticketFor(other, dev) }, { ip: nextIp() });
  assert.equal(otherGame.res.status, 403, 'a ticket from another game is refused');
  const otherDevice = await call('POST', [id, 'score'], { score: 5, deviceId: dev, ticket: await ticketFor(id, 'device-dddd-4444') }, { ip: nextIp() });
  assert.equal(otherDevice.res.status, 403, 'a ticket from another device is refused');
  const forged = (await ticketFor(id, dev)).slice(0, -4) + 'AAAA';
  assert.equal((await call('POST', [id, 'score'], { score: 5, deviceId: dev, ticket: forged }, { ip: nextIp() })).res.status, 403, 'a tampered ticket is refused');
  assert.equal((await postScore(id, { score: 5, deviceId: dev }, 7 * 3600 * 1000)).res.status, 403, 'a run older than six hours is refused');
  assert.equal((await postScore(id, { score: 5, deviceId: dev })).res.status, 200, 'a real run is taken');
  const noBoard = (await publish()).json.game.id;
  assert.equal((await call('POST', [noBoard, 'run'], { deviceId: dev }, { ip: nextIp() })).res.status, 404, 'no tickets for games without a board');
});

await check('the small games of the site keep a board of the day too, and take no more points than they can give', async () => {
  freshEnv();
  const id = 'starter-sudoku', dev = 'device-eeee-5555';
  assert.match((await call('POST', [id, 'run'], { deviceId: dev }, { ip: nextIp() })).json.ticket, /^v1\./);
  assert.equal((await postScore(id, { score: 2510, deviceId: dev, name: 'Eva' })).json.improved, true);
  assert.equal((await postScore(id, { score: 3001, deviceId: dev, name: 'Eva' })).res.status, 400, 'more than a sudoku is worth');
  assert.deepEqual((await call('GET', [id, 'board'])).json.scores.map((s) => [s.name, s.score]), [['Eva', 2510]]);
  assert.equal((await call('GET', [id, 'payload'])).res.status, 404);
  assert.equal((await call('POST', [id, 'like'], { deviceId: dev }, { ip: nextIp() })).res.status, 404);
  assert.equal((await call('GET', ['starter-none', 'board'])).res.status, 404);
});

await check('creator page lists only gallery games and the creator name', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const listed = (await publish({ title: 'Public One', requestListing: true })).json;
  await publish({ title: 'Secret One' });
  const res = await creatorGet({
    request: new Request(`${ORIGIN}/api/creators/${listed.creatorId}`),
    env,
    params: { id: listed.creatorId },
    waitUntil() {}
  });
  const json = await res.json();
  assert.equal(json.name, 'Sas');
  assert.deepEqual(json.games.map(g => g.title), ['Public One']);
  const missing = await creatorGet({ request: new Request(`${ORIGIN}/api/creators/zzzzzzzzzzzz`), env, params: { id: 'zzzzzzzzzzzz' } });
  assert.equal(missing.status, 404);
});

await check('games that ship with the site: real likes, one per device, taken back on request, no other slug', async () => {
  const { GAMES_DATABASE } = await import('../portal/metadata/games-db.js');
  const { BUILTIN_GAME_IDS } = await import('../shared/builtin-games.js');
  assert.deepEqual([...BUILTIN_GAME_IDS].sort(), GAMES_DATABASE.map(g => g.id).sort(), 'shared/builtin-games.js lists the games of games-db.js');
  const like = (device, ip, extra = {}) => call('POST', ['water-sort', 'like'], { deviceId: device, ...extra }, { ip });
  assert.equal((await call('GET', ['water-sort', 'like'], undefined, { ip: '198.51.100.90' })).json.likes, 0);
  assert.equal((await like('device-aaaa-1111', '198.51.100.90')).json.likes, 1);
  assert.equal((await like('device-aaaa-1111', '198.51.100.90')).json.likes, 1, 'twice is still one');
  assert.equal((await like('device-bbbb-2222', '198.51.100.91')).json.likes, 2);
  assert.equal((await like('device-bbbb-2222', '198.51.100.91', { on: false })).json.likes, 1);
  assert.equal((await call('GET', ['neon-chess', 'like'], undefined, { ip: '198.51.100.90' })).json.likes, 0, 'each game counts its own');
  assert.equal((await like('x', '198.51.100.90')).res.status, 400);
  assert.equal((await call('GET', ['no-such-game', 'like'], undefined, { ip: '198.51.100.90' })).res.status, 404);
});

await check('owner delete removes the game, its likes, reports and scores; others cannot delete', async () => {
  freshEnv();
  const id = (await publish({ hasScores: true })).json.game.id;
  await call('POST', [id, 'like'], { deviceId: 'device-aaaa-1111' }, { ip: nextIp() });
  await call('POST', [id, 'report'], { reason: 'x' }, { ip: nextIp() });
  await postScore(id, { score: 5, deviceId: 'device-aaaa-1111' });
  assert.equal((await call('DELETE', [id], { creatorKey: KEY_B })).res.status, 403);
  assert.equal((await call('DELETE', [id], { creatorKey: KEY_A })).res.status, 200);
  for (const [table, col, val] of [['games', 'id', id], ['game_likes', 'game_id', id], ['game_reports', 'game_id', id], ['best_daily_scores', 'game_id', `u:${id}`]]) {
    assert.equal(db.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${col} = ?`).get(val).n, 0, table);
  }
  assert.equal(db.sqlite.prepare("SELECT val FROM meta_counters WHERE key = 'games_total'").get().val, 0);
});

await check('unknown routes and bad ids return 404 without touching the database', async () => {
  freshEnv();
  const before = db.queries.length;
  assert.equal((await call('GET', ['bad!id'])).res.status, 404);
  assert.equal((await call('GET', ['abcdefghij', 'nope'])).res.status, 404);
  assert.equal(db.queries.length, before);
});

await check('no database bound answers 503 instead of pretending to save', async () => {
  freshEnv();
  delete env.DB;
  const r = await publish();
  assert.equal(r.res.status, 503);
});

const SHELL = '<!doctype html><html><head><title>NexoraPlay</title><meta name="description" content="x"><meta property="og:title" content="x"><meta property="og:url" content="x"><meta property="og:image" content="x"><link rel="canonical" href="x"><meta name="robots" content="index, follow"><script type="application/ld+json" id="seo-schema-dynamic"></script></head><body><div id="app"><main class="shell-content-skeleton"><div></div></main></div></body></html>';
const ASSETS = { fetch: async (req) => new URL(req.url).pathname === '/' ? new Response(SHELL, { status: 200 }) : new Response('<h1>404</h1>', { status: 200 }) };

await check('game page shell carries the game title for link previews; unlisted games are not indexed', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  env.ASSETS = ASSETS;
  const unlisted = (await publish({ title: 'Quiet <Game>', description: 'A "quiet" one' })).json.game.id;
  const listed = (await publish({ title: 'Loud Game', requestListing: true, hasScores: true })).json.game.id;
  const page = async id => gamePageGet({ request: new Request(`${ORIGIN}/g/${id}`), env, params: { id }, waitUntil() {} });
  let res = await page(unlisted);
  let html = await res.text();
  assert.equal(res.status, 200);
  assert.match(html, /<title>Quiet by Sas \| Made with Claude \| NexoraPlay<\/title>/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
  assert.match(html, /og:url" content="https:\/\/nexoraplay.pages.dev\/g\//);
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.doesNotMatch(html, /"@type":"VideoGame"/, 'unlisted games get no structured data');
  assert.match(html, /<h1>Quiet<\/h1>/, "crawler text uses the cleaned title");
  res = await page(listed);
  html = await res.text();
  assert.match(html, /<meta name="robots" content="index, follow/);
  assert.match(html, /"@type":"VideoGame"/);
  assert.match(html, /"name":"Loud Game"/);
  assert.match(html, /<h1>Loud Game<\/h1>/);
  assert.match(html, /og:image" content="https:\/\/nexoraplay.pages.dev\/assets\/logos\/og-image.jpg"/);
  // What the page would ask for next comes along, the very answer the API gives, and no name can close the tag
  const early = JSON.parse(/id="nexora-early">([\s\S]*?)<\/script>/.exec(html)[1]);
  const asked = await call('GET', [listed]);
  assert.deepEqual(early.game, asked.json.game);
  assert.deepEqual(early.board, asked.json.game.hasScores ? (await call('GET', [listed, 'board'])).json : undefined);
  assert.ok(html.includes(`<link rel="preload" as="fetch" crossorigin href="/api/games/${listed}/payload?b=${asked.json.game.build}">`));
  assert.match(res.headers.get('Cache-Control'), /max-age=0.*s-maxage=60/);
  // Opened again within the minute, the page asks the database nothing
  const db = env.DB;
  env.DB = { prepare() { throw new Error('the database was asked'); } };
  assert.equal(await (await page(listed)).text(), html);
  env.DB = db;
  // Whoever sets a score and loads the page again finds it on the board the page brings along
  await postScore(listed, { score: 77, deviceId: 'device-aaaa-1111', name: 'Ana' });
  const again = JSON.parse(/id="nexora-early">([\s\S]*?)<\/script>/.exec(await (await page(listed)).text())[1]);
  assert.deepEqual(again.board.scores.map((one) => [one.name, one.score]), [['Ana', 77]]);
  // The copy the browser keeps for later goes without those facts, and is the same page otherwise
  const keep = /async function keepWithoutFacts[\s\S]*?\n}\n/.exec(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'))[0];
  let kept;
  const shown = await new Function('safeCachePut', 'SHELL_CACHE', `${keep}return keepWithoutFacts`)(async (_, key, r) => { kept = r; }, 'shell')({ waitUntil() {} }, '/g/x', new Response(html));
  assert.equal(await shown.text(), html);
  const later = await kept.text();
  assert.doesNotMatch(later, /nexora-early|as="fetch"/);
  assert.match(later, /<h1>Loud Game<\/h1>/);
  res = await page('zzzzzzzzzz');
  assert.equal(res.status, 404);
  res = await page('../etc');
  assert.equal(res.status, 404);
});

await check('creator page shell names the creator and is only indexed when they have gallery games', async () => {
  freshEnv();
  env.ASSETS = ASSETS;
  const { creatorId } = (await publish()).json;
  const res = await creatorPageGet({ request: new Request(`${ORIGIN}/u/${creatorId}`), env, params: { id: creatorId }, waitUntil() {} });
  const html = await res.text();
  assert.match(html, /<title>Sas's games \| NexoraPlay<\/title>/);
  assert.match(html, /noindex, nofollow/);
});

// A 1x1 WebP, padded past the 64-byte floor with an unknown chunk the decoder skips.
const WEBP = (() => {
  const body = Buffer.from('UklGRjIAAABXRUJQVlA4ICYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==', 'base64');
  const pad = Buffer.concat([Buffer.from('JUNK'), Buffer.from([40, 0, 0, 0]), Buffer.alloc(40)]);
  const out = Buffer.concat([body, pad]);
  out.writeUInt32LE(out.length - 8, 4);
  return out;
})();

await check('a cover picture is checked, stored, served and used for link previews', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  env.ASSETS = ASSETS;
  const cover = `data:image/webp;base64,${WEBP.toString('base64')}`;
  const pub = await publish({ requestListing: true, cover });
  assert.equal(pub.res.status, 201);
  const game = pub.json.game;
  assert.match(game.cover, /^\/api\/games\/[^/]+\/cover\?v=1$/);
  const img = await gamesRoute(ctx('GET', [game.id, 'cover'], undefined, { query: '?v=1' }));
  assert.equal(img.status, 200);
  assert.equal(img.headers.get('Content-Type'), 'image/webp');
  assert.equal(img.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.deepEqual(Buffer.from(await img.arrayBuffer()), WEBP);
  const html = await (await gamePageGet({ request: new Request(`${ORIGIN}/g/${game.id}`), env, params: { id: game.id }, waitUntil() {} })).text();
  assert.match(html, new RegExp(`og:image" content="${ORIGIN.replace(/\./g, '\\.')}/api/games/${game.id}/cover\\?v=1"`));

  // A file labelled as a picture that is really HTML is dropped, and publishing still works.
  const fake = `data:image/png;base64,${Buffer.from('<html><script>alert(1)</script>' + ' '.repeat(80)).toString('base64')}`;
  const pub2 = await publish({ cover: fake });
  assert.equal(pub2.res.status, 201);
  assert.equal(pub2.json.game.cover, null);

  // Many covers in one answer, cut apart again however the pieces arrive
  const third = (await publish({ requestListing: true, cover, title: 'Third' }, { creatorKey: KEY_B })).json.game;
  const pack = await gamesRoute(ctx('GET', ['covers'], undefined, { query: `?g=${game.id}.1,${third.id}.1,${pub2.json.game.id}.1,nonsense` }));
  assert.equal(pack.status, 200);
  assert.match(pack.headers.get('Cache-Control'), /s-maxage=600/);
  const packed = new Uint8Array(await pack.arrayBuffer());
  for (const step of [1, 7, 4096]) {
    const got = new Map();
    const body = new ReadableStream({ start(c) { for (let i = 0; i < packed.length; i += step) c.enqueue(packed.slice(i, i + step)); c.close(); } });
    await readPack(body, (id, type, bytes) => got.set(id, [type, Buffer.from(bytes)]));
    assert.deepEqual([...got.keys()].sort(), [game.id, third.id].sort(), 'a game without a picture is left out');
    assert.deepEqual(got.get(game.id), ['image/webp', WEBP]);
  }
  assert.equal((await gamesRoute(ctx('GET', ['covers'], undefined, { query: '?g=' }))).status, 400);

  // Replacing the cover bumps its version; deleting the game removes the picture.
  const upd = await call('PUT', [game.id], { creatorKey: KEY_A, cover }, { ip: nextIp() });
  assert.equal(upd.res.status, 200);
  assert.match(upd.json.game.cover, /\?v=2$/);
  const del = await call('DELETE', [game.id], { creatorKey: KEY_A }, { ip: nextIp() });
  assert.equal(del.res.status, 200);
  const gone = await gamesRoute(ctx('GET', [game.id, 'cover'], undefined, { query: '?v=3' }));
  assert.equal(gone.status, 404);
});

await check('a card drawn from the name shows in link previews only, until a real picture comes', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  env.ASSETS = ASSETS;
  const picture = `data:image/webp;base64,${WEBP.toString('base64')}`;
  const { json: { game } } = await publish({ requestListing: true, card: picture });
  assert.equal(game.cover, null, 'the gallery draws its own');
  const preview = async () => /og:image" content="([^"]+)"/.exec(await (await gamePageGet({ request: new Request(`${ORIGIN}/g/${game.id}`), env, params: { id: game.id }, waitUntil() {} })).text())[1];
  assert.equal(await preview(), `${ORIGIN}/api/games/${game.id}/cover?v=-1`);
  assert.equal((await gamesRoute(ctx('GET', [game.id, 'cover'], undefined, { query: '?v=-1' }))).status, 200);
  const renamed = await call('PUT', [game.id], { creatorKey: KEY_A, title: 'New Name', card: picture }, { ip: nextIp() });
  assert.equal(renamed.res.status, 200, JSON.stringify(renamed.json));
  assert.equal(renamed.json.game.cover, null);
  assert.match(await preview(), /v=-2$/);
  const real = await call('PUT', [game.id], { creatorKey: KEY_A, cover: picture, card: picture }, { ip: nextIp() });
  assert.match(real.json.game.cover, /\?v=3$/);
  const late = await call('PUT', [game.id], { creatorKey: KEY_A, card: picture }, { ip: nextIp() });
  assert.match(late.json.game.cover, /\?v=3$/, 'a card never takes the place of a real picture');
});

await check('the gallery searches names and makers, and ignores LIKE wildcards', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  await publish({ title: 'Comet Hop', requestListing: true });
  await publish({ title: 'Lava Run', requestListing: true });
  const q = async term => (await call('GET', [], undefined, { query: `?q=${encodeURIComponent(term)}` })).json;
  let body = await q('comet');
  assert.deepEqual(body.games.map(g => g.title), ['Comet Hop']);
  assert.equal(body.q, 'comet');
  body = await q('sas');
  assert.equal(body.games.length, 2, 'matches the maker name too');
  body = await q('%_');
  assert.equal(body.q, null, 'wildcards are stripped, so an all-symbol search is no search');
  body = await q('zzz');
  assert.equal(body.games.length, 0);
});

// The real built shell is the prerendered home page: app viewport with the home hero inside.
const HOME_SHELL = SHELL.replace(
  '<div id="app"><main class="shell-content-skeleton"><div></div></main></div>',
  '<div id="app"><main class="main-viewport"><nav><a href="/" class="header-nav-pill active" aria-current="page">Home</a></nav><div id="app-viewport-mount" tabindex="-1"><div class="page-container"><h1 class="byog-hero-title">Your AI made a game.</h1><div class="x"></div></div></div><div id="portal-footer-mount"></div></main></div>'
);
const HOME_ASSETS = { fetch: async (req) => new URL(req.url).pathname === '/' ? new Response(HOME_SHELL, { status: 200 }) : new Response('<h1>404</h1>', { status: 200 }) };

await check('the AI tools are ranked by real plays, each with its most played game', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  env.ASSETS = HOME_ASSETS;
  const made = [];
  for (const [title, tool, plays, likes, listed] of [['Comet Hop', 'claude', 40, 2, true], ['Moon Dig', 'claude', 90, 1, true], ['Gem Dash', 'gemini', 200, 0, true], ['Hidden Hit', 'gemini', 999, 9, false], ['Own Hands', 'other', 500, 5, true], ['Late One', 'grok', 0, 0, true]]) {
    const { id } = (await publish({ title, tool, requestListing: listed })).json.game;
    await env.DB.prepare('UPDATE games SET plays = ?, likes = ? WHERE id = ?').bind(plays, likes, id).run();
    made.push(id);
  }
  const { json } = await call('GET', ['tools']);
  assert.deepEqual(json.tools.map((t) => [t.id, t.games, t.plays, t.likes, t.top.title]), [['gemini', 1, 200, 0, 'Gem Dash'], ['claude', 2, 130, 3, 'Moon Dig'], ['grok', 1, 0, 0, 'Late One']]);
  assert.equal(JSON.stringify(json).includes('creator_key'), false);
  const html = await (await rankingGet({ request: new Request(`${ORIGIN}/best-ai-for-games`), env, params: {}, waitUntil() {} })).text();
  assert.match(html, /<h1>Which AI makes the games people play\?<\/h1>/);
  assert.match(html, /Gemini leads with 200 plays of 1 game\./);
  assert.match(html, new RegExp(`Games made with Claude</a>: 2 games, 130 plays, 3 likes\\. Most played: <a href="/g/${made[1]}">Moon Dig</a>`));
  assert.match(html, /index, follow/);
  assert.doesNotMatch(html, /Hidden Hit|Own Hands|byog-hero-title/);
});

await check('tool pages, the gallery page and game pages replace the home content with their own crawlable text', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  env.ASSETS = HOME_ASSETS;
  const a = (await publish({ title: 'Comet Hop', tool: 'claude', requestListing: true })).json.game.id;
  await publish({ title: 'Gem Dash', tool: 'gemini', requestListing: true });
  const req = path => ({ request: new Request(`${ORIGIN}${path}`), env, waitUntil() {} });

  let res = await madeWithGet({ ...req('/made-with/claude'), params: { tool: ['claude'] } });
  let html = await res.text();
  assert.equal(res.status, 200);
  assert.match(html, /<title>Games made with Claude: play free in your browser \| NexoraPlay<\/title>/);
  assert.match(html, /<h1>Games made with Claude<\/h1>/);
  assert.match(html, new RegExp(`<a href="/g/${a}">Comet Hop</a>`));
  assert.doesNotMatch(html, /Gem Dash/, 'only that tool\'s games');
  assert.doesNotMatch(html, /byog-hero-title/, 'home content is gone');
  assert.doesNotMatch(html, /aria-current="page">Home/);
  assert.match(html, /"@type":"CollectionPage"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/nexoraplay.pages.dev\/made-with\/claude"/);
  assert.match(html, /<div id="portal-footer-mount">/, 'the layout around the content is kept');

  res = await madeWithGet({ ...req('/made-with/grok'), params: { tool: ['grok'] } });
  assert.match(await res.text(), /noindex, follow/, 'an empty tool page is not indexed');
  res = await madeWithGet({ ...req('/made-with/nope'), params: { tool: ['nope'] } });
  assert.equal(res.status, 404);

  html = await (await exploreGet({ ...req('/explore'), params: {} })).text();
  assert.match(html, /<h1>Games people made with AI<\/h1>/);
  assert.match(html, /Comet Hop/);
  assert.match(html, /Gem Dash/);
  assert.match(html, /href="\/made-with\/gemini"/);
  // Once a game is picked, the gallery page leads with Picks and the reason.
  await adminCall('POST', ['games', a], { action: 'pick', note: 'A tidy little hopper.' });
  html = await (await exploreGet({ ...req('/explore'), params: {} })).text();
  assert.match(html, /<h1>AI games worth your five minutes<\/h1>/);
  assert.match(html, new RegExp(`<li><a href="/g/${a}">Comet Hop</a> by Sas: A tidy little hopper\\.</li>`));
  assert.match(html, /<title>AI games worth your five minutes/);
  // The search engines' list follows the page: the pick first, each game once.
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json" id="seo-schema-dynamic">([\s\S]*?)<\/script>/)[1]);
  const items = (Array.isArray(ld) ? ld.find(x => x['@type'] === 'CollectionPage') : ld).mainEntity.itemListElement;
  assert.equal(items[0].name, 'Comet Hop');
  assert.equal(new Set(items.map(i => i.url)).size, items.length, 'no game listed twice');

  html = await (await gamePageGet({ ...req(`/g/${a}`), params: { id: a } })).text();
  assert.match(html, /<h1>Comet Hop<\/h1>/);
  // A picked game's link preview says why it was picked.
  assert.match(html, /<meta name="description" content="Picked by Nexora: A tidy little hopper\. /);
  assert.doesNotMatch(html, /byog-hero-title/);
  // Before any script runs, the visitor sees that game's own stage, not the home page.
  assert.match(html, /class="shell-stage-name">Comet Hop</);
  assert.match(html, /<body class="on-game-page"/);
});

await check('each page asks early for its own code, and a language address works on a reload', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const hint = '<link rel="modulepreload" crossorigin href="/assets/view-home.a.js" data-page-code data-game="/assets/CartridgePlay.b.js" data-list="/assets/Explore.c.js">';
  const asked = [];
  env.ASSETS = { fetch: async (r) => {
    const { pathname } = new URL(r.url);
    asked.push(pathname);
    if (pathname !== '/' && pathname !== '/de/') return new Response('<h1>404</h1>', { status: 404 });
    return new Response(HOME_SHELL.replace('</head>', `${hint}</head>`).replace('<html>', `<html lang="${pathname === '/' ? 'en' : 'de'}">`), { status: 200 });
  } };
  const id = (await publish({ title: 'Comet Hop', tool: 'claude', requestListing: true })).json.game.id;
  const get = async (fn, path, params) => (await fn({ request: new Request(`${ORIGIN}${path}`), env, waitUntil() {}, params })).text();

  let html = await get(gamePageGet, `/g/${id}`, { id });
  assert.match(html, /<link rel="modulepreload" crossorigin href="\/assets\/CartridgePlay\.b\.js">/);
  assert.doesNotMatch(html, /view-home\.a\.js|data-page-code/);
  html = await get(exploreGet, '/explore', {});
  assert.match(html, /href="\/assets\/Explore\.c\.js"/);
  // No file listed for makers here: no hint at all beats the home page's.
  assert.doesNotMatch(await get(madeWithGet, '/made-with/claude', { tool: ['claude'] }), /view-home/);

  html = await get(gamePageGet, `/de/g/${id}`, { lang: 'de', id });
  assert.ok(asked.includes('/de/'), 'the German shell is used');
  assert.match(html, /<html lang="de">/);
  assert.match(html, /<span>Alle Spiele<\/span>/);
  assert.match(html, new RegExp(`<link rel="canonical" href="${ORIGIN}/g/${id}"`), 'one address for search engines');
  html = await get(exploreGet, '/de/explore', { lang: 'de' });
  assert.match(html, new RegExp(`<link rel="canonical" href="${ORIGIN}/explore"`));
});

await check('the weekly theme page is served with its own crawlable entry list', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  env.ASSETS = HOME_ASSETS;
  const week = currentJam(Date.now());
  const req = (path, segs) => ({ request: new Request(`${ORIGIN}${path}`), env, waitUntil() {}, params: segs ? { week: segs } : {} });
  if (!week) {
    assert.equal((await jamPageGet(req('/jam'))).status, 404, 'before the first week there is no theme');
    return;
  }
  const entered = (await publish({ title: 'Tap Tower', requestListing: true, enterJam: true })).json.game.id;
  await publish({ title: 'Not Entered', requestListing: true });
  let res = await jamPageGet(req('/jam'));
  let html = await res.text();
  assert.equal(res.status, 200);
  assert.match(html, new RegExp(`<title>${JAM_THEME_WORDS_EN[week.theme].title}: weekly AI game theme \\| NexoraPlay</title>`));
  assert.match(html, new RegExp(`<a href="/g/${entered}">Tap Tower</a>`));
  assert.doesNotMatch(html, /Not Entered/);
  assert.doesNotMatch(html, /byog-hero-title/);
  assert.match(html, /"@type":"CollectionPage"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/nexoraplay.pages.dev\/jam"/);
  res = await jamPageGet(req(`/jam/${week.id}`, [week.id]));
  assert.equal(res.status, 200);
  assert.equal((await jamPageGet(req('/jam/2031-01-06', ['2031-01-06']))).status, 404, 'future weeks do not exist');
  assert.equal((await jamPageGet(req('/jam/nope', ['nope']))).status, 404);
  assert.equal((await jamPageGet(req('/jam/a/b', ['a', 'b']))).status, 404);
});

await check('the live sitemap lists the gallery, tool pages with games, approved games with covers, and makers', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const cover = `data:image/webp;base64,${WEBP.toString('base64')}`;
  const listed = (await publish({ title: 'Comet & Hop', requestListing: true, cover })).json;
  const hidden = (await publish({ title: 'Secret' })).json.game.id;
  const res = await sitemapGet({ request: new Request(`${ORIGIN}/sitemap-games.xml`), env, params: {}, waitUntil() {} });
  const xml = await res.text();
  assert.match(res.headers.get('Content-Type'), /application\/xml/);
  assert.match(xml, /<loc>https:\/\/nexoraplay.pages.dev\/explore<\/loc>/);
  assert.match(xml, /<loc>https:\/\/nexoraplay.pages.dev\/made-with\/claude<\/loc>/);
  assert.doesNotMatch(xml, /made-with\/gemini/);
  assert.match(xml, new RegExp(`/g/${listed.game.id}</loc>`));
  assert.match(xml, /<image:loc>https:\/\/nexoraplay.pages.dev\/api\/games\/[^<]+\/cover\?v=1<\/image:loc>/);
  assert.match(xml, /<image:title>Comet &amp; Hop<\/image:title>/);
  assert.match(xml, new RegExp(`/u/${listed.creatorId}</loc>`));
  assert.doesNotMatch(xml, new RegExp(hidden), 'unlisted games stay out');
  if (currentJam(Date.now())) assert.match(xml, /<loc>https:\/\/nexoraplay.pages.dev\/jam<\/loc>/);
  // A past week with an approved entry gets its own page in the sitemap; a made-up week never does.
  db.sqlite.prepare("UPDATE games SET jam = '2026-12-21' WHERE id = ?").run(listed.game.id);
  db.sqlite.prepare("UPDATE games SET jam = '2031-01-06' WHERE id = ?").run(hidden);
  const xml2 = await (await sitemapGet({ request: new Request(`${ORIGIN}/sitemap-games.xml`), env, params: {}, waitUntil() {} })).text();
  if (currentJam(Date.now())?.id !== '2026-12-21') assert.match(xml2, /\/jam\/2026-12-21<\/loc>/);
  assert.doesNotMatch(xml2, /2031-01-06/);
});

await check('the Atom feed lists approved games only, newest first, with maker and theme', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const first = (await publish({ title: 'Old & Gold', requestListing: true })).json.game.id;
  const second = (await publish({ title: 'Fresh One', requestListing: true, enterJam: true, tool: 'gemini', prompt: 'Make a <b>bold</b> runner.' })).json.game.id;
  const hidden = (await publish({ title: 'Secret' })).json.game.id;
  db.sqlite.prepare('UPDATE games SET listed_at = listed_at - 60000 WHERE id = ?').run(first);
  const res = await feedGet({ request: new Request(`${ORIGIN}/feed.xml`), env, params: {}, waitUntil() {} });
  const xml = await res.text();
  assert.match(res.headers.get('Content-Type'), /application\/atom\+xml/);
  assert.ok(xml.indexOf(`/g/${second}`) < xml.indexOf(`/g/${first}`), 'newest first');
  assert.match(xml, /<title>Fresh One<\/title>/);
  assert.match(xml, /<title>Old &amp; Gold<\/title>/, 'titles are escaped');
  assert.match(xml, /made with Gemini/);
  if (currentJam(Date.now())) assert.match(xml, /Entered in the weekly theme/);
  assert.doesNotMatch(xml, new RegExp(hidden), 'unlisted games stay out');
  // The prompt is escaped twice: once as text inside the HTML, once as that HTML inside the XML.
  assert.match(xml, /&lt;pre&gt;Make a &amp;lt;b&amp;gt;bold&amp;lt;\/b&amp;gt; runner\.&lt;\/pre&gt;/);
  assert.doesNotMatch(xml.split('<summary>')[1].split('</summary>')[0], /runner/, 'the summary leaves the prompt out');
});

await check('the Picks feed lists picked games only, newest pick first, with the reason', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const a = (await publish({ title: 'First Pick', requestListing: true })).json.game.id;
  const b = (await publish({ title: 'Second Pick', requestListing: true })).json.game.id;
  const plain = (await publish({ title: 'Not Picked', requestListing: true })).json.game.id;
  const now = Date.now();
  db.sqlite.prepare('UPDATE games SET picked_at = ?, pick_note = ? WHERE id = ?').run(now - 60000, 'Tight & fair jumps.', a);
  db.sqlite.prepare('UPDATE games SET picked_at = ?, pick_note = ? WHERE id = ?').run(now, 'One thumb, real tension.', b);
  const res = await picksFeedGet({ request: new Request(`${ORIGIN}/picks.xml`), env, params: {}, waitUntil() {} });
  const xml = await res.text();
  assert.match(res.headers.get('Content-Type'), /application\/atom\+xml/);
  assert.match(xml, /<title>NexoraPlay Picks/);
  assert.match(xml, /\/picks\.xml"\/>/);
  assert.ok(xml.indexOf(`/g/${b}`) < xml.indexOf(`/g/${a}`), 'newest pick first');
  assert.match(xml, /Picked by Nexora: Tight &amp;amp; fair jumps\./);
  assert.doesNotMatch(xml, new RegExp(plain), 'games nobody picked stay out');
  const all = await (await feedGet({ request: new Request(`${ORIGIN}/feed.xml`), env, params: {}, waitUntil() {} })).text();
  assert.match(all, new RegExp(plain), 'the main feed still lists every game');
  assert.doesNotMatch(all, /Picked by Nexora/, 'the main feed leaves pick reasons out');
});

await check('shared prompts: cleaned, shown on the game only, editable and capped', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const raw = 'Make a <canvas> game.\r\nOne button.\u0007   \n\n\n\nKeep it fast.\u202e  ';
  const pub = await publish({ title: 'Prompted', requestListing: true, prompt: raw });
  assert.equal(pub.res.status, 201);
  const id = pub.json.game.id;
  const clean = 'Make a <canvas> game.\nOne button.\n\nKeep it fast.';
  assert.equal(pub.json.game.prompt, clean);
  let one = await call('GET', [id]);
  assert.equal(one.json.game.prompt, clean);
  env.ASSETS = ASSETS;
  const page = await (await gamePageGet({ request: new Request(`${ORIGIN}/g/${id}`), env, params: { id }, waitUntil() {} })).text();
  assert.match(page, /<h2>How it was made<\/h2><p>The prompt Sas gave Claude:<\/p><pre>Make a &lt;canvas&gt; game\.\nOne button\.\n\nKeep it fast\.<\/pre>/);
  const list = await call('GET', [], undefined, { query: '?sort=new' });
  assert.equal(list.json.games.length, 1);
  assert.equal('prompt' in list.json.games[0], false);
  assert.equal(list.json.games[0].hasPrompt, true);
  let r = await call('PUT', [id], { creatorKey: KEY_A, prompt: 'Second try.' }, { ip: nextIp() });
  assert.equal(r.res.status, 200);
  assert.equal(r.json.game.prompt, 'Second try.');
  r = await call('PUT', [id], { creatorKey: KEY_A, title: 'Prompted 2' }, { ip: nextIp() });
  assert.equal(r.json.game.prompt, 'Second try.');
  r = await call('PUT', [id], { creatorKey: KEY_A, prompt: '' }, { ip: nextIp() });
  assert.equal(r.json.game.prompt, '');
  r = await call('PUT', [id], { creatorKey: KEY_A, prompt: 'x'.repeat(9000) }, { ip: nextIp() });
  assert.equal(r.json.game.prompt.length, 4000);
  const plain = await publish({ title: 'No prompt', requestListing: true });
  one = await call('GET', [plain.json.game.id]);
  assert.equal(one.json.game.prompt, '');
  assert.equal(one.json.game.hasPrompt, false);
  const all = await call('GET', [], undefined, { query: '?sort=new' });
  assert.deepEqual(all.json.games.map(g => [g.title, g.hasPrompt]), [['No prompt', false], ['Prompted 2', true]]);
  const withPrompt = await call('GET', [], undefined, { query: '?sort=new&prompts=1' });
  assert.deepEqual(withPrompt.json.games.map(g => g.title), ['Prompted 2']);
  assert.equal(withPrompt.json.prompts, true);
  assert.equal(withPrompt.res.headers.get('X-Cache'), null);
  // Search reads shared prompts and how-to-play text too; a name match still ranks first.
  await call('PUT', [id], { creatorKey: KEY_A, prompt: 'A neon racing game with drift boosts.' }, { ip: nextIp() });
  await publish({ title: 'Neon Rally', requestListing: true });
  const found = await call('GET', [], undefined, { query: '?q=neon' });
  assert.deepEqual(found.json.games.map(g => g.title), ['Neon Rally', 'Prompted 2']);
  assert.equal('prompt' in found.json.games[1], false);
  await publish({ title: 'Quiet One', description: 'Hop between moons.', requestListing: true });
  const byHowTo = await call('GET', [], undefined, { query: '?q=moons' });
  assert.deepEqual(byHowTo.json.games.map(g => g.title), ['Quiet One']);
});

await check('picks: a moderator picks listed games with a reason; a new file or unlisting drops the pick', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const a = (await publish({ title: 'Good One', requestListing: true })).json.game.id;
  const b = (await publish({ title: 'Also Good', requestListing: true })).json.game.id;
  const quiet = (await publish({ title: 'Link Only' })).json.game.id;
  // The moderator's list of games to play: listed games only.
  const listed = await adminCall('GET', ['games'], undefined, { query: '?state=listed' });
  assert.deepEqual(listed.json.games.map(g => g.title).sort(), ['Also Good', 'Good One']);
  // A pick needs a reason, and only a listed game can be picked.
  assert.equal((await adminCall('POST', ['games', a], { action: 'pick' })).res.status, 400);
  const noList = await adminCall('POST', ['games', quiet], { action: 'pick', note: 'Fun' });
  assert.equal(noList.json.ok, false);
  let r = await adminCall('POST', ['games', a], { action: 'pick', note: '  Tight one-thumb dodger <b>with</b> a great   ramp. ' });
  assert.equal(r.json.ok, true);
  assert.equal(r.json.game.pickNote, 'Tight one-thumb dodger with a great ramp.');
  assert.ok(r.json.game.pickedAt > 0);
  await new Promise(res => setTimeout(res, 5));
  await adminCall('POST', ['games', b], { action: 'pick', note: 'Short and sharp.' });
  let picks = await call('GET', [], undefined, { query: '?sort=new&picked=1' });
  assert.deepEqual(picks.json.games.map(g => g.title), ['Also Good', 'Good One'], 'newest pick first');
  assert.equal(picks.json.picked, true);
  // The listed queue puts games nobody has picked yet first.
  await publish({ title: 'Fresh', requestListing: true });
  const queue = await adminCall('GET', ['games'], undefined, { query: '?state=listed' });
  assert.equal(queue.json.games[0].title, 'Fresh');
  // A new file means the pick was for a different game.
  await call('PUT', [b], { creatorKey: KEY_A, html: GAME_HTML.replace('s++', 's+=3') }, { ip: nextIp() });
  picks = await call('GET', [], undefined, { query: '?sort=new&picked=1' });
  assert.deepEqual(picks.json.games.map(g => g.title), ['Good One']);
  // Editing only the details keeps the pick; unlisting drops it.
  await call('PUT', [a], { creatorKey: KEY_A, title: 'Good One 2' }, { ip: nextIp() });
  picks = await call('GET', [], undefined, { query: '?sort=new&picked=1' });
  assert.deepEqual(picks.json.games.map(g => g.title), ['Good One 2']);
  await adminCall('POST', ['games', a], { action: 'unlist' });
  picks = await call('GET', [], undefined, { query: '?sort=new&picked=1' });
  assert.equal(picks.json.games.length, 0);
  const one = await call('GET', [a]);
  assert.equal(one.json.game.pickedAt, null);
  // A maker who takes a picked game out of the gallery loses the pick too, so listing it
  // again later does not bring back an old pick.
  const c = (await publish({ title: 'Third', requestListing: true })).json.game.id;
  await adminCall('POST', ['games', c], { action: 'pick', note: 'Neat.' });
  await call('PUT', [c], { creatorKey: KEY_A, requestListing: false }, { ip: nextIp() });
  await call('PUT', [c], { creatorKey: KEY_A, requestListing: true }, { ip: nextIp() });
  const back = await call('GET', [c]);
  assert.equal(back.json.game.visibility, 'listed');
  assert.equal(back.json.game.pickedAt, null);
});

await check('games that two people play live are marked, found by a filter, and lose the mark with a file that does not', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const duel = (await publish({ title: 'Duel', requestListing: true, live: true })).json.game;
  const solo = (await publish({ title: 'Solo', html: GAME_HTML.replace('</body>', '<p>Alone</p></body>'), requestListing: true })).json.game;
  assert.deepEqual([duel.live, solo.live], [true, false]);
  const titles = async () => (await call('GET', [], undefined, { query: '?live=1' })).json.games.map((g) => g.title);
  assert.deepEqual(await titles(), ['Duel']);
  await call('PUT', [duel.id], { creatorKey: KEY_A, title: 'Duel 2' }, { ip: nextIp() });
  assert.deepEqual(await titles(), ['Duel 2']);
  await call('PUT', [duel.id], { creatorKey: KEY_A, live: false }, { ip: nextIp() });
  assert.deepEqual(await titles(), []);
});

await check('remixes: only where the maker allows it, named on both games, and never one that is link only', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const open = (await publish({ title: 'Cave Run', author: 'Ada', requestListing: true, remixable: true })).json.game;
  const shut = (await publish({ title: 'Keep Off', requestListing: true })).json.game;
  assert.deepEqual([open.remixable, shut.remixable], [true, false]);
  const child = (await publish({ title: 'Cave Run in Space', html: GAME_HTML.replace('</body>', '<p>In space</p></body>'), creatorKey: KEY_B, requestListing: true, remixOf: open.id })).json.game;
  const cheeky = (await publish({ title: 'Took It Anyway', creatorKey: KEY_B, requestListing: true, remixOf: shut.id })).json.game;
  const odd = (await publish({ title: 'Odd', creatorKey: KEY_B, remixOf: "x' OR 1=1" })).json.game;
  const own = (await publish({ title: 'Keep Off 2', remixOf: shut.id })).json.game;
  const read = async (id) => { env.EDGE_CACHE = createEdgeCache(); return (await call('GET', [id])).json.game; }; // a page is kept for a minute
  assert.deepEqual((await read(child.id)).remixOf, { id: open.id, title: 'Cave Run', author: 'Ada' });
  assert.deepEqual([(await read(cheeky.id)).isRemix, (await read(odd.id)).isRemix, (await read(own.id)).remixOf.title], [false, false, 'Keep Off']);
  const parent = await read(open.id);
  assert.deepEqual([parent.isRemix, parent.remixes.map((g) => g.title)], [false, ['Cave Run in Space']]);
  // A remix that only its link opens is not named to everybody, and an unlisted original neither
  await publish({ title: 'Quiet Remix', creatorKey: KEY_B, remixOf: open.id });
  assert.equal((await read(open.id)).remixes.length, 1);
  const mine = (await call('POST', ['mine'], { creatorKey: KEY_A }, { ip: nextIp() })).json.games;
  assert.deepEqual([open.id, shut.id].map((id) => mine.find((g) => g.id === id).remixed), [1, 0]);
  await call('PUT', [open.id], { creatorKey: KEY_A, requestListing: false, remixable: false }, { ip: nextIp() });
  const orphan = await read(child.id);
  assert.deepEqual([orphan.isRemix, orphan.remixOf], [true, null]);
  assert.equal((await read(open.id)).remixable, false);
  await call('PUT', [shut.id], { creatorKey: KEY_A, remixable: true }, { ip: nextIp() });
  const list = await call('GET', [], undefined, { query: '?remix=1' });
  assert.deepEqual(list.json.games.map((g) => g.title), ['Keep Off']);
});

await check('weekly themes: the schedule is pure date math and never shows a future week', async () => {
  assert.equal(currentJam(JAM_EPOCH - 1), null, 'nothing before the first week');
  const first = currentJam(JAM_EPOCH + 1000);
  assert.equal(first.id, '2026-12-21');
  assert.equal(first.theme, JAM_THEMES[0]);
  const third = jamByIndex(2);
  assert.equal(third.id, '2027-01-04');
  assert.equal(third.endsAt - third.startsAt, WEEK_MS);
  assert.equal(jamByIndex(JAM_THEMES.length).theme, JAM_THEMES[0], 'themes repeat in order');
  assert.equal(jamById('2027-01-04', third.startsAt + 5).id, '2027-01-04');
  assert.equal(jamById('2027-01-04', third.startsAt - 5), null, 'a week that has not started is hidden');
  assert.equal(jamById('2027-01-05', third.startsAt + 5), null, 'not a Monday on the schedule');
  assert.equal(jamById('2026-12-14', third.startsAt + 5), null, 'before the first week');
  assert.equal(jamById('2026-13-01'), null);
  assert.equal(jamById('<script>'), null);
  assert.deepEqual(pastJams(third.startsAt + 5).map(j => j.id), ['2026-12-28', '2026-12-21']);
  assert.equal(weekIndexAt(JAM_EPOCH + 3 * WEEK_MS), 3);
});

await check('weekly themes: gallery games enter this week, stay put, and the theme list ranks them by likes', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const week = currentJam(Date.now());
  assert.ok(week, 'the test clock is after the first week');

  const entry = (await publish({ title: 'Jam Entry', requestListing: true, enterJam: true })).json.game;
  assert.equal(entry.jam, week.id, 'a gallery game joins the week running now');
  const privateOne = (await publish({ title: 'Private', enterJam: true })).json.game;
  assert.equal(privateOne.jam, null, 'a game kept off the gallery cannot enter a theme');
  const other = (await publish({ title: 'Other', requestListing: true })).json.game;
  assert.equal(other.jam, null);

  let r = await call('PUT', [other.id], { creatorKey: KEY_A, enterJam: true }, { ip: nextIp() });
  assert.equal(r.json.game.jam, week.id, 'an edit can enter a gallery game');
  for (let i = 0; i < 2; i++) {
    await call('POST', [other.id, 'like'], { deviceId: `device-jam${i}-111${i}` }, { ip: nextIp() });
  }

  r = await call('GET', [], undefined, { query: `?jam=${week.id}` });
  assert.equal(r.res.status, 200);
  assert.equal(r.json.jam, week.id);
  assert.deepEqual(r.json.games.map(g => g.title), ['Other', 'Jam Entry'], 'most liked first, only entries');
  assert.match(r.res.headers.get('Cache-Control'), /max-age=30/);

  r = await call('PUT', [entry.id], { creatorKey: KEY_A, enterJam: false }, { ip: nextIp() });
  assert.equal(r.json.game.jam, null, 'a game can leave the week while it runs');
  r = await call('PUT', [other.id], { creatorKey: KEY_A, requestListing: false }, { ip: nextIp() });
  assert.equal(r.json.game.jam, null, 'taking a game off the gallery takes it out of the week');

  // An entry to a past week keeps its week: put one there directly, then edit it.
  const past = pastJams(Date.now(), 1)[0];
  if (past) {
    await db.prepare('UPDATE games SET jam = ? WHERE id = ?').bind(past.id, entry.id).run();
    r = await call('PUT', [entry.id], { creatorKey: KEY_A, enterJam: false, title: 'Jam Entry 2' }, { ip: nextIp() });
    assert.equal(r.json.game.jam, past.id, 'past entries stay in their week');
    r = await call('PUT', [entry.id], { creatorKey: KEY_A, enterJam: true }, { ip: nextIp() });
    assert.equal(r.json.game.jam, past.id, 'a past entry cannot move to this week');
  }

  r = await call('GET', [], undefined, { query: '?jam=2099-01-05' });
  assert.equal(r.res.status, 404, 'a future or made-up week is not found');
  r = await call('GET', [], undefined, { query: '?jam=nonsense' });
  assert.equal(r.res.status, 404);
});

await check('a full gallery: every game is on exactly one page, and a busy theme tells its true number', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const { id } = (await publish({ title: 'First', requestListing: true, enterJam: true })).json.game;
  const columns = db.sqlite.prepare('PRAGMA table_info(games)').all().map((c) => c.name);
  const same = columns.filter((c) => !['id', 'title', 'listed_at', 'plays'].includes(c)).join(', ');
  for (let i = 1; i < 60; i += 1) {
    db.sqlite.prepare(`INSERT INTO games (id, title, listed_at, plays, ${same}) SELECT ?, ?, listed_at - ?, ?, ${same} FROM games WHERE id = ?`).run(`game${String(i).padStart(6, '0')}`, `Game ${i}`, i, i % 7, id);
  }
  const week = currentJam(Date.now()).id;
  for (const query of ['?sort=new', '?sort=popular', `?jam=${week}`]) {
    const ids = [];
    let more = true;
    for (let page = 0; more; page += 1) {
      const { json } = await call('GET', [], undefined, { query: `${query}&page=${page}` });
      ids.push(...json.games.map((g) => g.id));
      more = json.hasMore;
      if (query.includes('jam')) assert.equal(json.total, 60);
    }
    assert.equal(ids.length, 60, `${query}: ${ids.length} games`);
    assert.equal(new Set(ids).size, 60, `${query} shows a game twice`);
  }
  // The browser's own "Show more" reaches every one of them too
  const { listGames, listJamEntries } = await import('../portal/creator/gamesApi.js');
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (to) => {
    const { json } = await call('GET', [], undefined, { query: new URL(to, ORIGIN).search });
    return new Response(JSON.stringify(json), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    for (const read of [(page) => listGames({ page }), (page) => listJamEntries(week, page)]) {
      const seen = new Set();
      for (let page = 1; page < 9; page += 1) {
        const res = await read(page);
        res.games.forEach((g) => seen.add(g.id));
        if (!res.hasMore) break;
      }
      assert.equal(seen.size, 60, `pressing Show more reaches ${seen.size} of 60 games`);
    }
  } finally { globalThis.fetch = realFetch; }
});

await check('weekly themes: a week nobody entered is not listed among the earlier ones', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const { id } = (await publish({ title: 'Old Entry', requestListing: true })).json.game;
  await db.prepare("UPDATE games SET jam = '2026-12-28' WHERE id = ?").bind(id).run();
  const now = Date.now;
  Date.now = () => JAM_EPOCH + 4 * WEEK_MS + 1000;
  try {
    const res = await call('GET', [], undefined, { query: `?jam=${currentJam(Date.now()).id}` });
    assert.deepEqual(res.json.weeks, ['2026-12-28']);
  } finally { Date.now = now; }
});

await check('following: only the makers asked for, newest first, and nothing for a stranger address', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const { creatorId } = (await publish({ title: 'Mine One', requestListing: true })).json.game;
  await db.prepare('UPDATE games SET listed_at = listed_at - 5000').run();
  await publish({ title: 'Mine Two', requestListing: true });
  const { json } = await call('GET', [], undefined, { query: `?makers=${creatorId},nobody_here1,'%20OR%201=1` });
  assert.deepEqual(json.games.map((g) => g.title), ['Mine Two', 'Mine One']);
  assert.equal((await call('GET', [], undefined, { query: '?makers=nobody_here1' })).json.games.length, 0);
});

await check('a copy of a gallery game: its own link, but no second place in the gallery', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const mine = (await publish({ title: 'The First', requestListing: true })).json.game;
  assert.equal((await publish({ title: 'Mine Again', requestListing: true })).json.game.visibility, 'listed', 'a maker may list their own game twice');
  const copy = await publish({ title: 'Stolen', requestListing: true, creatorKey: KEY_B });
  assert.equal(copy.json.game.visibility, 'unlisted');
  assert.equal(copy.json.twin, 'The First');
  const again = await call('PUT', [copy.json.game.id], { creatorKey: KEY_B, requestListing: true });
  assert.equal(again.json.game.visibility, 'unlisted');
  assert.equal(again.json.twin, 'The First');
  const plan = db.sqlite.prepare("EXPLAIN QUERY PLAN SELECT title FROM games INDEXED BY idx_games_gallery_build WHERE build_hash = ? AND visibility = 'listed' AND status = 'active' AND creator_key_hash <> ? LIMIT 1").all('x', 'y');
  assert.match(plan[0].detail, /idx_games_gallery_build/);
  assert.ok(mine.id);
});

await check('names: nothing unseen, no towers of marks, no emoji cut in half', async () => {
  freshEnv({ AUTO_APPROVE_LISTINGS: 'true' });
  const named = async (title, author = 'Ana') => (await publish({ title, author })).json.game;
  assert.equal((await named('Good', '\u200B\u3164\u2800')).author, 'Anonymous');
  assert.notEqual((await named('Good', 'f\u200Buck')).author, 'f\u200Buck');
  assert.notEqual((await named('Good', 'fu\u200Dck')).author.replace(/\u200D/g, ''), 'fuck');
  assert.equal((await named('Z' + '\u0300\u0301'.repeat(20) + 'algo')).title.length, 9);
  assert.equal((await named('a'.repeat(79) + '\u{1F3AE}')).title, 'a'.repeat(79));
  const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
  assert.equal((await named(`${family} Run`)).title, `${family} Run`);
  assert.equal((await named('a'.repeat(75) + family)).title, 'a'.repeat(75));
});

console.log(`\nSUMMARY: ${passed} creator games API checks passed.`);
