/**
 * Nexora Home Page View
 * Premium dashboard landing with crossfade carousel, paginated game grid,
 * touch/swipe support, and shared GameCard components.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';

// ── Masonry Grid Sizing Cadence Registry (0 Layout Gaps) ───────────────
const FLAGSHIP_HERO_IDS = new Set([
  'cyber-runner',     // Flagship 1 (Action)
  'quantum-flapper',  // Flagship 2 (Arcade)
  'galaxy-dash',      // Flagship 3 (Arcade)
  'neon-drift-3d',    // Flagship 4 (Racing)
  'neon-drops',       // Flagship 5 (Puzzle)
  'grid-overload'     // Platform Spotlight Hero
]);

const LANDSCAPE_IDS = new Set([
  'neon-knight',
  'cyber-drifter-2099',
  'neon-pulse',
  'drive-protocol',
  'cosmic-swarm',
  'laser-path',
  'cyber-rogue'
]);

/**
 * Determines card dimension tier ensuring organic rhythmic cadence with 0 layout gaps.
 * @param {Object} game - Game metadata
 * @param {number} index - Position in catalog display
 * @returns {'2x2'|'2x1'|'1x1'} Card size tier
 */
function getCardSizeTier(game, index) {
  // Primary Flagship Heroes placed at rhythm positions (0, 7, 14, 21...)
  if (FLAGSHIP_HERO_IDS.has(game.id) && (index % 7 === 0 || index === 0)) {
    return '2x2';
  }
  // Secondary Landscape Banners placed at offset rhythm positions (3, 10, 17...) or matching IDs
  if (LANDSCAPE_IDS.has(game.id) || (index % 7 === 3)) {
    return '2x1';
  }
  return '1x1';
}

export class HomeView {
  constructor(params, router) {
    this.params = params;
    this.router = router;

    // Carousel spotlight entries
    this.slides = [
      {
        id: "grid-overload",
        title: "GRID OVERLOAD",
        desc: "Neural survivors combat arena. Defeat swarms of virus bugs, harvest glowing green XP cores, and dynamically level up to choose mutator weapon expansions like orbital shield rings or plasma blast rounds!",
        btnText: "Launch Arena: Grid Overload",
        image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80"
      },
      {
        id: "laser-path",
        title: "LASER PATH",
        desc: "Research-baked drawing physics slinger puzzle. Draw glowing vector elastic paths to guide energy sphere targets safely to goals. Avoid Snapping matrices!",
        btnText: "Deploy Slinger: Laser Path",
        image: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80"
      },
      {
        id: "quantum-flapper",
        title: "QUANTUM FLAPPER",
        desc: "Flagship physics gravity flapper cruiser. Fly glowing spacecraft through dangerous moving laser gate matrices. Near-miss events trigger extreme adrenaline double multipliers!",
        btnText: "Launch Cruiser: Quantum Flapper",
        image: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80"
      },
      {
        id: "neon-pulse",
        title: "NEON PULSE",
        desc: "Concentric rhythm reflex tapping challenger. Tap target targets the millisecond expanding circles overlap. Synchronizes rich programmatic retro audio chords!",
        btnText: "Synapse Rhythm: Neon Pulse",
        image: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80"
      }
    ];

    this.currentSlideIdx = 0;
    this.carouselTimer = null;
    this.visibleCount = 24;

    // Touch tracking
    this._touchStartX = 0;
    this._touchEndX = 0;

    // Bound handlers for clean removal
    this._onCarouselClick = this._handleCarouselClick.bind(this);
    this._onMouseEnter = this._pauseCarousel.bind(this);
    this._onMouseLeave = this._resumeCarousel.bind(this);
    this._onTouchStart = this._handleTouchStart.bind(this);
    this._onTouchEnd = this._handleTouchEnd.bind(this);
  }

  // ── Carousel Navigation ──────────────────────────────────────────────

  _setActiveSlide(index) {
    this.currentSlideIdx = index;
    const hero = document.querySelector('.carousel-hero');
    if (!hero) return;

    // Apply Coverflow 3D transforms based on index distance
    const slides = hero.querySelectorAll('.carousel-slide');
    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === index);
      
