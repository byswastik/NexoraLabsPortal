/**
 * Nexora "Next Game in 5s" Retention Drawer Component
 * Sliding bottom-docked drawer with jelly spring physics (cubic-bezier(0.34, 1.56, 0.64, 1)).
 * Triggered on NEXORA_GAME_OVER postMessage event in GamePlayer.js.
 *
 * Features:
 * - Animated circular SVG countdown timer (5 seconds duration, animated stroke-dashoffset)
 * - Related game teaser card (title, thumbnail, tags, category affinity) via RecommendationEngine
 * - [Play Now] instant action button
 * - [Cancel] dismissal button with spring slide-down
 * - Automatic SPA route transition upon timer expiration
 * - Self-cleaning DOM lifecycle
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';

export class NextGameDrawer {
  /**
   * Static helper to instantiate and display drawer
   * @param {Object} options - { currentGame, currentGameId, router, onPlayNow, onCancel }
   * @returns {NextGameDrawer}
   */
  static show(options = {}) {
    const currentGame = options.currentGame ||
      (options.currentGameId ? GAMES_DATABASE.find(g => g.id === options.currentGameId) : null);
    const router = options.router || window.router;
    const drawer = new NextGameDrawer(currentGame, router, options);
    drawer.show();
    return drawer;
  }

  constructor(currentGame, router, options = {}) {
    this.currentGame = currentGame || GAMES_DATABASE[0];
    this.router = router;
    this.options = options;
    this.element = null;
    this.timerInterval = null;
    this.durationMs = 5000;
    this.remainingMs = 5000;
    this.nextGame = null;
    this.isCanceled = false;
    this.isNavigated = false;
    this.radius = 24;
    this.circumference = 2 * Math.PI * this.radius; // ~150.796
  }

  /**
   * Selects highest affinity related game excluding the current game
   * @returns {Object} Game metadata object
   */
  selectNextGame() {
    try {
      const currentId = this.currentGame?.id;
      const currentCat = this.currentGame?.category;

      // Prioritize same category games sorted by affinity
      const affinitySorted = RecommendationEngine.sortGamesByAffinity(GAMES_DATABASE);
      const sameCategoryMatch = affinitySorted.find(g => g.id !== currentId && g.category === currentCat);
      if (sameCategoryMatch) return sameCategoryMatch;

      const anyCandidate = affinitySorted.find(g => g.id !== currentId);
      if (anyCandidate) return anyCandidate;

      return GAMES_DATABASE.find(g => g.id !== currentId) || GAMES_DATABASE[0];
    } catch {
      return GAMES_DATABASE[0];
    }
  }

  /**
   * Mounts drawer to DOM and initiates spring slide-in and countdown
   */
  show() {
    // Avoid duplicate drawers
    const existing = document.getElementById('nexora-next-game-drawer');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }

    this.nextGame = this.selectNextGame();
    if (!this.nextGame) return;

    this.element = document.createElement('div');
    this.element.id = 'nexora-next-game-drawer';
    this.element.className = 'next-game-drawer-dock';
    this.element.setAttribute('role', 'region');
    this.element.setAttribute('aria-label', 'Up Next Recommendation Drawer');

    const radius = this.radius;
    const circumference = this.circumference;
    const tagsMarkup = (this.nextGame.tags || []).slice(0, 2).map(t => `#${t}`).join(' ');

    this.element.innerHTML = `
      <div class="next-game-drawer-inner">
        <!-- Circular Animated Countdown Timer & Info -->
        <div class="next-drawer-left">
          <div class="countdown-circle-container" title="Auto-plays in 5 seconds">
            <svg class="countdown-circle-svg" width="64" height="64" viewBox="0 0 64 64">
              <circle class="countdown-circle-track" cx="32" cy="32" r="${radius}" />
              <circle class="countdown-circle-progress" id="drawer-timer-circle" cx="32" cy="32" r="${radius}"
                stroke-dasharray="${circumference}" stroke-dashoffset="0" />
            </svg>
            <span class="countdown-number-label" id="drawer-timer-sec">5s</span>
          </div>

          <div class="next-drawer-info">
            <div class="next-drawer-badge-row">
              <span class="next-drawer-tagline">UP NEXT</span>
              <span class="next-drawer-cat">#${(this.nextGame.category || 'ARCADE').toUpperCase()}</span>
            </div>
            <h3 class="next-drawer-title">${this.nextGame.title}</h3>
            <span class="next-drawer-tags">${tagsMarkup}</span>
          </div>
        </div>

        <!-- Related Game Teaser Thumbnail -->
        <div class="next-drawer-teaser">
          <img src="${this.nextGame.thumbnail}" alt="${this.nextGame.title}" class="next-teaser-img" loading="eager" />
          <div class="next-teaser-glow"></div>
        </div>

        <!-- Interactive Action Buttons -->
        <div class="next-drawer-actions">
          <button class="btn-cyber-3d next-play-btn" id="drawer-play-now-btn" aria-label="Play Next Game Now">
            ▶ PLAY NEXT
          </button>
          <button class="control-btn next-cancel-btn" id="drawer-cancel-btn" aria-label="Cancel Next Game">
            ✕ CANCEL
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(this.element);

    // Slide in with spring physics
    requestAnimationFrame(() => {
      if (this.element) {
        this.element.classList.add('slide-in');
      }
    });

    this.bindEvents();
    this.startCountdown();
  }

  /**
   * Starts high-precision countdown interval animating SVG dashoffset and numeric label
   */
  startCountdown() {
    const startTime = performance.now();
    const circle = document.getElementById('drawer-timer-circle');
    const secLabel = document.getElementById('drawer-timer-sec');
    const circumference = this.circumference;

    this.timerInterval = setInterval(() => {
      if (this.isCanceled || this.isNavigated) {
        this.clearTimer();
        return;
      }

      const elapsed = performance.now() - startTime;
      this.remainingMs = Math.max(0, this.durationMs - elapsed);
      const progress = Math.min(1.0, elapsed / this.durationMs);

      // Decrement the visible stroke smoothly from 0 to circumference
      if (circle) {
        circle.style.strokeDashoffset = (circumference * progress).toString();
      }
      if (secLabel) {
        secLabel.textContent = `${Math.ceil(this.remainingMs / 1000)}s`;
      }

      if (this.remainingMs <= 0) {
        this.clearTimer();
        this.navigate();
      }
    }, 40);
  }

  bindEvents() {
    const playBtn = document.getElementById('drawer-play-now-btn');
    const cancelBtn = document.getElementById('drawer-cancel-btn');

    if (playBtn) {
      playBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (typeof this.options.onPlayNow === 'function') {
          this.options.onPlayNow(this.nextGame);
        }
        this.clearTimer();
        this.navigate();
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (typeof this.options.onCancel === 'function') {
          this.options.onCancel();
        }
        this.dismiss();
      });
    }

    this.escapeHandler = (e) => {
      if (e.key === 'Escape') {
        if (typeof this.options.onCancel === 'function') {
          this.options.onCancel();
        }
        this.dismiss();
      }
    };
    window.addEventListener('keydown', this.escapeHandler);
  }

  /**
   * Routes to the chosen game via SPA router
   */
  navigate() {
    if (this.isCanceled || this.isNavigated || !this.nextGame) return;
    this.isNavigated = true;
    this.clearTimer();

    const targetUrl = `/game/${this.nextGame.id}`;
    this.dismiss(() => {
      if (this.router && typeof this.router.navigateTo === 'function') {
        this.router.navigateTo(targetUrl);
      } else {
        window.location.href = targetUrl;
      }
    });
  }

  /**
   * Dismisses drawer with slide-out animation and cleans up DOM
   * @param {Function} [callback]
   */
  dismiss(callback) {
    this.isCanceled = true;
    this.clearTimer();

    if (this.escapeHandler) {
      window.removeEventListener('keydown', this.escapeHandler);
      this.escapeHandler = null;
    }

    if (this.element) {
      this.element.classList.remove('slide-in');
      this.element.classList.add('slide-out');

      setTimeout(() => {
        if (this.element && this.element.parentNode) {
          this.element.parentNode.removeChild(this.element);
        }
        this.element = null;
        if (typeof callback === 'function') callback();
      }, 350);
    } else {
      if (typeof callback === 'function') callback();
    }
  }

  clearTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  /**
   * Teardown method called when game player is unmounted
   */
  destroy() {
    this.isCanceled = true;
    this.clearTimer();
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }
}
