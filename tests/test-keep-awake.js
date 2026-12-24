/** The screen stays on while somebody plays without touching it, and no longer. */
import assert from 'node:assert';
import { mock } from 'node:test';

mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e9 });
let held = 0, asked = 0, refuse = false, hear = null;
const wakeLock = {
  request: async () => {
    asked += 1;
    if (refuse) throw new Error('low battery');
    held += 1;
    let open = true;
    const drop = async () => { if (open) { open = false; held -= 1; hear?.(); } };
    return { release: drop, addEventListener: (_, fn) => { hear = fn; } };
  }
};
globalThis.document = { hidden: false };
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { wakeLock } });
const { stillPlaying, donePlaying } = await import('../portal/utils/keepAwake.js');

await stillPlaying(); await stillPlaying();
assert.deepEqual([held, asked], [1, 1], 'one hold is enough');
mock.timers.tick(100000); await stillPlaying();
mock.timers.tick(100000); assert.equal(held, 1, 'still playing after 200 seconds');
mock.timers.tick(60000); await null; assert.equal(held, 0, 'two and a half quiet minutes let go');
await stillPlaying(); assert.equal(held, 1, 'the next press holds it again');
donePlaying(); await null; assert.equal(held, 0, 'the end of a round lets go');
const late = stillPlaying(); donePlaying(); await late; await null;
assert.equal(held, 0, 'a round that ends while the browser is answering holds nothing');
document.hidden = true; const before = asked; await stillPlaying(); assert.equal(asked, before, 'a hidden tab asks for nothing');
document.hidden = false; refuse = true; await stillPlaying(); refuse = false; await stillPlaying(); assert.equal(held, 1, 'a no is asked again');
donePlaying();
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
await stillPlaying(); donePlaying();
console.log('keep awake: all good');
