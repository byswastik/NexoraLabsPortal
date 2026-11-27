import assert from 'node:assert/strict';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';
import { fuzzySearch, scoreField } from '../portal/utils/fuzzySearch.js';

// Verify production module exports
assert.equal(typeof fuzzySearch, 'function');
assert.equal(typeof scoreField, 'function');

console.log('Testing "car":');
const carResults = fuzzySearch('car', GAMES_DATABASE);
assert.ok(carResults.length >= 1, 'Synonym/category search for "car" must return racing matches');
console.log('  Count:', carResults.length);
console.log('  Top 5:', carResults.slice(0, 5).map(r => `${r.game.title} (${r.game.category}, score: ${r.score.toFixed(1)})`));

console.log('\nTesting "space shooter":');
const spaceResults = fuzzySearch('space shooter', GAMES_DATABASE);
assert.ok(spaceResults.length >= 1, 'Multi-word search for "space shooter" must return shooter matches');
console.log('  Count:', spaceResults.length);
console.log('  Top 3:', spaceResults.slice(0, 3).map(r => `${r.game.title} (score: ${r.score.toFixed(1)})`));

console.log('\nTesting 3-letter words false recall:');
['cat', 'run', 'box', 'red', 'zen'].forEach(word => {
  const res = fuzzySearch(word, GAMES_DATABASE);
  const recallPct = (res.length / GAMES_DATABASE.length) * 100;
  assert.ok(recallPct < 35, `Short query "${word}" false recall must stay bounded (${recallPct.toFixed(0)}%)`);
  console.log(`  Query "${word}": ${res.length} matches (${recallPct.toFixed(0)}%)`);
});

console.log('\nTesting typos:');
['cybr', 'tetrs', 'drfit'].forEach(typo => {
  const res = fuzzySearch(typo, GAMES_DATABASE);
  assert.ok(res.length >= 1, `Typo query "${typo}" must recover relevant matches`);
  console.log(`  Query "${typo}": ${res.length} matches. Top: ${res[0]?.game.title}`);
});

console.log('\n✔ Production fuzzySearch module verified cleanly!');
