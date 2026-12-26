import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAMES_DATABASE, GAME_TAGS } from '../portal/metadata/games-db.js';
import { CATEGORY_IDS, listingOf } from '../portal/metadata/listing.js';
import { i18n } from '../portal/utils/i18n.js';
import { SEARCH_WORDS } from '../portal/metadata/search-words.js';
import { SMALL_GAMES, playPath } from '../portal/metadata/small-games.js';
import { STARTERS, inWords, wordsOf } from '../portal/creator/starters.js';
import { SEARCHED } from '../portal/utils/fuzzySearch.js';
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
  'falling blocks': 'retro-blocks', 'hidden word': 'word-block', mots: 'word-block', kelime: 'word-block', palabras: 'word-block',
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

console.log('\nThe small games are found by what they are:');
assert.deepEqual(SMALL_GAMES.map((g) => [g.id, g.title]).sort(), STARTERS.map((s) => [`starter-${s.id}`, s.title]).sort());
assert.deepEqual([playPath('starter-pairs'), playPath('neon-chess')], ['/mini/pairs', '/game/neon-chess']);
for (const [query, id] of Object.entries({
  memory: 'pairs', 'memory game': 'pairs', 'card game': 'solitaire', minesweeper: 'mole-patch', sudoku: 'sudoku', snake: 'garden-snake', checkers: 'checkers', damas: 'checkers', 2048: 'double-up', 'bubble shooter': 'bubble-reef', mahjong: 'tile-garden', '上海': 'tile-garden', 'air hockey': 'puck-duel', 'four in a row': 'four-in-line', '4 in a row': 'four-in-line', 'vier gewinnt': 'four-in-line',
  'brick breaker': 'brick-pop', 'endless runner': 'roof-runner', labyrinth: 'marble-tray', laberinto: 'marble-tray', 'paper airplane': 'paper-plane', bird: 'cave-bat',
  buscaminas: 'mole-patch', 'campo minado': 'mole-patch', '数独': 'sudoku', 'ソリティア': 'solitaire', 'साँप': 'garden-snake', yilan: 'garden-snake', 'ताश': 'solitaire',
  '神経衰弱': 'pairs', 'ブロック崩し': 'brick-pop', 'ذاكرة': 'pairs', 'casse briques': 'brick-pop', hafiza: 'pairs', 'कंचा': 'marble-tray', 'कार्ड वाला गेम': 'pairs',
  reversi: 'reversi', 'リバーシ': 'reversi', spider: 'spider', 'spider solitaire': 'spider', nonogram: 'nonogram', 'お絵かきロジック': 'nonogram', 'word search': 'word-search', 'sopa de letras': 'word-search', 'caça palavras': 'word-search', 'kelime bulma': 'word-search',
  'stack tower': 'tower-stack', turm: 'tower-stack', cloud: 'cloud-hop', frog: 'cloud-hop', asteroids: 'rock-storm', spaceship: 'rock-storm', pipes: 'flower-pipes', plumber: 'flower-pipes', 'पाइप': 'flower-pipes',
  golf: 'mini-golf', 'ミニゴルフ': 'mini-golf', pool: 'pool-table', billiard: 'pool-table', sinuca: 'pool-table', 'ビリヤード': 'pool-table', hangman: 'balloon-words', ahorcado: 'balloon-words', 'tic tac toe': 'tic-tac-toe', 'jogo da velha': 'tic-tac-toe', morpion: 'tic-tac-toe', xox: 'tic-tac-toe',
  'schiffe versenken': 'sea-battle', ships: 'sea-battle', freecell: 'freecell', maze: 'hedge-maze', 'cross road': 'road-hop',
  ludo: 'ludo', 'लूडो': 'ludo', dice: 'five-dice', dados: 'five-dice', watermelon: 'fruit-drop', 'スイカゲーム': 'fruit-drop', 'match 3': 'fruit-swap', candy: 'fruit-swap', '10x10': 'block-fit', ski: 'snow-slope', 'hill climb': 'hill-cart', traffic: 'traffic-run'
})) {
  const top = fuzzySearch(query, SEARCHED)[0]?.game.id;
  assert.equal(top, `starter-${id}`, `"${query}" must find ${id} (got ${top || 'nothing'})`);
}
for (const locale of ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi']) {
  const words = JSON.parse(fs.readFileSync(new URL(`../public/starters/words-${locale}.json`, import.meta.url), 'utf8'));
  for (const { id, title } of STARTERS) {
    const w = wordsOf(words, id);
    assert.ok(w.seo.includes(title) && w.heading.includes(title) && !/[{}]/.test(Object.values(w).join('')), `${locale} ${id}: a name is missing`);
    assert.ok(w.about.length > 60 && w.about.length < 300 && !w.about.includes('"'), `${locale} ${id}: ${w.about.length} letters`);
  }
}
// The games themselves speak the language too, and stay working code
{
  const codes = STARTERS.map(({ id }) => [id, fs.readFileSync(new URL(`../public/starters/${id}.txt`, import.meta.url), 'utf8')]);
  const english = Object.keys(JSON.parse(fs.readFileSync(new URL('../public/starters/words-es.json', import.meta.url), 'utf8')).texts);
  for (const piece of english) assert.ok(codes.some(([, code]) => code.includes(piece)), `no small game says ${piece}`);
  for (const locale of ['es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi']) {
    const { texts } = JSON.parse(fs.readFileSync(new URL(`../public/starters/words-${locale}.json`, import.meta.url), 'utf8'));
    assert.deepEqual(Object.keys(texts), english, `${locale}: other sentences`);
    for (const [id, code] of codes) {
      const said = inWords(code, texts, locale);
      assert.ok(said.includes(`<html lang="${locale}">`));
      for (const [, script] of said.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
        try { new vm.Script(script.replace(/^\s*import [^;]+;/gm, '')); } catch (err) { assert.fail(`${id} in ${locale}: ${err.message}`); }
      }
      // Every sentence with a capital and a space in it is one of the translated ones, a color or a name
      for (const [, line] of code.matchAll(/'([A-Z][a-z]+(?: [a-z]+)+[^'\n]*)'/g)) assert.ok(english.some((p) => p.includes(line)) || /^Four in Line|Segoe/.test(line), `${id} says "${line}" in English only`);
    }
  }
}
// They do not push the larger games aside
for (const [query, id] of Object.entries({ jump: 'glitch-dungeon', puzzle: null, car: null, chess: 'neon-chess', 'two players': null })) {
  const top = fuzzySearch(query, SEARCHED)[0].game;
  assert.ok(!top.small && (!id || top.id === id), `"${query}" leads with ${top.id}`);
}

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
