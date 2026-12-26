/** An app left open over night: the day turns once, on waking up, and never in the middle of a game. */

import assert from 'node:assert/strict';
import { watchTheDay, NEW_DAY } from '../portal/utils/newDay.js';

const DAY = 86400000;
const MIN = 60000;
let clock = Date.UTC(2026, 11, 24, 20);
const doc = Object.assign(new EventTarget(), { visibilityState: 'visible', game: false, getElementById(id) { return this.game && id === 'nexora-game-frame' ? {} : null; } });
const timers = [];
const win = Object.assign(new EventTarget(), {
  document: doc, CustomEvent,
  setTimeout: (fn, ms) => timers.push({ fn, ms }), clearTimeout: (id) => { if (timers[id - 1]) timers[id - 1].fn = null; }
});
const heard = [];
win.addEventListener(NEW_DAY, (e) => heard.push(e.detail.turned));
const show = (state) => { doc.visibilityState = state; doc.dispatchEvent(new Event('visibilitychange')); };
const run = () => { const t = timers.filter((x) => x.fn).pop(); const { fn } = t; t.fn = null; fn(); };

const stop = watchTheDay(win, { now: () => clock });
assert.equal(timers.at(-1).ms, 4 * 60 * MIN + 1500, 'set for midnight UTC');

show('hidden'); clock += 2 * MIN; show('visible');
assert.deepEqual(heard, [], 'a short look elsewhere is nothing new');
show('hidden'); clock += 30 * MIN; show('visible');
assert.deepEqual(heard.splice(0), [false], 'after a while the hours and the board are old');

show('hidden'); clock += 10 * 60 * MIN; show('visible'); show('visible');
assert.deepEqual(heard.splice(0), [true], 'a new morning, told once');

clock += DAY; run();
assert.deepEqual(heard.splice(0), [true], 'midnight with the page on screen');

doc.game = true; clock += DAY; run();
show('hidden'); show('visible');
assert.deepEqual(heard, [], 'not during a game');
doc.game = false; win.dispatchEvent(new Event('nexora:route')); run();
assert.deepEqual(heard.splice(0), [true], 'but as soon as the game is left');

show('hidden'); clock += DAY; run();
assert.deepEqual(heard, [], 'a hidden page earns no day');
stop(); show('visible');
assert.deepEqual(heard, [], 'stopped');
console.log('new day: all good');
