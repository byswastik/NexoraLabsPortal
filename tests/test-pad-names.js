/** The buttons of a controller carry the names printed on it: letters, PlayStation shapes, Nintendo's swapped letters. */
import assert from 'node:assert';
import fs from 'node:fs';
import { padMake, padName, padWords } from '../portal/utils/padNames.js';

assert.equal(padMake('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), '');
assert.equal(padMake('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'), 'ps');
assert.equal(padMake('054c-09cc-Wireless Controller'), 'ps');
assert.equal(padMake('Wireless Controller'), 'ps');
assert.equal(padMake('Xbox Wireless Controller'), '');
assert.equal(padMake('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'), 'nin');
assert.equal(padMake(undefined), '');
assert.deepEqual(padWords('ps'), { a: '✕', b: '○', start: 'Options' });
assert.deepEqual(padWords('nin'), { a: 'B', b: 'A', start: '+' });
assert.equal(padName('Stick', 'ps'), 'Stick');

// The games carry the same table
const sdk = fs.readFileSync(new URL('../games/shared/nexora-sdk.js', import.meta.url), 'utf8');
// eslint-disable-next-line no-new-func
const inGames = new Function(`return ${/const PAD_LABELS = (\{[\s\S]*?\n  \});/.exec(sdk)[1]}`)();
for (const make of ['ps', 'nin']) for (const [b, name] of Object.entries(inGames[make])) assert.equal(padName(b, make), name, `${make} ${b}`);
assert.deepEqual(Object.keys(inGames.ps).sort(), Object.keys(inGames.nin).sort());
console.log('Controller buttons carry the names printed on them.');
