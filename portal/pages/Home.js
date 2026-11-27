/**
 * Nexora Home Page View
 * Premium dashboard landing with crossfade carousel, paginated game grid,
 * touch/swipe support, and shared GameCard components.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards, thumbnailDecoder } from '../components/GameCard.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';
import { Prefetcher } from '../utils/prefetcher.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { QuestManager } from '../utils/questManager.js';

// ── Masonry Grid Sizing Cadence Registry (0 Layout Gaps) ───────────────
const FLAGSHIP_HERO_IDS = new Set([
  'cyber-drifter-2099',
  'neon-knight',
  'cosmic-swarm',
  'laser-path',
  'neon-chess',
  'pixel-gridiron',
  'neon-drift-3d',
  'cyber-runner',
  'galaxy-dash',
  'plasma-assault',
  'tower-defense-neon',
  'singularity-io'
]);

const LANDSCAPE_IDS = new Set([
  'draw-to-smash',
  'quantum-pinball',
  'synthwave-tennis',
  'cyber-rogue',
  'territory-io',
  'stickman-rope',
  'rhythm-tap',
  'neon-strike-force',
  'drive-protocol',
  'neon-moto'
]);

/**
 * Determines card dimension tier ensuring organic rhythmic cadence with 0 layout gaps.
 * @param {Object} game - Game metadata
 * @param {number} index - Position in catalog display
 * @returns {'2x2'|'2x1'|'1x1'} Card size tier
 */
function getCardSizeTier(game, index) {
  // Guarantee a flagship 2x2 anchor tile at index 0 and every 9th slot
  if (index === 0 || (index % 9 === 0 && FLAGSHIP_HERO_IDS.has(game.id))) {
    return '2x2';
  }
  if (index === 4 && FLAGSHIP_HERO_IDS.has(game.id)) {
    return '2x2';
  }
  if (LANDSCAPE_IDS.has(game.id) && index % 4 === 1) {
    return '2x1';
  }
  return '1x1';
}

export class HomeView {
  constructor(params, router) {
    this.params = params;
    this.router = router;

    // Carousel spotlight entries — lead with bright golden-hour showcase worlds
    this.slides = [
      {
        id: "neon-drift-3d",
        title: "Touge Legends 3D",
        desc: "Carve golden-hour coastal mountain switchbacks in classic 3D arcade drift style. Chain turbo powerslides, ignite apex nitro, and climb alpine hairpins.",
        btnText: "Play Now",
        image: "/thumbs/neon-drift-3d-lg.webp",
        thumb: "/thumbs/neon-drift-3d.webp"
      },
      {
        id: "quantum-flapper",
        title: "Aero Flutter",
        desc: "Thread through sunlit limestone and burnished-copper sky gates, chain near-miss passes, and gather golden sun shards.",
        btnText: "Play Now",
        image: "/thumbs/quantum-flapper-lg.webp",
        thumb: "/thumbs/quantum-flapper.webp"
      },
      {
        id: "cyber-runner",
        title: "Velocity Sprint",
        desc: "Dash across twilight skyscraper rooftops! Switch lanes cleanly, leap ventilation gaps, and slide under overhead ducts.",
        btnText: "Play Now",
        image: "/thumbs/cyber-runner-lg.webp",
        thumb: "/thumbs/cyber-runner.webp"
      },
      {
        id: "pixel-gridiron",
        title: "Gridiron Blitz",
        desc: "Read the defense on crisp emerald turf, fire laser slant passes into open pockets, and juke past tacklers for the touchdown.",
        btnText: "Play Now",
        image: "/thumbs/pixel-gridiron-lg.webp",
        thumb: "/thumbs/pixel-gridiron.webp"
      }
    ];

    this.currentSlideIdx = 0;
    this.carouselTimer = null;
    const savedHistoryState = (typeof window !== 'undefined' ? window.history.state : null) || {};
    this.visibleCount = (savedHistoryState.visibleCount && savedHistoryState.visibleCount >= 24) ? savedHistoryState.visibleCount : 24;

    // Touch tracking
    this._touchStartX = 0;
    this._touchStartY = 0;
    this._touchEndX = 0;
    this._touchEndY = 0;

    // Bound handlers for clean removal
    this._onCarouselClick = this._handleCarouselClick.bind(this);
    this._onMouseEnter = this._pauseCarousel.bind(this);
    this._onMouseLeave = this._resumeCarousel.bind(this);
    this._onFocusIn = this._pauseCarousel.bind(this);
    this._onFocusOut = (e) => {
      const hero = document.getElementById('home-carousel');
      if (hero && !hero.contains(e.relatedTarget) && !hero.matches(':hover')) {
        this._resumeCarousel();
      }
    };
    this._onTouchStart = this._handleTouchStart.bind(this);
    this._onTouchEnd = this._handleTouchEnd.bind(this);
  }

