/**
 * Nexora Favorites Page View
 * Renders grid of games saved to the user's local collection.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { SITE_CONFIG } from '../../site.config.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { renderMoreToPlay, initMoreToPlay } from '../components/MoreToPlay.js';
import { followed } from '../creator/following.js';
import { readSavedGames } from '../creator/savedGames.js';
import { renderCreatorGrid } from '../creator/creatorCards.js';

export class FavoritesView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    const savedStateCount = typeof window !== 'undefined' ? window.history.state?.visibleCount : 0;
    let sessionCount = 0;
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionCount = parseInt(sessionStorage.getItem('nexora_visible_favorites') || '0', 10) || 0;
      }
    } catch (_) {}
    const restored = Math.max(savedStateCount || 0, sessionCount || 0);
    this.visibleCount = restored >= 24 ? restored : 24;
  }

  getFavoriteIds() {
    try {
      const favs = localStorage.getItem('nexora_favorites');
      const parsed = favs ? JSON.parse(favs) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  _renderEmptyState() {
    return `
      <div class="glass-panel empty-state-panel">
        <svg viewBox="0 0 24 24" width="40" height="40" fill="currentColor" aria-hidden="true">
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
        </svg>
        <h2 class="player-section-subhead">${escapeHtml(i18n.t('pages.favorites_empty_title'))}</h2>
        <p class="player-sheet-body">${escapeHtml(i18n.t('pages.favorites_empty_desc'))}</p>
        <a href="/" data-link class="btn-cyber">${escapeHtml(i18n.t('common.all_games'))}</a>
      </div>
    `;
  }

  async render() {
    const favIds = this.getFavoriteIds();
    const favGames = GAMES_DATABASE.filter(game => favIds.includes(game.id));
    const filteredGames = favGames;
    const visibleGames = filteredGames.slice(0, this.visibleCount);

    // AI-made games saved with the star on their page live in their own list.
    const savedUgc = readSavedGames();
    const makers = followed();
    const nothingSaved = filteredGames.length === 0 && savedUgc.length === 0;
    const cardsMarkup = filteredGames.length > 0
      ? visibleGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('')
      : (nothingSaved ? this._renderEmptyState() : '');

    const showLoadMore = filteredGames.length > this.visibleCount;

    return `
      <div class="page-container">
        <header class="category-head">
          <h1>${escapeHtml(i18n.t('pages.favorites_title'))}</h1>
          <p>${escapeHtml(i18n.t('pages.favorites_subtitle'))}</p>
        </header>

        <div class="section-title favorites-count-row"${filteredGames.length ? '' : ' hidden'}>
          <span class="section-meta-count" id="favorites-count">${escapeHtml(i18n.t('pages.games_count', { count: filteredGames.length }))}</span>
        </div>

        <div class="game-grid">
          ${cardsMarkup}
        </div>

        ${savedUgc.length ? `
          <section class="favorites-ugc" aria-labelledby="favorites-ugc-title">
            <div class="section-title">
              <h2 class="section-title-group" id="favorites-ugc-title">${escapeHtml(i18n.t('pages.favorites_ugc_title'))}</h2>
              <span class="section-meta-count">${escapeHtml(i18n.t('pages.games_count', { count: savedUgc.length }))}</span>
            </div>
            ${renderCreatorGrid(savedUgc)}
          </section>
        ` : ''}

        ${makers.length ? `
          <section class="favorites-ugc" aria-labelledby="favorites-makers-title">
            <div class="section-title">
              <h2 class="section-title-group" id="favorites-makers-title">${escapeHtml(i18n.t('creator.following_title'))}</h2>
              <a class="section-meta-count" href="/explore?following=1" data-link>${escapeHtml(i18n.t('home_page.see_all'))}</a>
            </div>
            <div class="creator-profile-themes">${makers.map((m) => `<a class="follow-chip" href="/u/${encodeURIComponent(m.id)}" data-link><bdi>${escapeHtml(m.name || i18n.t('cplay.anon_author'))}</bdi></a>`).join('')}</div>
          </section>
        ` : ''}

        ${showLoadMore ? `
          <div class="load-more-wrapper">
            <button type="button" id="load-more-btn" class="btn-cyber-3d">${escapeHtml(i18n.t('home.load_more'))}</button>
          </div>
        ` : ''}

        ${filteredGames.length + savedUgc.length < 6 ? renderMoreToPlay({ exclude: favIds }) : ''}
      </div>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) viewport.scrollTop = 0;

    initGameCards(document.querySelector('.game-grid'));
    initMoreToPlay(document);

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
      const countEl = document.getElementById('favorites-count');
      if (countEl) countEl.textContent = i18n.t('pages.games_count', { count: favGames.length });
      const countRow = document.querySelector('.favorites-count-row');
      if (countRow) countRow.hidden = favGames.length === 0;
      
      if (favGames.length === 0) {
        grid.innerHTML = readSavedGames().length ? '' : this._renderEmptyState();
        const loadMore = document.querySelector('.load-more-wrapper');
        if (loadMore) loadMore.remove();
      } else if (e.detail?.elsewhere) {
        grid.innerHTML = favGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('');
        initGameCards(grid);
      } else if (e.detail && !e.detail.isFavorite) {
        const rawId = String(e.detail.gameId || '');
        const escapedId = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function')
          ? CSS.escape(rawId)
          : rawId.replace(/[^a-zA-Z0-9_-]/g, '');
        const card = grid.querySelector(`[data-game-id="${escapedId}"]`);
        if (card) card.remove();
      } else if (e.detail && e.detail.isFavorite) {
        // Saved from the row of suggestions below: it joins the list right away.
        const game = favGames.find(g => g.id === String(e.detail.gameId || ''));
        const listed = [...grid.querySelectorAll('[data-game-id]')].some(c => c.dataset.gameId === game?.id);
        if (game && !listed) {
          grid.querySelector('.empty-state-panel')?.remove();
          grid.insertAdjacentHTML('beforeend', renderGameCard(game, { staggerIndex: 0 }));
          initGameCards(grid);
        }
      }
    };
    window.addEventListener('nexora_favorites_updated', this._onFavUpdated);

    const seoTitle = i18n.t('seo.favorites_title', { site: SITE_CONFIG.name });
    updatePageSEO(
      typeof seoTitle === 'string' && seoTitle !== 'seo.favorites_title' ? seoTitle : `My saved games | ${SITE_CONFIG.name}`,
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

    try {
      const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
      window.history.replaceState({ ...state, visibleCount: this.visibleCount }, '', window.location.href);
    } catch (_) {}
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('nexora_visible_favorites', String(this.visibleCount));
      }
    } catch (_) {}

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
