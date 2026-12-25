import assert from 'node:assert/strict';
import { GAMES_DATABASE, GAME_TAGS } from '../portal/metadata/games-db.js';
import { CATEGORY_IDS, listingOf } from '../portal/metadata/listing.js';
import { i18n } from '../portal/utils/i18n.js';
import { SEARCH_WORDS } from '../portal/metadata/search-words.js';
import { fuzzySearch, scoreField } from '../portal/utils/fuzzySearch.js';

// Verify production module exports
assert.equal(typeof fuzzySearch, 'function');
assert.equal(typeof scoreField, 'function');

console.log('Testing "car":');
const carResults = fuzzySearch('car', GAMES_DATABASE);
assert.ok(carResults.length >= 1, 'Synonym/category search for "car" must return racing matches');
console.log('  Count:', carResults.length);
console.log('  Top 5:', carResults.slice(0, 5).map(r => `${r.game.title} (${r.game.category}, score: ${r.score.toFixed(1)})`));

console.log('\nTesting "chess masters":');
const chessResults = fuzzySearch('chess masters', GAMES_DATABASE);
assert.ok(chessResults.length >= 1, 'Multi-word search for "chess masters" must return chess matches');
console.log('  Count:', chessResults.length);
console.log('  Top 3:', chessResults.slice(0, 3).map(r => `${r.game.title} (score: ${r.score.toFixed(1)})`));

console.log('\nTesting 3-letter words false recall:');
['cat', 'run', 'box', 'red', 'zen'].forEach(word => {
  const res = fuzzySearch(word, GAMES_DATABASE);
  const recallPct = (res.length / GAMES_DATABASE.length) * 100;
  assert.ok(recallPct < 35, `Short query "${word}" false recall must stay bounded (${recallPct.toFixed(0)}%)`);
  console.log(`  Query "${word}": ${res.length} matches (${recallPct.toFixed(0)}%)`);
});

console.log('\nTesting typos:');
['ches', 'puzle', 'drfit'].forEach(typo => {
  const res = fuzzySearch(typo, GAMES_DATABASE);
  assert.ok(res.length >= 1, `Typo query "${typo}" must recover relevant matches`);
  console.log(`  Query "${typo}": ${res.length} matches. Top: ${res[0]?.game.title}`);
});

console.log('\nTesting what people call a game, in nine languages:');
for (const [query, id] of Object.entries({
  'car games': 'neon-drift-3d', 'juegos de coches': 'neon-drift-3d', 'jeux de voiture': 'neon-drift-3d', 'araba oyunu': 'neon-drift-3d',
  'لعبة سيارات': 'neon-drift-3d', '車のゲーム': 'neon-drift-3d', 'autorennen': 'neon-drift-3d', 'corridas': 'neon-drift-3d',
  schach: 'neon-chess', echecs: 'neon-chess', 'ÉCHECS': 'neon-chess', satranc: 'neon-chess', 'チェス': 'neon-chess', 'شطرنج': 'neon-chess',
  'falling blocks': 'retro-blocks', 'word search': 'word-block', mots: 'word-block', kelime: 'word-block', palabras: 'word-block',
  flipper: 'quantum-pinball', castle: 'neon-knight', submarne: 'grid-overload', platformer: 'glitch-dungeon', mirror: 'laser-path',
  drawing: 'draw-to-smash', 'american football': 'pixel-gridiron', 'turn based': 'cyber-rogue', 'テニス': 'synthwave-tennis', cuerda: 'stickman-rope', agua: 'water-sort',
  'गाड़ी वाला गेम': 'neon-drift-3d', 'gaadi wala game': 'neon-drift-3d', 'शतरंज': 'neon-chess', shatranj: 'neon-chess', 'मछली': 'grid-overload', 'रस्सी': 'stickman-rope', 'टेनिस': 'synthwave-tennis'
})) {
  const top = fuzzySearch(query, GAMES_DATABASE).slice(0, 2).map(r => r.game.id);
  assert.ok(top.includes(id), `"${query}" must find ${id} (got ${top.join(', ') || 'nothing'})`);
}
['zombie', 'cards', 'cooking', 'golf', 'snake', 'io games'].forEach(query => {
  assert.equal(fuzzySearch(query, GAMES_DATABASE).length, 0, `"${query}": we have no such game, so none may be shown as one`);
});
['games', 'free games', 'juegos gratis', 'ゲーム', 'no wifi', 'मुफ़्त गेम', 'बिना इंटरनेट'].forEach(query => {
  assert.equal(fuzzySearch(query, GAMES_DATABASE).length, GAMES_DATABASE.length, `"${query}" means any of our games`);
});
for (const id of Object.keys(SEARCH_WORDS)) assert.ok(GAMES_DATABASE.some(g => g.id === id), `search words for a game that is gone: ${id}`);
assert.equal(Object.keys(SEARCH_WORDS).length, GAMES_DATABASE.length, 'every game has search words');

console.log('\nEvery tag and category page has games and its own words:');
for (const locale of ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi']) {
  await i18n.setLocale(locale);
  for (const [kind, id] of [...CATEGORY_IDS.map(c => ['category', c]), ...GAME_TAGS.map(t => ['tag', t])]) {
    const page = listingOf(kind, id);
    assert.ok(page.games.length > 0, `/${kind}/${id} has no games`);
    assert.ok(page.about.length > 8, `/${kind}/${id} says nothing about itself in ${locale}`);
    assert.ok(kind === 'category' || i18n.t(`tag_names.${id}`) !== `tag_names.${id}`, `the tag ${id} has no name in ${locale}`);
  }
}
await i18n.setLocale('en');

console.log('\n✔ Production fuzzySearch module verified cleanly!');
