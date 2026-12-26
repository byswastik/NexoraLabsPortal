/**
 * Today's game: one game a day for everyone, so players meet on one board instead of sixteen.
 * It turns at midnight UTC, together with the daily boards and the quests.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { DAY, TODAY_ORDER, todaysGameId } from '../../shared/today-order.js';

export { TODAY_ORDER };

/** @param {number} [now] */
export function todaysGame(now = Date.now()) {
  const id = todaysGameId(now);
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
