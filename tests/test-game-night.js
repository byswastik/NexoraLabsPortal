/** Game night: line-ups never repeat a game, every night ends with one winner, and the page draws it. */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const kept = new Map();
globalThis.localStorage = { getItem: (key) => (kept.has(key) ? kept.get(key) : null), setItem: (key, v) => kept.set(key, String(v)), removeItem: (key) => kept.delete(key) };
const gn = await import('../portal/components/gameNight.js');
const { NightView } = await import('../portal/pages/Night.js');
const { GAMES_DATABASE } = await import('../portal/metadata/games-db.js');

const night = (length = 5) => gn.newNight({ names: ['Ann', 'Ben'], faces: ['neon-knight', 'word-block'], length });
for (let k = 0; k < 3000; k++) {
  const n = night(gn.LENGTHS[k % 3]);
  assert.strictEqual(new Set(n.rounds.map((r) => r.game)).size, n.length, 'no game comes twice in a line-up');
  let guard = 0;
  while (!n.done) {
    assert.ok(++guard < 80, 'a night ends');
    if (Math.random() < 0.2) { const was = gn.current(n).game; gn.swapGame(n); assert.notStrictEqual(gn.current(n).game, was, 'a swap brings another game'); }
    const draw = Math.random() < 0.2;
    if (gn.isTurns(gn.current(n))) {
      const first = gn.turnOf(n), r = gn.current(n);
      gn.takeTurn(n, 100);
      assert.strictEqual(gn.turnOf(n), 1 - first, 'then it is the other one\'s turn');
      gn.takeTurn(n, draw ? 100 : 101);
      assert.strictEqual(r.won, draw ? 2 : 1 - first, 'the higher score takes the round');
    } else gn.finishRound(n, draw ? -1 : Math.round(Math.random()));
  }
  const [a, b] = gn.points(n);
  assert.ok(a !== b && gn.winner(n) === (a > b ? 0 : 1), 'and has one winner');
}

// Kept, shown and counted
const n = night(3);
gn.saveNight(n);
assert.match(await new NightView().render(), /night-round is-now/, 'a night left half way goes on');
gn.finishRound(n, 1); gn.takeTurn(n, 5); gn.takeTurn(n, 9);
assert.ok(n.done && gn.winner(n) === 1, 'two of three rounds win the night');
gn.saveNight(n);
assert.match(await new NightView().render(), /night-head--won/);
await new NightView().render();
assert.deepStrictEqual(gn.nightsWon(['ben', 'Ann']), [1, 0], 'a finished night counts once, whoever sits on which side');
for (const junk of ['null', '{', '{"v":1}', '{"v":1,"names":["a","b"],"faces":["x","y"],"length":3,"rounds":[1,2,3],"at":0}', '[]']) {
  kept.set('nexora_game_night', junk);
  assert.strictEqual(gn.loadNight(), null, `a broken save (${junk}) is no night`);
  assert.match(await new NightView().render(), /id="night-form"/);
}
assert.strictEqual(gn.cleanName('  Zo\u00eb \u{1F469}\u200d\u{1F680}\u202e  x '), 'Zo\u00eb \u{1F469}\u200d\u{1F680} x');
kept.delete('nexora_game_night');
const nasty = night(3); nasty.names = ['<img src=x>', 'B"'];
gn.saveNight(nasty);
assert.ok(!(await new NightView().render()).includes('<img src=x>'), 'a name is never markup');

// Every game a night can hold is in the catalogue, tells the page how it ended, and has its picture
for (const id of [...gn.TOGETHER, ...gn.IN_TURNS]) {
  assert.ok(GAMES_DATABASE.some((g) => g.id === id), `${id} is one of ours`);
  const html = fs.readFileSync(path.join(root, 'games/active', id, 'index.html'), 'utf8');
  if (gn.TOGETHER.includes(id)) {
    assert.match(html, /gameOver\??\.?\(\{[^}]*winner:/, `${id} says who won`);
    assert.match(html, /data-two/, `${id} can start with both in it`);
    assert.ok(fs.existsSync(path.join(root, 'public/duo', `${id}.webp`)));
  } else assert.match(html, /gameOver\??\.?\(\{ score/, `${id} says what the score was`);
}
console.log('[PASS] game night');
