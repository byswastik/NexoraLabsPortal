/** "What you've built" on the home page reads what the games really save, and never invents any of it. */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const kept = new Map();
globalThis.localStorage = { getItem: (key) => (kept.has(key) ? kept.get(key) : null), setItem: (key, v) => kept.set(key, String(v)), removeItem: (key) => kept.delete(key) };
const { readBuilt } = await import('../portal/components/BuiltRow.js');

const bare = readBuilt();
assert.deepStrictEqual([bare.floors, bare.words.length, bare.stars.filter(Boolean).length + bare.bottles.length, bare.masters.filter(Boolean).length], [0, 0, 0, 0], 'a new player has built nothing');

kept.set('nexora_store_retro-blocks_city_floors', '41');
kept.set('nexora_store_word-block_word_block_library', '["APPLE","TREE","<b>","tree",7]');
kept.set('nexora_store_laser-path_laser_path_stars', '[3,0,1,2]');
kept.set('nexora_store_water-sort_level_stars', '[1,0,3,2,0]');
kept.set('nexora_store_neon-chess_neon_chess_beaten', '{"pip":3,"kiko":1,"nobody":3}');
const some = readBuilt();
assert.deepStrictEqual([some.floors, some.words.join(), some.stars.filter(Boolean).length, some.bottles.filter(Boolean).length, some.masters.map(Number).join('')], [41, 'APPLE,TREE', 3, 3, '10001000'], 'and an old one what the games kept, junk left out');

for (const junk of ['null', '{', '"x"', '-4', '[null]', 'true']) {
  for (const key of kept.keys()) kept.set(key, junk);
  const odd = readBuilt();
  assert.ok(odd.floors >= 0 && Array.isArray(odd.words) && Array.isArray(odd.stars) && odd.masters.length === 8, `a broken save (${junk}) does not break the page`);
}

// the names under which the games save, as the games write them
for (const [game, words] of [['retro-blocks', ["store.set('city_floors'"]], ['word-block', ["store.set('word_block_library'"]], ['laser-path', ["store.set('laser_path_stars'"]], ['water-sort', ["store.set('level_stars'"]], ['neon-chess', ["store.set('neon_chess_beaten'"]]]) {
  const page = fs.readFileSync(path.join(root, 'games/active', game, 'index.html'), 'utf8');
  for (const word of words) assert.ok(page.includes(word), `${game} no longer saves with ${word}…)`);
}
const ids = fs.readFileSync(path.join(root, 'games/active/neon-chess/index.html'), 'utf8').match(/\{ id: '[a-z]+', name: '/g).slice(0, 8).map((s) => s.split("'")[1]);
assert.strictEqual(fs.readFileSync(path.join(root, 'portal/components/BuiltRow.js'), 'utf8').includes(`['${ids.join("', '")}']`), true, 'the masters stand in the order of the game');
console.log('What you have built: read as the games save it.');
