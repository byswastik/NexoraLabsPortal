/**
 * Nexora Category Page View
 * Renders filtered grids based on primary categories.
 */

import { GAMES_DATABASE, getCategoryDetails } from '../metadata/games-db.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';

export class CategoryView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    this.categoryId = params.id;
    this.visibleCount = 24;
  }

  async render() {
    const details = getCategoryDetails(this.categoryId);
    const isOffline = this.categoryId === 'offline-ready' || this.categoryId === 'Offline Ready';
    const categoryGames = isOffline
      ? GAMES_DATABASE
      : GAMES_DATABASE.filter(game => game.category.toLowerCase() === this.categoryId.toLowerCase());
    const filteredGames = navigator.onLine ? categoryGames : categoryGames.filter(g => localStorage.getItem(`nexora_cached_${g.id}`) || true);
    const visibleGames = filteredGames.slice(0, this.visibleCount);

    // Dynamic Game Cards List
    let cardsMarkup = '';
    if (filteredGames.length > 0) {
      cardsMarkup = visibleGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('');
    } else {
      cardsMarkup = `
        <div class="glass-panel" style="grid-column: 1 / -1; padding: 40px; text-align: center; color: var(--text-dim);">No active systems found in this directory module.</div>
      `;
    }

    const showLoadMore = filteredGames.length > this.visibleCount;

    return `
      <div class="page-container">
        <!-- Premium Section Hero Block -->
        <div class="glass-panel" style="padding: 32px; border-left: 3px solid var(--accent-cyan); margin-bottom: 40px;">
          <h1 style="font-family: 'Outfit', sans-serif; font-size: 1.8rem; font-weight: 800; text-transform: uppercase; color: var(--text-high); margin-bottom: 8px;">
            ${details.title}
          </h1>
          <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.5; max-width: 700px;">
            ${details.description}
          </p>
        </div>

        <!-- Filtered Grid Feed -->
        <div class="section-title">
          <span>Active Systems</span>
          <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-dim); text-transform: none;">
            ${filteredGames.length} matches found
          </span>
        </div>

        <div class="game-grid">
          ${cardsMarkup}
        </div>

        ${showLoadMore ? `
          <div style="text-align: center; margin-top: 32px;">
            <button id="load-more-btn" class="btn-cyber" style="cursor: pointer;">LOAD MORE SYSTEMS</button>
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
      loadMoreBtn.addEventListener('click', () => this._loadMore());
    }

    const details = getCategoryDetails(this.categoryId);
    updatePageSEO(
      `Free ${details.title} Games Online (Zero Video Ads) | NexoraGames`,
      `Explore the best collection of ${details.title} games on NexoraGames. ${details.description} Sleek futuristic layouts, instant loading, and absolutely ZERO video ads.`,
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [{
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://nexora.io"
        },{
          "@type": "ListItem",
          "position": 2,
          "name": details.title,
          "item": `https://nexora.io/category/${this.categoryId}`
        }]
      }
    );
  }

  _loadMore() {
    const categoryGames = GAMES_DATABASE.filter(game => game.category === this.categoryId);
    const filteredGames = navigator.onLine ? categoryGames : categoryGames.filter(g => localStorage.getItem(`nexora_cached_${g.id}`));
    this.visibleCount += 24;

    const visibleGames = filteredGames.slice(0, this.visibleCount);
    const grid = document.querySelector('.game-grid');
    if (grid) {
      grid.innerHTML = visibleGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('');
      initGameCards(grid);
    }

    // Hide button if all games are now visible
    if (this.visibleCount >= filteredGames.length) {
      const btn = document.getElementById('load-more-btn');
      if (btn) btn.parentElement.style.display = 'none';
    }
  }

  unmount() {
    // Teardown
  }
}