  // ── Carousel Navigation ──────────────────────────────────────────────

  _setActiveSlide(index) {
    this.currentSlideIdx = index;
    const hero = document.querySelector('.carousel-hero');
    if (!hero) return;

    // Clean, contained transitions with zero 3D bleed outside container
    const slides = hero.querySelectorAll('.carousel-slide');
    slides.forEach((slide, i) => {
      const isActive = i === index;
      slide.classList.toggle('active', isActive);
      slide.setAttribute('aria-hidden', isActive ? 'false' : 'true');
      
      const offset = i - index;
      slide.style.opacity = isActive ? '1' : '0';
      slide.style.pointerEvents = isActive ? 'auto' : 'none';
      slide.style.visibility = isActive ? 'visible' : 'hidden';
      slide.style.zIndex = isActive ? '10' : '1';
      
      // Instant, crisp slide switch for content; background zooms smoothly
      const tx = offset === 0 ? '0%' : (offset > 0 ? '18px' : '-18px');
      const scale = isActive ? '1' : '0.985';
      slide.style.transform = `translateX(${tx}) scale(${scale})`;
    });

    // Toggle active class & pressed state on dots
    hero.querySelectorAll('.carousel-dot').forEach((dot, i) => {
      const isActive = i === index;
      dot.classList.toggle('active', isActive);
      dot.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  _goToSlide(index) {
    this._setActiveSlide(index);
    this._resetCarouselTimer();
  }

  _nextSlide() {
    this._goToSlide((this.currentSlideIdx + 1) % this.slides.length);
  }

  _prevSlide() {
    this._goToSlide((this.currentSlideIdx - 1 + this.slides.length) % this.slides.length);
  }

  // ── Auto-advance Timer ────────────────────────────────────────────────

  _resetCarouselTimer() {
    if (this.carouselTimer) clearInterval(this.carouselTimer);
    this.carouselTimer = setInterval(() => {
      this._nextSlide();
    }, 6000);
  }

  _pauseCarousel() {
    if (this.carouselTimer) {
      clearInterval(this.carouselTimer);
      this.carouselTimer = null;
    }
  }

  _resumeCarousel() {
    this._resetCarouselTimer();
  }

  // ── Event Delegation ──────────────────────────────────────────────────

  /**
   * Single click handler on the carousel hero — uses data attributes
   * to determine action instead of window globals.
   */
  _handleCarouselClick(e) {
    const dot = e.target.closest('[data-carousel-dot]');
    if (dot) {
      const idx = parseInt(dot.dataset.carouselDot, 10);
      if (!isNaN(idx)) this._goToSlide(idx);
      return;
    }

    const arrow = e.target.closest('[data-carousel-dir]');
    if (arrow) {
      e.preventDefault();
      if (arrow.dataset.carouselDir === 'prev') {
        this._prevSlide();
      } else {
        this._nextSlide();
      }
    }
  }

  // ── Touch / Swipe Support ─────────────────────────────────────────────

  _handleTouchStart(e) {
    this._touchStartX = e.changedTouches[0].screenX;
    this._touchStartY = e.changedTouches[0].screenY;
    this._pauseCarousel();
  }

  _handleTouchEnd(e) {
    this._touchEndX = e.changedTouches[0].screenX;
    this._touchEndY = e.changedTouches[0].screenY;
    const deltaX = this._touchStartX - this._touchEndX;
    const deltaY = this._touchStartY - this._touchEndY;
    // Only advance slide if horizontal swipe exceeds vertical scroll (prevent gesture hijacking)
    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX > 0) {
        this._nextSlide();
      } else {
        this._prevSlide();
      }
    }
    this._resumeCarousel();
  }

  // ── Render ────────────────────────────────────────────────────────────

  async render() {
    const slidesMarkup = this.slides.map((slide, i) => `
      <div class="carousel-slide${i === 0 ? ' active' : ''}" aria-hidden="${i === 0 ? 'false' : 'true'}" style="position: absolute; inset: 0; width: 100%; height: 100%; opacity: ${i === 0 ? '1' : '0'}; pointer-events: ${i === 0 ? 'auto' : 'none'}; visibility: ${i === 0 ? 'visible' : 'hidden'};">
        <div class="carousel-bg-image" style="background-image: url('${slide.image}');"></div>
        <div class="carousel-gradient-overlay"></div>
        <div class="carousel-showcase-stage" aria-hidden="true">
          <img src="${slide.thumb || `/thumbs/${slide.id}.webp`}" alt="" width="400" height="300" loading="eager" decoding="async" class="carousel-showcase-img" />
        </div>
        <div class="carousel-content">
          <span class="carousel-label">★ ${escapeHtml(i18n.t('home.featured_game').toUpperCase())}</span>
          <h1 class="carousel-title">${slide.title}</h1>
          <p class="carousel-desc">${slide.desc}</p>
          <div style="margin-top: 6px;">
            <a href="/game/${slide.id}" data-link class="btn-cyber btn-carousel-play">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" style="flex-shrink:0;"><path d="M8 5v14l11-7z"/></svg>
              ${escapeHtml(i18n.t('home.play_now'))}
            </a>
          </div>
        </div>
      </div>
    `).join('');

    // Dot navigation (WCAG 2.1.1 native interactive buttons)
    const dotsMarkup = this.slides.map((slide, i) => `
      <button type="button"
              class="carousel-dot${i === 0 ? ' active' : ''}" 
              data-carousel-dot="${i}" 
              aria-label="Slide ${i + 1}: ${escapeAttribute(slide.title)}"
              aria-pressed="${i === 0 ? 'true' : 'false'}"
              title="Slide ${i + 1}"></button>
    `).join('');

    // Paginated game cards using shared component with dynamic masonry cadence (R2)
    const sortedGames = RecommendationEngine.sortGamesByAffinity(GAMES_DATABASE);
    const availableGames = sortedGames;
    const gamesToShow = availableGames.slice(0, this.visibleCount);
    const hasMore = availableGames.length > this.visibleCount;
    const gameCardsArray = gamesToShow.map((game, i) => {
      const cardSize = getCardSizeTier(game, i);
      return renderGameCard(game, { staggerIndex: i, cardSize });
    });
    const gameCardsMarkup = gameCardsArray.join('');

    // Persistent Shelves: Recently Played & Pinned Favorites (R2)
    let recentGameIds = [];
    let favoriteGameIds = [];
    try {
      recentGameIds = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
      favoriteGameIds = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
    } catch (e) {
      recentGameIds = [];
      favoriteGameIds = [];
    }

    const recentGames = recentGameIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    const favoriteGames = favoriteGameIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);

    const hasRecents = recentGames.length > 0;
    const hasFavs = favoriteGames.length > 0;

    const defaultTrendingIds = ['cyber-runner', 'quantum-flapper', 'galaxy-dash', 'neon-drift-3d', 'grid-overload', 'laser-path'];
    let trendingGames = RecommendationEngine.getTrendingGames(GAMES_DATABASE, 6);
    if (!trendingGames || trendingGames.length === 0) {
      trendingGames = defaultTrendingIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    }

    const recentMarkup = (hasRecents ? recentGames : trendingGames)
      .map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' }))
      .join('');

    const favoritesMarkup = hasFavs
      ? favoriteGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('')
      : '';

    // Shelves container is ALWAYS rendered to ensure target track nodes exist for reactive events
    const shelvesMarkup = `
      <div class="discovery-shelves-container">
        <!-- Shelf 1: Continue Playing / Trending Top Picks -->
        <section class="carousel-shelf" id="shelf-recent" data-shelf="recent">
          <div class="shelf-header">
            <div class="shelf-title">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="var(--accent-cyan)"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
              <span id="shelf-recent-title">${hasRecents ? escapeHtml(i18n.t('home.jump_back_in').toUpperCase()) : `🔥 ${escapeHtml(i18n.t('home.trending_picks').toUpperCase())}`}</span>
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

        <!-- Shelf 2: Pinned Favorites (Hidden until games are favorited) -->
        <section class="carousel-shelf" id="shelf-favorites" data-shelf="favorites" style="${hasFavs ? '' : 'display: none;'}">
          <div class="shelf-header">
            <div class="shelf-title">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="#fbbf24" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
              <span>${escapeHtml(i18n.t('home.favorites').toUpperCase())}</span>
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

    // Quick filter pills with category game counts & glassmorphic styling
    const categories = ['action', 'racing', 'puzzle', 'arcade'];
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
      <div class="filter-pills glass-category-bar" role="group" aria-label="Game Category Filters" style="display: flex; gap: 10px; margin-bottom: 24px; flex-wrap: wrap; align-items: center;">
        <button type="button" id="home-cmd-palette-btn" class="category-pill-tab category-pill-cmd" aria-label="${escapeAttribute(i18n.t('common.quick_search'))}" aria-haspopup="dialog" aria-expanded="false" aria-controls="command-palette-modal">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
          <span>${escapeHtml(i18n.t('common.quick_search').toUpperCase())}</span>
          <kbd style="font-size: 0.68rem; opacity: 0.75; background: rgba(255,255,255,0.1); padding: 1px 6px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.14);">Ctrl K</kbd>
        </button>
        <button type="button" class="category-pill-tab active" data-cat="all" aria-pressed="true" style="cursor: pointer;">
          <span>${escapeHtml(i18n.t('home.all_games').toUpperCase())}</span>
          <span class="cat-pill-count">${GAMES_DATABASE.length}</span>
        </button>
        <button type="button" class="category-pill-tab" data-cat="offline" id="pill-filter-offline" aria-pressed="false" style="cursor: pointer;">
          <span>⚡ ${escapeHtml(i18n.getLocale() === 'en' ? 'PLAY OFFLINE' : i18n.t('home.offline_vault').toUpperCase())}</span>
          ${offlineCachedCount > 0 ? `<span class="cat-pill-count" id="pill-offline-count">${offlineCachedCount}</span>` : `<span class="cat-pill-count" id="pill-offline-count" style="display:none;">0</span>`}
        </button>
        ${categories.map(cat => `
          <button type="button" class="category-pill-tab" data-cat="${cat}" aria-pressed="false" style="cursor: pointer;">
            <span>${escapeHtml(i18n.t(`common.categories.${cat}`).toUpperCase())}</span>
            <span class="cat-pill-count">${catCounts[cat] || 0}</span>
          </button>
        `).join('')}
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
      <div class="glass-panel quests-banner" style="margin-bottom: 20px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; gap: 16px;">
        <div>
          <h3 style="margin: 0; font-size: 1rem; color: var(--text-high);">${escapeHtml(i18n.t('home.quests_banner_title'))}</h3>
          <p style="margin: 2px 0 0 0; font-size: 0.85rem; color: var(--text-medium);">${escapeHtml(questSummaryText)}</p>
        </div>
        <button type="button" id="home-open-quests-btn" class="btn-cyber" aria-haspopup="dialog" aria-expanded="false" aria-controls="daily-quests-modal" style="padding: 8px 16px; flex-shrink: 0;">${escapeHtml(i18n.t('home.open_quests'))}</button>
      </div>
    `;

    const curatedMarkup = `
        <div class="section-title" style="margin-top: 32px;">
          <span style="display: flex; align-items: center; gap: 8px;">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/></svg>
            ${escapeHtml(i18n.t('home.curated_playlists').toUpperCase())}
          </span>
        </div>
        <div class="curated-playlists" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; margin-bottom: 32px;">
          <div class="glass-panel" style="padding: 16px; border-radius: var(--radius-md);">
            <h4 style="margin: 0 0 8px 0; color: var(--accent-magenta);">Trending Speed Demons</h4>
            <p style="font-size: 0.85rem; color: var(--text-dim); margin-bottom: 12px;">The fastest racing games on the platform.</p>
            <a href="/category/racing" data-link class="btn-cyber-3d" style="width: 100%; text-align: center;">View Playlist</a>
          </div>
          <div class="glass-panel" style="padding: 16px; border-radius: var(--radius-md);">
            <h4 style="margin: 0 0 8px 0; color: var(--accent-cyan);">Mind Benders</h4>
            <p style="font-size: 0.85rem; color: var(--text-dim); margin-bottom: 12px;">Top-rated puzzle games to test your logic.</p>
            <a href="/category/puzzle" data-link class="btn-cyber-3d" style="width: 100%; text-align: center;">View Playlist</a>
          </div>
          <div class="glass-panel" style="padding: 16px; border-radius: var(--radius-md);">
            <h4 style="margin: 0 0 8px 0; color: var(--accent-pink);">Combat & Action Arena</h4>
            <p style="font-size: 0.85rem; color: var(--text-dim); margin-bottom: 12px;">High-octane action and reflex challenges.</p>
            <a href="/category/action" data-link class="btn-cyber-3d" style="width: 100%; text-align: center;">View Playlist</a>
          </div>
        </div>
    `;

    return `
      <div class="page-container" style="position: relative;">
        <!-- Viewport-Fixed Particle Canvas Background (Caps VRAM < 1.5MB) -->
        <canvas id="home-particles-bg" aria-hidden="true" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: -1; pointer-events: none; opacity: 0.4;"></canvas>

        <!-- Carousel Hero Container -->
        <div class="carousel-hero" id="home-carousel" role="region" aria-roledescription="carousel" aria-label="Featured Games">
          ${slidesMarkup}

          <div class="carousel-dot-nav" role="group" aria-label="Featured Game Slides">
            ${dotsMarkup}
          </div>

          <button type="button" class="carousel-arrow carousel-arrow--prev" data-carousel-dir="prev" aria-label="Previous Slide" title="Previous Slide">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
          </button>
          <button type="button" class="carousel-arrow carousel-arrow--next" data-carousel-dir="next" aria-label="Next Slide" title="Next Slide">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
          </button>
        </div>

        ${questsBanner}

        ${shelvesMarkup ? `${shelvesMarkup}<hr class="section-divider">` : ''}
        
        <div class="section-title">
          <span style="display: flex; align-items: center; gap: 8px;">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
            🔥 ${escapeHtml(i18n.getLocale() === 'en' ? 'Popular & Trending Games' : i18n.t('home.trending_picks'))}
          </span>
        </div>
        
        ${filterPillsMarkup}

        <div class="game-grid" id="home-game-grid">
          ${gameCardsMarkup}
        </div>

        ${curatedMarkup}

        ${hasMore ? `
          <div class="load-more-wrapper">
            <button type="button" class="btn-cyber-3d" id="load-more-btn">
              ${escapeHtml(i18n.t('home.load_more').toUpperCase())}
              <span style="font-weight:400;opacity:0.6;">(${GAMES_DATABASE.length - this.visibleCount} remaining)</span>
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }

