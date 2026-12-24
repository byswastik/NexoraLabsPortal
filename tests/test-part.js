/** Run: node tests/test-part.js — a part of the site that a phone line drops is asked for once more. */
import assert from 'node:assert/strict';
import { part, PART_MISSING } from '../portal/utils/part.js';

let told = 0;
globalThis.window = new EventTarget();
window.addEventListener(PART_MISSING, () => { told += 1; });

let asked = 0;
const sheet = await part(async () => { asked += 1; if (asked === 1) throw new TypeError('Importing a module script failed.'); return 'sheet'; }, 1);
assert.deepEqual([sheet, asked, told], ['sheet', 2, 0], 'the second try brings it, and nobody is bothered');

asked = 0;
await assert.rejects(part(async () => { asked += 1; throw new TypeError('Load failed'); }, 1), /Load failed/);
assert.deepEqual([asked, told], [2, 1], 'after two the player hears of it');
console.log('✔ A dropped part of the site is asked for once more');
