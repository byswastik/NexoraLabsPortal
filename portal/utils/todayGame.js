/**
 * Today's game: one game a day for everyone, so players meet on one board instead of sixteen.
 * It turns at midnight UTC, together with the daily boards and the quests.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';

const DAY = 86400000;

// Only games where every run starts from zero: a total over many days, or a run picked up
// from yesterday, would settle the board before it opens. The order alternates between kinds, so two days in a row never feel alike.
export const TODAY_ORDER = [
  'quantum-pinball', 'neon-drift-3d', 'word-block', 'neon-knight', 'synthwave-tennis', 'retro-blocks',
  'stickman-rope', 'pixel-gridiron', 'cyber-rogue', 'cyber-drifter-2099', 'grid-overload'
];

/** @param {number} [now] */
export function todaysGame(now = Date.now()) {
  const id = TODAY_ORDER[Math.floor(now / DAY) % TODAY_ORDER.length];
  return GAMES_DATABASE.find((g) => g.id === id) || GAMES_DATABASE[0];
}

/** Milliseconds until the next game takes over. */
export const untilNextGame = (now = Date.now()) => DAY - (now % DAY);

/** When the day turns, as the player's own clock shows it: "5:30 AM" in India, "1:00" in Berlin. */
export function turnTime(locale, now = Date.now()) {
  const at = new Date(now + untilNextGame(now));
  try {
    return new Intl.DateTimeFormat(locale || undefined, { hour: 'numeric', minute: '2-digit' }).format(at);
  } catch (_) {
    return `${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`;
  }
}

/** The best score made here today, 0 when there is none. */
export function myBestToday(gameId, now = Date.now()) {
  try {
    return Math.max(0, parseInt(localStorage.getItem(`nexora_daily_best_${gameId}_${new Date(now).toISOString().slice(0, 10)}`), 10) || 0);
  } catch (_) {
    return 0;
  }
}
