/** Checks the pure helpers of scripts/setup-cloudflare.js (no network, no Wrangler). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setDatabaseId, findDatabaseId } from './setup-cloudflare.js';

const toml = fs.readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
const id = '12345678-90ab-cdef-1234-567890abcdef';
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`  ok  ${name}`); }

check('writes the D1 id into wrangler.toml and nothing else', () => {
  const out = setDatabaseId(toml, id);
  assert.ok(out.includes(`database_id = "${id}"`));
  assert.equal(out.replace(id, '00000000-0000-0000-0000-000000000000'), toml);
});
check('is idempotent', () => {
  const once = setDatabaseId(toml, id);
  assert.equal(setDatabaseId(once, id), once);
});
check('finds the database by name in `wrangler d1 list --json`', () => {
  const json = JSON.stringify([{ name: 'other', uuid: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' }, { name: 'nexoraplay-db', uuid: id }]);
  assert.equal(findDatabaseId(json), id);
});
check('returns null for missing database or bad output', () => {
  assert.equal(findDatabaseId('[]'), null);
  assert.equal(findDatabaseId('not json'), null);
  assert.equal(findDatabaseId(JSON.stringify([{ name: 'nexoraplay-db', uuid: 'nope' }])), null);
});
check('wrangler.toml declares the launch settings the guide relies on', () => {
  assert.match(toml, /^name = "nexoraplay"$/m);
  assert.match(toml, /AUTO_APPROVE_LISTINGS = "(true|false)"/);
  assert.ok(toml.includes('ADMIN_TOKEN') && toml.includes('every file in migrations/'));
});
// developers.cloudflare.com/pages/platform/limits: beyond these a rule is dropped or a deploy refused
check('the site stays inside the free plan\'s limits for files, headers, redirects and routes', () => {
  const read = (name) => fs.readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8');
  const lines = (name) => read(name).split('\n').filter((line) => line.trim() && !line.startsWith('#'));
  assert.ok(lines('_headers').filter((line) => !/^\s/.test(line)).length <= 100, 'at most 100 header rules');
  assert.ok(lines('_headers').every((line) => line.length <= 2000), 'a header line has at most 2,000 characters');
  const redirects = lines('_redirects');
  const moving = redirects.filter((line) => /[*]|\/:/.test(line.trim().split(/\s+/)[0]));
  assert.ok(moving.length <= 100 && redirects.length - moving.length <= 2000, `${moving.length} moving and ${redirects.length - moving.length} fixed redirects`);
  assert.ok(redirects.every((line) => line.length <= 1000), 'a redirect has at most 1,000 characters');
  const routes = JSON.parse(read('_routes.json'));
  const rules = [...routes.include, ...(routes.exclude || [])];
  assert.ok(rules.length <= 100 && rules.every((rule) => rule.length <= 100), `${rules.length} routes`);
  let files = 0;
  for (const folder of ['public', 'games', 'dist']) {
    const root = new URL(`../${folder}/`, import.meta.url);
    if (!fs.existsSync(root)) continue;
    const found = fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
    files = Math.max(files, found.length);
    for (const entry of found) {
      const size = fs.statSync(`${entry.parentPath || entry.path}/${entry.name}`).size;
      assert.ok(size <= 25 * 1024 * 1024, `${entry.name} is ${Math.round(size / 1048576)} MB, 25 are allowed`);
    }
  }
  assert.ok(files < 20000, `${files} files, 20,000 are allowed`);
});
console.log(`\n${passed}/6 setup checks passed`);
