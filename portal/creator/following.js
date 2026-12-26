/**
 * Makers a player follows. The list lives in this browser only: no account, nobody is told, and no count
 * is shown anywhere. Their new games come first in the home page's row, and the gallery can show just theirs.
 */

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { getCreatorId } from './creatorIdentity.js';

const KEY = 'nexora_following_v1';
/** As many as the server takes in one question. */
export const MOST = 30;
const ID = /^[A-Za-z0-9_-]{12}$/;

/** [{ id, name, at }], the latest first. */
export function followed() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((m) => m && ID.test(m.id)).slice(0, MOST) : [];
  } catch (_) { return []; }
}

export const follows = (id) => followed().some((m) => m.id === id);

/** Follows or stops following. Returns true when the maker is followed now. */
export function toggleFollow(id, name = '') {
  if (!ID.test(String(id))) return false;
  const list = followed();
  const rest = list.filter((m) => m.id !== id);
  const now = rest.length === list.length;
  if (now) rest.unshift({ id, name: String(name).slice(0, 40), at: Date.now() });
  try {
    localStorage.setItem(KEY, JSON.stringify(rest.slice(0, MOST)));
  } catch (_) { return !now; }
  return now;
}

const label = (on) => i18n.t(`creator.${on ? 'following' : 'follow'}`);
const spoken = (on, name) => (name ? `${label(on)}: ${name}` : label(on));

/** The button, or nothing on a player's own page. Pressed through portal/main.js. */
export function followButton(id, name, kind = 'btn-cyber-outline') {
  if (!ID.test(String(id)) || id === getCreatorId()) return '';
  const on = follows(id);
  return `<button type="button" class="${kind}" data-follow="${escapeAttribute(id)}" data-name="${escapeAttribute(name)}" aria-pressed="${on}" aria-label="${escapeAttribute(spoken(on, name))}">${escapeHtml(label(on))}</button>`;
}

/** What the press did, for the short note on screen. */
export function pressFollow(btn) {
  const { follow: id, name } = btn.dataset;
  const on = toggleFollow(id, name);
  document.querySelectorAll(`[data-follow="${id}"]`).forEach((b) => {
    b.setAttribute('aria-pressed', String(on));
    b.textContent = label(on);
    b.setAttribute('aria-label', spoken(on, name));
  });
  return i18n.t(`creator.${on ? 'follow_done' : 'follow_undone'}`, { name });
}
