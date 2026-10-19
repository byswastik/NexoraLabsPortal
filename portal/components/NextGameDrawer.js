/**
 * Nexora "Up Next" Non-Intrusive Recommendation Drawer Component
 * Sliding bottom-docked drawer with spring physics (cubic-bezier(0.34, 1.56, 0.64, 1)).
 * Triggered on NEXORA_GAME_OVER postMessage event in GamePlayer.js.
 *
 * Player Psychology Fix:
 * - NEVER forcibly hijacks or auto-redirects the player away from their active game!
 * - Auto-hides gently after 8 seconds (or immediately when the player starts a new round)
 * - Only navigates to the next game when the player explicitly clicks [▶ PLAY NEXT]
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';
import { escapeHtml } from '../utils/escapeHtml.js';

let _activeDrawerInstance = null;

export class NextGameDrawer {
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
    this.durationMs = 8000;
    this.remainingMs = 8000;
    this.nextGame = null;
    this.isCanceled = false;
    this.isNavigated = false;
    this.radius = 24;
    this.circumference = 2 * Math.PI * this.radius;
  }

  selectNextGame() {
    try {
      const currentId = this.currentGame?.id;
      const currentCat = this.currentGame?.category;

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

  show() {
    if (_activeDrawerInstance && _activeDrawerInstance !== this) {
      _activeDrawerInstance.destroy();
    }
    _activeDrawerInstance = this;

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
    const tagsMarkup = (this.nextGame.tags || []).slice(0, 2).map(t => `#${escapeHtml(t)}`).join(' ');

    this.element.innerHTML = `
      <div class="next-game-drawer-inner">
        <div class="next-drawer-left">
          <div class="countdown-circle-container" title="Suggestion auto-hides in 8 seconds">
            <svg class="countdown-circle-svg" width="64" height="64" viewBox="0 0 64 64">
              <circle class="countdown-circle-track" cx="32" cy="32" r="${radius}" />
              <circle class="countdown-circle-progress" id="drawer-timer-circle" cx="32" cy="32" r="${radius}"
                stroke-dasharray="${circumference}" stroke-dashoffset="0" />
            </svg>
            <span class="countdown-number-label" id="drawer-timer-sec">NEXT</span>
          </div>

          <div class="next-drawer-info">
            <div class="next-drawer-badge-row">
              <span class="next-drawer-tagline">SWITCH IT UP?</span>
              <span class="next-drawer-cat">#${escapeHtml((this.nextGame.category || 'ARCADE').toUpperCase())}</span>
            </div>
            <h3 class="next-drawer-title">${escapeHtml(this.nextGame.title)}</h3>
            <span class="next-drawer-tags">${tagsMarkup}</span>
          </div>
        </div>

        <div class="next-drawer-teaser">
          <img src="${escapeHtml(this.nextGame.thumbnail)}" alt="${escapeHtml(this.nextGame.title)}" class="next-teaser-img" loading="eager" />
          <div class="next-teaser-glow"></div>
        </div>

        <div class="next-drawer-actions">
          <button class="btn-cyber-3d next-play-btn" id="drawer-play-now-btn" aria-label="Play Suggested Game">
            ▶ TRY THIS GAME
          </button>
          <button class="control-btn next-cancel-btn" id="drawer-cancel-btn" aria-label="Keep Playing Current Game">
            ✕ KEEP PLAYING
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(this.element);

    requestAnimationFrame(() => {
      if (this.element) {
        this.element.classList.add('slide-in');
      }
    });

    this.bindEvents();
    this.startAutoHideTimer();
  }

  /**
   * Animates the subtle progress ring and gently auto-dismisses the suggestion
   * after 8 seconds so it NEVER interrupts or redirects the player against their will.
   * Pauses progression when document.hidden is true.
   */
  startAutoHideTimer() {
    let lastTick = performance.now();
    let elapsed = 0;
    const circle = document.getElementById('drawer-timer-circle');
    const circumference = this.circumference;

    this.timerInterval = setInterval(() => {
      if (this.isCanceled || this.isNavigated) {
        this.clearTimer();
        return;
      }
      const now = performance.now();
      if (!document.hidden) {
        elapsed += (now - lastTick);
      }
      lastTick = now;

      this.remainingMs = Math.max(0, this.durationMs - elapsed);
      const progress = Math.min(1.0, elapsed / this.durationMs);

      if (circle) {
        circle.style.strokeDashoffset = (circumference * progress).toString();
      }

      if (this.remainingMs <= 0) {
        this.clearTimer();
        this.dismiss();
      }
    }, 50);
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

  dismiss(callback) {
    if (_activeDrawerInstance === this) {
      _activeDrawerInstance = null;
    }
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

  destroy() {
    if (_activeDrawerInstance === this) {
      _activeDrawerInstance = null;
    }
    this.isCanceled = true;
    this.clearTimer();
    if (this.escapeHandler) {
      window.removeEventListener('keydown', this.escapeHandler);
      this.escapeHandler = null;
    }
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }
}
