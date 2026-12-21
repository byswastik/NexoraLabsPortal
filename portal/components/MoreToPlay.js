/**
 * "More games to play": a row of our own games under a short list (a creator page, a thin
 * gallery), so a page with only a few games still leads somewhere to play.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { renderGameCard, initGameCards } from './GameCard.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';

/** Returns the section markup, or '' when there is nothing to show. */
export function renderMoreToPlay({ limit = 6, exclude = [] } = {}) {
  const skip = new Set(exclude);
  const picks = GAMES_DATABASE.filter(g => !skip.has(g.id)).slice(0, limit);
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
