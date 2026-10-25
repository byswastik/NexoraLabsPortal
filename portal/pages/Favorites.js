/**
 * Nexora Favorites Page View
 * Renders grid of games saved to the user's local collection.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { SITE_CONFIG } from '../../site.config.js';

export class FavoritesView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    this.visibleCount = 24;
  }

  getFavoriteIds() {
    try {
      const favs = localStorage.getItem('nexora_favorites');
      return favs ? JSON.parse(favs) : [];
    } catch (e) {
      return [];
    }
  }

  async render() {
    const favIds = this.getFavoriteIds();
    const favGames = GAMES_DATABASE.filter(game => favIds.includes(game.id));
    const filteredGames = favGames;
    const visibleGames = filteredGames.slice(0, this.visibleCount);

    let cardsMarkup = '';
    if (filteredGames.length > 0) {
      cardsMarkup = visibleGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('');
    } else {
      cardsMarkup = `
        <div class="glass-panel" style="grid-column: 1 / -1; padding: 40px; text-align: center; color: var(--text-dim);">
          <div style="font-size: 2rem; margin-bottom: 16px;">⭐</div>
          <h2 style="color: var(--text-high); font-family: 'Outfit', sans-serif; font-size: 1.2rem; margin-bottom: 8px;">No Favorites Yet</h2>
          <p>Tap the star icon on any game card to bookmark it in your personal vault.</p>
        </div>
      `;
    }

    const showLoadMore = filteredGames.length > this.visibleCount;

    return `
      <div class="page-container">
        <!-- Premium Section Hero Block -->
        <div class="glass-panel" style="padding: 32px; border-left: 3px solid var(--accent-pink); margin-bottom: 40px;">
          <h1 style="font-family: 'Outfit', sans-serif; font-size: 1.8rem; font-weight: 800; text-transform: uppercase; color: var(--text-high); margin-bottom: 8px;">
            My Collection
          </h1>
          <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.5; max-width: 700px;">
            Your personal vault of bookmarked arcade games. Ready to play anytime!
          </p>
        </div>

        <!-- Filtered Grid Feed -->
        <div class="section-title">
          <span>Saved Games</span>
          <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-dim); text-transform: none;">
            ${filteredGames.length} saved
          </span>
        </div>

        <div class="game-grid">
          ${cardsMarkup}
        </div>

        ${showLoadMore ? `
          <div style="text-align: center; margin-top: 32px;" class="load-more-wrapper">
            <button id="load-more-btn" class="btn-cyber" style="cursor: pointer;">LOAD MORE GAMES</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) viewport.scrollTop = 0;

    initGameCards(document.querySelector('.game-grid'));

    const loadMoreBtn = document.getElementById('load-more-btn');
    if (loadMoreBtn) {
      this._onLoadMore = () => this._loadMore();
      loadMoreBtn.addEventListener('click', this._onLoadMore);
    }

    // Reactive updates when player favorites/unfavorites items (DEF-16-07)
    this._onFavUpdated = (e) => {
      const grid = document.querySelector('.game-grid');
      if (!grid) return;
      const favIds = this.getFavoriteIds();
      const favGames = GAMES_DATABASE.filter(g => favIds.includes(g.id));
      const countEl = document.querySelector('.section-title span:last-child');
      if (countEl) countEl.textContent = `${favGames.length} saved`;
      
      if (favGames.length === 0) {
        grid.innerHTML = `
          <div class="glass-panel" style="grid-column: 1 / -1; padding: 40px; text-align: center; color: var(--text-dim);">
            <div style="font-size: 2rem; margin-bottom: 16px;">⭐</div>
            <h2 style="color: var(--text-high); font-family: 'Outfit', sans-serif; font-size: 1.2rem; margin-bottom: 8px;">No Favorites Yet</h2>
            <p>Tap the star icon on any game card to bookmark it in your personal vault.</p>
          </div>
        `;
        const loadMore = document.querySelector('.load-more-wrapper');
        if (loadMore) loadMore.remove();
      } else if (e.detail && !e.detail.isFavorite) {
        const card = grid.querySelector(`[data-game-id="${e.detail.gameId}"]`);
        if (card) card.remove();
      }
    };
    window.addEventListener('nexora_favorites_updated', this._onFavUpdated);

    updatePageSEO(
      `My Saved Games | ${SITE_CONFIG.name}`,
      `Your personal collection of saved instant browser games on ${SITE_CONFIG.name}.`,
      null,
      null
    );

    // Prevent indexing personal collection pages per Google Search Essentials
    if (typeof document !== 'undefined') {
      let robotsMeta = document.querySelector('meta[name="robots"]');
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.name = 'robots';
        document.head.appendChild(robotsMeta);
      }
      this._previousRobots = robotsMeta.getAttribute('content');
      robotsMeta.setAttribute('content', 'noindex, nofollow');
    }
  }

  _loadMore() {
    const favIds = this.getFavoriteIds();
    const favGames = GAMES_DATABASE.filter(game => favIds.includes(game.id));
    const filteredGames = favGames;
    
    const prevCount = this.visibleCount;
    this.visibleCount = Math.min(this.visibleCount + 24, filteredGames.length);

    const newGames = filteredGames.slice(prevCount, this.visibleCount);
    const grid = document.querySelector('.game-grid');
    if (grid && newGames.length) {
      const fragment = document.createRange().createContextualFragment(
        newGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('')
      );
      grid.appendChild(fragment);
      initGameCards(grid);
    }

    const remaining = filteredGames.length - this.visibleCount;
    if (remaining <= 0) {
      const btn = document.getElementById('load-more-btn');
      if (btn) btn.closest('.load-more-wrapper')?.remove();
    }
  }

  unmount() {
    if (this._onFavUpdated) {
      window.removeEventListener('nexora_favorites_updated', this._onFavUpdated);
      this._onFavUpdated = null;
    }
    const loadMoreBtn = document.getElementById('load-more-btn');
    if (loadMoreBtn && this._onLoadMore) {
      loadMoreBtn.removeEventListener('click', this._onLoadMore);
      this._onLoadMore = null;
    }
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
}
