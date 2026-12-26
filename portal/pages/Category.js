/**
 * Nexora Category Page View
 * Renders filtered grids based on primary categories.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { CATEGORY_IDS, categoryLabel, listingOf, listingSchema } from '../metadata/listing.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { renderLiveBand, renderNightBand } from '../components/nightBand.js';
import { smallRow } from '../creator/starters.js';
import { SHOWCASE_LIMIT, renderShowcase } from '../components/GameShowcase.js';

const MORE_GAMES_LIMIT = 6;

export class CategoryView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    this.categoryId = params.id;
    const savedStateCount = typeof window !== 'undefined' ? window.history.state?.visibleCount : 0;
    let sessionCount = 0;
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionCount = parseInt(sessionStorage.getItem(`nexora_visible_cat_${this.categoryId}`) || '0', 10) || 0;
      }
    } catch (_) {}
    const restored = Math.max(savedStateCount || 0, sessionCount || 0);
    this.visibleCount = restored >= 24 ? restored : 24;
  }

  /** True when the card's genre is this page's genre, so its genre pill would say nothing new. */
  _isOwnGenre(game) {
    return String(game?.category || '').toLowerCase() === String(this.categoryId || '').toLowerCase();
  }

  async render() {
    const listing = listingOf('category', this.categoryId);
    const catKey = listing.id;
    const localizedCat = listing.name;
    const filteredGames = listing.games;
    const visibleGames = filteredGames.slice(0, this.visibleCount);
    const inCategory = new Set(filteredGames.map(g => g.id));
    // A short category should not end the page after two cards: the rest of
    // the catalogue follows under its own heading, so there is always a next game.
    const moreGames = GAMES_DATABASE.filter(g => !inCategory.has(g.id)).slice(0, MORE_GAMES_LIMIT);

    const showcase = filteredGames.length > 0 && filteredGames.length <= SHOWCASE_LIMIT;

    let cardsMarkup = '';
    if (filteredGames.length > 0) {
      cardsMarkup = showcase ? visibleGames.map(renderShowcase).join('') : visibleGames.map((game, i) => renderGameCard(game, { staggerIndex: i, hideGenre: this._isOwnGenre(game) })).join('');
    } else {
      cardsMarkup = `
        <div class="glass-panel empty-state-panel">
          <h2 class="player-section-subhead">${escapeHtml(i18n.t('pages.category_empty_title', { cat: localizedCat }))}</h2>
          <p class="player-sheet-body">${escapeHtml(i18n.t('pages.category_empty_desc'))}</p>
          <a href="/" data-link class="btn-cyber">${escapeHtml(i18n.t('common.back_to_home'))}</a>
        </div>
      `;
    }

    const chips = CATEGORY_IDS.map(id => {
      const current = id === catKey;
      return `<a href="/category/${id}" data-link class="category-chip${current ? ' is-current' : ''}"${current ? ' aria-current="page"' : ''}>${escapeHtml(categoryLabel(id))}</a>`;
    }).join('');

    const showLoadMore = filteredGames.length > this.visibleCount;

    return `
      <div class="page-container category-page">
        <header class="category-head">
          <h1>${escapeHtml(listing.title)}</h1>
          <p>${escapeHtml(listing.about)}</p>
          <span class="category-count">${escapeHtml(i18n.t('pages.games_count', { count: filteredGames.length }))}</span>
        </header>

        <nav class="category-chips" aria-label="${escapeHtml(i18n.t('pages.category_browse'))}">${chips}</nav>

        ${catKey === '2-player' ? renderNightBand() + renderLiveBand() : ''}

        <div class="${showcase ? 'genre-shows' : 'game-grid'}" id="category-grid">
          ${cardsMarkup}
        </div>

        ${showLoadMore ? `
          <div class="load-more-wrapper">
            <button type="button" id="load-more-btn" class="btn-cyber-3d">${escapeHtml(i18n.t('home.load_more'))}</button>
          </div>
        ` : ''}

        ${smallRow(catKey)}

        ${moreGames.length ? `
          <section class="category-more" aria-labelledby="category-more-title">
            <h2 id="category-more-title" class="category-more-title">${escapeHtml(i18n.t('pages.category_more'))}</h2>
            <div class="game-grid" id="category-more-grid">
              ${moreGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('')}
            </div>
          </section>
        ` : ''}
      </div>
    `;
  }

  init() {
    // Scroll view to top
    const viewport = document.querySelector('.main-viewport');
    if (viewport) {
      viewport.scrollTop = 0;
    }

    // Initialize shared GameCard animations (stagger + 3D tilt)
    initGameCards(document.getElementById('category-grid'));
    const moreGrid = document.getElementById('category-more-grid');
    if (moreGrid) initGameCards(moreGrid);

    // Bind load-more button
    const loadMoreBtn = document.getElementById('load-more-btn');
    if (loadMoreBtn) {
      this._onLoadMore = () => this._loadMore();
      loadMoreBtn.addEventListener('click', this._onLoadMore);
    }

    const listing = listingOf('category', this.categoryId);
    updatePageSEO(listing.seoTitle, listing.seoDesc, listing.games[0]?.thumbnail || null, listingSchema(listing));
  }

  _loadMore() {
    const categoryGames = listingOf('category', this.categoryId).games;
    const prevCount = this.visibleCount;
    this.visibleCount = Math.min(this.visibleCount + 24, categoryGames.length);

    try {
      const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
      window.history.replaceState({ ...state, visibleCount: this.visibleCount }, '', window.location.href);
    } catch (_) {}
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(`nexora_visible_cat_${this.categoryId}`, String(this.visibleCount));
      }
    } catch (_) {}

    const newGames = categoryGames.slice(prevCount, this.visibleCount);
    const grid = document.getElementById('category-grid');
    if (grid && newGames.length) {
      const fragment = document.createRange().createContextualFragment(
        newGames.map((game, i) => renderGameCard(game, { staggerIndex: i, hideGenre: this._isOwnGenre(game) })).join('')
      );
      grid.appendChild(fragment);
      initGameCards(grid);
    }

    // Hide button if all games are now visible
    if (this.visibleCount >= categoryGames.length) {
      const btn = document.getElementById('load-more-btn');
      if (btn && btn.parentElement) btn.parentElement.classList.add('hidden');
    }
  }

  unmount() {
    const loadMoreBtn = document.getElementById('load-more-btn');
    if (loadMoreBtn && this._onLoadMore) {
      loadMoreBtn.removeEventListener('click', this._onLoadMore);
      this._onLoadMore = null;
    }
  }
}
