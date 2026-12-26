/**
 * What players build and show to everybody: roads for Touge Legends, traps for Draw & Smash, light puzzles for Prism Logic, rooms for Trick Dungeon, hidden words for Cipher Blocks. The fastest
 * lap in the world on each circuit of Sunset Micro-Drift is kept the same way, though nobody adds circuits.
 *
 * A plan is plain numbers, so there is nothing in it to read or to run:
 *   a road   one digit for each piece, "0146578 9" without the space
 *   a lap    the name of the circuit, "canyon2"
 *   a puzzle one row for each thing, "kind,x,y,turn,extra", with the pieces its maker solved it with among them
 *   a room   one row for each part, "part,column,row,width", on squares, 32 across and 20 down
 *   a trap   one row for each thing, "type,x,y,width,height,degrees" with ";" between them, in thousandths of the sheet
 *   a word   "WORD;board;CLUE,CLUE": the word in the game's cipher, a number that lays the board, one or two clues
 */

export const BUILD_KINDS = {
  'neon-drift-3d': { kind: 'road', less: true, low: 300, high: 90000 },   // the time in hundredths of a second
  'cyber-drifter-2099': { kind: 'lap', less: true, low: 300, high: 12000 },
  'glitch-dungeon': { kind: 'room', less: true, low: 50, high: 12000 },   // the time in hundredths of a second
  'laser-path': { kind: 'puzzle', less: true, low: 1, high: 15 },         // the pieces on the bench
  'word-block': { kind: 'word', less: true, low: 1, high: 21 },           // the tries; 21 says that nobody has found it
  'draw-to-smash': { kind: 'trap', less: false, low: 0, high: 99 }        // the ink left over, in percent
};
export const BUILD_ID_RE = /^[A-Za-z0-9_-]{8}$/;
export const TRAP_THINGS = ['egg', 'wood', 'glass', 'stone', 'hazard', 'rock', 'spring', 'balloon', 'fan', 'belt', 'cannon'];
const MAX_THINGS = 40;
// The circuits in the order they open, with a gold lap in hundredths of a second and the length of the road
const LAPS = { canyon: [790, 3888], alpine: [1000, 5516], harbor: [870, 4322], vineyard: [860, 4444], salt: [740, 3775], docks: [860, 4946] };
const circuitOf = (plan) => LAPS[String(plan).replace(/2$/, '')];
export const LAP_TRACKS = Object.keys(LAPS).flatMap((id) => [id, `${id}2`]);

/** The plan as it is kept, or '' when it is none. */
export function cleanPlan(game, raw) {
  const plan = String(raw || '');
  if (game === 'neon-drift-3d') {
    // At least four pieces, and more to it than a straight line
    return /^[0-9]{4,16}$/.test(plan) && /[1-7]/.test(plan) ? plan : '';
  }
  if (game === 'cyber-drifter-2099') return LAP_TRACKS.includes(plan) ? plan : '';
  if (game === 'laser-path') return cleanPuzzle(plan);
  if (game === 'glitch-dungeon') return cleanRoom(plan);
  if (game === 'word-block') return WORD_RE.test(plan) && new Set([hiddenWord(plan), ...wordClues(plan)]).size === 1 + wordClues(plan).length ? plan : '';
  if (game !== 'draw-to-smash' || plan.length > 1200) return '';
  const rows = plan.split(';');
  if (rows.length < 2 || rows.length > MAX_THINGS) return '';
  const out = [];
  let eggs = 0;
  for (const row of rows) {
    if (!/^\d{1,2}(,-?\d{1,4}){5}$/.test(row)) return '';
    const [type, x, y, w, h, turn] = row.split(',').map(Number);
    if (type >= TRAP_THINGS.length || x < 0 || x > 1000 || y < 0 || y > 1000 || w < 10 || w > 500 || h < 10 || h > 500 || Math.abs(turn) >= 360) return '';
    if (type === 0 || type === 7) eggs += 1;
    out.push([type, x, y, w, h, turn].join(','));
  }
  return eggs ? out.join(';') : '';
}

// A hidden word. Its cipher keeps it from a passing glance, no more; the server checks that all of it is everyday words
const WORD_RE = /^[A-Z]{4,8};\d{1,2};[A-Z]{3,8}(,[A-Z]{3,8})?$/;
export const NOT_FOUND = 21;
export const wordClues = (plan) => plan.split(';')[2].split(',');
export const hiddenWord = (plan) => [...plan.split(';')[0]].map((c, i) => String.fromCharCode(65 + (c.charCodeAt(0) - 65 - (i * 7 + 3) % 26 + 26) % 26)).join('');

