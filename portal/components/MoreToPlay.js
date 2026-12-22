/**
 * "More games to play": a row of our own games under a short list (a creator page, a thin
 * gallery), so a page with only a few games still leads somewhere to play.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { renderGameCard, initGameCards } from './GameCard.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';

/**
 * A different handful each day and on each page, games not opened in this browser first,
 * so every thin page does not end on the same six covers.
 */
export function pickGamesToPlay(limit = 6, exclude = []) {
  const skip = new Set(exclude);
  let played = new Set();
  try {
    played = new Set(Object.keys(localStorage).filter(k => k.startsWith('nexora_highscore_')).map(k => k.slice('nexora_highscore_'.length)));
  } catch (_) { /* no storage: nothing counts as played */ }
  const path = typeof window !== 'undefined' && window.location ? String(window.location.pathname) : '';
  let seed = Math.floor(Date.now() / 86400000);
  for (let i = 0; i < path.length; i++) seed = (Math.imul(seed, 31) + path.charCodeAt(i)) | 0;
  const weight = (id) => {
    let h = seed;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
    return ((h ^ (h >>> 13)) >>> 0) + (played.has(id) ? 0x100000000 : 0);
  };
  return GAMES_DATABASE.filter(g => !skip.has(g.id)).sort((a, b) => weight(a.id) - weight(b.id)).slice(0, limit);
}

/** Returns the section markup, or '' when there is nothing to show. */
export function renderMoreToPlay({ limit = 6, exclude = [] } = {}) {
  const picks = pickGamesToPlay(limit, exclude);
  if (!picks.length) return '';
  return `
    <section class="more-to-play" aria-labelledby="more-to-play-title">
      <h2 class="section-title" id="more-to-play-title"><span>${escapeHtml(i18n.t('creator.more_to_play'))}</span></h2>
      <div class="game-grid more-to-play-grid">${picks.map((g, i) => renderGameCard(g, { staggerIndex: i })).join('')}</div>
    </section>`;
}

/** Wires the cards inside a rendered section (hover, save star, entrance). */
export function initMoreToPlay(root = document) {
  const grid = root.querySelector('.more-to-play-grid');
  if (grid) initGameCards(grid);
}
