/**
 * Nexora "Up Next" Non-Intrusive Recommendation Drawer Component (v2.0)
 * Sliding bottom-docked drawer with spring physics, focus trap, and touch gestures.
 * Adheres strictly to GEMINI.md Invariant 5 (Zero Hostile Auto-Redirects).
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { analytics } from '../utils/analytics.js';
import { FocusTrap, isModalOpen } from '../utils/a11y.js';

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
    this.isPaused = false;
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

  _pushSessionLru(history, id, maxLen = 15) {
    if (!id) return Array.isArray(history) ? history : [];
    const list = Array.isArray(history) ? history.filter(x => x && x !== id) : [];
    list.push(id);
    return list.slice(-maxLen);
  }

  /**
   * Intelligently selects the next title via Jaccard-IDF related engine,
   * true LRU session history deduplication, and temperature-controlled softmax sampling (T=0.35).
   * Guarantees zero self-recommendations and breaks all 2-cycle ping-pong loops (P0-09, DEF-40-05).
   */
  selectNextGame() {
    const curId = String(this.currentGame?.id || '').trim();
    try {
      // 1. Fetch broader scored candidates (24) with calibrated similarity & diversity scores
      const scoredCandidates = RecommendationEngine.getScoredRelatedGames(this.currentGame, GAMES_DATABASE, 24);
      if (!scoredCandidates || scoredCandidates.length === 0) {
        return GAMES_DATABASE.find(g => g && String(g.id).trim() !== curId) || GAMES_DATABASE[0];
      }

      // 2. Comprehensive true-LRU session history tracking to eliminate closed 2-cycle ping-pong loops
      let sessionPlayed = [];
      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionPlayed = JSON.parse(sessionStorage.getItem('nexora_session_played_games') || '[]');
        }
      } catch (_) {}
      try {
        if (sessionPlayed.length === 0 && typeof localStorage !== 'undefined') {
          const recents = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
          sessionPlayed = recents.slice(0, 5);
        }
      } catch (_) {}

      // Immediately promote current game to most-recent LRU slot in session history
      if (curId) {
        sessionPlayed = this._pushSessionLru(sessionPlayed, curId, 15);
        try {
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem('nexora_session_played_games', JSON.stringify(sessionPlayed));
          }
        } catch (_) {}
      }

      // Exclude current game and recent session history (last 5 played games)
      const recentWindow = new Set([curId, ...sessionPlayed.slice(-5)]);
      let pool = scoredCandidates.filter(item => item.game && !recentWindow.has(String(item.game.id).trim()));

      // If all related candidates were played, relax constraint to any candidate except curId
      if (pool.length === 0) {
        pool = scoredCandidates.filter(item => item.game && String(item.game.id).trim() !== curId);
      }

      // 3. Epsilon-Greedy exploration (20%) to guarantee 100% of catalog (all 50 titles) is reachable
      if (Math.random() < 0.20 && GAMES_DATABASE.length > 2) {
        // Pool of catalog games not in recent window
        const explorationPool = GAMES_DATABASE.filter(g => 
          g && String(g.id).trim() !== curId && !recentWindow.has(String(g.id).trim())
        );
        if (explorationPool.length > 0) {
          const randomIndex = Math.floor(Math.random() * explorationPool.length);
          return explorationPool[randomIndex];
        }
      }

      // 4. True Softmax Boltzmann Sampling over calibrated similarity scores (tau = 0.35)
      if (pool.length > 0) {
        const tau = 0.35;
        const maxScore = Math.max(...pool.map(p => p.score));
        // Numerically stable exponentiation
        const expWeights = pool.map(p => Math.exp((p.score - maxScore) / tau));
        const totalWeight = expWeights.reduce((sum, w) => sum + w, 0);

        let r = Math.random() * totalWeight;
        for (let i = 0; i < pool.length; i++) {
          r -= expWeights[i];
          if (r <= 0) return pool[i].game;
        }
        return pool[0].game;
      }

      return GAMES_DATABASE.find(g => g && String(g.id).trim() !== curId) || GAMES_DATABASE[0];
    } catch (err) {
      console.warn('Nexora: selectNextGame fallback', err);
      return GAMES_DATABASE.find(g => g && String(g.id).trim() !== curId) || GAMES_DATABASE[0];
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
    // Use role="region" by default to prevent trapping screen readers in false modal isolation (DEF-09-04)
    if (this.options.autoFocus) {
      this.element.setAttribute('role', 'dialog');
      this.element.setAttribute('aria-modal', 'true');
    } else {
      this.element.setAttribute('role', 'region');
    }
    this.element.setAttribute('aria-label', 'Recommended Next Game');

    const radius = this.radius;
    const circumference = this.circumference;
    const tagsMarkup = (this.nextGame.tags || []).slice(0, 2).map(t => `#${escapeHtml(t)}`).join(' ');

    this.element.innerHTML = `
      <div class="next-game-drawer-inner">
        <div class="next-drawer-left">
          <div class="countdown-circle-container" title="Recommendation auto-hides in 8 seconds">
            <svg class="countdown-circle-svg" width="64" height="64" viewBox="0 0 64 64">
              <circle class="countdown-circle-track" cx="32" cy="32" r="${radius}" />
              <circle class="countdown-circle-progress" cx="32" cy="32" r="${radius}"
                stroke-dasharray="${circumference}" stroke-dashoffset="0" />
            </svg>
            <span class="countdown-number-label">8s</span>
          </div>

          <div class="next-drawer-info">
            <div class="next-drawer-badge-row">
              <span class="next-drawer-tagline">NEXT UP</span>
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
          <button type="button" class="btn-cyber-3d next-play-btn" id="drawer-play-now-btn" aria-label="Play Next Game">
            ▶ Play Next
          </button>
          <button type="button" class="control-btn next-cancel-btn" id="drawer-cancel-btn" aria-label="Keep Playing Current Game">
            Keep Playing
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(this.element);
    document.body.classList.add('has-next-drawer');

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

      let isUserActiveInDrawer = false;
      try {
        isUserActiveInDrawer = this.element.matches(':focus-within') || this.element.matches(':hover');
      } catch (_) {}

      if (!document.hidden && !this.isPaused && !isUserActiveInDrawer) {
        elapsed += (now - lastTick);
      }
      lastTick = now;

      this.remainingMs = Math.max(0, this.durationMs - elapsed);
      const progress = Math.min(1.0, elapsed / this.durationMs);

      if (circle) {
        circle.setAttribute('stroke-dashoffset', (circumference * progress).toString());
      }

      if (label) {
        const remainingSec = Math.ceil(this.remainingMs / 1000);
        label.textContent = `${remainingSec}s`;
      }

      if (this.remainingMs <= 0) {
        // Defer auto-dismiss while pointer hovers or keyboard focus remains inside drawer
        let stillInteracting = this.isPaused;
        try {
          stillInteracting = stillInteracting || this.element.matches(':focus-within') || this.element.matches(':hover');
        } catch (_) {}
        if (stillInteracting) {
          this.timerRaf = requestAnimationFrame(tick);
          return;
        }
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

    // Pause timer on hover and focus-within, resume on leave
    if (inner) {
      inner.addEventListener('mouseenter', () => { this.isPaused = true; });
      inner.addEventListener('mouseleave', () => { this.isPaused = false; });
      inner.addEventListener('focusin', () => { this.isPaused = true; });
      inner.addEventListener('focusout', (e) => {
        if (!this.element || !this.element.contains(e.relatedTarget)) {
          this.isPaused = false;
        }
      });
    }

    // Accessible Escape key listener (DEF-09-04, DEF-35-03: yield cleanly to any open modal dialog)
    this.escapeHandler = (e) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented || isModalOpen()) return;
        e.preventDefault();
        if (typeof this.options.onCancel === 'function') {
          this.options.onCancel();
        }
        this.dismiss();
      }
    };
    document.addEventListener('keydown', this.escapeHandler);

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

    // Centralized FocusTrap: only activated when explicitly requested via options.autoFocus
    // By default, autoFocus is false so the active game canvas retains keyboard focus for instant replay (GEMINI.md Rule 5)
    if (this.options.autoFocus) {
      if (this.focusTrap) {
        this.focusTrap.deactivate();
        this.focusTrap = null;
      }
      this.focusTrap = new FocusTrap(this.element, {
        initialFocus: () => this.element.querySelector('#drawer-cancel-btn'),
        onEscape: () => {
          if (typeof this.options.onCancel === 'function') {
            this.options.onCancel();
          }
          this.dismiss();
        },
        isolateBackground: false,
        returnFocus: true,
        returnFocusElement: this.previouslyFocusedElement
      });
      this.focusTrap.activate();
    }

    // Auto-dismiss on child iframe canvas interaction (GEMINI.md Rule 5: non-intrusive drawer)
    this.canvasInteractionHandler = (e) => {
      if (e.data?.type === 'NEXORA_CANVAS_INTERACTION' || e.data?.type === 'NEXORA_USER_INPUT' || e.data?.type === 'NEXORA_GAME_READY') {
        this.dismiss();
      }
    };
    window.addEventListener('message', this.canvasInteractionHandler);

    // Mobile touch handling: Pull-down gesture to dismiss (smooth transition, no sudden jerk)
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
          inner.classList.remove('is-snapping');
          inner.classList.add('is-dragging');
          inner.style.setProperty('--drawer-drag-y', `${Math.min(diff, 80)}px`);
        }
      };

      this.touchEndHandler = () => {
        const diff = currentY - startY;
        if (diff > 45) {
          analytics.track('drawer_swipe_dismiss', { gameId: this.nextGame?.id });
          if (typeof this.options.onCancel === 'function') {
            this.options.onCancel();
          }
          this.dismiss();
        } else if (inner) {
          inner.classList.remove('is-dragging');
          inner.classList.add('is-snapping');
          inner.style.removeProperty('--drawer-drag-y');
          setTimeout(() => { if (inner) inner.classList.remove('is-snapping'); }, 200);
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

    // Record both current and next game in true-LRU session history to prevent ping-pong loops
    try {
      if (typeof sessionStorage !== 'undefined') {
        let history = JSON.parse(sessionStorage.getItem('nexora_session_played_games') || '[]');
        if (this.currentGame?.id) history = this._pushSessionLru(history, this.currentGame.id, 15);
        if (this.nextGame?.id) history = this._pushSessionLru(history, this.nextGame.id, 15);
        sessionStorage.setItem('nexora_session_played_games', JSON.stringify(history));
      }
    } catch (_) {}

    const targetPath = `/game/${this.nextGame.id}`;
    const localizedUrl = (this.router && typeof this.router.localizePath === 'function')
      ? this.router.localizePath(targetPath)
      : targetPath;

    // Immediate teardown and instant navigation (no 350ms ghost delay)
    this.destroy();

    if (this.router && typeof this.router.navigateTo === 'function') {
      this.router.navigateTo(localizedUrl);
    } else {
      window.location.href = localizedUrl;
    }
  }

  _restorePreviousFocus() {
    const opener = this.previouslyFocusedElement;
    this.previouslyFocusedElement = null;
    if (
      !this.isNavigated &&
      opener &&
      opener !== document.body &&
      opener.isConnected !== false &&
      (!document.body || document.body.contains(opener)) &&
      !opener.disabled &&
      typeof opener.focus === 'function'
    ) {
      try {
        opener.focus({ preventScroll: true });
      } catch (_) {
        try { opener.focus(); } catch (_) {}
      }
    }
  }

  dismiss(callback) {
    if (_activeDrawerInstance === this) {
      _activeDrawerInstance = null;
    }
    this.isCanceled = true;
    this.clearTimers();
    this.cleanupListeners();

    // Restore previous focus only if element remains connected in DOM
    this._restorePreviousFocus();

    if (this.element) {
      this.element.classList.remove('slide-in');
      this.element.classList.add('slide-out');
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('has-next-drawer');
      }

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
      this.focusTrap.deactivate({ restoreFocus: false });
      this.focusTrap = null;
    }
    if (this.escapeHandler) {
      document.removeEventListener('keydown', this.escapeHandler);
      this.escapeHandler = null;
    }
    if (this.focusTrapHandler) {
      window.removeEventListener('keydown', this.focusTrapHandler, { capture: true });
      this.focusTrapHandler = null;
    }
    if (this.canvasInteractionHandler) {
      window.removeEventListener('message', this.canvasInteractionHandler);
      this.canvasInteractionHandler = null;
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

    this._restorePreviousFocus();

    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
    if (typeof document !== 'undefined' && document.body && !document.getElementById('nexora-next-game-drawer')) {
      document.body.classList.remove('has-next-drawer');
    }
  }
}