// The parts of a room in Trick Dungeon: the width (0 when the maker chooses it), the highest and the lowest row, how many
const ROOM_PARTS = [
  [2, 3, 18, 1], [0, 3, 18, 14], [0, 3, 19, 8], [0, 3, 18, 8], [0, 3, 19, 8], [0, 3, 19, 6], [0, 3, 19, 6], [0, 2, 18, 14], [0, 1, 17, 10], [1, 1, 14, 8],
  [2, 2, 18, 8], [2, 2, 18, 6], [1, 2, 18, 6], [2, 2, 18, 5], [2, 3, 18, 4], [4, 8, 18, 4], [0, 19, 19, 6], [1, 0, 0, 1], [1, 0, 0, 1], [1, 0, 0, 1]
];
export const ROOM_LOOKS = 7;
export const roomRows = (plan) => plan.split(';').map((row) => row.split(',').map(Number));

function cleanRoom(plan) {
  if (plan.length > 900 || !/^\d{1,2}(,\d{1,2}){3}(;\d{1,2}(,\d{1,2}){3})*$/.test(plan)) return '';
  const rows = roomRows(plan), count = ROOM_PARTS.map(() => 0);
  for (const [part, column, row, width] of rows) {
    const rule = ROOM_PARTS[part];
    if (!rule || row < rule[1] || row > rule[2] || (rule[0] ? width !== rule[0] : width < 1 || width > 30) || ++count[part] > rule[3]) return '';
    if (part === 12 ? column !== 0 && column !== 31 : part === 19 ? column >= ROOM_LOOKS : part > 16 ? column : column < 1 || column + width > 31) return '';
  }
  return count[0] && rows.length > 1 ? rows.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]).map((row) => row.join(',')).join(';') : '';
}
// The hero starts at the left wall and runs 175 a second, on a belt 285
const quickestRoom = (plan) => { const door = roomRows(plan).find((t) => t[0] === 0); return Math.round((Math.max(0, door[1] * 20 - 49) / 290) * 100); };

// What stands on the bench of Prism Logic, how many of each there can be, and the last value of its `extra`
export const PUZZLE_THINGS = ['lamp', 'gem', 'wall', 'mirror', 'prism', 'filter', 'portal'];
const PUZZLE_MOST = [[3, 3], [6, 6], [10, 3], [6, 0], [2, 0], [6, 2], [2, 1]];
export const puzzleRows = (plan) => plan.split(';').map((row) => row.split(',').map(Number));
const puzzlePieces = (plan) => puzzleRows(plan).filter(([kind]) => kind > 2).length;

function cleanPuzzle(plan) {
  if (plan.length > 700 || !/^\d,\d{1,3},\d{1,3},\d{1,4},\d(;\d,\d{1,3},\d{1,3},\d{1,4},\d)*$/.test(plan)) return '';
  const rows = puzzleRows(plan), count = [0, 0, 0, 0, 0, 0, 0];
  for (const [kind, x, y, turn, extra] of rows) {
    if (kind > 6 || x < 28 || x > 972 || y < 28 || y > 572 || turn > 3599 || extra > PUZZLE_MOST[kind][1] || ++count[kind] > PUZZLE_MOST[kind][0]) return '';
  }
  // The game sorts them too, so the same puzzle is always written the same way
  return count[0] && count[1] && puzzlePieces(plan) ? rows.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3] || a[4] - b[4]).map((row) => row.join(',')).join(';') : '';
}

export function trapThings(plan) {
  return plan.split(';').map((row) => {
    const [type, x, y, w, h, turn] = row.split(',').map(Number);
    return { type: TRAP_THINGS[type], x, y, w, h, turn };
  });
}

/** A result that can be true, or null. Nobody drives a piece of road in less than 1.2 seconds, or a circuit in two thirds of a gold lap. */
export function cleanResult(game, plan, raw) {
  const rule = BUILD_KINDS[game];
  const n = Math.round(Number(raw));
  if (!rule || !Number.isFinite(n) || n > rule.high) return null;
  if (rule.kind === 'puzzle') return n >= 1 && n <= puzzlePieces(plan) + 1 ? n : null; // one mirror to spare
  const least = rule.kind === 'room' ? quickestRoom(plan) : rule.kind === 'road' ? plan.length * 120 : rule.kind === 'lap' ? Math.round(circuitOf(plan)[0] * 0.68) : rule.low;
  return n >= Math.max(rule.low, least) ? n : null;
}

