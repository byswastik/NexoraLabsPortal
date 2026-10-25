/**
 * Nexora Search Results View
 * Filters active games database using unified fuzzy search engine.
 * Solves: DEF-17-01, DEF-17-02, DEF-17-05, DEF-17-06
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { fuzzySearch } from '../utils/fuzzySearch.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { SITE_CONFIG } from '../../site.config.js';

export class SearchView {
  constructor(params = {}, router) {
    this.params = params || {};
    this.router = router;
    this.query = this.params.query ? this.params.query.trim().slice(0, 64) : '';
  }

  async render() {
    const results = this.query ? fuzzySearch(this.query, GAMES_DATABASE) : [];
    const matchedGames = this.query ? results.map(r => r.game) : GAMES_DATABASE;

    let cardsMarkup = '';
    if (matchedGames.length > 0) {
      cardsMarkup = matchedGames.map((game, i) => 
        renderGameCard(game, { highlight: this.query, staggerIndex: i })
      ).join('');
    } else {
      cardsMarkup = `
        <div style="grid-column: 1 / -1; padding: 60px 20px; text-align: center; border-radius: var(--radius-md);" class="glass-panel">
          <svg viewBox="0 0 24 24" width="48" height="48" fill="var(--text-dim)" style="margin-bottom: 16px; display: inline-block;">
            <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 14z"/>
          </svg>
          <h2 style="color: var(--accent-cyan); text-transform: uppercase; font-size: 1.25rem; font-weight: 700; margin-bottom: 8px;">No Games Found</h2>
          <p style="color: var(--text-medium); font-size: 0.9rem;">No games found matching "${escapeHtml(this.query)}". Try searching by genre, title, or tags!</p>
        </div>
      `;
    }

    const titleText = this.query ? `Search Results: "${escapeHtml(this.query)}"` : 'All Games';

    return `
      <div class="page-container">
        <!-- Title bar -->
        <div class="section-title">
          <span>${titleText}</span>
          <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-dim); text-transform: none;">
            ${matchedGames.length} games matching
          </span>
        </div>

        <div class="game-grid">
          ${cardsMarkup}
        </div>
      </div>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) {
      viewport.scrollTop = 0;
    }

    initGameCards(document.querySelector('.game-grid'));

    const searchTitle = this.query ? `Search: "${this.query}" | ${SITE_CONFIG.name}` : `Search Free Games Online | ${SITE_CONFIG.name}`;
    const searchDesc = this.query 
      ? `Search results for "${this.query}" on ${SITE_CONFIG.name}. Play free instant HTML5 browser games.`
      : `Search 50+ free instant HTML5 browser games on ${SITE_CONFIG.name}. Fast, responsive, and mobile-ready.`;
    updatePageSEO(searchTitle, searchDesc, null, null);

    // Prevent indexing internal search result pages per Google Search Essentials
    if (typeof document !== 'undefined') {
      let robotsMeta = document.querySelector('meta[name="robots"]');
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.name = 'robots';
        document.head.appendChild(robotsMeta);
      }
      this._previousRobots = robotsMeta.getAttribute('content');
      robotsMeta.setAttribute('content', 'noindex, follow');
    }
  }

  unmount() {
    if (typeof document !== 'undefined') {
      const robotsMeta = document.querySelector('meta[name="robots"]');
      if (robotsMeta) {
        if (this._previousRobots) {
          robotsMeta.setAttribute('content', this._previousRobots);
        } else {
          robotsMeta.removeAttribute('content');
        }
      }
    }
  }

  /**
   * Performs an in-place fast filter of matched games without full page re-creation
   * @param {string} newQuery - Updated search string
   */
  updateSearch(newQuery) {
    this.query = (newQuery || '').trim().slice(0, 64);
    this.params.query = this.query;
    const grid = document.querySelector('.game-grid');
    const titleSpan = document.querySelector('.section-title span:first-child');
    const matchesSpan = document.querySelector('.section-title span:last-child');

    const results = this.query ? fuzzySearch(this.query, GAMES_DATABASE) : [];
    const matchedGames = this.query ? results.map(r => r.game) : GAMES_DATABASE;

    if (titleSpan) {
      titleSpan.textContent = this.query ? `Search Results: "${this.query}"` : 'All Games';
    }
    if (typeof document !== 'undefined') {
      document.title = this.query ? `Search: "${this.query}" | ${SITE_CONFIG.name}` : `Search Free Games Online | ${SITE_CONFIG.name}`;
    }
    if (matchesSpan) {
      matchesSpan.textContent = `${matchedGames.length} games matching`;
    }

    if (grid) {
      if (matchedGames.length > 0) {
        grid.innerHTML = matchedGames.map((game, i) => 
          renderGameCard(game, { highlight: this.query, staggerIndex: i })
        ).join('');
      } else {
        grid.innerHTML = `
          <div style="grid-column: 1 / -1; padding: 60px 20px; text-align: center; border-radius: var(--radius-md); width: 100%;" class="glass-panel">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="var(--text-dim)" style="margin-bottom: 16px; display: inline-block;">
              <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 14z"/>
            </svg>
            <h2 style="color: var(--accent-cyan); text-transform: uppercase; font-size: 1.25rem; font-weight: 700; margin-bottom: 8px;">No Games Found</h2>
            <p style="color: var(--text-medium); font-size: 0.9rem;">No games found matching "${escapeHtml(this.query)}". Try searching by genre, title, or tags!</p>
          </div>
        `;
      }

      // Re-attach stagger + tilt animations for newly rendered cards
      initGameCards(grid);
    }
  }
}
