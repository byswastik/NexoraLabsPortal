/** Keys on French, German, Arabic and Russian keyboards reach the games, and the caps on screen match them. */
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
import { steadyKeys, takesTyping, capFor, withCaps } from '../portal/utils/keyLayout.js';
import { withSavedState, STAND_INS_SCRIPT } from '../portal/cartridge/browserStandIns.js';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

/** What a game hears when this key is pressed. */
function press(install, typed, code, key, more = {}) {
  const ears = {};
  install({ addEventListener: (type, fn) => { ears[type] = fn; } }, typed);
  const e = { type: 'keydown', code, key, keyCode: 0, target: { tagName: 'CANVAS' }, shiftKey: false, ...more };
  ears[e.type](e);
  return `${e.key} ${e.code}${more.keyCode ? ` ${e.keyCode}` : ''}`;
}

const lang = read('games/shared/nexora-lang.js');
const start = lang.indexOf('  function steadyKeys(');
const copy = lang.slice(start, lang.indexOf('\n  }\n', start) + 4);
const same = (s) => s.replace(/\s+/g, ' ').trim();
assert.equal(same(copy), same(read('portal/utils/keyLayout.js').match(/export (function steadyKeys[\s\S]*?\n\})\n/)[1]), 'games/shared/nexora-lang.js carries another steadyKeys');

const inFrame = vm.runInNewContext(`(${steadyKeys.toString()})`);
for (const f of [steadyKeys, vm.runInNewContext(`(${copy.trim()})`), inFrame]) {
  // French: the place counts for steering
  assert.equal(press(f, false, 'KeyW', 'z', { keyCode: 90 }), 'w KeyW 87');
  assert.equal(press(f, false, 'KeyA', 'q'), 'a KeyA');
  assert.equal(press(f, false, 'KeyQ', 'A', { shiftKey: true }), 'Q KeyQ');
  assert.equal(press(f, false, 'KeyZ', 'w'), 'z KeyZ');
  assert.equal(press(f, false, 'KeyS', 's'), 's KeyS');
  assert.equal(press(f, false, 'KeyW', 'z', { ctrlKey: true }), 'z KeyW', 'Ctrl+Z stays Ctrl+Z');
  assert.equal(press(f, true, 'KeyQ', 'a'), 'a KeyQ', 'a word game hears the letter on the cap');
  assert.equal(press(f, false, 'Digit1', '&'), '1 Digit1');
  assert.equal(press(f, false, 'Digit1', '1', { shiftKey: true }), '1 Digit1');
  assert.equal(press(f, false, 'Digit1', '!', { shiftKey: true }), '! Digit1');
  assert.equal(press(f, false, 'Semicolon', 'm'), 'm KeyM');
  // German: the letter on the cap
  assert.equal(press(f, false, 'KeyY', 'z', { keyCode: 90 }), 'z KeyZ 90');
  assert.equal(press(f, false, 'KeyZ', 'y'), 'y KeyY');
  // Other scripts
  assert.equal(press(f, false, 'KeyW', 'ص'), 'w KeyW');
  assert.equal(press(f, true, 'KeyB', 'لا'), 'b KeyB');
  assert.equal(press(f, false, 'KeyD', 'В', { shiftKey: true }), 'D KeyD');
  assert.equal(press(f, false, 'KeyZ', 'я', { ctrlKey: true }), 'z KeyZ');
  assert.equal(press(f, false, 'Digit2', '٢'), '2 Digit2');
  assert.equal(press(f, false, 'KeyW', 'w', { type: 'keypress', keyCode: 119 }), 'w KeyW 119');
  assert.equal(press(f, false, 'KeyW', 'ц', { type: 'keypress', keyCode: 1094 }), 'w KeyW 119');
  // Left alone
  assert.equal(press(f, false, 'KeyW', 'ص', { target: { tagName: 'INPUT' } }), 'ص KeyW');
  for (const [code, key] of [['KeyW', 'w'], ['ArrowUp', 'ArrowUp'], ['Space', ' '], ['Enter', 'Enter'], ['KeyA', 'Dead'], ['Slash', '/'], ['KeyE', 'é']]) assert.equal(press(f, false, code, key), `${key} ${code}`);
}