export const beats = (game, a, b) => (b === null || b === undefined ? true : BUILD_KINDS[game].less ? a < b : a > b);

/** A ghost car as the game packs it for a link. */
export function cleanGhost(game, raw) {
  const kind = BUILD_KINDS[game]?.kind;
  const re = kind === 'room' ? /^1\.[a-z0-9]{1,6}\.[1-4]\.[A-Za-z0-9_-]{12,1650}$/ : kind === 'lap' ? /^1\.[a-z0-9]{1,6}\.[0-4]\.[1-4]\.[A-Za-z0-9_-]{60,1700}$/ : /^[dr]\.[A-Za-z0-9_-]{8,1800}$/;
  return typeof raw === 'string' && re.test(raw) ? raw : '';
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/**
 * Whether a lap was really driven, as far as its ghost tells: as long as the time says, no jumps in it, and
 * once around the whole circuit. The game packs three numbers for each step, fifteen steps a second.
 */
export function lapIsTrue(plan, result, ghost) {
  const [, time, , every, data] = ghost.split('.');
  if (Math.abs(parseInt(time, 36) / 10 - result) > 1) return false;
  let x = 0, y = 0, dx = 0, dy = 0, way = 0, steps = 0, longest = 0, n = 0, shift = 0, at = 0;
  const three = [0, 0, 0];
  let first = null;
  for (const c of data) {
    const v = LETTERS.indexOf(c);
    n |= (v & 31) << shift;
    shift += 5;
    if (v & 32) { if (shift > 20) return false; continue; }
    three[at++] = n & 1 ? -(n + 1) / 2 : n / 2;
    n = shift = 0;
    if (at < 3) continue;
    at = 0;
    dx += three[0]; dy += three[1]; x += dx; y += dy;
    if (first) { const step = Math.hypot(dx, dy); way += step; longest = Math.max(longest, step); } else first = [x, y];
    steps += 1;
  }
  const seconds = (steps * Number(every)) / 15;
  return steps > 20 && Math.abs(seconds - result / 100) < 0.5 && way > circuitOf(plan)[1] * 0.8 && way < circuitOf(plan)[1] * 1.25 && longest < 70 * Number(every) && Math.hypot(x - first[0], y - first[1]) < 160;
}

/**
 * Whether a room was really run through: as long as the time says, from the hero's place to the door, and
 * nowhere faster than the hero can go. Two numbers for each step, fifteen steps a second.
 */
export function roomIsTrue(plan, result, ghost) {
  const [, time, every, data] = ghost.split('.');
  if (parseInt(time, 36) !== result * 10) return false;
  let n = 0, shift = 0, odd = 0, x = 0, y = 0, dx = 0, dy = 0, steps = 0;
  for (const c of data) {
    const v = LETTERS.indexOf(c);
    n |= (v & 31) << shift;
    shift += 5;
    if (v & 32) { if (shift > 20) return false; continue; }
    const d = n & 1 ? -(n + 1) / 2 : n / 2;
    n = shift = 0;
    if (odd ^= 1) { dx += d; x += dx; continue; }
    dy += d; y += dy;
    // A false door throws the hero back to the start in one step
    if ((!steps || Math.abs(dx) > 34 * every || Math.abs(dy) > 72 * every) && Math.abs(x - 36) + Math.abs(y - 336) > 40 + (steps ? 34 * every : 0)) return false;
    steps += 1;
  }
  const [, column, row] = roomRows(plan).find((t) => t[0] === 0);
  const far = 40 + 34 * every;
  return Math.abs((steps * every) / 15 - result / 100) < 0.5 && Math.abs(x - column * 20 - 10) < far && Math.abs(y - row * 20) < far + 40;
}

/** What a road holds, for the line under its picture. */
export function roadFacts(plan) {
  const count = (re) => (plan.match(re) || []).length;
  return { pieces: plan.length, hairpins: count(/[34]/g), tunnels: count(/6/g), drops: count(/7/g) };
}

export function trapFacts(plan) {
  const things = trapThings(plan);
  return { pieces: things.length, eggs: things.filter((t) => t.type === 'egg' || t.type === 'balloon').length };
}

export function puzzleFacts(plan) {
  const count = (kind) => puzzleRows(plan).filter((t) => t[0] === kind).length;
  return { crystals: count(1), lamps: count(0), walls: count(2) };
}
