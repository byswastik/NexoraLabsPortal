/**
 * The player's name and face. Faces: four plain ones from the start, and the hero of every game,
 * which a bronze medal in that game unlocks. The choice lives in the player's profile as
 * `avatar` (a game id) or `avatarIdx` (a plain one).
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { medalTargets } from './medalTargets.js';
import { escapeAttribute } from './escapeHtml.js';

const PROFILE_KEY = 'nexora_user_profile';
const TOLD_KEY = 'nexora_heroes';

export const PLAIN_AVATARS = [
  // Gamepad, star, lightning bolt and a little ghost: plain shapes that read at 20px.
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M7 2v11h3v9l7-12h-4l4-8z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="M12 2a8 8 0 0 0-8 8v12l2.67-2 2.66 2L12 20l2.67 2 2.66-2L20 22V10a8 8 0 0 0-8-8zM9 12a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm6 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>`
];

/** Stands in the top bar until the player wears a hero. */
export const PERSON_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}

function bestScore(id) {
  try { return parseInt(localStorage.getItem(`nexora_highscore_${id}`) || '0', 10) || 0; } catch { return 0; }
}

/** Every game's hero, whether this player has earned it and the score that does it. */
export function heroes() {
  return GAMES_DATABASE.map(({ id, title }) => {
    const { bronze } = medalTargets(id);
    return { id, title, bronze, unlocked: bestScore(id) >= bronze };
  });
}

export const heroPicture = (id, size) => `<img src="/avatars/${escapeAttribute(id)}.webp" alt="" width="${size}" height="${size}" class="avatar-hero" decoding="async">`;

/** The face in use. A hero chosen before a reset, or one from a game that left, gives way to a plain one. */
export function currentAvatar(profile = read(PROFILE_KEY, {})) {
  const hero = profile?.avatar && heroes().find((h) => h.id === profile.avatar && h.unlocked);
  if (hero) return { hero: hero.id, plain: null, markup: heroPicture(hero.id, 40) };
  const plain = PLAIN_AVATARS[profile?.avatarIdx] ? profile.avatarIdx : 0;
  return { hero: null, plain, markup: PLAIN_AVATARS[plain] };
}

/** @param {{ hero?: string, plain?: number }} choice */
export function wearAvatar({ hero = null, plain = 0 }) {
  const profile = read(PROFILE_KEY, {}) || {};
  if (hero) profile.avatar = hero;
  else {
    delete profile.avatar;
    profile.avatarIdx = plain;
  }
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { /* full: it lasts for this visit only */ }
}

/** Keeps letters, digits, spaces, _ and - (15 at most) and returns the name now in use: the old one when nothing is left. */
export function renamePlayer(raw) {
  const profile = read(PROFILE_KEY, {}) || {};
  const name = String(raw || '').normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N}_\-\s]/gu, '')
    .replace(/\s+/g, ' ').trim().slice(0, 15).trim();
  if (!name) return profile.username || 'Player';
  profile.username = name;
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { /* full: it lasts for this visit only */ }
  return name;
}

/** Heroes earned since this was last asked, so each one is announced once. */
export function newHeroes() {
  const earned = heroes().filter((h) => h.unlocked);
  const told = new Set(read(TOLD_KEY, []));
  const fresh = earned.filter((h) => !told.has(h.id));
  if (fresh.length) {
    try { localStorage.setItem(TOLD_KEY, JSON.stringify(earned.map((h) => h.id))); } catch { /* told again next time */ }
  }
  return fresh;
}
