/**
 * Nexora Home Page View (v2.0 Studio Bento Playground)
 * Content-first borderless Bento Mosaic (>85% above-the-fold playable artwork),
 * zero inline layout styles, instant category filters, and reactive shelves.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards, thumbnailDecoder, VideoHoverController } from '../components/GameCard.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';
import { Prefetcher } from '../utils/prefetcher.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { QuestManager } from '../utils/questManager.js';
import { MONETIZATION_CONFIG } from '../config/monetization.config.js';

const FLAGSHIP_HERO_IDS = new Set([
  'neon-drift-3d',
  'neon-knight'
]);

function getActiveSponsoredTile() {
  const tile = MONETIZATION_CONFIG?.sponsoredTile;
  const rawUrl = String(tile?.url || '').trim();
  if (MONETIZATION_CONFIG?.zones?.homeSponsoredTile && tile?.enabled && /^https:\/\//i.test(rawUrl)) {
    return {
      title: String(tile.title || 'Featured Partner'),
      tagline: String(tile.tagline || 'Clean Direct Sponsor'),
      url: rawUrl,
      badge: String(tile.badge || 'Sponsor')
    };
  }
  return null;
}

function getCardSizeTier(game, hasSponsoredTile = false) {
  if (FLAGSHIP_HERO_IDS.has(game.id)) {
    return '2x2';
  }
  if (game.id === 'draw-to-smash') {
    return '2x1';
  }
  if (!hasSponsoredTile && game.id === 'pixel-gridiron') {
    return '2x1';
  }
  return '1x1';
}

function renderSponsoredGridTile(tile) {
  return `
    <article class="game-card game-card--1x1 game-card--sponsored" data-card-size="1x1" data-tier="1x1">
      <a href="${escapeAttribute(tile.url)}" target="_blank" rel="sponsored noopener noreferrer" class="game-card-link" aria-label="${escapeAttribute(tile.title)} (${escapeAttribute(tile.badge)})">
        <div class="card-thumb-wrap card-sponsored-surface">
          <div class="card-sponsored-badge">${escapeHtml(tile.badge)}</div>
          <div class="card-bottom-scrim">
            <h3 class="card-title">${escapeHtml(tile.title)}</h3>
            <div class="card-meta-row">
              <span class="card-category-pill">${escapeHtml(tile.tagline)}</span>
            </div>
          </div>
        </div>
      </a>
    </article>
  `;
}

export class HomeView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    const savedHistoryState = (typeof window !== 'undefined' ? window.history.state : null) || {};
    this.visibleCount = (savedHistoryState.visibleCount && savedHistoryState.visibleCount >= 24) ? savedHistoryState.visibleCount : 24;
  }

  async render() {
    const sortedGames = RecommendationEngine.sortGamesByAffinity(GAMES_DATABASE);
    const gamesToShow = sortedGames.slice(0, this.visibleCount);
    const hasMore = sortedGames.length > this.visibleCount;
    const sponsoredTile = getActiveSponsoredTile();
    const gameCardsMarkup = gamesToShow.map((game, i) => {
      const cardSize = getCardSizeTier(game, Boolean(sponsoredTile));
      return renderGameCard(game, { staggerIndex: i, cardSize });
    }).join('') + (sponsoredTile ? renderSponsoredGridTile(sponsoredTile) : '');

    let recentGameIds = [];
    let favoriteGameIds = [];
    try {
      recentGameIds = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
      favoriteGameIds = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
    } catch (_) {
      recentGameIds = [];
      favoriteGameIds = [];
    }

    const recentGames = recentGameIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    const favoriteGames = favoriteGameIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    const hasRecents = recentGames.length > 0;
    const hasFavs = favoriteGames.length > 0;

    const topShowcaseIds = new Set(gamesToShow.slice(0, 4).map(g => g.id));
    const defaultTrendingIds = ['retro-blocks', 'laser-path', 'grid-overload', 'quantum-pinball', 'water-sort', 'word-block'];
    const trendingPool = GAMES_DATABASE.filter(g => !topShowcaseIds.has(g.id));
    let trendingGames = RecommendationEngine.getTrendingGames(trendingPool.length >= 6 ? trendingPool : GAMES_DATABASE, 6);
    if (!trendingGames || trendingGames.length === 0) {
      trendingGames = defaultTrendingIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    }

    const recentMarkup = (hasRecents ? recentGames : trendingGames)
      .map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' }))
      .join('');

    const favoritesMarkup = hasFavs
      ? favoriteGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('')
      : '';

    const categories = ['racing', 'action', 'puzzle', 'arcade'];
    const catCounts = {
      action: GAMES_DATABASE.filter(g => g.category === 'action').length,
      racing: GAMES_DATABASE.filter(g => g.category === 'racing').length,
      puzzle: GAMES_DATABASE.filter(g => g.category === 'puzzle').length,
      arcade: GAMES_DATABASE.filter(g => g.category === 'arcade').length
    };

    const offlineCachedCount = (() => {
      let vaultSynced = false;
      try { vaultSynced = Boolean(localStorage.getItem('nexora_vault_synced_at')); } catch (_) {}
      if (vaultSynced) return GAMES_DATABASE.length;
      return GAMES_DATABASE.filter(g => {
        const gameSrc = g.src || `/games/active/${g.id}/index.html`;
        try {
          if (localStorage.getItem(`nexora_cached_${g.id}`) === 'true' ||
              localStorage.getItem(`nexora_offline_${g.id}`) === 'true') return true;
        } catch (_) {}
        return Boolean(Prefetcher.prefetchedUrls && Prefetcher.prefetchedUrls.has(gameSrc));
      }).length;
    })();

    const filterPillsMarkup = `
      <div class="bento-filter-bar">
        <div class="filter-pills" role="group" aria-label="Game Category Filters">
          <button type="button" class="category-pill-tab active" data-cat="all" aria-pressed="true">
            <span>${escapeHtml(i18n.t('home.all_games') || 'All Games')}</span>
            <span class="cat-pill-count">${GAMES_DATABASE.length}</span>
          </button>
          <button type="button" class="category-pill-tab" data-cat="offline" id="pill-filter-offline" aria-pressed="false">
            <span>⚡ ${escapeHtml(i18n.getLocale() === 'en' ? 'Play Offline' : i18n.t('home.offline_vault'))}</span>
            <span class="cat-pill-count${offlineCachedCount > 0 ? '' : ' hidden'}" id="pill-offline-count">${offlineCachedCount}</span>
          </button>
          ${categories.map(cat => `
            <button type="button" class="category-pill-tab" data-cat="${cat}" aria-pressed="false">
              <span>${escapeHtml(i18n.t(`common.categories.${cat}`) || cat)}</span>
              <span class="cat-pill-count">${catCounts[cat] || 0}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    const shelvesMarkup = `
      <div class="discovery-shelves-container">
        <section class="carousel-shelf" id="shelf-recent" data-shelf="recent">
          <div class="shelf-header">
            <div class="shelf-title">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
              <span id="shelf-recent-title">${hasRecents ? escapeHtml(i18n.t('home.jump_back_in')) : escapeHtml(i18n.t('home.trending_picks'))}</span>
              <span class="shelf-pill-badge" id="shelf-recent-badge">${hasRecents ? recentGames.length : escapeHtml(i18n.t('home.hot_badge'))}</span>
            </div>
            <div class="shelf-actions">
              <button type="button" class="shelf-nav-btn shelf-prev" data-target="shelf-recent-track" aria-label="Previous">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
              </button>
              <button type="button" class="shelf-nav-btn shelf-next" data-target="shelf-recent-track" aria-label="Next">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
              </button>
            </div>
          </div>
          <div class="shelf-track" id="shelf-recent-track">
            ${recentMarkup}
          </div>
        </section>

        <section class="carousel-shelf${hasFavs ? '' : ' hidden'}" id="shelf-favorites" data-shelf="favorites">
          <div class="shelf-header">
            <div class="shelf-title">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
              <span>${escapeHtml(i18n.t('home.favorites'))}</span>
              <span class="shelf-pill-badge" id="shelf-favorites-badge">${favoriteGames.length}</span>
            </div>
            <div class="shelf-actions">
              <button type="button" class="shelf-nav-btn shelf-prev" data-target="shelf-fav-track" aria-label="Previous">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
              </button>
              <button type="button" class="shelf-nav-btn shelf-next" data-target="shelf-fav-track" aria-label="Next">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
              </button>
            </div>
          </div>
          <div class="shelf-track" id="shelf-fav-track">
            ${favoritesMarkup}
          </div>
        </section>
      </div>
    `;

    const questSummaryText = (() => {
      try {
        const quests = QuestManager.getQuests();
        if (Array.isArray(quests) && quests.length > 0) {
          const doneCount = quests.filter(q => q.claimed || q.progress >= q.target).length;
          const activeCount = quests.length - doneCount;
          const claimableCount = quests.filter(q => !q.claimed && q.progress >= q.target).length;
          const totalPoolXp = quests.reduce((sum, q) => sum + (Number(q.reward) || 0), 0);
          const readySuffix = claimableCount > 0 ? ` • ${claimableCount} Ready to Claim` : ` • +${totalPoolXp} XP Pool`;
          return `${activeCount} / ${quests.length} Quests Active${doneCount > 0 ? ` (${doneCount} Done)` : ''}${readySuffix}`;
        }
      } catch (_) {}
      return i18n.t('home.quests_banner_desc');
    })();

    const questsBanner = `
      <div class="glass-panel quests-banner">
        <div>
          <div class="playlist-card-head"><strong>${escapeHtml(i18n.t('home.quests_banner_title'))}</strong></div>
          <p class="controls-touch-summary">${escapeHtml(questSummaryText)}</p>
        </div>
        <button type="button" id="home-open-quests-btn" class="btn-cyber" aria-haspopup="dialog" aria-expanded="false" aria-controls="daily-quests-modal">${escapeHtml(i18n.t('home.open_quests'))}</button>
      </div>
    `;

    const curatedMarkup = `
      <div class="section-title">
        <span class="section-title-group">
          ${escapeHtml(i18n.t('home.curated_playlists') || 'Curated Collections')}
        </span>
      </div>
      <div class="curated-playlists">
        <div class="glass-panel playlist-card">
          <h4>Racing &amp; Time Trials</h4>
          <p>Mountain hairpins, circuit drifts, and instant ghost challenges.</p>
          <a href="/category/racing" data-link class="btn-cyber-3d">Explore Racing</a>
        </div>
        <div class="glass-panel playlist-card">
          <h4>Tactics &amp; Brain Teasers</h4>
          <p>Physics contraptions, chess masters, optical prisms, and block logic.</p>
          <a href="/category/puzzle" data-link class="btn-cyber-3d">Explore Puzzles</a>
        </div>
        <div class="glass-panel playlist-card">
          <h4>Desk-Mate 2-Player Duels</h4>
          <p>Share one keyboard or screen with a friend—zero latency, instant rematch.</p>
          <a href="/tag/2-player" data-link class="btn-cyber-3d">Play 2-Player</a>
        </div>
      </div>
    `;

    const byogDeckStrip = `
      <section class="glass-panel byog-home-strip" id="home-byog-deck" aria-label="AI Cartridge Deck">
        <div class="byog-home-strip-head">
          <div class="byog-home-copy">
            <span class="byog-home-eyebrow">BYOG AI Cartridge Deck</span>
            <h2 class="byog-home-title">Drop Any Vibe-Coded <code>.html</code> Game — Play Offline Instantly</h2>
            <p class="byog-home-desc">Built in Antigravity, Claude, ChatGPT, or Cursor? Air-gapped sandbox with offline Three.js, PixiJS &amp; Rapier pre-wired.</p>
          </div>
          <div class="byog-home-actions">
            <button type="button" id="home-byog-open-btn" class="btn-cyber" aria-haspopup="dialog" aria-expanded="false" aria-controls="cartridge-studio-modal">+ Add AI Game</button>
            <a href="/cartridge/demo-skyline-cube-runner-3d" data-link class="btn-cyber-outline">Try 3D Demo</a>
          </div>
        </div>
        <div class="byog-home-saved-list hidden" id="home-byog-saved-list" role="list" aria-label="Saved AI Cartridges"></div>
      </section>
    `;

    return `
      <div class="page-container">
        <h1 class="sr-only">NexoraPlay — Instant Browser Games</h1>

        ${filterPillsMarkup}

        <div class="game-grid" id="home-game-grid">
          ${gameCardsMarkup}
        </div>

        ${hasMore ? `
          <div class="load-more-wrapper">
            <button type="button" class="btn-cyber-3d" id="load-more-btn">
              ${escapeHtml(i18n.t('home.load_more'))}
              <span class="cat-pill-count">(${sortedGames.length - this.visibleCount})</span>
            </button>
          </div>
        ` : ''}

        ${byogDeckStrip}
        ${shelvesMarkup}
        ${questsBanner}
        ${curatedMarkup}
      </div>
    `;
  }

  init(options = {}) {
    const { isPopState = false } = options;
    if (!isPopState) {
      const viewport = document.querySelector('.main-viewport');
      if (viewport) viewport.scrollTop = 0;
    }

    const grid = document.querySelector('.game-grid');
    if (grid) initGameCards(grid);

    const recentTrack = document.getElementById('shelf-recent-track');
    if (recentTrack) initGameCards(recentTrack);

    const favTrack = document.getElementById('shelf-fav-track');
    if (favTrack) initGameCards(favTrack);

    this._shelfNavHandler = (e) => {
      const btn = e.target.closest('.shelf-nav-btn');
      if (!btn) return;
      e.preventDefault();
      const track = document.getElementById(btn.dataset.target);
      if (!track) return;
      const scrollAmount = btn.classList.contains('shelf-prev') ? -340 : 340;
      track.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    };
    document.addEventListener('click', this._shelfNavHandler);

    this._onFavoritesUpdated = () => this._refreshFavoritesShelf();
    this._onRecentGamesUpdated = () => this._refreshRecentShelf();
    window.addEventListener('nexora_favorites_updated', this._onFavoritesUpdated);
    window.addEventListener('nexora_recent_games_updated', this._onRecentGamesUpdated);

    this._bindLoadMore();

    updatePageSEO(
      'NexoraPlay | Play Free HTML5 Games Online (Instant Play)',
      'Play studio-crafted HTML5 & 3D web games instantly with zero downloads, zero pop-ups, and full offline play.',
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'NexoraPlay',
        url: 'https://nexoraplay.pages.dev',
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://nexoraplay.pages.dev/search?q={search_term_string}',
          'query-input': 'required name=search_term_string'
        }
      }
    );

    const questsBtn = document.getElementById('home-open-quests-btn');
    if (questsBtn) {
      questsBtn.addEventListener('click', () => {
        if (window.dailyQuestsModal) window.dailyQuestsModal.open();
        else if (typeof window.openDailyQuests === 'function') window.openDailyQuests();
      });
    }

    const byogOpenBtn = document.getElementById('home-byog-open-btn');
    if (byogOpenBtn) {
      byogOpenBtn.addEventListener('click', () => {
        if (window.cartridgeStudioModal) window.cartridgeStudioModal.open();
        else if (typeof window.openCartridgeStudio === 'function') window.openCartridgeStudio();
      });
    }

    this._onCartridgesUpdated = () => this._refreshByogSavedStrip();
    window.addEventListener('nexora:cartridges_updated', this._onCartridgesUpdated);
    this._refreshByogSavedStrip();

    const pills = document.querySelectorAll('.filter-pills .category-pill-tab[data-cat]');
    const applyCategoryFilter = (cat, { persist = true } = {}) => {
      const targetPill = Array.from(pills).find(p => p.dataset.cat === cat) || Array.from(pills).find(p => p.dataset.cat === 'all');
      const resolvedCat = targetPill ? targetPill.dataset.cat : 'all';

      pills.forEach(p => {
        const isCurrent = p.dataset.cat === resolvedCat;
        p.classList.toggle('active', isCurrent);
        p.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      });

      if (persist) {
        try {
          const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
          window.history.replaceState({ ...state, activeCategory: resolvedCat }, '', window.location.href);
        } catch (_) {}
        try {
          if (typeof sessionStorage !== 'undefined') {
            if (resolvedCat === 'all') sessionStorage.removeItem('nexora_home_active_cat');
            else sessionStorage.setItem('nexora_home_active_cat', resolvedCat);
          }
        } catch (_) {}
      }

      const sortedCatalog = RecommendationEngine.sortGamesByAffinity(GAMES_DATABASE);
      let filtered;
      if (resolvedCat === 'all') {
        filtered = sortedCatalog;
      } else if (resolvedCat === 'offline') {
        const vaultSynced = (() => {
          try { return Boolean(localStorage.getItem('nexora_vault_synced_at')); } catch (_) { return false; }
        })();
        filtered = sortedCatalog.filter(g => {
          const gameSrc = g.src || `/games/active/${g.id}/index.html`;
          return localStorage.getItem(`nexora_cached_${g.id}`) === 'true' ||
            localStorage.getItem(`nexora_offline_${g.id}`) === 'true' ||
            Boolean(Prefetcher.prefetchedUrls && Prefetcher.prefetchedUrls.has(gameSrc)) ||
            vaultSynced;
        });
      } else {
        filtered = sortedCatalog.filter(g => g.category.toLowerCase() === resolvedCat.toLowerCase());
      }

      const homeGrid = document.getElementById('home-game-grid');
      if (homeGrid) {
        if (resolvedCat === 'offline' && filtered.length === 0) {
          homeGrid.innerHTML = `
            <div class="empty-shelf-notice glass-panel">
              <p class="player-section-subhead">Syncing Offline Vault...</p>
              <p class="controls-touch-summary">Games are cached automatically in the background for offline play.</p>
            </div>
          `;
          if (typeof caches !== 'undefined') {
            Promise.all(sortedCatalog.map(async (g) => {
              const url = g.src || `/games/active/${g.id}/index.html`;
              try {
                const hit = await caches.match(url);
                if (hit) {
                  try { localStorage.setItem(`nexora_cached_${g.id}`, 'true'); } catch (_) {}
                  return g;
                }
              } catch (_) {}
              return null;
            })).then((hits) => {
              const found = hits.filter(Boolean);
              const badge = document.getElementById('pill-offline-count');
              if (badge) {
                badge.textContent = String(found.length);
                badge.classList.toggle('hidden', found.length === 0);
              }
              if (found.length > 0 && document.getElementById('home-game-grid') && document.querySelector('.category-pill-tab.active')?.dataset.cat === 'offline') {
                applyCategoryFilter('offline', { persist: false });
              } else if (found.length === 0) {
                Prefetcher.syncAllGames(GAMES_DATABASE, { force: true });
              }
            }).catch(() => {});
          }
        } else {
          const hasSponsored = Boolean(getActiveSponsoredTile());
          homeGrid.innerHTML = filtered.slice(0, resolvedCat === 'all' ? this.visibleCount : filtered.length)
            .map((game, idx) => {
              const cardSize = (resolvedCat === 'all') ? getCardSizeTier(game, hasSponsored) : '1x1';
              return renderGameCard(game, { staggerIndex: idx, cardSize });
            }).join('');
          initGameCards(homeGrid);
        }
      }

      const loadMoreWrapper = document.querySelector('.load-more-wrapper');
      if (loadMoreWrapper) {
        loadMoreWrapper.classList.toggle('hidden', !(resolvedCat === 'all' && this.visibleCount < GAMES_DATABASE.length));
      }
    };

    pills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        e.preventDefault();
        applyCategoryFilter(pill.dataset.cat, { persist: true });
      });
    });

    if (isPopState) {
      let restoredCat = null;
      try {
        restoredCat = window.history.state?.activeCategory ||
          (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('nexora_home_active_cat') : null);
      } catch (_) {}
      if (restoredCat && restoredCat !== 'all') {
        applyCategoryFilter(restoredCat, { persist: false });
      }
    } else {
      try {
        if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem('nexora_home_active_cat');
      } catch (_) {}
    }

    try {
      const urlParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash;
      if (urlParams.get('filter') === 'offline' || hash === '#vault') {
        const offlinePill = document.getElementById('pill-filter-offline') || document.querySelector('.category-pill-tab[data-cat="offline"]');
        if (offlinePill) offlinePill.click();
      }
      if (urlParams.get('action') === 'quests') {
        if (!isPopState) {
          try { window.history.replaceState({ ...(window.history.state || {}) }, '', '/'); } catch (_) {}
        }
        setTimeout(() => {
          if (window.dailyQuestsModal?.open) window.dailyQuestsModal.open();
          else if (typeof window.openDailyQuests === 'function') window.openDailyQuests();
          else document.getElementById('header-quests-badge')?.click();
        }, 300);
      }
      if (urlParams.get('action') === 'shuffle') {
        if (!isPopState) {
          try { window.history.replaceState({ ...(window.history.state || {}) }, '', '/'); } catch (_) {}
        }
        setTimeout(() => document.getElementById('header-mystery-shuffle-btn')?.click(), 300);
      }
      if (!isPopState && urlParams.get('action') === 'favorites') {
        try { window.history.replaceState({ ...(window.history.state || {}) }, '', '/'); } catch (_) {}
        if (this.router?.navigateTo) this.router.navigateTo('/favorites');
        else window.location.href = '/favorites';
      }
    } catch (_) {}
  }

  _bindLoadMore() {
    const btn = document.getElementById('load-more-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const prevCount = this.visibleCount;
      this.visibleCount = Math.min(this.visibleCount + 24, GAMES_DATABASE.length);
      try {
        window.history.replaceState({ ...(window.history.state || {}), visibleCount: this.visibleCount }, '', window.location.href);
      } catch (_) {}

      const sortedGames = RecommendationEngine.sortGamesByAffinity(GAMES_DATABASE);
      const newGames = sortedGames.slice(prevCount, this.visibleCount);
      const grid = document.querySelector('.game-grid');
      if (grid && newGames.length) {
        const hasSponsored = Boolean(getActiveSponsoredTile());
        const fragment = document.createRange().createContextualFragment(
          newGames.map((game, i) => {
            const cardSize = getCardSizeTier(game, hasSponsored);
            return renderGameCard(game, { staggerIndex: i, cardSize });
          }).join('')
        );
        grid.appendChild(fragment);
        initGameCards(grid);
      }

      const remaining = sortedGames.length - this.visibleCount;
      if (remaining <= 0) btn.closest('.load-more-wrapper')?.remove();
      else btn.innerHTML = `${escapeHtml(i18n.t('home.load_more'))} <span class="cat-pill-count">(${remaining})</span>`;
    });
  }

  _refreshFavoritesShelf() {
    const shelf = document.getElementById('shelf-favorites');
    const track = document.getElementById('shelf-fav-track');
    const badge = document.getElementById('shelf-favorites-badge');
    if (!track) return;

    let favIds = [];
    try { favIds = JSON.parse(localStorage.getItem('nexora_favorites') || '[]'); } catch (_) {}
    const favGames = favIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    if (badge) badge.textContent = favGames.length;

    if (favGames.length === 0) {
      if (shelf) shelf.classList.add('hidden');
      track.innerHTML = '';
    } else {
      if (shelf) shelf.classList.remove('hidden');
      track.innerHTML = favGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('');
      initGameCards(track);
    }
  }

  _refreshRecentShelf() {
    const track = document.getElementById('shelf-recent-track');
    const badge = document.getElementById('shelf-recent-badge');
    const titleEl = document.getElementById('shelf-recent-title');
    if (!track) return;

    let recentIds = [];
    try { recentIds = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]'); } catch (_) {}
    const recentGames = recentIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);

    if (recentGames.length === 0) {
      const defaultTrendingIds = ['retro-blocks', 'laser-path', 'grid-overload', 'quantum-pinball', 'water-sort', 'word-block'];
      const trendingGames = defaultTrendingIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
      if (badge) badge.textContent = i18n.t('home.hot_badge');
      if (titleEl) titleEl.textContent = i18n.t('home.trending_picks');
      track.innerHTML = trendingGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('');
      initGameCards(track);
    } else {
      if (badge) badge.textContent = recentGames.length;
      if (titleEl) titleEl.textContent = i18n.t('home.jump_back_in');
      track.innerHTML = recentGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('');
      initGameCards(track);
    }
  }

  _refreshByogSavedStrip() {
    const listEl = document.getElementById('home-byog-saved-list');
    if (!listEl) return;
    import('../cartridge/cartridgeVault.js')
      .then(({ listCartridges }) => listCartridges())
      .then((items) => {
        const target = document.getElementById('home-byog-saved-list');
        if (!target) return;
        if (!Array.isArray(items) || items.length === 0) {
          target.classList.add('hidden');
          target.innerHTML = '';
          return;
        }
        target.innerHTML = items.slice(0, 6).map(cart => `
          <a href="/cartridge/${encodeURIComponent(cart.id)}" data-link class="byog-home-chip" role="listitem">
            <span class="byog-home-chip-badge">AI</span>
            <span class="byog-home-chip-title">${escapeHtml(cart.title || 'AI Cartridge')}</span>
          </a>
        `).join('');
        target.classList.remove('hidden');
      })
      .catch(() => {});
  }

  unmount() {
    VideoHoverController.detach();
    if (this._shelfNavHandler) {
      document.removeEventListener('click', this._shelfNavHandler);
      this._shelfNavHandler = null;
    }
    if (this._onFavoritesUpdated) {
      window.removeEventListener('nexora_favorites_updated', this._onFavoritesUpdated);
      this._onFavoritesUpdated = null;
    }
    if (this._onRecentGamesUpdated) {
      window.removeEventListener('nexora_recent_games_updated', this._onRecentGamesUpdated);
      this._onRecentGamesUpdated = null;
    }
    if (this._onCartridgesUpdated) {
      window.removeEventListener('nexora:cartridges_updated', this._onCartridgesUpdated);
      this._onCartridgesUpdated = null;
    }
    thumbnailDecoder.clear();
  }

  destroy() {
    this.unmount();
  }
}