  // ── Init ──────────────────────────────────────────────────────────────

  init(options = {}) {
    const { isPopState = false } = options;
    if (!isPopState) {
      // Scroll to top only on fresh page mounts
      const viewport = document.querySelector('.main-viewport');
      if (viewport) viewport.scrollTop = 0;
    }

    // ── Carousel setup ──
    const carousel = document.getElementById('home-carousel');
    if (carousel) {
      // Event delegation for dots and arrows
      carousel.addEventListener('click', this._onCarouselClick);

      // Pause on hover AND keyboard focus (WCAG 2.2.2)
      carousel.addEventListener('mouseenter', this._onMouseEnter);
      carousel.addEventListener('mouseleave', this._onMouseLeave);
      carousel.addEventListener('focusin', this._onFocusIn);
      carousel.addEventListener('focusout', this._onFocusOut);

      // Touch/swipe support
      carousel.addEventListener('touchstart', this._onTouchStart, { passive: true });
      carousel.addEventListener('touchend', this._onTouchEnd, { passive: true });

      // Start auto-advance
      this._resetCarouselTimer();
      
      // Force initial layout calculate
      setTimeout(() => this._setActiveSlide(0), 50);
    }

    // ── 3D Particle System ──
    this.initParticles();

    // ── Game cards: stagger + 3D tilt ──
    const grid = document.querySelector('.game-grid');
    if (grid) initGameCards(grid);
    
    const trendingScroller = document.getElementById('trending-scroller');
    if (trendingScroller) initGameCards(trendingScroller);

    const recentTrack = document.getElementById('shelf-recent-track');
    if (recentTrack) initGameCards(recentTrack);

    const favTrack = document.getElementById('shelf-fav-track');
    if (favTrack) initGameCards(favTrack);

    // ── Shelves smooth scroll chevrons (R2) ──
    this._shelfNavHandler = (e) => {
      const btn = e.target.closest('.shelf-nav-btn');
      if (!btn) return;
      e.preventDefault();
      const targetId = btn.dataset.target;
      const track = document.getElementById(targetId);
      if (!track) return;
      const isPrev = btn.classList.contains('shelf-prev');
      const scrollAmount = isPrev ? -340 : 340;
      track.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    };
    document.addEventListener('click', this._shelfNavHandler);

    // ── Reactive real-time updates for Shelves (R2) ──
    this._onFavoritesUpdated = () => this._refreshFavoritesShelf();
    this._onRecentGamesUpdated = () => this._refreshRecentShelf();
    window.addEventListener('nexora_favorites_updated', this._onFavoritesUpdated);
    window.addEventListener('nexora_recent_games_updated', this._onRecentGamesUpdated);

    // ── Load More button ──
    this._bindLoadMore();

    // ── SEO ──
    updatePageSEO(
      'NexoraPlay | Play Free HTML5 Games Online (Instant Play)',
      'Play 50+ highly responsive, premium HTML5 games instantly with no downloads and no pop-ups. Mobile-friendly, instant play!',
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": "NexoraPlay",
        "url": "https://nexoraplay.com",
        "potentialAction": {
          "@type": "SearchAction",
          "target": "https://nexoraplay.com/search?q={search_term_string}",
          "query-input": "required name=search_term_string"
        }
      }
    );

