/**
 * A short list of our own games, told in full: used by the genre and tag pages.
 */

import { renderGameCard } from './GameCard.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { StarRoad } from '../utils/starRoad.js';

// Up to this many games a list shows each one large, with what it is about; above it, a plain grid
export const SHOWCASE_LIMIT = 8;

/** One game told in full: its moving picture, a line on what you do, how much there is, and Play. */
export function renderShowcase(game, index) {
  const lines = i18n.t('home_page.lines'), sizes = i18n.t('game_size');
  const line = lines?.[game.id] || game.description || '';
  const road = StarRoad.forGame(game.id);
  const facts = [
    sizes?.[game.id],
    game.tags?.includes('2-player') ? i18n.t('home_page.two_players') : '',
    road.stars > 0 ? `★ ${road.stars}/${road.max}` : ''
  ].filter(Boolean);
  return `
    <article class="genre-show">
      ${renderGameCard(game, { staggerIndex: index, hideGenre: true })}
      <div class="genre-show-text">
        <h2 class="genre-show-title"><a href="/game/${escapeHtml(game.id)}" data-link>${escapeHtml(game.title)}</a></h2>
        <p class="genre-show-line">${escapeHtml(line)}</p>
        ${facts.length ? `<ul class="genre-show-facts">${facts.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>` : ''}
        <a href="/game/${escapeHtml(game.id)}" data-link class="genre-show-play" aria-label="${escapeHtml(`${i18n.t('home_page.play_now')}: ${game.title}`)}">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
          <span>${escapeHtml(i18n.t('home_page.play_now'))}</span>
        </a>
      </div>
    </article>
  `;
}
