/**
 * Game night: two people, three, five or seven rounds across our own games, one winner.
 *
 * Every other round is played at the same time on one screen; in the rounds between, both play the
 * same game after each other with the same seed, and the higher score takes the round. The first to
 * win more than half of the rounds wins the night. All of it stays in this browser.
 */
const KEY = 'nexora_game_night';
const TALLY = 'nexora_game_nights_won';

/** Both at once: the game itself says who won. */
export const TOGETHER = ['cyber-drifter-2099', 'retro-blocks', 'stickman-rope', 'synthwave-tennis'];
/** One after the other: the portal compares two scores. */
export const IN_TURNS = ['quantum-pinball', 'neon-drift-3d', 'neon-knight', 'grid-overload'];
export const LENGTHS = [3, 5, 7];
export const NAME_MAX = 14;

const shuffled = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};
const seed = () => `night-${Math.random().toString(36).slice(2, 10)}`;
const round = (game) => ({ game, seed: seed(), scores: [null, null], won: null });

/** A line-up: both at once, in turns, both at once … No game comes twice. */
export function deal(length) {
  const both = shuffled(TOGETHER), turns = shuffled(IN_TURNS);
  return Array.from({ length }, (_, i) => round((i % 2 ? turns : both).pop()));
}

export const isTurns = (r) => IN_TURNS.includes(r?.game);
/** Who plays first in a round taken in turns: it changes from round to round. */
export const starter = (at) => (at >> 1) % 2;

export function cleanName(raw, fallback) {
  // eslint-disable-next-line no-control-regex
  const name = String(raw ?? '').replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  return Array.from(name).slice(0, NAME_MAX).join('').trim() || fallback;
}

export function newNight({ names, faces, length, rounds }) {
  return { v: 1, names: [...names], faces: [...faces], length, rounds: rounds || deal(length), at: 0, done: false, counted: false };
}

const need = (night) => (night.length + 1) / 2;
export const points = (night) => [0, 1].map((p) => night.rounds.filter((r) => r.won === p).length);
export const current = (night) => (night && !night.done ? night.rounds[night.at] || null : null);
export const winner = (night) => { const [a, b] = points(night); return night?.done ? (a > b ? 0 : 1) : -1; };

/** `won` is 0, 1 or -1 for a draw. A night that ends level gets one more round. */
export function finishRound(night, won) {
  const r = current(night);
  if (!r) return night;
  r.won = won === 0 || won === 1 ? won : 2;
  const [a, b] = points(night), last = night.at >= night.rounds.length - 1;
  if (a >= need(night) || b >= need(night) || (last && a !== b)) { night.done = true; return night; }
  if (last) {
    const used = night.rounds.slice(-3).map((x) => x.game);
    night.rounds.push(round(shuffled(TOGETHER.filter((g) => !used.includes(g)))[0] || TOGETHER[0]));
  }
  night.at++;
  return night;
}

/** Whose go it is in a round taken in turns, or -1 when both have played. */
export function turnOf(night) {
  const r = current(night);
  if (!r || !isTurns(r)) return -1;
  const first = starter(night.at);
  return r.scores[first] === null ? first : r.scores[1 - first] === null ? 1 - first : -1;
}

/** Writes down a score. After the second one the round is over. */
export function takeTurn(night, score) {
  const who = turnOf(night), r = current(night);
  if (who < 0) return night;
  r.scores[who] = Math.max(0, Math.floor(Number(score) || 0));
  if (turnOf(night) < 0) finishRound(night, r.scores[0] === r.scores[1] ? -1 : r.scores[0] > r.scores[1] ? 0 : 1);
  return night;
}

/** Puts another game of the same kind in place of the round that is up next. */
export function swapGame(night) {
  const r = current(night);
  if (!r) return night;
  const pool = isTurns(r) ? IN_TURNS : TOGETHER, taken = night.rounds.map((x) => x.game);
  const free = pool.filter((g) => !taken.includes(g));
  const ahead = night.rounds.findIndex((x, i) => i > night.at && pool.includes(x.game));
  if (free.length) night.rounds[night.at] = round(shuffled(free)[0]);
  else if (ahead > 0) { const other = night.rounds[ahead].game; night.rounds[ahead] = round(r.game); night.rounds[night.at] = round(other); }
  else night.rounds[night.at] = round(shuffled(pool.filter((g) => g !== r.game))[0]);
  return night;
}

function sound(night) {
  const known = (g) => TOGETHER.includes(g) || IN_TURNS.includes(g);
  return Boolean(night && night.v === 1 && Array.isArray(night.names) && night.names.length === 2 && Array.isArray(night.faces) && night.faces.length === 2 &&
    LENGTHS.includes(night.length) && Array.isArray(night.rounds) && night.rounds.length >= night.length && night.rounds.length < 40 &&
    night.rounds.every((r) => r && known(r.game) && Array.isArray(r.scores) && r.scores.length === 2) && Number.isInteger(night.at) && night.at >= 0 && night.at < night.rounds.length);
}

export function loadNight() {
  try {
    const night = JSON.parse(localStorage.getItem(KEY));
    if (!sound(night)) return null;
    night.names = night.names.map((n, i) => cleanName(n, String(i + 1)));
    return night;
  } catch (_) { return null; }
}
export function saveNight(night) { try { localStorage.setItem(KEY, JSON.stringify(night)); } catch (_) {} return night; }
export function clearNight() { try { localStorage.removeItem(KEY); } catch (_) {} }

const pair = (names) => names.map((n) => n.toLocaleLowerCase()).sort().join('\n');
function tallies() {
  try { const t = JSON.parse(localStorage.getItem(TALLY)); return t && typeof t === 'object' && !Array.isArray(t) ? t : {}; } catch (_) { return {}; }
}
/** How many nights each of the two has won against the other, in the order of `names`. */
export function nightsWon(names) {
  const won = tallies()[pair(names)] || {};
  return names.map((n) => Math.max(0, Math.floor(Number(won[n.toLocaleLowerCase()]) || 0)));
}
/** Counts a finished night once. */
export function countNight(night) {
  if (!night.done || night.counted) return;
  night.counted = true;
  saveNight(night);
  const all = tallies(), key = pair(night.names), who = night.names[winner(night)].toLocaleLowerCase();
  const kept = Object.entries(all).filter(([k]) => k !== key).slice(-19);
  try { localStorage.setItem(TALLY, JSON.stringify({ ...Object.fromEntries(kept), [key]: { ...all[key], [who]: (Number(all[key]?.[who]) || 0) + 1 } })); } catch (_) {}
}

/** Where a round is played. */
export const roundLink = (r) => `/game/${r.game}?${isTurns(r) ? '' : 'two=1&'}night=1`;