    const cmdBtn = document.getElementById('home-cmd-palette-btn');
    if (cmdBtn) {
        cmdBtn.addEventListener('click', () => {
            if (window.commandPalette) window.commandPalette.open();
        });
    }

    const questsBtn = document.getElementById('home-open-quests-btn');
    if (questsBtn) {
        questsBtn.addEventListener('click', () => {
            if (window.dailyQuestsModal) window.dailyQuestsModal.open();
        });
    }

    // In-place category pill filtering with sessionStorage + history.state restoration (Blueprint PQ-12, DEF-40-06)
    const pills = document.querySelectorAll('.filter-pills .category-pill-tab[data-cat]');
    const applyCategoryFilter = (cat, { persist = true } = {}) => {
      const targetPill = Array.from(pills).find(p => p.dataset.cat === cat) || Array.from(pills).find(p => p.dataset.cat === 'all');
      const resolvedCat = targetPill ? targetPill.dataset.cat : 'all';

      pills.forEach(p => {
        const isCurrent = p.dataset.cat === resolvedCat;
        if (isCurrent) p.classList.add('active');
        else p.classList.remove('active');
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
          const isCached = localStorage.getItem(`nexora_cached_${g.id}`) === 'true' ||
            localStorage.getItem(`nexora_offline_${g.id}`) === 'true' ||
            Boolean(Prefetcher.prefetchedUrls && Prefetcher.prefetchedUrls.has(gameSrc)) ||
            vaultSynced;
          return isCached;
        });
      } else {
        filtered = sortedCatalog.filter(g => g.category.toLowerCase() === resolvedCat.toLowerCase());
      }

