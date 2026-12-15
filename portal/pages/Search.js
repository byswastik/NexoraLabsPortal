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
import { announcer } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';
import { listGames } from '../creator/gamesApi.js';
import { renderCreatorGrid } from '../creator/creatorCards.js';

export class SearchView {
  constructor(params = {}, router) {
    this.params = params || {};
    this.router = router;
    this.query = this.params.query ? this.params.query.trim().slice(0, 64) : '';
  }

  _renderResultCards(results) {
    return results.map((res, i) => {
      const cardHtml = renderGameCard(res.game, { staggerIndex: i });
      if (this.query && res.highlightedTitle) {
        return cardHtml.replace(
          /(<div class="card-info-title"[^>]*>)[\s\S]*?(<\/div>)/,
          (_, open, close) => `${open}${res.highlightedTitle}${close}`
        );
      }
      return cardHtml;
    }).join('');
  }

  _renderEmptyState() {
    return `
      <div class="glass-panel empty-state-panel">
        <svg viewBox="0 0 24 24" width="44" height="44" fill="currentColor" aria-hidden="true">
          <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
        </svg>
        <h2 class="player-section-subhead">${escapeHtml(i18n.t('pages.search_empty_title'))}</h2>
        <p class="player-sheet-body">${escapeHtml(i18n.t('pages.search_empty_desc'))}</p>
        <a href="/" data-link class="btn-cyber">${escapeHtml(i18n.t('common.back_to_home'))}</a>
      </div>
    `;
  }

  async render() {
    const results = fuzzySearch(this.query, GAMES_DATABASE);
    const matchedGames = results.map(r => r.game);

    const cardsMarkup = matchedGames.length > 0
      ? this._renderResultCards(results)
      : this._renderEmptyState();

    const titleText = this.query
      ? escapeHtml(i18n.t('pages.search_results', { count: matchedGames.length, query: this.query }))
      : escapeHtml(i18n.t('common.all_games'));

    return `
      <div class="page-container">
        <h1 class="section-title">
          <span>${titleText}</span>
          <span class="section-meta-count">${escapeHtml(i18n.t('pages.games_count', { count: matchedGames.length }))}</span>
        </h1>

        <div class="game-grid">
          ${cardsMarkup}
        </div>

        <section class="search-creator-results hidden" id="search-creator-results" aria-live="polite">
          <h2 class="section-title"><span>Games people made with AI</span></h2>
          <div id="search-creator-grid"></div>
        </section>
      </div>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) {
      viewport.scrollTop = 0;
    }

    initGameCards(document.querySelector('.game-grid'));
    this._loadCreatorResults();

    const searchTitle = this.query ? `Search: "${this.query}" | ${SITE_CONFIG.name}` : `Search Free Games Online | ${SITE_CONFIG.name}`;
    const searchDesc = this.query 
      ? `Search results for "${this.query}" on ${SITE_CONFIG.name}. Play free instant HTML5 browser games.`
      : `Search free instant HTML5 browser games on ${SITE_CONFIG.name}. Fast, responsive, and mobile-ready.`;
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

  /** Asks the gallery for approved creator games whose name or maker matches the query. */
  async _loadCreatorResults() {
    const token = (this._creatorToken = (this._creatorToken || 0) + 1);
    const section = document.getElementById('search-creator-results');
    const grid = document.getElementById('search-creator-grid');
    if (!section || !grid) return;
    if (this.query.length < 2) {
      section.classList.add('hidden');
      return;
    }
    const res = await listGames({ sort: 'popular', q: this.query });
    if (token !== this._creatorToken) return;
    const games = res.ok && Array.isArray(res.games) ? res.games : [];
    if (games.length === 0) {
      section.classList.add('hidden');
      grid.innerHTML = '';
      return;
    }
    grid.innerHTML = renderCreatorGrid(games);
    section.classList.remove('hidden');
  }

  unmount() {
    this._creatorToken = (this._creatorToken || 0) + 1;
    clearTimeout(this._creatorSearchTimer);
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

    const results = fuzzySearch(this.query, GAMES_DATABASE);
    const matchedGames = results.map(r => r.game);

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
        grid.innerHTML = this._renderResultCards(results);
      } else {
        grid.innerHTML = this._renderEmptyState();
      }

      // Re-attach stagger + tilt animations for newly rendered cards
      initGameCards(grid);
    }
    clearTimeout(this._creatorSearchTimer);
    this._creatorSearchTimer = setTimeout(() => this._loadCreatorResults(), 250);

    announcer.announce(
      this.query
        ? `${matchedGames.length} game${matchedGames.length === 1 ? '' : 's'} found for "${this.query}".`
        : `Showing all ${matchedGames.length} games.`,
      'polite'
    );
  }
}
