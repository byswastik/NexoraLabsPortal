/**
 * Star Road: one star collection across every built-in game.
 *
 * Each game names its goals (a track, a stage, a rampart, a level) and reports
 * the best stars earned on each through NexoraScreens.end({ goal, stars }).
 * The portal keeps the best per goal on this device, so a player sees one
 * total that grows as they clear stages anywhere on the site.
 *
 * Shape in storage: { v: 1, games: { [gameId]: { count: n, goals: { [goal]: 0..3 } } } }
 */

const STORAGE_KEY = 'nexora_star_road_v1';
const GOAL_RE = /^[a-z0-9-]{1,24}$/;
const GAME_RE = /^[a-z0-9-]{1,48}$/;
const MAX_GOALS_PER_GAME = 200;
const CHANGE_EVENT = 'nexora:stars-changed';

/** Star totals that open a new road title, lowest first. `id` keys the localized title (star_road.titles.*). */
export const STAR_MILESTONES = [
  { stars: 10, id: 'trail', title: 'Trail starter' },
  { stars: 30, id: 'runner', title: 'Road runner' },
  { stars: 60, id: 'chaser', title: 'Star chaser' },
  { stars: 100, id: 'collector', title: 'Star collector' },
  { stars: 160, id: 'constellation', title: 'Constellation' },
  { stars: 240, id: 'night', title: 'Night sky' }
];

function emptyRoad() {
  return { v: 1, games: {} };
}

function read() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) return emptyRoad();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.v !== 1 || typeof parsed.games !== 'object' || parsed.games === null) return emptyRoad();
    return parsed;
  } catch (_) {
    return emptyRoad();
  }
}

function write(road) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(road));
  } catch (_) { /* private mode or full storage: stars stay for this visit only */ }
}

function cleanStars(n) {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.max(0, Math.min(3, v)) : 0;
}

function cleanCount(n) {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) ? Math.max(1, Math.min(MAX_GOALS_PER_GAME, v)) : 1;
}

function sumGoals(goals) {
  let total = 0;
  for (const k of Object.keys(goals || {})) total += cleanStars(goals[k]);
  return total;
}

export const StarRoad = {
  STORAGE_KEY,
  CHANGE_EVENT,

  /**
   * Keep the best stars for one goal. Returns how many stars were added
   * (0 when the run did not beat the stored best, or the input was bad).
   */
  record(gameId, goal, stars, goalCount) {
    if (typeof gameId !== 'string' || !GAME_RE.test(gameId)) return 0;
    if (typeof goal !== 'string' || !GOAL_RE.test(goal)) return 0;
    const n = cleanStars(stars);
    const road = read();
    const entry = road.games[gameId] && typeof road.games[gameId] === 'object'
      ? road.games[gameId]
      : { count: 1, goals: {} };
    if (!entry.goals || typeof entry.goals !== 'object') entry.goals = {};
    const known = Object.prototype.hasOwnProperty.call(entry.goals, goal);
    if (!known && Object.keys(entry.goals).length >= MAX_GOALS_PER_GAME) return 0;
    const before = known ? cleanStars(entry.goals[goal]) : 0;
    entry.count = Math.max(cleanCount(goalCount), cleanCount(entry.count));
    if (n <= before && known) {
      road.games[gameId] = entry;
      write(road);
      return 0;
    }
    entry.goals[goal] = Math.max(before, n);
    road.games[gameId] = entry;
    write(road);
    const added = Math.max(0, n - before);
    if (added > 0 && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try { window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { gameId, goal, added } })); } catch (_) {}
    }
    return added;
  },

  /** Stars and the most possible for one game: { stars, max, goals } */
  forGame(gameId) {
    const entry = read().games[gameId];
    if (!entry || typeof entry !== 'object') return { stars: 0, max: 0, goals: 0 };
    const goals = entry.goals || {};
    const count = Math.max(cleanCount(entry.count), Object.keys(goals).length);
    return { stars: sumGoals(goals), max: count * 3, goals: Object.keys(goals).length };
  },

  /** Every game with at least one goal played, most stars first. */
  games() {
    const road = read();
    return Object.keys(road.games)
      .filter((id) => GAME_RE.test(id))
      .map((id) => ({ id, ...this.forGame(id) }))
      .sort((a, b) => b.stars - a.stars || a.id.localeCompare(b.id));
  },

  total() {
    const road = read();
    let total = 0;
    for (const id of Object.keys(road.games)) total += sumGoals(road.games[id] && road.games[id].goals);
    return total;
  },

  /** The title reached so far and the next one: { current, next } (either may be null). */
  milestone(total = this.total()) {
    let current = null;
    let next = null;
    for (const m of STAR_MILESTONES) {
      if (total >= m.stars) current = m;
      else { next = m; break; }
    }
    return { current, next };
  }
};
