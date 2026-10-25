/**
 * Nexora "Up Next" Non-Intrusive Recommendation Drawer Component (v2.0)
 * Sliding bottom-docked drawer with spring physics, focus trap, and touch gestures.
 * Adheres strictly to GEMINI.md Invariant 5 (Zero Hostile Auto-Redirects).
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { analytics } from '../utils/analytics.js';
import { FocusTrap } from '../utils/a11y.js';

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
    this.timerRaf = null;
    this.dismissTimeout = null;
    this.durationMs = 8000;
    this.remainingMs = 8000;
    this.nextGame = null;
    this.isCanceled = false;
    this.isNavigated = false;
    this.radius = 24;
    this.circumference = 2 * Math.PI * this.radius;
    this.escapeHandler = null;
    this.focusTrapHandler = null;
    this.focusTrap = null;
    this.touchStartHandler = null;
    this.touchMoveHandler = null;
    this.touchEndHandler = null;
    this.previouslyFocusedElement = null;
  }

  /**
   * Intelligently selects the next title via Jaccard-IDF related engine
   * Guarantees zero self-recommendations under any circumstance
   */
  selectNextGame() {
    const curId = String(this.currentGame?.id || '').trim();
    try {
      const related = RecommendationEngine.getRelatedGames(this.currentGame, GAMES_DATABASE, 5);
      if (Array.isArray(related)) {
        const next = related.find(g => g && String(g.id || '').trim() !== curId);
        if (next) return next;
      }
      return GAMES_DATABASE.find(g => g && String(g.id || '').trim() !== curId) || GAMES_DATABASE[0];
    } catch (_) {
      return GAMES_DATABASE.find(g => g && String(g.id || '').trim() !== curId) || GAMES_DATABASE[0];
    }
  }

  show() {
    if (_activeDrawerInstance && _activeDrawerInstance !== this) {
      _activeDrawerInstance.destroy();
    }
    _activeDrawerInstance = this;

    // Purge any lingering DOM elements
    const existing = document.getElementById('nexora-next-game-drawer');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }

    this.nextGame = this.selectNextGame();
    if (!this.nextGame) return;

    // Save previous focus for accessible restoration on dismiss
    this.previouslyFocusedElement = document.activeElement;

    this.element = document.createElement('div');
    this.element.id = 'nexora-next-game-drawer';
    this.element.className = 'next-game-drawer-dock';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-label', 'Recommended Next Game');

    const radius = this.radius;
    const circumference = this.circumference;
    const tagsMarkup = (this.nextGame.tags || []).slice(0, 2).map(t => `#${escapeHtml(t)}`).join(' ');

    this.element.innerHTML = `
      <div class="next-game-drawer-inner">
        <div class="next-drawer-left">
          <div class="countdown-circle-container" title="Auto-hides in 8 seconds">
            <svg class="countdown-circle-svg" width="64" height="64" viewBox="0 0 64 64">
              <circle class="countdown-circle-track" cx="32" cy="32" r="${radius}" />
              <circle class="countdown-circle-progress" cx="32" cy="32" r="${radius}"
                stroke-dasharray="${circumference}" stroke-dashoffset="0" />
            </svg>
            <span class="countdown-number-label">8s</span>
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
        // If accessibility autoFocus requested or keyboard active, focus primary action
        if (this.options.autoFocus) {
          const cancelBtn = this.element.querySelector('#drawer-cancel-btn');
          if (cancelBtn) cancelBtn.focus();
        }
      }
    });

    this.bindEvents();
    this.startAutoHideTimer();

    // Telemetry
    analytics.track('drawer_impression', {
      currentGameId: this.currentGame?.id,
      suggestedGameId: this.nextGame?.id
    });
  }

  startAutoHideTimer() {
    let lastTick = performance.now();
    let elapsed = 0;
    const circle = this.element?.querySelector('.countdown-circle-progress');
    const label = this.element?.querySelector('.countdown-number-label');
    const circumference = this.circumference;

    const tick = (now) => {
      if (this.isCanceled || this.isNavigated || !this.element) return;

      if (!document.hidden) {
        elapsed += (now - lastTick);
      }
      lastTick = now;

      this.remainingMs = Math.max(0, this.durationMs - elapsed);
      const progress = Math.min(1.0, elapsed / this.durationMs);

      if (circle) {
        circle.style.strokeDashoffset = (circumference * progress).toString();
      }

      if (label) {
        const remainingSec = Math.ceil(this.remainingMs / 1000);
        label.textContent = `${remainingSec}s`;
      }

      if (this.remainingMs <= 0) {
        analytics.track('drawer_auto_dismiss', { gameId: this.nextGame?.id });
        this.dismiss();
      } else {
        this.timerRaf = requestAnimationFrame(tick);
      }
    };

    this.timerRaf = requestAnimationFrame(tick);
  }

  bindEvents() {
    if (!this.element) return;
    const playBtn = this.element.querySelector('#drawer-play-now-btn');
    const cancelBtn = this.element.querySelector('#drawer-cancel-btn');
    const inner = this.element.querySelector('.next-game-drawer-inner');

    if (playBtn) {
      playBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        analytics.track('drawer_play_click', {
          fromGame: this.currentGame?.id,
          toGame: this.nextGame?.id
        });
        if (typeof this.options.onPlayNow === 'function') {
          this.options.onPlayNow(this.nextGame);
        }
        this.navigate();
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        analytics.track('drawer_cancel_click', { gameId: this.nextGame?.id });
        if (typeof this.options.onCancel === 'function') {
          this.options.onCancel();
        }
        this.dismiss();
      });
    }

    // Centralized FocusTrap for WCAG 2.1 modal dialog keyboard containment
    // isolateBackground: false strictly preserves GEMINI.md Invariant 5 (canvas click dismissability)
    if (this.focusTrap) {
      this.focusTrap.deactivate();
      this.focusTrap = null;
    }
    this.focusTrap = new FocusTrap(this.element, {
      initialFocus: this.options.autoFocus ? () => this.element.querySelector('#drawer-cancel-btn') : null,
      onEscape: () => {
        if (typeof this.options.onCancel === 'function') {
          this.options.onCancel();
        }
        this.dismiss();
      },
      isolateBackground: false,
      returnFocus: true
    });
    this.focusTrap.activate();

    // Mobile touch handling: Pull-down gesture to dismiss
    if (inner) {
      let startY = 0;
      let currentY = 0;

      this.touchStartHandler = (e) => {
        if (!e.touches || e.touches.length === 0) return;
        startY = e.touches[0].clientY;
        currentY = startY;
      };

      this.touchMoveHandler = (e) => {
        if (!e.touches || e.touches.length === 0) return;
        currentY = e.touches[0].clientY;
        const diff = currentY - startY;
        if (diff > 0 && inner) {
          inner.style.transform = `translateY(${Math.min(diff, 80)}px)`;
          inner.style.transition = 'none';
        }
      };

      this.touchEndHandler = () => {
        const diff = currentY - startY;
        if (inner) {
          inner.style.transform = '';
          inner.style.transition = '';
        }
        if (diff > 45) {
          analytics.track('drawer_swipe_dismiss', { gameId: this.nextGame?.id });
          if (typeof this.options.onCancel === 'function') {
            this.options.onCancel();
          }
          this.dismiss();
        }
        startY = 0;
        currentY = 0;
      };

      inner.addEventListener('touchstart', this.touchStartHandler, { passive: true });
      inner.addEventListener('touchmove', this.touchMoveHandler, { passive: true });
      inner.addEventListener('touchend', this.touchEndHandler, { passive: true });
    }
  }

  navigate() {
    if (this.isCanceled || this.isNavigated || !this.nextGame) return;
    this.isNavigated = true;
    this.clearTimers();

    const targetUrl = `/game/${this.nextGame.id}`;
    // Immediate teardown and instant navigation (no 350ms ghost delay)
    this.destroy();

    if (this.router && typeof this.router.navigateTo === 'function') {
      this.router.navigateTo(targetUrl);
    } else {
      window.location.href = targetUrl;
    }
  }

  dismiss(callback) {
    if (_activeDrawerInstance === this) {
      _activeDrawerInstance = null;
    }
    this.isCanceled = true;
    this.clearTimers();
    this.cleanupListeners();

    // Restore previous focus if valid
    if (this.previouslyFocusedElement && typeof this.previouslyFocusedElement.focus === 'function') {
      try {
        this.previouslyFocusedElement.focus();
      } catch (_) {}
      this.previouslyFocusedElement = null;
    }

    if (this.element) {
      this.element.classList.remove('slide-in');
      this.element.classList.add('slide-out');

      this.dismissTimeout = setTimeout(() => {
        if (this.element && this.element.parentNode) {
          this.element.parentNode.removeChild(this.element);
        }
        this.element = null;
        this.dismissTimeout = null;
        if (typeof callback === 'function') callback();
      }, 350);
    } else {
      if (typeof callback === 'function') callback();
    }
  }

  cleanupListeners() {
    if (this.focusTrap) {
      this.focusTrap.deactivate();
      this.focusTrap = null;
    }
    if (this.escapeHandler) {
      window.removeEventListener('keydown', this.escapeHandler, { capture: true });
      this.escapeHandler = null;
    }
    if (this.focusTrapHandler) {
      window.removeEventListener('keydown', this.focusTrapHandler, { capture: true });
      this.focusTrapHandler = null;
    }
    if (this.element) {
      const inner = this.element.querySelector('.next-game-drawer-inner');
      if (inner) {
        if (this.touchStartHandler) inner.removeEventListener('touchstart', this.touchStartHandler);
        if (this.touchMoveHandler) inner.removeEventListener('touchmove', this.touchMoveHandler);
        if (this.touchEndHandler) inner.removeEventListener('touchend', this.touchEndHandler);
      }
    }
    this.touchStartHandler = null;
    this.touchMoveHandler = null;
    this.touchEndHandler = null;
  }

  clearTimers() {
    if (this.timerRaf) {
      cancelAnimationFrame(this.timerRaf);
      this.timerRaf = null;
    }
    if (this.dismissTimeout) {
      clearTimeout(this.dismissTimeout);
      this.dismissTimeout = null;
    }
  }

  destroy() {
    if (_activeDrawerInstance === this) {
      _activeDrawerInstance = null;
    }
    this.isCanceled = true;
    this.clearTimers();
    this.cleanupListeners();

    if (this.previouslyFocusedElement && typeof this.previouslyFocusedElement.focus === 'function') {
      try {
        this.previouslyFocusedElement.focus();
      } catch (_) {}
      this.previouslyFocusedElement = null;
    }

    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }
}
