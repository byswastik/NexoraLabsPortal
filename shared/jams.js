/**
 * Weekly themes ("jams"): one theme a week, Monday 00:00 UTC to the next Monday.
 *
 * The schedule is pure date arithmetic, shared by the browser and the edge, so there is no
 * admin step and nothing to go stale: week N since the first Monday gets theme N mod the list.
 * A week's id is its Monday as YYYY-MM-DD. Entries are ordinary gallery games tagged with that id.
 */

export const JAM_EPOCH = Date.UTC(2026, 11, 21); // Monday 21 Dec 2026, the first week
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const JAM_ID_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Theme ids, in schedule order. Translated words live in the locale files under jams.themes.<id>. */
export const JAM_THEMES = [
  'one-button',
  'tiny-world',
  'against-the-clock',
  'no-words',
  'one-room',
  'gravity',
  'two-players',
  'everything-grows',
  'out-of-control',
  'in-the-dark'
];

/** English words for each theme: the server pages use them, and the browser falls back to them. */
export const JAM_THEME_WORDS_EN = Object.freeze({
  'one-button': { title: "One button", brief: "The whole game is played with a single button." },
  'tiny-world': { title: "Tiny world", brief: "Everything happens on one small map." },
  'against-the-clock': { title: "Against the clock", brief: "Every run is a race with a timer." },
  'no-words': { title: "No words", brief: "No text on screen. The game has to explain itself." },
  'one-room': { title: "One room", brief: "The whole game takes place in a single room." },
  'gravity': { title: "Gravity", brief: "Gravity is the main thing you play with." },
  'two-players': { title: "Two players", brief: "Made for two people on one screen or keyboard." },
  'everything-grows': { title: "Everything grows", brief: "Things get bigger the longer you play." },
  'out-of-control': { title: "Out of control", brief: "You are never fully in charge of what happens." },
  'in-the-dark': { title: "In the dark", brief: "You can only see a small part of the world." }
});

function pad(n) {
  return String(n).padStart(2, '0');
}

function idFromMs(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Index of the week containing `now` (0 for the first week; negative before it). */
export function weekIndexAt(now = Date.now()) {
  return Math.floor((Number(now) - JAM_EPOCH) / WEEK_MS);
}

/** The week with this index, or null before the first week. */
export function jamByIndex(index) {
  const i = Math.floor(Number(index));
  if (!Number.isFinite(i) || i < 0) return null;
  const startsAt = JAM_EPOCH + i * WEEK_MS;
  return {
    id: idFromMs(startsAt),
    index: i,
    theme: JAM_THEMES[i % JAM_THEMES.length],
    startsAt,
    endsAt: startsAt + WEEK_MS
  };
}

/** The week running at `now`, or null before the first week. */
export function currentJam(now = Date.now()) {
  return jamByIndex(weekIndexAt(now));
}

/**
 * The week with this id, or null when the id is malformed, is not a Monday on the schedule,
 * or has not started yet at `now` (future weeks are never shown or entered).
 */
export function jamById(id, now = Date.now()) {
  if (typeof id !== 'string' || !JAM_ID_RE.test(id)) return null;
  const [y, m, d] = id.split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d);
  if (!Number.isFinite(ms) || idFromMs(ms) !== id) return null;
  const offset = ms - JAM_EPOCH;
  if (offset < 0 || offset % WEEK_MS !== 0) return null;
  const jam = jamByIndex(offset / WEEK_MS);
  if (!jam || jam.startsAt > Number(now)) return null;
  return jam;
}

/** Past weeks somebody entered a game in, newest first: a list of empty weeks reads as a dead site. */
export async function pastJamsWithEntries(db, now = Date.now(), limit = 8) {
  const weeks = pastJams(now, limit);
  if (!weeks.length) return [];
  const res = await db
    .prepare(`SELECT DISTINCT jam FROM games WHERE jam IN (${weeks.map(() => '?').join(',')}) AND visibility = 'listed' AND status = 'active'`)
    .bind(...weeks.map((w) => w.id))
    .all();
  const entered = new Set((res?.results || []).map((r) => r.jam));
  return weeks.filter((w) => entered.has(w.id));
}

/** Past weeks, newest first, not counting the current one. */
export function pastJams(now = Date.now(), limit = 8) {
  const out = [];
  for (let i = weekIndexAt(now) - 1; i >= 0 && out.length < limit; i--) out.push(jamByIndex(i));
  return out;
}
