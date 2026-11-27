/**
 * Nexora Category Page View
 * Renders filtered grids based on primary categories.
 */

import { GAMES_DATABASE, getCategoryDetails } from '../metadata/games-db.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { SITE_CONFIG } from '../../site.config.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { escapeHtml } from '../utils/escapeHtml.js';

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

  async render() {
    const details = getCategoryDetails(this.categoryId);
    const categoryGames = GAMES_DATABASE.filter(game => game.category.toLowerCase() === this.categoryId.toLowerCase());
    const filteredGames = categoryGames;
    const visibleGames = filteredGames.slice(0, this.visibleCount);

    // Dynamic Game Cards List
    let cardsMarkup = '';
    if (filteredGames.length > 0) {
      cardsMarkup = visibleGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('');
    } else {
      cardsMarkup = `
        <div class="glass-panel" style="grid-column: 1 / -1; padding: 44px 20px; text-align: center; color: var(--text-dim);">
          <p style="color: var(--text-medium); margin: 0;">No games found in this category yet.</p>
          <a href="/" data-link class="btn-cyber" style="display: inline-flex; margin-top: 16px;">Browse All Games</a>
        </div>
      `;
    }

    const showLoadMore = filteredGames.length > this.visibleCount;

    return `
      <div class="page-container">
        <!-- Section Hero Block -->
        <div class="glass-panel" style="padding: clamp(20px, 3vw, 28px); border-left: 3px solid var(--accent-cyan); margin-bottom: 24px;">
          <h1 style="font-family: var(--font-display); font-size: clamp(1.4rem, 2.5vw, 1.8rem); font-weight: 800; color: var(--text-high); margin: 0 0 8px;">
            ${escapeHtml(details.title)}
          </h1>
          <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.5; max-width: 700px; margin: 0;">
            ${escapeHtml(details.description)}
          </p>
        </div>

        <!-- Filtered Grid Feed -->
        <div class="section-title">
          <span>Games Available</span>
          <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-dim); text-transform: none; font-family: var(--font-body);">
            ${filteredGames.length} matches found
          </span>
        </div>

        <div class="game-grid">
          ${cardsMarkup}
        </div>

        ${showLoadMore ? `
          <div class="load-more-wrapper">
            <button id="load-more-btn" class="btn-cyber-3d" style="cursor: pointer;">Load More Games</button>
          </div>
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
    initGameCards(document.querySelector('.game-grid'));

    // Bind load-more button
    const loadMoreBtn = document.getElementById('load-more-btn');
    if (loadMoreBtn) {
      this._onLoadMore = () => this._loadMore();
      loadMoreBtn.addEventListener('click', this._onLoadMore);
    }

    const details = getCategoryDetails(this.categoryId);
    const categoryGames = GAMES_DATABASE.filter(game => game.category.toLowerCase() === this.categoryId.toLowerCase());
    const canonical = `${SITE_CONFIG.url}/category/${this.categoryId}`;
    updatePageSEO(
      `Free ${details.title} Games Online (Instant Play) | NexoraPlay`,
      `Explore the best collection of ${details.title} games on NexoraPlay. ${details.description} High performance, instant loading, and no downloads required.`,
      categoryGames[0]?.thumbnail || null,
      {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage",
            "@id": `${canonical}#category`,
            "name": `Free ${details.title} Games Online`,
            "description": `Explore the best collection of ${details.title} games on NexoraPlay.`,
            "url": canonical,
            "numberOfItems": categoryGames.length
          },
          {
            "@type": "ItemList",
            "@id": `${canonical}#itemlist`,
            "name": `${details.title} Games List`,
            "itemListElement": categoryGames.slice(0, 24).map((g, idx) => ({
              "@type": "ListItem",
              "position": idx + 1,
              "name": g.title,
              "url": `${SITE_CONFIG.url}/game/${g.id}`
            }))
          },
          {
            "@type": "BreadcrumbList",
            "@id": `${canonical}#breadcrumb`,
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": `${SITE_CONFIG.url}/` },
              { "@type": "ListItem", "position": 2, "name": `${details.title} Games`, "item": canonical }
            ]
          }
        ]
      }
    );
  }

  _loadMore() {
    const categoryGames = GAMES_DATABASE.filter(game => game.category.toLowerCase() === this.categoryId.toLowerCase());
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
    const grid = document.querySelector('.game-grid');
    if (grid && newGames.length) {
      const fragment = document.createRange().createContextualFragment(
        newGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('')
      );
      grid.appendChild(fragment);
      initGameCards(grid);
    }

    // Hide button if all games are now visible
    if (this.visibleCount >= categoryGames.length) {
      const btn = document.getElementById('load-more-btn');
      if (btn && btn.parentElement) btn.parentElement.style.display = 'none';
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
