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
    this.visibleCount = 24;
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
        <div class="glass-panel" style="grid-column: 1 / -1; padding: 40px; text-align: center; color: var(--text-dim);">No games found in this category yet.</div>
      `;
    }

    const showLoadMore = filteredGames.length > this.visibleCount;

    return `
      <div class="page-container">
        <!-- Premium Section Hero Block -->
        <div class="glass-panel" style="padding: 32px; border-left: 3px solid var(--accent-cyan); margin-bottom: 40px;">
          <h1 style="font-family: 'Outfit', sans-serif; font-size: 1.8rem; font-weight: 800; text-transform: uppercase; color: var(--text-high); margin-bottom: 8px;">
            ${escapeHtml(details.title)}
          </h1>
          <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.5; max-width: 700px;">
            ${escapeHtml(details.description)}
          </p>
        </div>

        <!-- Filtered Grid Feed -->
        <div class="section-title">
          <span>Games Available</span>
          <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-dim); text-transform: none;">
            ${filteredGames.length} matches found
          </span>
        </div>

        <div class="game-grid">
          ${cardsMarkup}
        </div>

        ${showLoadMore ? `
          <div style="text-align: center; margin-top: 32px;">
            <button id="load-more-btn" class="btn-cyber" style="cursor: pointer;">LOAD MORE GAMES</button>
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
    this.visibleCount += 24;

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
