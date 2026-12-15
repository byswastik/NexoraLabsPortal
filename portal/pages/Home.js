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
import { MONETIZATION_CONFIG } from '../config/monetization.config.js';
import { renderHomeHero, initHomeHero, loadFreshStrip } from '../creator/homeHero.js';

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
        <div class="card-thumbnail-wrapper card-sponsored-surface">
          <div class="card-sponsored-badge">${escapeHtml(tile.badge)}</div>
          <div class="card-info-slide card-info-dock">
            <h3 class="card-info-title">${escapeHtml(tile.title)}</h3>
            <div class="card-info-meta">
              <span class="card-genre-pill">${escapeHtml(tile.tagline)}</span>
            </div>
          </div>
        </div>
      </a>
    </article>
  `;
}

// The first screen: one big featured game and three more beside it, so the page opens on games.
const FEATURED = [
  { id: 'neon-drift-3d', line: 'Drift a classic coupe down misty mountain hairpins. Start the slide early and save nitro for the straights.' },
  { id: 'neon-knight', line: 'Hold the castle wall against waves of skeletons and bats.' },
  { id: 'draw-to-smash', line: 'Draw one line and let it fall on the egg.' },
  { id: 'pixel-gridiron', line: 'Call the play, then run it in a fast pixel football match.' }
];

function categoryLabel(game) {
  const key = String(game.category || '').toLowerCase();
  return i18n.t(`common.categories.${key}`) || game.category;
}

function renderFeatureSection() {
  const picks = FEATURED.map(f => ({ ...f, game: GAMES_DATABASE.find(g => g.id === f.id) })).filter(f => f.game);
  if (!picks.length) return '';
  const [main, ...side] = picks;
  const g = main.game;
  const bigThumb = String(g.thumbnail || '').replace(/\.webp$/, '-lg.webp');
  return `
    <section class="home-feature" aria-labelledby="home-feature-title">
      <a class="home-feature-main" href="/game/${escapeAttribute(g.id)}" data-link aria-label="Play ${escapeAttribute(g.title)}">
        <img class="home-feature-img" src="${escapeAttribute(bigThumb)}" alt="" width="800" height="600" fetchpriority="high" decoding="async">
        <span class="home-feature-scrim" aria-hidden="true"></span>
        <span class="home-feature-copy">
          <span class="home-feature-kicker">Featured · ${escapeHtml(categoryLabel(g))}</span>
          <span class="home-feature-title" id="home-feature-title">${escapeHtml(g.title)}</span>
          <span class="home-feature-line">${escapeHtml(main.line)}</span>
          <span class="home-play-btn">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
            Play now
          </span>
        </span>
      </a>
      <ul class="home-feature-side" aria-label="More featured games">
        ${side.map(f => `
          <li>
            <a class="home-feature-tile" href="/game/${escapeAttribute(f.game.id)}" data-link>
              <img class="home-feature-tile-img" src="${escapeAttribute(f.game.thumbnail)}" alt="" width="400" height="300" loading="eager" decoding="async">
              <span class="home-feature-tile-copy">
                <span class="home-feature-tile-title">${escapeHtml(f.game.title)}</span>
                <span class="home-feature-tile-line">${escapeHtml(f.line)}</span>
                <span class="home-feature-tile-cat">${escapeHtml(categoryLabel(f.game))}</span>
              </span>
              <span class="home-feature-tile-play" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              </span>
            </a>
          </li>`).join('')}
      </ul>
    </section>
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
      // A stored value that is valid JSON but not a list ("null", "{}") would crash the home page.
      if (!Array.isArray(recentGameIds)) recentGameIds = [];
      if (!Array.isArray(favoriteGameIds)) favoriteGameIds = [];
    } catch (_) {
      recentGameIds = [];
      favoriteGameIds = [];
    }

    const recentGames = recentGameIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    const favoriteGames = favoriteGameIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    const hasRecents = recentGames.length > 0;
    const hasFavs = favoriteGames.length > 0;

    const recentMarkup = hasRecents
      ? recentGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('')
      : '';

    const favoritesMarkup = hasFavs
      ? favoriteGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('')
      : '';

    const categories = ['racing', 'action', 'puzzle', 'arcade', '2-player'];
    const catCounts = {
      action: GAMES_DATABASE.filter(g => g.category === 'action').length,
      racing: GAMES_DATABASE.filter(g => g.category === 'racing').length,
      puzzle: GAMES_DATABASE.filter(g => g.category === 'puzzle').length,
      arcade: GAMES_DATABASE.filter(g => g.category === 'arcade').length,
      '2-player': GAMES_DATABASE.filter(g => g.category === '2-player' || (Array.isArray(g.tags) && g.tags.includes('2-player')) || Number(g.players) >= 2).length
    };

    const filterPillsMarkup = `
      <div class="bento-filter-bar">
        <div class="filter-pills" role="group" aria-label="Game Category Filters">
          <button type="button" class="category-pill-tab active" data-cat="all" aria-pressed="true">
            <span>${escapeHtml(i18n.t('home.all_games') || 'All Games')}</span>
            <span class="cat-pill-count">${GAMES_DATABASE.length}</span>
          </button>
          ${categories.map(cat => `
            <button type="button" class="category-pill-tab" data-cat="${cat}" aria-pressed="false">
              <span>${escapeHtml((cat === '2-player' ? i18n.t('navigation.two_player') : i18n.t(`common.categories.${cat}`)) || cat)}</span>
              <span class="cat-pill-count">${catCounts[cat] || 0}</span>
            </button>
          `).join('')}
          <button type="button" id="pill-filter-offline" class="category-pill-tab" data-cat="offline" aria-pressed="false">
            <span>${escapeHtml(i18n.t('home.offline_vault') || 'Offline Vault')}</span>
          </button>
        </div>
        <button type="button" id="home-cmd-palette-btn" class="category-pill-tab home-cmd-trigger" aria-haspopup="dialog" aria-expanded="false" aria-controls="command-palette-modal" aria-label="${escapeAttribute(i18n.t('header.command_palette_aria'))}">
          <span>⌘K</span>
          <span>${escapeHtml(i18n.t('header.search_short'))}</span>
        </button>
      </div>
    `;

    const shelvesMarkup = (hasRecents || hasFavs) ? `
      <div class="discovery-shelves-container">
        <section class="carousel-shelf${hasRecents ? '' : ' hidden'}" id="shelf-recent" data-shelf="recent">
          <div class="shelf-header">
            <div class="shelf-title">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
              <span id="shelf-recent-title">${escapeHtml(i18n.t('home.jump_back_in'))}</span>
              <span class="shelf-pill-badge" id="shelf-recent-badge">${recentGames.length}</span>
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
    ` : '';

    return `
      <div class="page-container home-page">
        <div class="home-intro">
          <h1 class="home-intro-title">Free games, right in your browser</h1>
          <p class="home-intro-sub">No download and no account. Play ours, or give the game your AI made a home.</p>
        </div>

        ${renderFeatureSection()}

        <div class="section-title home-starter-title">
          <h2 class="section-title-group">All games</h2>
          <span class="section-meta-count">${GAMES_DATABASE.length} games, free to play</span>
        </div>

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

        ${shelvesMarkup}

        <section class="home-fresh-strip hidden" id="home-fresh-strip" aria-labelledby="home-fresh-title">
          <div class="section-title">
            <h2 class="section-title-group" id="home-fresh-title">Made with AI by players</h2>
            <a href="/explore" data-link class="player-tag">See all</a>
          </div>
          <div class="ugc-row" id="home-fresh-track"></div>
        </section>

        ${renderHomeHero()}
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
      const isRtl = (typeof document !== 'undefined' && document.documentElement.dir === 'rtl') ||
        (typeof i18n !== 'undefined' && i18n.isRTL());
      const scrollAmount = (btn.classList.contains('shelf-prev') ? -340 : 340) * (isRtl ? -1 : 1);
      track.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    };
    document.addEventListener('click', this._shelfNavHandler);

    this._onFavoritesUpdated = () => this._refreshFavoritesShelf();
    this._onRecentGamesUpdated = () => this._refreshRecentShelf();
    window.addEventListener('nexora_favorites_updated', this._onFavoritesUpdated);
    window.addEventListener('nexora_recent_games_updated', this._onRecentGamesUpdated);

    this._bindLoadMore();

    this._heroCleanup = initHomeHero(this.router);
    loadFreshStrip();

    updatePageSEO(
      'NexoraPlay | Free browser games, and a home for games you made with AI',
      'Play free browser games with no download: racing, puzzle, action and 2-player games. Made a game with Claude, ChatGPT or Gemini? Drop the HTML file and get a link to share.',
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

    const homeCmdBtn = document.getElementById('home-cmd-palette-btn');
    if (homeCmdBtn) {
      homeCmdBtn.addEventListener('click', () => {
        if (window.commandPalette) window.commandPalette.open();
        else if (typeof window.openCommandPalette === 'function') window.openCommandPalette();
      });
    }

    if (typeof window !== 'undefined' && window.location && window.location.pathname.endsWith('/create')) {
      setTimeout(() => {
        if (window.cartridgeStudioModal) window.cartridgeStudioModal.open();
        else if (typeof window.openCartridgeStudio === 'function') window.openCartridgeStudio();
      }, 60);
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
      } else if (resolvedCat === '2-player') {
        filtered = sortedCatalog.filter(g =>
          String(g.category || '').toLowerCase() === '2-player' ||
          (Array.isArray(g.tags) && g.tags.some(t => t.toLowerCase() === '2-player')) ||
          Number(g.players) >= 2
        );
      } else if (resolvedCat === 'offline') {
        // Games the service worker has stored for offline play (set by the prefetcher and the player).
        filtered = sortedCatalog.filter(g => {
          try { return localStorage.getItem(`nexora_cached_${g.id}`) === 'true'; } catch (_) { return false; }
        });
      } else {
        filtered = sortedCatalog.filter(g => g.category.toLowerCase() === resolvedCat.toLowerCase());
      }

      const homeGrid = document.getElementById('home-game-grid');
      if (homeGrid) {
        const hasSponsored = Boolean(getActiveSponsoredTile());
        if (resolvedCat === 'offline' && filtered.length === 0) {
          homeGrid.innerHTML = `
            <div class="glass-panel empty-state-panel">
              <h2 class="player-section-subhead">Syncing Offline Vault</h2>
              <p class="player-sheet-body">Games you open are saved here for offline play. Open a game once while online to add it.</p>
            </div>
          `;
          document.querySelector('.load-more-wrapper')?.classList.toggle('hidden', true);
          return;
        }
        homeGrid.innerHTML = filtered.slice(0, resolvedCat === 'all' ? this.visibleCount : filtered.length)
          .map((game, idx) => {
            const cardSize = (resolvedCat === 'all') ? getCardSizeTier(game, hasSponsored) : '1x1';
            return renderGameCard(game, { staggerIndex: idx, cardSize });
          }).join('');
        initGameCards(homeGrid);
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
    if (!Array.isArray(favIds)) favIds = [];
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
    const shelf = document.getElementById('shelf-recent');
    if (!track) return;

    let recentIds = [];
    try { recentIds = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]'); } catch (_) {}
    const recentGames = recentIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);

    if (recentGames.length === 0) {
      if (shelf) shelf.classList.add('hidden');
      track.innerHTML = '';
    } else {
      if (shelf) shelf.classList.remove('hidden');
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
    if (typeof this._heroCleanup === 'function') {
      this._heroCleanup();
      this._heroCleanup = null;
    }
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
