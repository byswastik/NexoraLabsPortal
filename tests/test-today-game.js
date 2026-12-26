/** Today's game: the same for everyone, new at midnight UTC, honest about free places. */

import assert from 'node:assert/strict';

const store = new Map([['nexora_daily_best_quantum-pinball_2026-12-24', '4200']]);
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };

const { GAMES_DATABASE } = await import('../portal/metadata/games-db.js');
const { TODAY_ORDER, todaysGame, untilNextGame, myBestToday } = await import('../portal/utils/todayGame.js');
const { GAME_SCORE_CEILINGS } = await import('../functions/api/scores.js').catch(() => ({}));

const DAY = 86400000;
const byId = new Map(GAMES_DATABASE.map((g) => [g.id, g]));
assert.equal(new Set(TODAY_ORDER).size, TODAY_ORDER.length, 'no game twice');
for (const id of TODAY_ORDER) assert.ok(byId.has(id), `${id} is a game of ours`);
if (GAME_SCORE_CEILINGS) for (const id of TODAY_ORDER) assert.ok(GAME_SCORE_CEILINGS[id], `${id} has a board`);

const midnight = Date.UTC(2026, 11, 24);
assert.equal(todaysGame(midnight).id, todaysGame(midnight + DAY - 1).id, 'one game all day');
const round = TODAY_ORDER.map((_, i) => todaysGame(midnight + i * DAY).id);
assert.deepEqual([...round].sort(), [...TODAY_ORDER].sort(), 'every game gets its day');
assert.notEqual(todaysGame(midnight - 1).id, todaysGame(midnight).id, 'a new one at midnight UTC');
assert.equal(untilNextGame(midnight), DAY);
assert.equal(untilNextGame(midnight - 60000), 60000);
assert.equal(myBestToday('quantum-pinball', midnight + 5), 4200);
assert.equal(myBestToday('quantum-pinball', midnight + DAY), 0, 'yesterday does not count');

const { renderTodayGame, loadTodayBoard } = await import('../portal/components/TodayGame.js');
const html = renderTodayGame();
assert.ok(html.includes(`/game/${todaysGame().id}`) && !/undefined|today\.\w/.test(html), 'the card is whole');

const list = { innerHTML: '' };
const board = { hidden: true };
globalThis.document = {
  getElementById: () => ({
    dataset: { game: todaysGame().id },
    isConnected: true,
    querySelector: (q) => (q === '.today-places' ? list : { classList: { remove: () => { board.hidden = false; } } })
  })
};
globalThis.fetch = async () => ({ ok: true, json: async () => ({ mode: 'd1', entries: [{ playerName: '<b>Ada</b>', score: 12400 }] }) });
await loadTodayBoard();
assert.equal(board.hidden, false);
assert.equal((list.innerHTML.match(/is-free/g) || []).length, 2, 'one score and two free places');
assert.ok(list.innerHTML.includes('&lt;b&gt;Ada') && list.innerHTML.includes('12,400'));

board.hidden = true;
globalThis.fetch = async () => ({ ok: false, json: async () => ({}) });
await loadTodayBoard();
assert.equal(board.hidden, true, 'no board, no empty table');
console.log("✔ Today's game");

// Puzzles of the day: one solved a day makes a row, a day left out breaks it
{
  const { puzzleDays, noteToday } = await import('../portal/creator/starters.js');
  assert.deepEqual([puzzleDays(false, 100), puzzleDays(true, 100), puzzleDays(true, 100), puzzleDays(false, 101), puzzleDays(true, 101), puzzleDays(false, 103), puzzleDays(true, 103)], [0, 1, 1, 1, 2, 0, 1]);
  store.delete('nexora_puzzle_days');
  noteToday('solitaire', 300);
  assert.equal(puzzleDays(), 0, 'an unsolved deal is no solved puzzle');
  noteToday('pairs', 5000);
  assert.equal(puzzleDays(), 0, 'Pairs has no puzzle of the day');
  assert.equal(noteToday('sudoku', 900), true, 'the first solving of the day is told');
  assert.equal(noteToday('sudoku', 1200), false, 'a better score does not solve it again');
  assert.equal(puzzleDays(), 1);
  assert.match(renderTodayGame(), /1 of 6 solved/);
}