      let offset = i - index;
      if (offset < -1) offset = -1;
      if (offset > 1) offset = 1;
      
      const isMobile = window.innerWidth <= 768;
      const translateX = isMobile ? offset * 60 : offset * 35; // %
      const translateZ = Math.abs(offset) * -200; // px
      const rotateY = offset * -25; // deg
      const opacity = offset === 0 ? 1 : 0.4;
      const zIndex = offset === 0 ? 10 : 1;

      slide.style.transform = `translateX(${translateX}%) translateZ(${translateZ}px) rotateY(${rotateY}deg)`;
      slide.style.opacity = opacity;
      slide.style.zIndex = zIndex;
    });

    // Toggle active class on dots
    hero.querySelectorAll('.carousel-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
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
    this._pauseCarousel();
  }

  _handleTouchEnd(e) {
    this._touchEndX = e.changedTouches[0].screenX;
    const delta = this._touchStartX - this._touchEndX;
    if (Math.abs(delta) > 50) {
      if (delta > 0) {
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
      <div class="carousel-slide${i === 0 ? ' active' : ''}" style="position: absolute; width: 100%; height: 100%; transition: transform 0.6s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.6s ease; transform-origin: center center;">
        <div class="carousel-bg-image" style="background-image: url('${slide.image}');"></div>
        <div class="carousel-glow-line"></div>
        <div class="carousel-gradient-overlay"></div>
        <div class="carousel-content" style="transform: translateZ(30px);">
          <span class="carousel-label">[ PLATFORM SPOTLIGHT SYSTEMS ]</span>
          <h1 class="carousel-title">${slide.title}</h1>
          <p class="carousel-desc">${slide.desc}</p>
          <div>
            <a href="/game/${slide.id}" data-link class="btn-cyber">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style="flex-shrink:0;"><path d="M8 5v14l11-7z"/></svg>
              ${slide.btnText}
            </a>
          </div>
        </div>
      </div>
    `).join('');

    // Dot navigation
    const dotsMarkup = this.slides.map((_, i) => `
      <div class="carousel-dot${i === 0 ? ' active' : ''}" 
           data-carousel-dot="${i}" 
           title="Slide ${i + 1}"></div>
    `).join('');

    // Paginated game cards using shared component with dynamic masonry cadence (R2)
    const sortedGames = RecommendationEngine.sortGamesByAffinity(GAMES_DATABASE);
    const availableGames = navigator.onLine ? sortedGames : sortedGames.filter(g => localStorage.getItem(`nexora_cached_${g.id}`));
    const gamesToShow = availableGames.slice(0, this.visibleCount);
    const hasMore = availableGames.length > this.visibleCount;
    const gameCardsArray = gamesToShow.map((game, i) => {
      const cardSize = getCardSizeTier(game, i);
      return renderGameCard(game, { staggerIndex: i, cardSize });
    });
    // Inject Grid Ad Slot at position 4 styled as a cyberpunk panel
    const homeAdMarkup = `
      <div class="ad-cyber-frame ad-slot-grid" id="aads-home-container" style="width: 100%; height: 100%;">
        <div class="ad-cyber-corners"></div>
        <div class="ad-cyber-header">
          <span>[ SECURE ADS NODE ]</span>
          <div style="display: flex; align-items: center; gap: 6px;">
            <span class="ad-cyber-header-dot"></span>
            <span>LIVE</span>
          </div>
        </div>
        <div id="aads-home-slot" style="display: flex; align-items: center; justify-content: center; width: 100%; height: 100%;">
          <span style="font-family: 'Courier New', monospace; font-size: 0.65rem; color: var(--text-medium); opacity: 0.6;">SCANNING DATA CONSOLE...</span>
        </div>
      </div>
    `;

    if (gameCardsArray.length >= 4) {
      gameCardsArray.splice(4, 0, homeAdMarkup);
    } else {
      gameCardsArray.push(homeAdMarkup);
    }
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

    const recentMarkup = recentGames.length > 0
      ? recentGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('')
      : `<div class="shelf-empty-state">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="var(--accent-cyan)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
          <span>No recent missions logged. Launch any game below to begin!</span>
        </div>`;

    const favoritesMarkup = favoriteGames.length > 0
      ? favoriteGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('')
      : `<div class="shelf-empty-state">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="#ffe600"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
          <span>No pinned favorites yet. Click the ★ icon on any game card to bookmark favorites!</span>
        </div>`;

    const shelvesMarkup = `
      <div class="discovery-shelves-container">
        <!-- Shelf 1: Recently Played -->
        <section class="carousel-shelf" id="shelf-recent" data-shelf="recent">
          <div class="shelf-header">
            <div class="shelf-title">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="var(--accent-cyan)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
              <span>RECENT MISSIONS</span>
              <span class="shelf-pill-badge" id="shelf-recent-badge">${recentGames.length}</span>
            </div>
            <div class="shelf-actions">
              <button class="shelf-nav-btn shelf-prev" data-target="shelf-recent-track" aria-label="Previous">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
              </button>
              <button class="shelf-nav-btn shelf-next" data-target="shelf-recent-track" aria-label="Next">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
              </button>
            </div>
          </div>
          <div class="shelf-track" id="shelf-recent-track">
            ${recentMarkup}
          </div>
        </section>

        <!-- Shelf 2: Pinned Favorites -->
        <section class="carousel-shelf" id="shelf-favorites" data-shelf="favorites">
          <div class="shelf-header">
            <div class="shelf-title">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="#ffe600"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
              <span>PINNED FAVORITES</span>
              <span class="shelf-pill-badge" id="shelf-favorites-badge">${favoriteGames.length}</span>
            </div>
            <div class="shelf-actions">
              <button class="shelf-nav-btn shelf-prev" data-target="shelf-fav-track" aria-label="Previous">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
              </button>
              <button class="shelf-nav-btn shelf-next" data-target="shelf-fav-track" aria-label="Next">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
              </button>
            </div>
          </div>
          <div class="shelf-track" id="shelf-fav-track">
            ${favoritesMarkup}
          </div>
        </section>
      </div>
    `;

    // Quick filter pills
    const categories = ['action', 'racing', 'puzzle', 'arcade', 'Offline Ready'];
    const filterPillsMarkup = `
      <div class="filter-pills" style="display: flex; gap: 12px; margin-bottom: 24px; flex-wrap: wrap; align-items: center;">
        <button id="home-cmd-palette-btn" class="btn-cyber-3d" style="padding: 8px 16px; font-size: 0.75rem; background: var(--accent-magenta); color: #fff;">
          <svg viewBox="0 0 24 24" width="14" height="14" style="margin-right: 4px; vertical-align: middle;" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg> Quick Search (Ctrl+K)
        </button>
        ${categories.map(cat => `
          <a href="/category/${cat}" data-link class="btn-cyber-3d" style="padding: 8px 16px; font-size: 0.75rem;">
            ${cat.toUpperCase()}
          </a>
        `).join('')}
      </div>
    `;

    const questsBanner = `
      <div class="glass-panel quests-banner" style="margin-bottom: 24px; padding: 16px; display: flex; justify-content: space-between; align-items: center; border-left: 4px solid var(--accent-cyan);">
        <div>
          <h3 style="margin: 0; font-size: 1.1rem; color: var(--accent-cyan);">Daily Cyber Quests</h3>
          <p style="margin: 4px 0 0 0; font-size: 0.85rem; color: var(--text-medium);">Complete objectives to earn XP and level up!</p>
        </div>
        <button id="home-open-quests-btn" class="btn-cyber" style="padding: 8px 16px;">Open Quests</button>
      </div>
    `;

    const curatedMarkup = `
        <div class="section-title" style="margin-top: 32px;">
          <span style="display: flex; align-items: center; gap: 8px;">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/></svg>
            CURATED CYBER PLAYLISTS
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
            <h4 style="margin: 0 0 8px 0; color: var(--accent-pink);">Speed Demons</h4>
            <p style="font-size: 0.85rem; color: var(--text-dim); margin-bottom: 12px;">High-octane action and reflex challenges.</p>
            <a href="/category/action" data-link class="btn-cyber-3d" style="width: 100%; text-align: center;">View Playlist</a>
          </div>
        </div>
    `;

    return `
      <div class="page-container" style="position: relative; perspective: 1200px;">
        <!-- 3D Particle Canvas Background -->
        <canvas id="home-particles-bg" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; opacity: 0.6;"></canvas>

        <!-- 3D Coverflow Carousel Hero -->
        <div class="carousel-hero" id="home-carousel" style="transform-style: preserve-3d; display: flex; align-items: center; justify-content: center; overflow: visible;">
          ${slidesMarkup}

          <div class="carousel-dot-nav">
            ${dotsMarkup}
          </div>

          <button class="carousel-arrow carousel-arrow--prev" data-carousel-dir="prev" title="Previous Slide">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
          </button>
          <button class="carousel-arrow carousel-arrow--next" data-carousel-dir="next" title="Next Slide">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
          </button>
        </div>

        ${questsBanner}

        ${shelvesMarkup}

        <hr class="section-divider">
        
        <div class="section-title">
          <span style="display: flex; align-items: center; gap: 8px;">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
            ACTIVE MATRIX CATALOG
          </span>
        </div>
        
        ${filterPillsMarkup}

        <div class="game-grid" id="home-game-grid">
          ${gameCardsMarkup}
        </div>

        ${curatedMarkup}

        <!-- Catalog Section Title -->
        <div class="section-title">
          <span style="display: flex; align-items: center; gap: 8px;">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/></svg>
            TRENDING NOW
          </span>
        </div>
        <div class="related-scroller" id="trending-scroller">
          ${RecommendationEngine.getTrendingGames(GAMES_DATABASE).slice(0, 10).map((g, i) => renderGameCard(g, { staggerIndex: i })).join('')}
        </div>

        ${hasMore ? `
          <div class="load-more-wrapper">
            <button class="btn-cyber-3d" id="load-more-btn">
              LOAD MORE SYSTEMS 
              <span style="font-weight:400;opacity:0.6;">(${GAMES_DATABASE.length - this.visibleCount} remaining)</span>
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }

  // ── Init ──────────────────────────────────────────────────────────────

  init() {
    // Scroll to top
    const viewport = document.querySelector('.main-viewport');
    if (viewport) viewport.scrollTop = 0;

    // ── Carousel setup ──
    const carousel = document.getElementById('home-carousel');
    if (carousel) {
      // Event delegation for dots and arrows
      carousel.addEventListener('click', this._onCarouselClick);

      // Pause on hover
      carousel.addEventListener('mouseenter', this._onMouseEnter);
      carousel.addEventListener('mouseleave', this._onMouseLeave);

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
    document.querySelectorAll('.shelf-nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = btn.dataset.target;
        const track = document.getElementById(targetId);
        if (!track) return;
        const isPrev = btn.classList.contains('shelf-prev');
        const scrollAmount = isPrev ? -340 : 340;
        track.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      });
    });

    // ── Reactive real-time updates for Shelves (R2) ──
    this._onFavoritesUpdated = () => this._refreshFavoritesShelf();
    this._onRecentGamesUpdated = () => this._refreshRecentShelf();
    window.addEventListener('nexora_favorites_updated', this._onFavoritesUpdated);
    window.addEventListener('nexora_recent_games_updated', this._onRecentGamesUpdated);

    // ── Load More button ──
    this._bindLoadMore();

    // ── SEO ──
    updatePageSEO(
      'NexoraGames | Play Free HTML5 Games Online (Instant Play)',
      'Play 50+ highly responsive, premium HTML5 games instantly with no downloads and no pop-ups. Mobile-friendly, instant play!',
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": "NexoraGames",
        "url": "https://nexora.io",
        "potentialAction": {
          "@type": "SearchAction",
          "target": "https://nexora.io/search?q={search_term_string}",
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

    // Dynamically load active A-Ads home grid ad
    const homeSlot = document.getElementById('aads-home-slot');
    const AADS_GRID_ID = '2642599'; // Standard 300x250 Medium rectangle ID
    if (homeSlot) {
      homeSlot.innerHTML = `
        <iframe 
          data-aa="${AADS_GRID_ID}" 
          src="//ad.a-ads.com/${AADS_GRID_ID}?size=300x250" 
          style="width: 100%; height: 100%; border: 0px; padding: 0; overflow: hidden; background-color: transparent;"
          loading="lazy"
        ></iframe>
      `;

      // Audit if ad server requests are blocked, deploy fallback card
      setTimeout(() => {
        const aadsIframe = homeSlot.querySelector('iframe');
        let isBlocked = false;

        if (aadsIframe) {
          const rect = aadsIframe.getBoundingClientRect();
          if (rect.height === 0 || aadsIframe.style.display === 'none' || aadsIframe.offsetParent === null) {
            isBlocked = true;
          }
        } else {
          isBlocked = true;
        }

        if (isBlocked) {
          console.warn('Ad Blocker / Firewall detected: deploying friendly fallback card to homepage...');
          homeSlot.innerHTML = `
            <div style="font-family: 'Courier New', monospace; font-size: 0.65rem; color: var(--color-danger); font-weight: 600; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 12px; text-align: center; width: 100%;">
              <div style="display: flex; align-items: center; gap: 4px; justify-content: center;">
                <span class="status-dot" style="background: var(--color-danger); box-shadow: 0 0 8px var(--color-danger);"></span>
                [ SYSTEM OFFLINE ]
              </div>
              <p style="color: var(--text-medium); font-size: 0.58rem; max-width: 200px; line-height: 1.4; margin-top: 2px;">
                Ad blocker active. Consider whitelisting Nexora to support free premium hosting.
              </p>
            </div>
          `;
          const container = document.getElementById('aads-home-container');
          if (container) {
            container.style.borderColor = 'var(--color-danger-dim)';
            container.style.background = 'var(--color-danger-dim)';
          }
        }
      }, 1500);
    }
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

      const sortedGames = RecommendationEngine.sortGamesByAffinity(GAMES_DATABASE);
      const availableGames = navigator.onLine ? sortedGames : sortedGames.filter(g => localStorage.getItem(`nexora_cached_${g.id}`));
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
        btn.innerHTML = `LOAD MORE SYSTEMS <span style="font-weight:400;opacity:0.6;">(${remaining} remaining)</span>`;
      }
    });
  }

  // ── Reactive Shelf Updaters (R2) ──────────────────────────────────────────

  _refreshFavoritesShelf() {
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
      track.innerHTML = `
        <div class="shelf-empty-state">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="#ffe600"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
          <span>No pinned favorites yet. Click the ★ icon on any game card to bookmark favorites!</span>
        </div>
      `;
    } else {
      track.innerHTML = favGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('');
      initGameCards(track);
    }
  }

  _refreshRecentShelf() {
    const track = document.getElementById('shelf-recent-track');
    const badge = document.getElementById('shelf-recent-badge');
    if (!track) return;

    let recentIds = [];
    try {
      recentIds = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
    } catch (e) {
      recentIds = [];
    }

    const recentGames = recentIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    if (badge) badge.textContent = recentGames.length;

    if (recentGames.length === 0) {
      track.innerHTML = `
        <div class="shelf-empty-state">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="var(--accent-cyan)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
          <span>No recent missions logged. Launch any game below to begin!</span>
        </div>
      `;
    } else {
      track.innerHTML = recentGames.map((g, i) => renderGameCard(g, { staggerIndex: i, cardSize: '1x1' })).join('');
      initGameCards(track);
    }
  }

  // ── 3D Particle Canvas ──────────────────────────────────────────────────
  initParticles() {
    const canvas = document.getElementById('home-particles-bg');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = canvas.offsetWidth;
    let height = canvas.offsetHeight;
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
    const animate = () => {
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
    animate();

    this._resizeHandler = () => {
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width;
      canvas.height = height;
    };
    window.addEventListener('resize', this._resizeHandler);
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
      carousel.removeEventListener('touchstart', this._onTouchStart);
      carousel.removeEventListener('touchend', this._onTouchEnd);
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
    }
    if (this._resizeHandler) {
      window.removeEventListener('resize', this._resizeHandler);
    }
  }
}