assert.equal(takesTyping("<script>addEventListener('keydown', e => { if (/^[a-z]$/i.test(e.key)) guess(e.key); });</script>"), true);
assert.equal(takesTyping("<script>onkeydown = e => { if (e.key.length === 1) type(e.key) }</script>"), true);
assert.equal(takesTyping("<script>const rows = [['q','w','e','r','t','y','u','i','o','p'],['a','s','d','f','g','h','j','k','l']]; if (e.key.length === 1) type(e.key)</script>"), true);
assert.equal(takesTyping("<script>if (e.key.length === 1) keys[e.key.toLowerCase()] = true; if (keys['w']) y--; if (keys['a']) x--; if (keys['s']) y++; if (keys['d']) x++;</script>"), false);
assert.equal(takesTyping("<script>const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; if (ABC.includes(e.key.toUpperCase())) guess(e.key)</script>"), true);
assert.equal(takesTyping("<script>if (e.key === 'w') y--;</script>"), false);
for (const f of ['tank-duel', 'treasure-map']) assert.equal(takesTyping(read(`tests/fixtures/games/${f}.html`)), false, f);

assert.ok(withSavedState(STAND_INS_SCRIPT, {}, '', null, 0, '', true).includes('(window, true);'));
assert.ok(withSavedState(STAND_INS_SCRIPT, {}).includes('(window, false);'));

assert.deepEqual(['W', 'A', 'S', 'D', 'Space'].map((k) => capFor(k, 'azerty')), ['Z', 'Q', 'S', 'D', 'Space']);
assert.equal(capFor('W', ''), 'W');
assert.equal(withCaps('Bouge avec A et D, saute avec W ou Z. À toi, WASD.', 'azerty'), 'Bouge avec Q et D, saute avec Z ou W. À toi, ZQSD.');

// The games' own hints in French, on a French keyboard
const api = {};
const win = { location: { search: '?lang=fr&kb=azerty', pathname: '/games/active/neon-chess/index.html' }, addEventListener() {} };
Object.assign(win, { window: win, document: { documentElement: { hasAttribute: () => false, setAttribute() {}, style: {} }, createElement: () => ({ setAttribute() {} }), head: { appendChild() {} }, addEventListener() {}, readyState: 'loading', currentScript: null } });
try { vm.runInNewContext(lang, win); } catch (err) { api.err = err; }
assert.ok(win.NexoraLang, String(api.err));
win.NexoraLang.add({ 'W A S D to aim, Space to pick up': 'W A S D pour viser, Espace pour prendre', 'Steer with the arrow keys or A and D': 'Dirige avec les flèches ou A et D', 'A new best': 'À toi' });
assert.equal(win.NexoraLang.t('W A S D to aim, Space to pick up'), 'Z Q S D pour viser, Espace pour prendre');
assert.equal(win.NexoraLang.t('Steer with the arrow keys or A and D'), 'Dirige avec les flèches ou Q et D');
// Cmd on a Mac swallows the keyup of every other key: letting go of Cmd must let go of them all
class Key { constructor(type, more) { Object.assign(this, { type, isTrusted: false, stopImmediatePropagation() { this.stopped = true; } }, more); } }
const sdk = read('games/shared/nexora-sdk.js');
const cut = (text, from, to) => { const i = text.indexOf(from); assert.ok(i > 0, from); return text.slice(i, text.indexOf(to, i)); };
for (const [where, code] of [
  ['the games', `const self = { eventListeners: [] }; (function () {${cut(sdk, '      const downNow = new Map();', "      window.addEventListener('keydown', onKeyDown")}}).call(self);`],
  ['made games', cut(STAND_INS_SCRIPT, 'var downNow = {};', '// A tablet with a keyboard')]
]) {
  const ears = [], ups = [];
  const doc = { dispatchEvent: (e) => ups.push(e.code), activeElement: null, body: null };
  vm.runInNewContext(code, { window: { addEventListener: (type, fn) => ears.push([type, fn]) }, document: doc, KeyboardEvent: Key });
  const press2 = (type, c, key, more = {}) => { const e = new Key(type, { code: c, key, isTrusted: true, ...more }); ears.filter(([on]) => on === type).forEach(([, fn]) => fn(e)); return e; };
  press2('keydown', 'KeyD', 'd');
  press2('keydown', 'KeyA', 'a');
  press2('keyup', 'KeyA', 'a');
  press2('keydown', 'MetaLeft', 'Meta', { metaKey: true });
  const save = press2('keydown', 'KeyS', 's', { metaKey: true });
  assert.deepEqual(ups, []);
  press2('keyup', 'MetaLeft', 'Meta');
  assert.deepEqual(ups, where === 'the games' ? ['KeyD'] : ['KeyD', 'KeyS'], where);
  assert.equal(Boolean(save.stopped), where === 'the games');
  press2('keyup', 'MetaLeft', 'Meta');
  assert.equal(ups.length, where === 'the games' ? 1 : 2, 'each key is let go once');
}
console.log('Keys reach the games from French, German, Arabic and Russian keyboards.');