      const homeGrid = document.getElementById('home-game-grid');
      if (homeGrid) {
        if (resolvedCat === 'offline' && filtered.length === 0) {
          homeGrid.innerHTML = `
            <div class="empty-shelf-notice" style="grid-column: 1 / -1; text-align: center; padding: 48px 24px; color: var(--text-dim);">
              <p style="font-size: 1.1rem; font-weight: 700; color: #fff; margin-bottom: 8px;">Syncing Offline Vault...</p>
              <p style="font-size: 0.9rem;">Games are automatically cached in the background when connected to Wi-Fi.</p>
            </div>
          `;
          // Probe real CacheStorage entries and trigger sync if empty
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
              if (badge) badge.textContent = found.length > 0 ? String(found.length) : '';
              if (found.length > 0 && document.getElementById('home-game-grid') && document.querySelector('.category-pill-tab.active')?.dataset.cat === 'offline') {
                applyCategoryFilter('offline', { persist: false });
              } else if (found.length === 0) {
                Prefetcher.syncAllGames(GAMES_DATABASE, { force: true });
              }
            }).catch(() => {});
          }
        } else {
          homeGrid.innerHTML = filtered.slice(0, resolvedCat === 'all' ? this.visibleCount : filtered.length)
            .map((game, idx) => {
              const cardSize = (resolvedCat === 'all') ? getCardSizeTier(game, idx) : '1x1';
              return renderGameCard(game, { staggerIndex: idx, cardSize });
            }).join('');
          initGameCards(homeGrid);
        }
      }

      const loadMoreWrapper = document.querySelector('.load-more-wrapper');
      if (loadMoreWrapper) {
        loadMoreWrapper.style.display = (resolvedCat === 'all' && this.visibleCount < GAMES_DATABASE.length) ? 'flex' : 'none';
      }
    };

    pills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        e.preventDefault();
        applyCategoryFilter(pill.dataset.cat, { persist: true });
      });
    });

    // Restore active category pill on Back navigation (DEF-40-06)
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

    // Handle ?filter=offline or #vault shortcut routing (DEF-P1-07)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash;
      if (urlParams.get('filter') === 'offline' || hash === '#vault') {
        const offlinePill = document.getElementById('pill-filter-offline') || document.querySelector('.category-pill-tab[data-cat="offline"]');
        if (offlinePill) {
          offlinePill.click();
        }
      }

      // Handle ?action=quests shortcut routing from Web App Manifest (DEF-PWA-06)
      if (urlParams.get('action') === 'quests') {
        if (!isPopState) {
          try {
            const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
            window.history.replaceState({ ...state }, '', '/');
          } catch (_) {}
        }
        setTimeout(() => {
          if (window.dailyQuestsModal && typeof window.dailyQuestsModal.open === 'function') {
            window.dailyQuestsModal.open();
          } else if (typeof window.openDailyQuests === 'function') {
            window.openDailyQuests();
          } else {
            const questsBadge = document.getElementById('header-quests-badge');
            if (questsBadge) questsBadge.click();
          }
        }, 300);
      }

      // Handle ?action=shuffle shortcut routing
      if (urlParams.get('action') === 'shuffle') {
        if (!isPopState) {
          try {
            const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
            window.history.replaceState({ ...state }, '', '/');
          } catch (_) {}
        }
        setTimeout(() => {
          const shuffleBtn = document.getElementById('header-mystery-shuffle-btn');
          if (shuffleBtn) shuffleBtn.click();
        }, 300);
      }

      // Handle ?action=favorites shortcut routing (DEF-ROUT-03, DEF-21-02)
      if (!isPopState && urlParams.get('action') === 'favorites') {
        try {
          const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
          window.history.replaceState({ ...state }, '', '/');
        } catch (_) {}
        if (this.router && typeof this.router.navigateTo === 'function') {
          this.router.navigateTo('/favorites');
        } else {
          window.location.href = '/favorites';
        }
      }
    } catch (_) {}

  }

  /**
   * Binds the load-more button. On click, increases visibleCount,
   * appends new cards, re-inits their effects, and updates/removes the button.
   */
  _bindLoadMore() {
    const btn = document.getElementById('load-more-btn');
    if (!btn) return;

    btn.addEventListener('click', () => {
      const prevCount = this.visibleCount;
      this.visibleCount = Math.min(this.visibleCount + 24, GAMES_DATABASE.length);
      try {
        const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
        window.history.replaceState({ ...state, visibleCount: this.visibleCount }, '', window.location.href);
      } catch (_) {}

      const sortedGames = RecommendationEngine.sortGamesByAffinity(GAMES_DATABASE);
      const availableGames = sortedGames;
      const newGames = availableGames.slice(prevCount, this.visibleCount);
      const grid = document.querySelector('.game-grid');
      if (grid && newGames.length) {
        const fragment = document.createRange().createContextualFragment(
          newGames.map((game, i) => {
            const cardSize = getCardSizeTier(game, prevCount + i);
            return renderGameCard(game, { staggerIndex: i, cardSize });
          }).join('')
        );
        grid.appendChild(fragment);
        initGameCards(grid);
      }

      // Update or remove the load-more button
      const remaining = availableGames.length - this.visibleCount;
      if (remaining <= 0) {
        btn.closest('.load-more-wrapper')?.remove();
      } else {
        btn.innerHTML = `${escapeHtml(i18n.t('home.load_more').toUpperCase())} <span style="font-weight:400;opacity:0.6;">(${remaining} remaining)</span>`;
      }
    });
  }

  // ── Reactive Shelf Updaters (R2) ──────────────────────────────────────────

  _refreshFavoritesShelf() {
    const shelf = document.getElementById('shelf-favorites');
    const track = document.getElementById('shelf-fav-track');
    const badge = document.getElementById('shelf-favorites-badge');
    if (!track) return;

    let favIds = [];
    try {
      favIds = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
    } catch (e) {
      favIds = [];
    }

    const favGames = favIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    if (badge) badge.textContent = favGames.length;

    if (favGames.length === 0) {
      if (shelf) shelf.style.display = 'none';
      track.innerHTML = '';
    } else {
      if (shelf) shelf.style.display = '';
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
    try {
      recentIds = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
    } catch (e) {
      recentIds = [];
    }

    const recentGames = recentIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);

    if (recentGames.length === 0) {
      const defaultTrendingIds = ['cyber-runner', 'quantum-flapper', 'galaxy-dash', 'neon-drift-3d', 'grid-overload', 'laser-path'];
      const trendingGames = defaultTrendingIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
      if (badge) badge.textContent = i18n.t('home.hot_badge');
      if (titleEl) titleEl.textContent = `🔥 ${i18n.t('home.trending_picks').toUpperCase()}`;
      track.innerHTML = trendingGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('');
      initGameCards(track);
    } else {
      if (badge) badge.textContent = recentGames.length;
      if (titleEl) titleEl.textContent = i18n.t('home.jump_back_in').toUpperCase();
      track.innerHTML = recentGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('');
      initGameCards(track);
    }
  }

  // ── 3D Particle Canvas (DEF-BOOT-10) ────────────────────────────────────
  initParticles() {
    const canvas = document.getElementById('home-particles-bg');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const particles = [];
    const count = window.innerWidth > 768 ? 60 : 30;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2 + 0.5,
        dx: (Math.random() - 0.5) * 0.5,
        dy: (Math.random() - 0.5) * 0.5,
        alpha: Math.random() * 0.5 + 0.1
      });
    }

    this.particleAnimation = null;
    let isVisible = true;

    const animate = () => {
      if (!isVisible || document.hidden) {
        this.particleAnimation = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = 'rgba(0, 243, 255, 0.8)';
      
      particles.forEach(p => {
        p.x += p.dx;
        p.y += p.dy;
        
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      this.particleAnimation = requestAnimationFrame(animate);
    };

    // Pause RAF when canvas scrolled out of viewport
    if ('IntersectionObserver' in window) {
      this._particleObserver = new IntersectionObserver(([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !this.particleAnimation && !document.hidden) {
          this.particleAnimation = requestAnimationFrame(animate);
        }
      }, { threshold: 0.05 });
      this._particleObserver.observe(canvas);
    } else {
      animate();
    }

    this._particleVisibilityHandler = () => {
      if (!document.hidden && isVisible && !this.particleAnimation) {
        this.particleAnimation = requestAnimationFrame(animate);
      }
    };
    document.addEventListener('visibilitychange', this._particleVisibilityHandler);

    // Debounced window resize handler to prevent layout thrashing
    let resizeTimer = null;
    this._resizeHandler = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width;
        canvas.height = height;
      }, 150);
    };
    window.addEventListener('resize', this._resizeHandler, { passive: true });
  }

  // ── Unmount ────────────────────────────────────────────────────────────

  unmount() {
    // Clear auto-advance timer
    if (this.carouselTimer) {
      clearInterval(this.carouselTimer);
      this.carouselTimer = null;
    }

    // Remove carousel event listeners
    const carousel = document.getElementById('home-carousel');
    if (carousel) {
      carousel.removeEventListener('click', this._onCarouselClick);
      carousel.removeEventListener('mouseenter', this._onMouseEnter);
      carousel.removeEventListener('mouseleave', this._onMouseLeave);
      carousel.removeEventListener('focusin', this._onFocusIn);
      carousel.removeEventListener('focusout', this._onFocusOut);
      carousel.removeEventListener('touchstart', this._onTouchStart);
      carousel.removeEventListener('touchend', this._onTouchEnd);
    }

    // Remove shelf navigation delegated listener
    if (this._shelfNavHandler) {
      document.removeEventListener('click', this._shelfNavHandler);
      this._shelfNavHandler = null;
    }

    // Remove reactive shelf event listeners
    if (this._onFavoritesUpdated) {
      window.removeEventListener('nexora_favorites_updated', this._onFavoritesUpdated);
      this._onFavoritesUpdated = null;
    }
    if (this._onRecentGamesUpdated) {
      window.removeEventListener('nexora_recent_games_updated', this._onRecentGamesUpdated);
      this._onRecentGamesUpdated = null;
    }

    // Stop particle animation
    if (this.particleAnimation) {
      cancelAnimationFrame(this.particleAnimation);
      this.particleAnimation = null;
    }
    if (this._particleObserver) {
      this._particleObserver.disconnect();
      this._particleObserver = null;
    }
    if (this._particleVisibilityHandler) {
      document.removeEventListener('visibilitychange', this._particleVisibilityHandler);
      this._particleVisibilityHandler = null;
    }
    if (this._resizeHandler) {
      window.removeEventListener('resize', this._resizeHandler);
      this._resizeHandler = null;
    }

    // Drain thumbnail decode queue and disconnect card observers (Domain 28)
    thumbnailDecoder.clear();
  }

  destroy() {
    this.unmount();
  }
}
