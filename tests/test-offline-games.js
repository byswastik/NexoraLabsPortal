/**
 * A game marked as saved must open without internet. This reads what each game really asks for
 * and compares it with portal/utils/offlineGames.js, then saves games through the real service
 * worker message, with a fake worker that can fail.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};
const listeners = new Set();
const asked = [];
let broken = null;
const say = (data) => [...listeners].forEach((fn) => fn({ data }));
const worker = {
  postMessage({ type, urls, job }) {
    asked.push({ type, urls });
    const failedUrls = urls.filter((u) => broken && u.includes(broken));
    urls.forEach((u, i) => say({ type: 'VAULT_SYNC_PROGRESS', payload: { job, completed: i + 1, total: urls.length } }));
    say({ type: 'VAULT_SYNC_COMPLETE', payload: { job: 'someone else', failedUrls: [] } });
    say({ type: 'VAULT_SYNC_COMPLETE', payload: { job, failedUrls } });
  }
};
const line = { saveData: false, effectiveType: '4g', type: 'wifi' };
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: {
    language: 'en',
    connection: line,
    serviceWorker: {
      controller: worker,
      addEventListener: (t, fn) => listeners.add(fn),
      removeEventListener: (t, fn) => listeners.delete(fn)
    }
  }
});
globalThis.window = { matchMedia: () => ({ matches: false }) };

const { GAMES_DATABASE } = await import('../portal/metadata/games-db.js');
const { filesFor, saveGames, saveAllQuietly, smallFiles, isSaved, ALL_GAMES_MB } = await import('../portal/utils/offlineGames.js');
const onDisk = (url) => [url.slice(1), `public${url}`].find((f) => fs.existsSync(f));

// 1. Every script, style and model a game names is on its list, and everything on a list exists.
for (const { id } of GAMES_DATABASE) {
  const dir = `games/active/${id}`;
  const files = filesFor(id, 'de');
  for (const url of files) assert.ok(onDisk(url), `${id}: ${url} is on the list but not on disk`);
  const text = fs.readdirSync(dir).filter((f) => /\.(html|m?js)$/.test(f)).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const named = [...text.matchAll(/["'`(]((?:\.{1,2}\/|\/games\/|\/vendor\/)[\w./-]+\.(?:m?js|css|glb|wasm))(?:\?[^"'`)]*)?["'`)]/g)].map((m) => m[1]);
  for (const ref of new Set(named)) {
    const url = ref.startsWith('/') ? ref : path.posix.join(`/${dir}`, ref);
    if (!onDisk(url)) continue; // a name in a comment or a fallback that is not shipped
    assert.ok(files.includes(url), `${id} loads ${url}, which is not saved with it: it would break offline`);
  }
}
const all = new Set(GAMES_DATABASE.flatMap((g) => filesFor(g.id, 'en')));
console.log(`✔ ${all.size} files cover all ${GAMES_DATABASE.length} games`);

// 2. A game counts as saved only when all its files are in.
broken = 'touge-webgl.mjs';
const shares = [];
let result = await saveGames(['neon-chess', 'neon-drift-3d'], { onProgress: (s) => shares.push(s) });
assert.deepEqual(result, { saved: ['neon-chess'], failed: ['neon-drift-3d'] });
assert.ok(isSaved('neon-chess') && !isSaved('neon-drift-3d'));
assert.equal(shares.at(-1), 1, 'progress runs to the end');
assert.equal(listeners.size, 0, 'nothing keeps listening');
console.log('✔ A game with a missing file is not called saved');

// 3. Nobody pays for a download they did not ask for.
broken = null;
asked.length = 0;
store.clear();
await saveAllQuietly();
assert.equal(asked.length, 0, 'a first visit saves no games');
store.set('nexora_cached_neon-chess', 'true');
for (const costly of [{ saveData: true }, { effectiveType: '3g' }, { type: 'cellular' }]) {
  const was = { ...line };
  Object.assign(line, costly);
  await saveAllQuietly();
  Object.assign(line, was);
}
assert.equal(asked.length, 0, 'nothing is saved unasked on data saver, a slow line or mobile data');
await saveAllQuietly();
assert.equal(asked.length, 2, 'someone who came back gets the whole shelf, and the small games');
assert.deepEqual(smallFiles('en').filter((url) => !fs.existsSync(path.join('public', url))), [], 'every file of the small games is there');
await saveAllQuietly();
assert.equal(asked.length, 2, 'and not again on the next visit');
assert.ok(GAMES_DATABASE.every((g) => isSaved(g.id)));

const { gzipSync } = await import('node:zlib');
const packed = [...all].reduce((n, url) => {
  const data = fs.readFileSync(onDisk(url));
  return n + (/\.(webp|glb)$/.test(url) ? data.length : gzipSync(data).length);
}, 0) / 1024 / 1024;
assert.ok(packed <= ALL_GAMES_MB && packed > ALL_GAMES_MB - 1.2, `the button says about ${ALL_GAMES_MB} MB, it is ${packed.toFixed(1)}`);
console.log(`✔ Saved quietly only for people who come back, ${packed.toFixed(1)} MB in all`);
