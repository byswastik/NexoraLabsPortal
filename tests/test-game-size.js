/**
 * The line on a card that says how much game is in there ("120 levels") is a promise.
 * Count it in the game itself, in every language, so a longer or shorter game changes the card too.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const game = (id) => readFileSync(new URL(`../games/active/${id}/index.html`, import.meta.url), 'utf8');

/** The source of one top-level list, from its opening bracket to the one that closes it. */
function list(id, name, open = '[') {
  const src = game(id);
  const at = src.indexOf(`const ${name} = ${open}`);
  assert.ok(at >= 0, `${id}: no list ${name}`);
  const start = src.indexOf(open, at);
  let depth = 0;
  let quote = '';
  let entries = 0;
  let filled = false;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 1; continue; }
    if (c === '\'' || c === '"' || c === '`') { quote = c; filled = true; continue; }
    if (c === '[' || c === '{' || c === '(') { depth++; if (depth > 1) filled = true; continue; }
    if (c === ']' || c === '}' || c === ')') { depth--; if (depth === 0) return entries + (filled ? 1 : 0); continue; }
    if (c === ',' && depth === 1) { entries++; filled = false; continue; }
    if (/\S/.test(c)) filled = true;
  }
  throw new Error(`${id}: ${name} never ends`);
}
const number = (id, re) => {
  const m = re.exec(game(id));
  assert.ok(m, `${id}: ${re} not found`);
  return Number(m[1]);
};
const chessPuzzles = () => {
  const src = game('neon-chess');
  return ['MATES_IN_ONE', 'MATES_IN_TWO'].reduce((n, name) => {
    const at = src.indexOf(`const ${name} =`);
    assert.ok(at >= 0, `neon-chess: ${name} not found`);
    const text = [...src.slice(at, src.indexOf(';', at)).matchAll(/'([^']*)'/g)].map((m) => m[1]).join('');
    return n + text.split('|').length;
  }, 0);
};

const counts = {
  'neon-chess': chessPuzzles(),
  'cyber-rogue': list('cyber-rogue', 'BOSS_ORDER'),
  'retro-blocks': list('retro-blocks', 'STAGES'),
  'word-block': number('word-block', /goalCount: (\d+)/),
  'water-sort': number('water-sort', /const LEVEL_COUNT = (\d+)/),
  'laser-path': list('laser-path', 'LEVELS'),
  'grid-overload': list('grid-overload', 'DEPTHS'),
  'glitch-dungeon': number('glitch-dungeon', /const TOTAL_ROOMS = (\d+)/),
  'neon-knight': list('neon-knight', 'RAMPARTS'),
  'neon-drift-3d': list('neon-drift-3d', 'RIVALS'),
  'cyber-drifter-2099': list('cyber-drifter-2099', 'CUP_ORDER') + list('cyber-drifter-2099', 'STORM', '{'),
  'stickman-rope': list('stickman-rope', 'LANDS'),
  'synthwave-tennis': list('synthwave-tennis', 'TOUR'),
  'quantum-pinball': 4,
  'pixel-gridiron': list('pixel-gridiron', 'SEASON'),
  'draw-to-smash': number('draw-to-smash', /const LEVEL_COUNT = (\d+)/)
};

const dir = new URL('../portal/utils/locales/', import.meta.url);
let checked = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
  const lines = (await import(new URL(file, dir).href)).default.game_size;
  assert.deepEqual(Object.keys(lines).sort(), Object.keys(counts).sort(), `${file}: a line for every game`);
  for (const [id, n] of Object.entries(counts)) {
    assert.equal(Number(/\d+/.exec(lines[id])?.[0]), n, `${file}: "${lines[id]}" but ${id} holds ${n}`);
    assert.ok(lines[id].length <= 14, `${file}: "${lines[id]}" is too long for a card on a phone`);
    checked++;
  }
}
console.log(`ok: ${checked} lines on game cards say what the games hold`);
