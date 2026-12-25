/** Every line the games can show, with real names and numbers in it, comes out in each language. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { GAME_LANGS, readTables } from '../scripts/build-game-lang.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const engine = fs.readFileSync(path.join(root, 'games/shared/nexora-lang.js'), 'utf8');
const { rows } = readTables();
const wrong = [];
let tried = 0;
GAME_LANGS.forEach((lang, i) => {
  const win = { location: { search: `?lang=${lang}`, pathname: '/' }, addEventListener() {} };
  Object.assign(win, { window: win, document: { documentElement: { hasAttribute: () => false, setAttribute() {}, style: {} }, createElement: () => ({ setAttribute() {} }), head: { appendChild() {} }, addEventListener() {}, readyState: 'loading', currentScript: null } });
  try { vm.runInNewContext(engine, win); } catch (_) {} // the page around it is missing here
  vm.runInNewContext(fs.readFileSync(path.join(root, `games/shared/lang/${lang}.js`), 'utf8'), win);
  const filled = (s) => { const n = [41, 57, 68, 79]; let k = 0; return s.replace(/#/g, () => n[k++]).replace('{0}', 'Maya').replace('{1}', 'Arc').replace('{2}', 'Zed'); };
  rows.forEach(({ out, game }, en) => {
    // "3 & 8" is the same everywhere, and "# of 3 stars" may come out as "# of # stars" does
    if (!/[A-Za-z]{2}/.test(en) || en === '# of 3 stars') return;
    tried += 1;
    const got = win.NexoraLang.t(filled(en)).replace(/[\u200e\u200f]/g, '');
    if (got !== filled(out[i]).replace(/[\u200e\u200f]/g, '')) wrong.push(`${lang} ${game}: "${filled(en)}" shows as "${got}"`);
  });
});
assert.deepEqual(wrong.slice(0, 20), []);
console.log(`✔ Game words: ${tried} lines tried in ${GAME_LANGS.length} languages`);
