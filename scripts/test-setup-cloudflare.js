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
console.log(`\n${passed}/5 setup checks passed`);
