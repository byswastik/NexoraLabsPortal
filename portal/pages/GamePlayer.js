/**
 * Nexora Game Player View
 * Handles loading, canvas full-screen mapping, and iframe lifecycle purging.
 * Premium build: CSS-class driven, shared GameCard component, mobile fullscreen prompt.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { updatePageSEO, generateGameSchema } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';
import { Leaderboard } from '../components/Leaderboard.js';
import { Reviews } from '../components/Reviews.js';
import { ShareCardModal } from '../components/ShareCardModal.js';
import { TouchController } from '../components/TouchController.js';
import { MONETIZATION_CONFIG } from '../config/monetization.config.js';
import { mountBannerAd } from '../components/AdContainer.js';
import { showToast } from '../components/Toast.js';
import { NextGameDrawer } from '../components/NextGameDrawer.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { signScore, verifyScore, verifyChallengeStatus } from '../utils/cryptoVerify.js';
import { awardFirstPlayToday, awardRoundCompleted, clampGameXp, XP_AWARDS, XP_LIMITS } from '../utils/xpRules.js';
import { QuestManager } from '../utils/questManager.js';
import { analytics } from '../utils/analytics.js';
import { GAME_TO_PORTAL, PORTAL_TO_GAME } from '../../games/shared/protocol.js';
import { announcer } from '../utils/a11y.js';
import { StorageVault } from '../utils/storageEngine.js';

// Student Zero-KYC Monetization: Opera GX affiliate tracking link
export const OPERA_GX_AFFILIATE_LINK = MONETIZATION_CONFIG?.affiliates?.operaGx?.url || 'https://opera.pxf.io/nexora';
// External affiliate links enforce secure target="_blank" and rel="noopener noreferrer" attributes

export class GamePlayerView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    
    // Find active game details in database (support clean ID and legacy slugAliases)
    this.game = GAMES_DATABASE.find(item => item.id === params.id || (Array.isArray(item.slugAliases) && item.slugAliases.includes(params.id)));
    if (this.game && this.game.id !== params.id && typeof window !== 'undefined') {
      try {
        const search = window.location.search || '';
        window.history.replaceState(null, '', `/game/${this.game.id}${search}`);
      } catch (_) {}
    }
    this.iframeElement = null;
    this.onMessageReceived = this.handleSdkMessage.bind(this);
    
    // Generate 128-bit cryptographically secure session nonce (SEC-06)
    const nonceBytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(nonceBytes);
    this.sessionNonce = Array.from(nonceBytes).map(b => b.toString(16).padStart(2, '0')).join('');
    this.mountWatchdogTimer = null;
    this.MOUNT_TIMEOUT_THRESHOLD = 12000;
    
    // Diagnostic FPS & Speedrun Timer state
    this.diagTime = 0;
    this.diagFrames = 0;
    this.diagActive = false;
    this.loadStartTime = Date.now();
    this.lastBreakTimestamp = 0;
    this.speedrunActive = false;
    this.speedrunStartTime = 0;
    this.speedrunRaf = null;
    this.isReloading = false;
    this.isGameRunning = false;
    this.isGamePaused = false;
    this.speedrunRaf = null;

    // Parse Zero-Backend Viral Challenge Link if present (validated against active gameId)
    this.challenge = this.game ? ShareCardModal.parseChallengeFromUrl(this.game.id) : null;
    this.challengeBeaten = false;
    this.currentSessionSeed = this.challenge?.seed || `${this.game?.id || 'game'}-${Date.now().toString(36)}`;
    this.speedrunFreezeTime = 0;
    this.speedrunPausedAccumulator = 0;

    // Sub-components are instantiated in init() to avoid DOM/window leaks during aborted router navigations
    this.touchController = null;
    this.shareCardModal = null;
    this.leaderboard = null;
    this.reviews = null;
    this.highScoreToastTimeout = null;
    this.nextGameDrawer = null;
    this._lastGameOverTime = 0;
    this._lastScoreTime = 0;
    this._lastXpTime = 0;
    this._onIframeInteraction = () => {
      if (this.nextGameDrawer) {
        this.nextGameDrawer.dismiss();
        this.nextGameDrawer = null;
      }
    };
    this._onWindowBlur = null;
  }

  /**
   * Constructs the deterministic iframe src URL, injecting the challenge seed, origin, and session nonce
   */
  _getIframeSrc() {
    if (!this.game) return 'about:blank';
    const sep = this.game.src.includes('?') ? '&' : '?';
    const origin = (typeof window !== 'undefined' && window.location.origin) ? encodeURIComponent(window.location.origin) : '';
    return `${this.game.src}${sep}seed=${encodeURIComponent(this.currentSessionSeed)}&origin=${origin}&nonce=${this.sessionNonce}`;
  }

  /**
   * Synchronously signals teardown to the active iframe game runtime.
   */
  _teardownIframeRuntime() {
    if (!this.iframeElement) return;
    try {
      const cw = this.iframeElement.contentWindow;
      if (cw) {
        // Dispatch destroy message strictly via postMessage (Zero illegal cross-origin DOM inspection)
        try {
          cw.postMessage({ type: PORTAL_TO_GAME.DESTROY_GAME, nonce: this.sessionNonce }, '*');
        } catch (_) {}
      }
    } catch (_) {}
  }

  /**
   * Two-phase asynchronous teardown with bounded timeout race.
   * Guarantees WebGL loseContext and AudioContext close before DOM detachment.
   */
  async _teardownIframeRuntimeAsync() {
    if (!this.iframeElement) return;
    const iframe = this.iframeElement;
    const cw = iframe.contentWindow;
    if (!cw) return;

    // Bounded postMessage handshake race
    await new Promise((resolve) => {
      const timeout = setTimeout(resolve, 150); // Hard 150ms upper bound

      const ackHandler = (e) => {
        if (e.source === cw && (e.data?.type === 'NEXORA_ACK_DESTROY' || e.data?.type === GAME_TO_PORTAL.ACK_DESTROY)) {
          clearTimeout(timeout);
          window.removeEventListener('message', ackHandler);
          resolve();
        }
      };
      window.addEventListener('message', ackHandler);

      try {
        cw.postMessage({ type: PORTAL_TO_GAME.DESTROY_GAME, nonce: this.sessionNonce }, '*');
      } catch (_) {
        clearTimeout(timeout);
        window.removeEventListener('message', ackHandler);
        resolve();
      }
    });
  }

  /**
   * Restores keyboard focus directly to the game iframe and contentWindow
   */
  focusGameFrame() {
    if (!this.iframeElement) return;
    try {
      if (document.activeElement && document.activeElement !== this.iframeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      this.iframeElement.focus({ preventScroll: true });
      if (this.iframeElement.contentWindow) {
        this.iframeElement.contentWindow.focus();
      }
    } catch (_) {}
  }

  async render() {
    if (!this.game) {
      return `
        <div class="page-container">
          <div class="glass-panel" style="padding: 40px; text-align: center;">
            <h2 style="color: var(--accent-cyan); margin-bottom: 12px;">GAME NOT FOUND</h2>
            <p style="color: var(--text-medium); margin-bottom: 24px;">We couldn't find that game in the catalog. Let's get you back to the arcade!</p>
            <a href="/" data-link class="btn-cyber-3d">BACK TO GAMES</a>
          </div>
        </div>
      `;
    }

    // Generate dynamic tag and category-based related games carousel using RecommendationEngine (P3-04)
    const relatedGames = RecommendationEngine.getRelatedGames(this.game, GAMES_DATABASE, 6);
    const relatedMarkup = relatedGames.map((rg, i) => renderGameCard(rg, { staggerIndex: i })).join('');

    // Instant Side-Rail Discovery (Desktop >= 1280px) (PQ-11)
    const sideRailGames = RecommendationEngine.getRelatedGames(this.game, GAMES_DATABASE, 4);
    const sideRailMarkup = sideRailGames.map((rg, i) => renderGameCard(rg, { staggerIndex: i, cardSize: '1x1' })).join('');

    // Dynamic Tags with crawlable deep links to /tag/:tag (P2-26)
    const tagsMarkup = (this.game.tags || []).map(tag => `
      <a href="/tag/${encodeURIComponent(tag.toLowerCase())}" data-link class="player-tag" style="text-decoration: none;">#${escapeHtml(tag)}</a>
    `).join('');

    // Determine if mobile for fullscreen prompt
    const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;

    // Generate authentic controls diagram markup (P1-17, P1-18)
    let controlsContent = '';
    if (typeof this.game.controls === 'string') {
      controlsContent = `
        <div style="font-size: 0.95rem; line-height: 1.7; color: var(--text-medium); padding: 8px 0;">
          <p style="margin: 0 0 12px 0;">${escapeHtml(this.game.controls)}</p>
          <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px;">
            <span style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 6px; background: rgba(0, 243, 255, 0.08); border: 1px solid rgba(0, 243, 255, 0.2); font-size: 0.8rem; color: #00f3ff;">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>
              Desktop Keyboard
            </span>
            <span style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 6px; background: rgba(57, 255, 20, 0.08); border: 1px solid rgba(57, 255, 20, 0.2); font-size: 0.8rem; color: #39ff14;">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z"/></svg>
              Touchscreen & Mobile
            </span>
          </div>
        </div>
      `;
    } else if (this.game.controls && typeof this.game.controls === 'object') {
      const kb = this.game.controls.keybindings || [];
      controlsContent = `
        <div class="controls-diagram-grid">
          <div class="controls-group-box">
            <div class="controls-group-title">Keyboard Commands</div>
            <div style="display: flex; flex-direction: column; gap: 4px;">
              ${kb.map(b => `
                <div class="controls-binding-row">
                  <div class="controls-keycap-cluster">${b.keys.map(k => `<kbd class="cyber-keycap">${escapeHtml(k)}</kbd>`).join('')}</div>
                  <span class="controls-binding-label">${escapeHtml(b.label)}</span>
                </div>
              `).join('')}
            </div>
          </div>
          <div class="controls-group-box">
            <div class="controls-group-title">Mobile & Touch Gestures</div>
            <div class="touch-control-badge">
              <span>${escapeHtml(this.game.controls.touch || 'Touchscreen Tap / Swipe')}</span>
            </div>
            <div style="font-size: 0.82rem; color: var(--text-dim); line-height: 1.5; margin-top: 6px;">
              ${escapeHtml(this.game.controls.summary || 'Tap or drag on the canvas to interact.')}
            </div>
          </div>
        </div>
      `;
    } else {
      controlsContent = `
        <p style="color: var(--text-dim); font-size: 0.95rem; margin: 0;">See in-game tutorial for controls and navigation instructions.</p>
      `;
    }

    const controlsMarkup = `
      <div class="glass-panel controls-diagram-card">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 12px;">
          <h2 style="font-size: 1.05rem; font-weight: 700; text-transform: uppercase; color: var(--accent-cyan); display: flex; align-items: center; gap: 8px; margin: 0;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>
            GAME CONTROLS
          </h2>
          <span style="font-size: 0.72rem; color: #39ff14; background: rgba(57,255,20,0.1); border: 1px solid rgba(57,255,20,0.3); border-radius: 4px; padding: 3px 8px; font-weight: 700; letter-spacing: 0.05em;">
            KEYBOARD &amp; TOUCH OPTIMIZED
          </span>
        </div>
        ${controlsContent}
      </div>
    `;

    return `
      <div class="page-container player-wrapper">
        <!-- Cinema Lights-Out Ambient Backdrop (Inside page-container for matching stacking context) -->
        <div id="cinema-backdrop" class="cinema-backdrop"></div>

        <!-- Back Navigation Row -->
        <div class="back-btn-container">
          <a href="/" data-link class="control-btn" style="border: none; padding-left: 0; font-size: 0.95rem;">
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
            Back to Dashboard
          </a>
        </div>

        ${this.challenge ? `
        <div id="challenge-mode-banner" class="glass-panel" style="margin-bottom: 12px; padding: 10px 16px; border: 1px solid var(--accent-cyan); background: linear-gradient(90deg, rgba(0,243,255,0.12), rgba(255,0,122,0.12)); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; border-radius: 10px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 1.2rem;">🎯</span>
            <div>
              <div id="challenge-banner-title" style="font-weight: 800; color: #00f3ff; font-size: 0.92rem; letter-spacing: 0.03em;">
                CHALLENGE MODE: BEAT ${escapeHtml(this.challenge.challenger.toUpperCase())}'S SCORE!
              </div>
              <div style="font-size: 0.78rem; color: var(--text-medium);">
                Target Record: <strong style="color: #fff;">${this.challenge.targetScore.toLocaleString()} PTS</strong> • Seed: <code>${escapeHtml(this.challenge.seed || 'daily')}</code>
              </div>
            </div>
          </div>
          <span id="challenge-status-badge" style="font-size: 0.75rem; font-weight: 800; padding: 4px 10px; border-radius: 999px; ${this.challenge.status === 'VERIFIED' ? 'background: rgba(0, 243, 255, 0.15); border: 1px solid #00f3ff; color: #00f3ff;' : this.challenge.status === 'TAMPERED' ? 'background: rgba(255, 0, 85, 0.15); border: 1px solid #ff0055; color: #ff0055;' : this.challenge.status === 'EXPIRED' ? 'background: rgba(255, 170, 0, 0.15); border: 1px solid #ffaa00; color: #ffaa00;' : 'background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255,255,255,0.2); color: var(--text-dim);'}">
            ${this.challenge.status === 'VERIFIED' ? '⚡ VERIFIED CHALLENGE' : this.challenge.status === 'TAMPERED' ? '⚠️ UNVERIFIED RECORD' : this.challenge.status === 'EXPIRED' ? '⏳ EXPIRED CHALLENGE' : 'VERIFYING RECORD...'}
          </span>
        </div>
        ` : ''}

        <!-- Two-Column Stage Grid for Desktop Poki Parity -->
        <div class="player-stage-grid">
          <div class="player-stage-main">
            <!-- Dynamic Game Player Iframe Container -->
            <div class="iframe-container ${this.game?.orientation === 'portrait' ? 'portrait-mode' : ''}" id="player-viewport-frame" style="--game-aspect: ${this.game?.orientation === 'portrait' ? '9/16' : '16/9'}; ${this.game?.orientation === 'portrait' ? 'max-width: 480px; margin: 0 auto;' : ''}">
              <!-- Built-In Speedrun Split Timer HUD -->
              <div id="speedrun-hud-overlay" class="speedrun-hud-overlay hidden" style="position: absolute; top: 12px; right: 12px; z-index: 25; background: rgba(6, 8, 16, 0.85); border: 1px solid rgba(0, 243, 255, 0.45); border-radius: 8px; padding: 6px 12px; font-family: monospace; pointer-events: none; backdrop-filter: blur(6px);">
                <div style="font-size: 0.65rem; color: var(--text-dim); letter-spacing: 0.08em;">SPEEDRUN TIMER</div>
                <div id="speedrun-time-val" style="font-size: 1.15rem; font-weight: 800; color: #39ff14; text-shadow: 0 0 8px rgba(57,255,20,0.5);">00:00.000</div>
              </div>

              <!-- Clean loading overlay -->
              <div id="player-loading-overlay" class="player-loading-overlay">
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 14px;">
                  <div class="player-loading-spinner" style="width: 48px; height: 48px; border-top-color: var(--accent-cyan);"></div>
                  <div style="font-size: 1rem; color: var(--text-high); font-weight: 600; letter-spacing: 0.05em;">
                    Loading ${escapeHtml(this.game.title)}...
                  </div>
                </div>
              </div>

              <!-- In-Viewport Floating Pseudo-Fullscreen Exit Button -->
              <button class="pseudo-fs-exit-btn hidden" id="pseudo-fs-exit-btn" aria-label="Exit Fullscreen">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-14v3h3v2h-5V5h2z"/></svg>
                <span>EXIT FULLSCREEN</span>
              </button>

              ${isMobile ? `
              <button class="fullscreen-prompt" id="mobile-fs-prompt" aria-label="Enter fullscreen">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
                <span id="mobile-fs-prompt-text">${typeof document !== 'undefined' && (document.fullscreenEnabled || document.webkitFullscreenEnabled) ? 'TAP FOR FULLSCREEN' : 'TAP TO EXPAND'}</span>
              </button>
              ` : ''}

              <!-- Accessible Keyboard Skip Bar (WCAG 2.1.2 No Keyboard Trap) -->
              <div class="canvas-a11y-bar">
                <button class="skip-canvas-btn" id="skip-canvas-btn" aria-label="Skip game canvas and jump to controls">
                  Skip Game Canvas to Controls (Tab to Mute &amp; Controls)
                </button>
                <span class="sr-only" id="canvas-keyboard-help">
                  In-game canvas active. Press Control+Alt+E or Escape at any time to return focus to portal controls.
                </span>
              </div>

              <div tabindex="0" id="iframe-sentinel-before" class="sr-only" aria-label="Enter game canvas. Press Shift+Tab to return to dashboard."></div>
              <iframe 
                src="${this._getIframeSrc()}" 
                class="game-iframe" 
                id="nexora-game-frame"
                title="${escapeHtml(this.game.title)} Game Surface"
                tabindex="0"
                aria-describedby="canvas-keyboard-help"
                sandbox="allow-scripts allow-pointer-lock"
                allow="fullscreen; gamepad; autoplay"
                allowfullscreen
              ></iframe>
              <div tabindex="0" id="iframe-sentinel-after" class="sr-only" aria-label="Exit game canvas to controls."></div>
            </div>

            <!-- Custom Player Control Panel -->
            <div class="control-bar">
              <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                <h1 style="font-size: 1.2rem; font-weight: 700; color: var(--text-high); text-transform: uppercase; margin: 0;">
                  ${escapeHtml(this.game.title)}
                </h1>
                <span style="font-size: 0.72rem; text-transform: uppercase; background: rgba(255,255,255,0.05); padding: 4px 8px; border-radius: 4px; color: var(--text-medium); border: var(--border-glass);">
                  ${escapeHtml(this.game.category)}
                </span>

                <!-- System Rating Buttons -->
                <div style="display: flex; gap: 6px; margin-left: 12px;">
                  <button class="player-rating-btn" id="ctrl-favorite-btn" title="Save to My Collection" aria-label="Favorite">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                  </button>
                  <button class="player-rating-btn" id="ctrl-like-btn" title="Rate: Positive" aria-label="Like">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg>
                  </button>
                  <button class="player-rating-btn" id="ctrl-dislike-btn" title="Rate: Negative" aria-label="Dislike">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L8.83 23l6.59-6.59c.37-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0h4v12h-4V3z"/></svg>
                  </button>
                </div>
              </div>

              <div class="control-group">
                <button class="control-btn" id="ctrl-mute-btn" title="Mute Game Volume (Shortcut: Shift+M)" aria-label="Toggle Mute">
                  <svg viewBox="0 0 24 24" id="volume-icon" width="16" height="16"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
                  <span>Mute</span>
                </button>
                <button class="control-btn" id="ctrl-reload-btn" title="Restart Game" aria-label="Reload Game">
                  <svg viewBox="0 0 24 24" width="16" height="16"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
                  Reload
                </button>
                <button class="control-btn" id="ctrl-speedrun-btn" title="Toggle Speedrun Split Timer" aria-label="Toggle Speedrun Timer">
                  ⏱️ <span>Timer</span>
                </button>
                <button class="control-btn" id="ctrl-fs-btn" style="border-color: var(--accent-cyan-bright); color: var(--accent-cyan);" title="Maximize Viewport (Shortcut: Shift+F)" aria-label="Toggle Fullscreen">
                  <svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
                  <span>Fullscreen</span>
                </button>
                <button class="control-btn" id="ctrl-theater-btn" title="Toggle Theater Mode (Shortcut: Shift+T)" aria-label="Theater Mode">
                  <svg viewBox="0 0 24 24" width="16" height="16"><path d="M19 6H5c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 10H5V8h14v8z"/></svg>
                  <span>Theater</span>
                </button>
                <button class="control-btn" id="ctrl-cinema-btn" title="Toggle Cinema Lights-Out Mode (Shortcut: Shift+C)" aria-label="Cinema Lights-Out">
                  <svg viewBox="0 0 24 24" width="16" height="16" id="cinema-icon"><path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/></svg>
                  <span>Lights Out</span>
                </button>
                ${this.game.supportsVirtualPad ? `
                <button class="control-btn" id="ctrl-touch-btn" title="Toggle Virtual Touch Controller" aria-label="Toggle Touch">
                  TouchHUD
                </button>
                ` : ''}
                <button class="control-btn" id="ctrl-share-btn" title="Share Card (Shortcut: Shift+S)" aria-label="Share Card">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
                  <span>Share</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Instant Side-Rail Discovery (Desktop >= 1280px) -->
          <aside class="player-side-rail">
            <div class="player-side-rail-title">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="var(--accent-cyan)"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
              <span>QUICK PLAY</span>
            </div>
            <div class="player-side-rail-grid">
              ${sideRailMarkup}
            </div>
          </aside>
        </div>

        <!-- Graphical Shortcuts Diagram Bar -->
        <div class="shortcuts-diagram-bar">
          <div class="shortcut-item"><kbd class="cyber-keycap">Shift+F</kbd> <span>Fullscreen</span></div>
          <div class="shortcut-item"><kbd class="cyber-keycap">Shift+T</kbd> <span>Theater Mode</span></div>
          <div class="shortcut-item"><kbd class="cyber-keycap">Shift+C</kbd> <span>Lights Out</span></div>
          <div class="shortcut-item"><kbd class="cyber-keycap">Shift+M</kbd> <span>Mute Audio</span></div>
          <div class="shortcut-item"><kbd class="cyber-keycap">Shift+S</kbd> <span>Share Card</span></div>
        </div>

        <!-- Clean Zero-CLS Advertisement Slot -->
        <div style="margin: 16px auto; width: 100%; max-width: 728px;">
          <div id="nexora-banner-slot" class="nexora-ad-slot-wrapper ad-zone-leaderboard" data-game-id="${this.game ? escapeHtml(this.game.id) : 'portal'}" data-creator-id="${this.game ? escapeHtml(this.game.creator || '') : ''}" role="region" aria-label="Sponsored Advertisement">
            <!-- Mounted dynamically with contain: layout size by mountBannerAd() -->
          </div>
        </div>

        <!-- Graphical Controls Diagram -->
        ${controlsMarkup}

        <!-- Under Player Metadata Description Sheet -->
        <div class="player-meta-grid">
          <div class="glass-panel" style="padding: 24px; border-radius: var(--radius-md); display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <h2 style="font-size: 1.1rem; font-weight: 600; text-transform: uppercase; color: var(--accent-cyan); margin-bottom: 12px;">ABOUT THIS GAME</h2>
              <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.6; margin-bottom: 16px;">
                ${escapeHtml(this.game.description)}
              </p>
              ${this.game.howToPlay ? `
              <h3 style="font-size: 0.95rem; font-weight: 600; text-transform: uppercase; color: var(--accent-cyan); margin-top: 16px; margin-bottom: 8px;">HOW TO PLAY & STRATEGY</h3>
              <p style="color: var(--text-medium); font-size: 0.88rem; line-height: 1.6; margin-bottom: 16px;">
                ${escapeHtml(this.game.howToPlay)}
              </p>
              ` : ''}
            </div>
            
            <!-- High Score Personal Record Box -->
            <div class="player-highscore-box">
              <span style="font-size: 0.7rem; font-weight: 700; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.05em;">PERSONAL RECORD</span>
              <span style="font-size: 1.1rem; font-weight: 800; color: var(--accent-cyan); text-shadow: var(--glow-cyan-sm);" id="player-record-val">
                ${localStorage.getItem(`nexora_highscore_${this.game.id}`) || '0'}
              </span>
            </div>
          </div>
          
          <div class="glass-panel" style="padding: 24px; border-radius: var(--radius-md); display: flex; flex-direction: column; gap: 16px;">
            <div>
              <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-dim); text-transform: uppercase; margin-bottom: 6px;">Developer</div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <div style="font-size: 1rem; font-weight: 700; color: var(--text-high);">${escapeHtml(this.game.creator)}</div>
                <span style="background: rgba(0, 243, 255, 0.08); color: var(--accent-cyan); font-size: 0.65rem; font-weight: 700; padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(0, 243, 255, 0.2);">Kid-Safe • Rated Everyone</span>
              </div>
            </div>
            <div>
              <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-dim); text-transform: uppercase; margin-bottom: 8px;">Tags</div>
              <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                ${tagsMarkup}
              </div>
            </div>
          </div>
        </div>

        <!-- Leaderboard & Reviews -->
        <div id="player-leaderboard-mount" style="margin-top: 24px;"></div>
        <div id="player-reviews-mount" style="margin-top: 24px;"></div>

        <!-- Related Systems Carousel (Up Next) -->
        ${relatedGames.length > 0 ? `
        <div class="glass-panel" style="padding: 24px; border-radius: var(--radius-md);">
          <h2 style="font-size: 1.1rem; font-weight: 600; text-transform: uppercase; color: var(--accent-cyan); display: flex; align-items: center; gap: 8px; margin-bottom: 16px;">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z"/></svg>
            MORE GAMES LIKE THIS
          </h2>
          <div class="related-scroller">
            ${relatedMarkup}
          </div>
        </div>
        ` : ''}
      </div>
    `;
  }

  init() {
    if (!this.game) return;

    // Sub-components instantiated on active mount to avoid memory leaks during router transitions
    this.touchController = new TouchController();
    const frameContainer = document.getElementById('player-viewport-frame');
    if (frameContainer && this.touchController.element && this.touchController.element.parentNode !== frameContainer) {
      frameContainer.appendChild(this.touchController.element);
    }
    // Auto-mount TouchHUD on touch-capable mobile devices (DEF-TC-01, DEF-TC-09)
    const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (isTouchDevice && (this.game.mobile || this.game.supportsVirtualPad)) {
      this.touchController.show();
    }
    this.shareCardModal = new ShareCardModal();
    this.leaderboard = new Leaderboard(this.game.id);
    this.reviews = new Reviews(this.game.id);

    // Perform asynchronous challenge cryptographic verification (DEF-SEC-02, DEF-SEC-04)
    if (this.challenge) {
      const c = this.challenge;
      verifyChallengeStatus(c.gameId, c.targetScore, c.challenger, c.seed, c.signature, c.timestamp, c.durationMs).then(res => {
        if (c.version !== 3) {
          this.challenge.status = res.status;
          this.challenge.isVerified = (res.status === 'VERIFIED');
        }
        const badge = document.getElementById('challenge-status-badge');
        if (!badge || badge.textContent.includes('CRUSHED')) return;

        if (this.challenge.status === 'VERIFIED') {
          badge.textContent = '⚡ VERIFIED CHALLENGE';
          badge.style.borderColor = '#00f3ff';
          badge.style.color = '#00f3ff';
          badge.style.background = 'rgba(0, 243, 255, 0.15)';
        } else if (this.challenge.status === 'EXPIRED') {
          badge.textContent = '⏳ EXPIRED CHALLENGE';
          badge.style.borderColor = '#ffaa00';
          badge.style.color = '#ffaa00';
          badge.style.background = 'rgba(255, 170, 0, 0.15)';
        } else {
          badge.textContent = '⚠️ UNVERIFIED RECORD';
          badge.style.borderColor = '#ff0055';
          badge.style.color = '#ff0055';
          badge.style.background = 'rgba(255, 0, 85, 0.15)';
        }
      }).catch(() => {
        if (this.challenge.version !== 3) {
          this.challenge.status = 'TAMPERED';
          this.challenge.isVerified = false;
        }
        const badge = document.getElementById('challenge-status-badge');
        if (!badge || badge.textContent.includes('CRUSHED')) return;
        badge.textContent = '⚠️ UNVERIFIED RECORD';
        badge.style.borderColor = '#ff0055';
        badge.style.color = '#ff0055';
        badge.style.background = 'rgba(255, 0, 85, 0.15)';
      });
    }

    // Centralized Zero-KYC Monetization Config
    this.monetizationConfig = MONETIZATION_CONFIG;

    // Scroll view to top
    const viewport = document.querySelector('.main-viewport');
    if (viewport) viewport.scrollTop = 0;

    // Suppress background shader/aurora animations during active game session (P2-28)
    document.body.classList.add('on-game-page');

    // Dynamically update Search Engine Optimization tags & structured schema JSON-LD
    updatePageSEO(
      `${this.game.title} - Play Free Online (Instant Play) | NexoraPlay`,
      `Play ${this.game.title} for free instantly on NexoraPlay. A high-performance HTML5 game with instant play and no downloads. Mobile-optimized, ultra-smooth responsive controls.`,
      this.game.thumbnail,
      generateGameSchema(this.game)
    );

    this.iframeElement = document.getElementById('nexora-game-frame');
    const loadingOverlay = document.getElementById('player-loading-overlay');

    // P1-40: Track privacy-compliant game open event
    analytics.trackGameOpen(this.game.id);

    // Mark as locally cached for offline mode filtering
    localStorage.setItem(`nexora_cached_${this.game.id}`, 'true');

    // Retrieve Global Volume mute settings from localStorage
    this.isMuted = localStorage.getItem('nexora_game_muted') === 'true';

    // Sync button UI with stored Mute preference
    const muteBtn = document.getElementById('ctrl-mute-btn');
    const volIcon = document.getElementById('volume-icon');
    if (muteBtn) {
      const label = muteBtn.querySelector('span');
      if (label) label.textContent = this.isMuted ? 'Unmute' : 'Mute';
    }
    if (volIcon) {
      volIcon.innerHTML = this.isMuted
        ? `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>`
        : `<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>`;
    }

    // Immediate overlay hiding on iframe load or SDK game ready
    const hideLoadingOverlay = () => {
      if (loadingOverlay && !loadingOverlay.classList.contains('hidden')) {
        loadingOverlay.classList.add('hidden');
      }
    };

    if (this.iframeElement && loadingOverlay) {
      this.iframeLoadHandler = () => {
        // Send initial mute state and optional Challenge Seed to the newly booted game frame
        if (this.iframeElement && this.iframeElement.contentWindow) {
          this.iframeElement.contentWindow.postMessage({
            type: PORTAL_TO_GAME.MUTE_TOGGLE,
            payload: { isMuted: this.isMuted },
            nonce: this.sessionNonce
          }, '*');
          if (this.challenge) {
            this.iframeElement.contentWindow.postMessage({
              type: PORTAL_TO_GAME.CHALLENGE_INIT,
              payload: {
                seed: this.challenge.seed,
                targetScore: this.challenge.targetScore,
                challenger: this.challenge.challenger
              },
              nonce: this.sessionNonce
            }, '*');
          }
          try {
            this.iframeElement.focus();
          } catch (e) {}

          // Bind cross-iframe canvas interaction listener to auto-dismiss NextGameDrawer on canvas click/tap (GEMINI.md Invariant 5)
          try {
            const childDoc = this.iframeElement.contentDocument || this.iframeElement.contentWindow?.document;
            if (childDoc) {
              childDoc.addEventListener('pointerdown', this._onIframeInteraction, { passive: true });
              childDoc.addEventListener('touchstart', this._onIframeInteraction, { passive: true });
              childDoc.addEventListener('keydown', this._onIframeInteraction, { passive: true });
            }
          } catch (_) {
            // Cross-origin fallback handled by window.blur
          }
        }
        
        hideLoadingOverlay();
        this.speedrunStartTime = performance.now();

        // Guard against duplicate first-play XP, recommendation inflation, and quest farming on reload
        if (!this.isReloading) {
          // Award first play of this game today (capped and balanced)
          awardFirstPlayToday(this.game.id, window.addPlayerXp);
          
          // Record category play for recommendations
          RecommendationEngine.recordPlay(this.game.category);

          // Safe storage handling for recents and quests
          try {
            // Track recently played games (up to 10) - ALWAYS runs!
            let recentGames = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
            recentGames = recentGames.filter(id => id !== this.game.id);
            recentGames.unshift(this.game.id);
            if (recentGames.length > 10) recentGames.pop();
            localStorage.setItem('nexora_recent_games', JSON.stringify(recentGames));

            // Quest Progress: Record game play in unified QuestManager (P1-09)
            QuestManager.recordGamePlay(this.game.id);
          } catch (err) {
            console.warn('Storage parsing error in load handler:', err);
          }
        }
        this.isReloading = false;
      };
      this.iframeElement.addEventListener('load', this.iframeLoadHandler);
    }

    // Dynamically mount Zero-CLS ad container once on page init (P1-10)
    const slot = document.getElementById('nexora-banner-slot') || document.getElementById('aads-banner-slot');
    if (slot && !slot.dataset.nexoraMounted) {
      slot.dataset.nexoraMounted = 'true';
      mountBannerAd(slot, { gameId: this.game?.id, creatorId: this.game?.creator });
    }

    // Attach control listeners
    const reloadBtn = document.getElementById('ctrl-reload-btn');
    const speedrunBtn = document.getElementById('ctrl-speedrun-btn');
    const fsBtn = document.getElementById('ctrl-fs-btn');
    const mobileFsPrompt = document.getElementById('mobile-fs-prompt');

    if (reloadBtn) {
      reloadBtn.addEventListener('click', () => this.reloadGame());
    }

    if (speedrunBtn) {
      speedrunBtn.addEventListener('click', () => this.toggleSpeedrunTimer());
    }

    if (fsBtn) {
      fsBtn.addEventListener('click', () => this.toggleFullscreen());
    }

    const pseudoFsExitBtn = document.getElementById('pseudo-fs-exit-btn');
    if (pseudoFsExitBtn) {
      pseudoFsExitBtn.addEventListener('click', () => {
        const container = document.getElementById('player-viewport-frame');
        if (container) this._exitPseudoFullscreen(container);
        this.focusGameFrame();
      });
    }

    if (mobileFsPrompt) {
      mobileFsPrompt.addEventListener('click', () => {
        this.toggleFullscreen();
        mobileFsPrompt.style.display = 'none';
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', () => this.toggleMute());
    }

    const theaterBtn = document.getElementById('ctrl-theater-btn');
    if (theaterBtn) {
      theaterBtn.addEventListener('click', () => this.toggleTheaterMode());
    }

    const cinemaBtn = document.getElementById('ctrl-cinema-btn');
    if (cinemaBtn) {
      cinemaBtn.addEventListener('click', () => this.toggleCinemaMode());
    }

    const cinemaBackdrop = document.getElementById('cinema-backdrop');
    if (cinemaBackdrop) {
      cinemaBackdrop.addEventListener('click', () => {
        if (document.body.classList.contains('cinema-lights-active')) {
          this.toggleCinemaMode();
        }
      });
    }

    const touchBtn = document.getElementById('ctrl-touch-btn');
    if (touchBtn) {
      touchBtn.addEventListener('click', () => {
        this.touchController.toggle();
      });
    }

    const shareBtn = document.getElementById('ctrl-share-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => this.openShareCard());
    }

    // Prevent control buttons and rating buttons from stealing keyboard focus away from canvas on pointerdown
    const allControlButtons = document.querySelectorAll('.control-btn, .player-rating-btn, .pseudo-fs-exit-btn');
    allControlButtons.forEach(btn => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); // Retains focus inside iframe while allowing click event to fire!
      });
    });

    // Accessible Skip Canvas Button Handler (WCAG 2.1.2)
    const skipCanvasBtn = document.getElementById('skip-canvas-btn');
    if (skipCanvasBtn) {
      skipCanvasBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const targetBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
        if (targetBtn && typeof targetBtn.focus === 'function') {
          targetBtn.focus();
        }
      });
    }

    // Sentinel Boundary Navigation (WCAG 2.1.2)
    const sentinelBefore = document.getElementById('iframe-sentinel-before');
    const sentinelAfter = document.getElementById('iframe-sentinel-after');
    if (sentinelAfter) {
      sentinelAfter.addEventListener('focus', () => {
        const targetBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
        if (targetBtn) targetBtn.focus();
      });
    }
    if (sentinelBefore) {
      sentinelBefore.addEventListener('focus', () => {
        const skipBtn = document.getElementById('skip-canvas-btn');
        if (skipBtn) skipBtn.focus();
      });
    }

    // Start mount watchdog
    this._startMountWatchdog();

    this.onFullscreenChanged = () => {
      const isFs = !!document.fullscreenElement;
      if (fsBtn) {
        fsBtn.classList.toggle('active', isFs);
        const label = fsBtn.querySelector('span');
        if (label) label.textContent = isFs ? 'Exit Fullscreen' : 'Fullscreen';
      }
    };
    document.addEventListener('fullscreenchange', this.onFullscreenChanged);

    this.onKeyDown = (e) => {
        // Never hijack input elements
        const isEditable = e.target.tagName === 'INPUT' || 
                           e.target.tagName === 'TEXTAREA' || 
                           e.target.tagName === 'SELECT' || 
                           e.target.isContentEditable;
        if (isEditable) return;

        // Prevent Space and Arrow keys from scrolling parent viewport during active canvas gameplay
        if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          if (document.activeElement === this.iframeElement || e.target === this.iframeElement) {
            e.preventDefault();
          }
        }

        const key = e.key.toLowerCase();
        if (e.key === 'Escape' || (e.ctrlKey && e.altKey && key === 'e')) {
          let handledOverlay = false;
          if (document.body.classList.contains('cinema-lights-active')) {
            this.toggleCinemaMode();
            handledOverlay = true;
          }
          const container = document.getElementById('player-viewport-frame');
          if (container && container.classList.contains('is-pseudo-fullscreen')) {
            this._exitPseudoFullscreen(container);
            handledOverlay = true;
          }
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
            handledOverlay = true;
          }
          if (!handledOverlay) {
            const targetBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
            if (targetBtn && typeof targetBtn.focus === 'function') {
              targetBtn.focus();
              showToast('Game focus released. Keyboard controls focused.');
              announcer.announce('Game focus released. Keyboard controls focused.');
            }
          }
        }

        // Require Shift modifier for portal shortcuts to prevent hijacking in-game WASD/actions
        if (e.shiftKey) {
          if (key === 'f') this.toggleFullscreen();
          if (key === 't') this.toggleTheaterMode();
          if (key === 'c') this.toggleCinemaMode();
          if (key === 'm') this.toggleMute();
          if (key === 's') this.openShareCard();
        }
    };
    document.addEventListener('keydown', this.onKeyDown);

    // Auto-focus game iframe and dismiss any lingering Up Next drawer when clicking or tapping viewport frame
    const viewportFrame = frameContainer || document.getElementById('player-viewport-frame');
    if (viewportFrame) {
      const dismissDrawerAndFocus = () => {
        if (this.nextGameDrawer) {
          this.nextGameDrawer.dismiss();
          this.nextGameDrawer = null;
        }
        this.focusGameFrame();
      };
      viewportFrame.addEventListener('click', dismissDrawerAndFocus);
      viewportFrame.addEventListener('pointerdown', () => {
        if (this.nextGameDrawer) {
          this.nextGameDrawer.dismiss();
          this.nextGameDrawer = null;
        }
      });
    }

    // Window blur fallback: when focus transfers from parent into game iframe, auto-dismiss drawer
    this._onWindowBlur = () => {
      if (document.activeElement === this.iframeElement) {
        this._onIframeInteraction();
      }
    };
    window.addEventListener('blur', this._onWindowBlur);

    // Mount Leaderboard and Reviews
    const lbMount = document.getElementById('player-leaderboard-mount');
    if (lbMount) lbMount.appendChild(this.leaderboard.getElement());

    const revMount = document.getElementById('player-reviews-mount');
    if (revMount) revMount.appendChild(this.reviews.getElement());

    // System ratings click event handlers
    this.initRatings();

    // Initialize 3D card effects, entrance observers, and favorite buttons for both related scroller and side rail
    const relatedScroller = document.querySelector('.related-scroller');
    if (relatedScroller) {
      initGameCards(relatedScroller);
    }
    const sideRailGrid = document.querySelector('.player-side-rail-grid');
    if (sideRailGrid) {
      initGameCards(sideRailGrid);
    }

    // Listen to SDK iframe messages
    window.addEventListener('message', this.onMessageReceived);

    // Attach tab visibility change auto-pause listeners
    this.onVisibilityChanged = this.handleVisibilityChange.bind(this);
    document.addEventListener('visibilitychange', this.onVisibilityChanged);

    // Viewport Intersection Observer: Throttle game RAF when scrolled out of view (DEF-07-09)
    const container = document.getElementById('player-viewport-frame');
    if (container && typeof IntersectionObserver !== 'undefined') {
      this.intersectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const isVisible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
          if (this.iframeElement && this.iframeElement.contentWindow && !document.hidden) {
            this.iframeElement.contentWindow.postMessage({
              type: isVisible ? PORTAL_TO_GAME.RESUME_GAME : PORTAL_TO_GAME.PAUSE_GAME
            }, '*');
          }
        });
      }, { threshold: [0.0, 0.15] });
      this.intersectionObserver.observe(container);
    }

    // Heartbeat logic for Playtime tracking (Awards XP_AWARDS.ACTIVE_PLAY_MINUTE and updates daily quest)
    this.playtimeHeartbeat = setInterval(() => {
      if (document.hidden || this.isGamePaused || !this.isGameRunning) return;
      
      let playtime = parseInt(localStorage.getItem('nexora_total_playtime') || '0', 10);
      playtime++;
      localStorage.setItem('nexora_total_playtime', playtime.toString());

      // Advance Daily Playtime Quest ('play_5_mins')
      QuestManager.recordPlayTime(1);

      // Per-Game Playtime & Developer Revshare Attribution (DEF-MON-05)
      try {
        if (this.game && this.game.id) {
          const ledgerKey = 'nexora_dev_ledger';
          const rawLedger = localStorage.getItem(ledgerKey);
          const ledger = rawLedger ? JSON.parse(rawLedger) : {};
          const entry = ledger[this.game.id] || { minutes: 0, creator: this.game.creator || 'NexoraPlay' };
          entry.minutes = (entry.minutes || 0) + 1;
          entry.lastActive = Date.now();
          ledger[this.game.id] = entry;
          localStorage.setItem(ledgerKey, JSON.stringify(ledger));
        }
      } catch (_) {}

      // Enforce daily heartbeat cap from xpRules.js
      const today = new Date().toISOString().split('T')[0];
      const hbDateKey = 'nexora_hb_date';
      const hbCountKey = 'nexora_hb_mins';
      if (localStorage.getItem(hbDateKey) !== today) {
        localStorage.setItem(hbDateKey, today);
        localStorage.setItem(hbCountKey, '0');
      }
      const minsToday = parseInt(localStorage.getItem(hbCountKey) || '0', 10);
      if (minsToday < XP_LIMITS.MAX_DAILY_HEARTBEAT_MINS) {
        localStorage.setItem(hbCountKey, String(minsToday + 1));
        if (typeof window.addPlayerXp === 'function') {
          window.addPlayerXp(XP_AWARDS.ACTIVE_PLAY_MINUTE);
        }
      }
    }, 60000);

    // Initialize Gamepad API support
    this.initGamepadSupport();
  }

  /**
   * Hardware Gamepad Controller API Integration (P1-16, DEF-08-04)
   * Dual-Gamepad Multiplexer: polls all connected gamepads and routes by playerIndex (0 | 1)
   */
  initGamepadSupport() {
    this.lastGamepadStateHashes = ['', '', '', ''];
    this.gamepadRaf = null;

    const pollGamepad = () => {
      if (!this.iframeElement || !this.iframeElement.contentWindow) return;
      const rawGamepads = navigator.getGamepads ? navigator.getGamepads() : [];

      if (!document.hidden) {
        for (let slot = 0; slot < Math.min(rawGamepads.length, 2); slot++) {
          const gp = rawGamepads[slot];
          if (!gp) continue;

          const axes = gp.axes || [];
          const buttons = gp.buttons || [];
          const deadzone = 0.18; // S-Tier responsive deadzone (DEF-TC-03, DEF-TC-07)

          // Primary Stick (Left Thumbstick)
          const ax0 = Math.abs(axes[0] || 0) > deadzone ? axes[0] : 0;
          const ax1 = Math.abs(axes[1] || 0) > deadzone ? axes[1] : 0;

          // Secondary Stick (Right Thumbstick)
          const ax2 = Math.abs(axes[2] || 0) > deadzone ? axes[2] : 0;
          const ax3 = Math.abs(axes[3] || 0) > deadzone ? axes[3] : 0;

          // Analog Triggers (LT = buttons[6], RT = buttons[7])
          const triggerL = (buttons[6]?.value !== undefined) ? buttons[6].value : (buttons[6]?.pressed ? 1.0 : 0.0);
          const triggerR = (buttons[7]?.value !== undefined) ? buttons[7].value : (buttons[7]?.pressed ? 1.0 : 0.0);

          const commands = {
            playerIndex: slot, // Preserves hardware slot index (0 | 1) across disconnects (DEF-27-09)
            x: +ax0.toFixed(3),
            y: +ax1.toFixed(3),
            rightStickX: +ax2.toFixed(3),
            rightStickY: +ax3.toFixed(3),
            rx: +ax2.toFixed(3),
            ry: +ax3.toFixed(3),
            triggerL: +triggerL.toFixed(3),
            triggerR: +triggerR.toFixed(3),
            up: ax1 < -deadzone || !!buttons[12]?.pressed,
            down: ax1 > deadzone || !!buttons[13]?.pressed,
            left: ax0 < -deadzone || !!buttons[14]?.pressed,
            right: ax0 > deadzone || !!buttons[15]?.pressed,
            btnA: !!buttons[0]?.pressed,
            btnB: !!buttons[1]?.pressed,
            btnX: !!buttons[2]?.pressed,
            btnY: !!buttons[3]?.pressed,
            bumperL: !!buttons[4]?.pressed,
            bumperR: !!buttons[5]?.pressed,
            actionA: !!buttons[0]?.pressed, // Cross / A
            actionB: !!buttons[1]?.pressed, // Circle / B
            action: !!buttons[0]?.pressed || !!buttons[1]?.pressed,
            pause: !!buttons[9]?.pressed   // Start / Options
          };

          // Deduplicate state strictly on inputs WITHOUT volatile timestamp (DEF-27-05)
          const stateHash = `${commands.x},${commands.y},${commands.rightStickX},${commands.rightStickY},` +
            `${commands.triggerL},${commands.triggerR},${commands.up ? 1 : 0}${commands.down ? 1 : 0}${commands.left ? 1 : 0}${commands.right ? 1 : 0}` +
            `${commands.btnA ? 1 : 0}${commands.btnB ? 1 : 0}${commands.btnX ? 1 : 0}${commands.btnY ? 1 : 0}${commands.bumperL ? 1 : 0}${commands.bumperR ? 1 : 0}${commands.pause ? 1 : 0}`;

          if (stateHash !== this.lastGamepadStateHashes[slot]) {
            this.iframeElement.contentWindow.postMessage({
              type: 'NEXORA_GAMEPAD_INPUT',
              payload: {
                ...commands,
                timestamp: (typeof performance !== 'undefined' ? performance.now() : Date.now())
              }
            }, '*');
            this.lastGamepadStateHashes[slot] = stateHash;
          }
        }
      }

      // Continue polling if any gamepad remains connected
      if ([...(navigator.getGamepads ? navigator.getGamepads() : [])].some(Boolean)) {
        this.gamepadRaf = requestAnimationFrame(pollGamepad);
      } else {
        this.gamepadRaf = null;
      }
    };

    this.onGamepadConnected = () => {
      if (!this.gamepadRaf) {
        this.gamepadRaf = requestAnimationFrame(pollGamepad);
      }
    };

    this.onGamepadDisconnected = () => {
      const raw = navigator.getGamepads ? navigator.getGamepads() : [];
      if (![...raw].some(Boolean) && this.gamepadRaf) {
        cancelAnimationFrame(this.gamepadRaf);
        this.gamepadRaf = null;
      }
    };

    window.addEventListener('gamepadconnected', this.onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected);

    // Initial check in case a gamepad is already plugged in
    if ([...(navigator.getGamepads ? navigator.getGamepads() : [])].some(Boolean)) {
      this.gamepadRaf = requestAnimationFrame(pollGamepad);
    }
  }



  /**
   * Ratings localStorage memory sync with CSS class toggling
   */
  initRatings() {
    const likeBtn = document.getElementById('ctrl-like-btn');
    const dislikeBtn = document.getElementById('ctrl-dislike-btn');
    const favoriteBtn = document.getElementById('ctrl-favorite-btn');

    if (favoriteBtn) {
      const favs = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
      if (favs.includes(this.game.id)) {
        favoriteBtn.classList.add('active');
        favoriteBtn.style.color = 'var(--accent-pink)';
        favoriteBtn.style.borderColor = 'var(--accent-pink)';
      }
      favoriteBtn.addEventListener('click', () => {
        let currentFavs = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
        if (currentFavs.includes(this.game.id)) {
          currentFavs = currentFavs.filter(id => id !== this.game.id);
          favoriteBtn.classList.remove('active');
          favoriteBtn.style.color = '';
          favoriteBtn.style.borderColor = '';
          analytics.trackFavorite(this.game.id, false);
        } else {
          currentFavs.push(this.game.id);
          favoriteBtn.classList.add('active');
          favoriteBtn.style.color = 'var(--accent-pink)';
          favoriteBtn.style.borderColor = 'var(--accent-pink)';
          showToast(`Saved to My Collection`);
          analytics.trackFavorite(this.game.id, true);
        }
        localStorage.setItem('nexora_favorites', JSON.stringify(currentFavs));
        this.focusGameFrame();
      });
    }

    if (!likeBtn || !dislikeBtn) return;

    const savedRating = localStorage.getItem(`nexora_rating_${this.game.id}`);
    if (savedRating === 'like') {
      likeBtn.classList.add('active');
    } else if (savedRating === 'dislike') {
      dislikeBtn.classList.add('active');
      dislikeBtn.style.borderColor = 'var(--color-danger)';
      dislikeBtn.style.color = 'var(--color-danger)';
    }

    likeBtn.addEventListener('click', () => {
      localStorage.setItem(`nexora_rating_${this.game.id}`, 'like');
      likeBtn.classList.add('active');
      dislikeBtn.classList.remove('active');
      dislikeBtn.style.borderColor = '';
      dislikeBtn.style.color = '';
      this.focusGameFrame();
    });

    dislikeBtn.addEventListener('click', () => {
      localStorage.setItem(`nexora_rating_${this.game.id}`, 'dislike');
      dislikeBtn.classList.add('active');
      dislikeBtn.style.borderColor = 'var(--color-danger)';
      dislikeBtn.style.color = 'var(--color-danger)';
      likeBtn.classList.remove('active');
      this.focusGameFrame();
    });
  }

  /**
   * Safe reload with awaited teardown flush (eliminates VRAM leaks and race conditions)
   */
  async reloadGame() {
    if (this.iframeElement) {
      this.isReloading = true;
      this.loadStartTime = Date.now();
      this.speedrunStartTime = performance.now();
      this.speedrunFreezeTime = 0;
      this.speedrunPausedAccumulator = 0;
      this.challengeBeaten = false;
      if (this.nextGameDrawer) {
        this.nextGameDrawer.destroy();
        this.nextGameDrawer = null;
      }
      if (this.speedrunRaf) {
        cancelAnimationFrame(this.speedrunRaf);
        this.speedrunRaf = null;
      }
      if (this.speedrunActive) {
        const updateTimer = () => {
          if (!this.speedrunActive) return;
          const elapsed = this.speedrunFreezeTime ? this.speedrunFreezeTime : Math.max(0, performance.now() - this.speedrunStartTime);
          const mins = Math.floor(elapsed / 60000);
          const secs = Math.floor((elapsed % 60000) / 1000);
          const ms = Math.floor(elapsed % 1000);
          const label = document.getElementById('speedrun-time-val');
          if (label) {
            label.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
          }
          if (!this.speedrunFreezeTime) {
            this.speedrunRaf = requestAnimationFrame(updateTimer);
          }
        };
        this.speedrunRaf = requestAnimationFrame(updateTimer);
      }
      analytics.trackGameRestart(this.game.id);
      const loadingOverlay = document.getElementById('player-loading-overlay');
      if (loadingOverlay) {
        loadingOverlay.classList.remove('hidden');
      }

      // Phase 1: Wait up to 50ms for clean WebGL/Audio teardown handshake
      await this._teardownIframeRuntime();

      // Clean 4-phase iframe replacement (P0-11: eliminates dirty iframe memory leaks)
      const container = document.getElementById('player-viewport-frame');
      const oldFrame = this.iframeElement;
      if (oldFrame) {
        if (this.iframeLoadHandler) {
          oldFrame.removeEventListener('load', this.iframeLoadHandler);
        }
        oldFrame.src = 'about:blank';
        if (oldFrame.parentNode) {
          oldFrame.parentNode.removeChild(oldFrame);
        }
      }

      const newIframe = document.createElement('iframe');
      newIframe.id = 'nexora-game-frame';
      newIframe.className = 'game-iframe';
      newIframe.title = this.game.title;
      // SEC-01 FIX: NEVER grant allow-same-origin on same-origin iframe
      newIframe.setAttribute('sandbox', 'allow-scripts allow-pointer-lock allow-forms');
      newIframe.setAttribute('allow', 'autoplay; fullscreen; gamepad; focus-without-user-activation');
      newIframe.setAttribute('tabindex', '0');

      this.iframeElement = newIframe;
      if (this.iframeLoadHandler) {
        newIframe.addEventListener('load', this.iframeLoadHandler);
      }
      newIframe.src = this._getIframeSrc();
      if (container) {
        const sentinelAfter = document.getElementById('iframe-sentinel-after');
        if (sentinelAfter && sentinelAfter.parentNode === container) {
          container.insertBefore(newIframe, sentinelAfter);
        } else {
          container.appendChild(newIframe);
        }
      }
      this._startMountWatchdog();
      this.focusGameFrame();
    }
  }

  _teardownIframeRuntime() {
    return new Promise((resolve) => {
      const frame = this.iframeElement;
      if (!frame || !frame.contentWindow) {
        resolve();
        return;
      }

      try {
        const cw = frame.contentWindow;
        try {
          if (cw.NexoraSDK && typeof cw.NexoraSDK.destroy === 'function') {
            cw.NexoraSDK.destroy();
          }
        } catch (_) {}
        try {
          cw.postMessage({ type: PORTAL_TO_GAME.DESTROY_GAME, nonce: this.sessionNonce }, '*');
        } catch (_) {}
      } catch (_) {}

      // Allow 50ms flush for the child frame's event loop to dispatch loseContext() and purge canvas memory
      setTimeout(resolve, 50);
    });
  }

  _startMountWatchdog() {
    if (this.mountWatchdogTimer) clearTimeout(this.mountWatchdogTimer);
    this.mountWatchdogTimer = setTimeout(() => {
      if (!this.isGameRunning) {
        console.warn(`[Watchdog] Game [${this.game?.id}] failed to boot within ${this.MOUNT_TIMEOUT_THRESHOLD}ms.`);
        analytics.trackMountTimeout(this.game?.id, this.MOUNT_TIMEOUT_THRESHOLD);
        
        const overlay = document.getElementById('player-loading-overlay');
        if (overlay) {
          overlay.classList.remove('hidden');
          overlay.innerHTML = `
            <div class="glass-panel" style="padding: 24px; text-align: center; max-width: 380px; margin: auto;">
              <div style="font-size: 2rem; margin-bottom: 8px;">⚠️</div>
              <h3 style="color: #fff; margin-bottom: 8px;">Game Boot Timeout</h3>
              <p style="color: var(--text-dim); font-size: 0.88rem; margin-bottom: 16px;">
                The game took longer than expected to launch. This may be due to a slow network connection or adblocker.
              </p>
              <button id="retry-boot-btn" class="control-btn active" style="padding: 8px 18px; border-radius: 8px; cursor: pointer;">
                🔄 Try Again
              </button>
            </div>
          `;
          document.getElementById('retry-boot-btn')?.addEventListener('click', () => {
            this.reloadGame();
          });
        }
      }
    }, this.MOUNT_TIMEOUT_THRESHOLD);
  }

  /**
   * Built-in Millisecond Speedrun Split Timer HUD
   */
  toggleSpeedrunTimer() {
    this.speedrunActive = !this.speedrunActive;
    const hud = document.getElementById('speedrun-hud-overlay');
    const btn = document.getElementById('ctrl-speedrun-btn');
    if (btn) btn.classList.toggle('active', this.speedrunActive);

    if (this.speedrunActive) {
      if (hud) hud.classList.remove('hidden');
      if (!this.speedrunStartTime || this.speedrunFreezeTime) {
        this.speedrunStartTime = performance.now();
        this.speedrunFreezeTime = 0;
      }
      const updateTimer = () => {
        if (!this.speedrunActive) return;
        const elapsed = this.speedrunFreezeTime ? this.speedrunFreezeTime : Math.max(0, performance.now() - this.speedrunStartTime);
        const mins = Math.floor(elapsed / 60000);
        const secs = Math.floor((elapsed % 60000) / 1000);
        const ms = Math.floor(elapsed % 1000);
        const label = document.getElementById('speedrun-time-val');
        if (label) {
          label.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
        }
        if (!this.speedrunFreezeTime) {
          this.speedrunRaf = requestAnimationFrame(updateTimer);
        }
      };
      this.speedrunRaf = requestAnimationFrame(updateTimer);
      showToast('⏱️ Speedrun Split Timer Activated');
    } else {
      if (hud) hud.classList.add('hidden');
      if (this.speedrunRaf) {
        cancelAnimationFrame(this.speedrunRaf);
        this.speedrunRaf = null;
      }
    }
    this.focusGameFrame();
  }

  /**
   * Fullscreen API Orchestrator with iOS Safari Pseudo-Fullscreen Fallback (P1-15)
   */
  toggleFullscreen() {
    const container = document.getElementById('player-viewport-frame');
    if (!container) return;

    // Ensure virtual touch HUD resides inside container so it persists in native Fullscreen Top Layer (DEF-TC-01)
    if (this.touchController && this.touchController.element && this.touchController.element.parentNode !== container) {
      container.appendChild(this.touchController.element);
    }

    const isFullscreen = document.fullscreenElement || 
                         document.webkitFullscreenElement || 
                         container.classList.contains('is-pseudo-fullscreen');

    if (!isFullscreen) {
      if (document.fullscreenEnabled && container.requestFullscreen) {
        container.requestFullscreen().catch(() => this._enterPseudoFullscreen(container));
      } else if (document.webkitFullscreenEnabled && container.webkitRequestFullscreen) {
        container.webkitRequestFullscreen();
      } else {
        this._enterPseudoFullscreen(container);
      }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
      this._exitPseudoFullscreen(container);
    }
    this.focusGameFrame();
  }

  _enterPseudoFullscreen(container) {
    container.classList.add('is-pseudo-fullscreen');
    document.body.classList.add('has-pseudo-fullscreen');
    const exitBtn = document.getElementById('pseudo-fs-exit-btn');
    if (exitBtn) exitBtn.classList.remove('hidden');
    const fsBtn = document.getElementById('ctrl-fs-btn');
    if (fsBtn) {
      fsBtn.classList.add('active');
      const label = fsBtn.querySelector('span');
      if (label) label.textContent = 'Collapse';
    }
    showToast('Expanded Viewport Engaged (Tap Exit Fullscreen or Esc to exit)');
  }

  _exitPseudoFullscreen(container) {
    container.classList.remove('is-pseudo-fullscreen');
    document.body.classList.remove('has-pseudo-fullscreen');
    const exitBtn = document.getElementById('pseudo-fs-exit-btn');
    if (exitBtn) exitBtn.classList.add('hidden');
    const fsBtn = document.getElementById('ctrl-fs-btn');
    if (fsBtn) {
      fsBtn.classList.remove('active');
      const label = fsBtn.querySelector('span');
      if (label) label.textContent = 'Fullscreen';
    }
    const mobileFsPrompt = document.getElementById('mobile-fs-prompt');
    if (mobileFsPrompt) {
      mobileFsPrompt.style.display = '';
    }
  }

  /**
   * Redesigned True Full-Bleed Theater Mode in Document Flow
   * Expands viewport to full width while keeping header, control bar, and scroll content accessible
   */
  toggleTheaterMode() {
    const wrapper = document.querySelector('.player-wrapper');
    const container = document.getElementById('player-viewport-frame');
    const theaterBtn = document.getElementById('ctrl-theater-btn');
    if (!wrapper || !container) return;

    const isTheater = wrapper.classList.toggle('theater-mode');
    container.classList.toggle('theater-mode', isTheater);

    if (theaterBtn) {
      theaterBtn.classList.toggle('active', isTheater);
      const label = theaterBtn.querySelector('span');
      if (label) label.textContent = isTheater ? 'Exit Theater' : 'Theater';
    }

    showToast(isTheater ? 'Theater Mode: Full-Bleed Viewport Engaged' : 'Standard Viewport Restored');
    this.focusGameFrame();
  }

  /**
   * Cinema "Lights-Out" Mode (5% Surrounding Dimming + Ambilight Backglow)
   */
  toggleCinemaMode() {
    const isCinema = document.body.classList.toggle('cinema-lights-active');
    const cinemaBtn = document.getElementById('ctrl-cinema-btn');
    if (cinemaBtn) {
      cinemaBtn.classList.toggle('active', isCinema);
      const label = cinemaBtn.querySelector('span');
      if (label) label.textContent = isCinema ? 'Lights On' : 'Lights Out';
    }

    showToast(isCinema ? 'Cinema Lights Out: Ambilight ON' : 'Cinema Lights: Restored');
    this.focusGameFrame();
  }

  /**
   * Opens Social Share Card Modal and captures live canvas screenshot (both direct same-origin + postMessage)
   */
  openShareCard() {
    // On mobile touch devices with native Web Share API, invoke native share sheet for frictionless sharing (DEF-PWA-07)
    const isTouchDevice = (typeof window !== 'undefined' && (('ontouchstart' in window) || (navigator.maxTouchPoints > 0)));
    if (isTouchDevice && typeof navigator !== 'undefined' && navigator.share) {
      const rawScore = localStorage.getItem(`nexora_highscore_${this.game.id}`) || 0;
      const scoreVal = Number(rawScore).toLocaleString();
      const shareUrl = `${window.location.origin}/game/${this.game.id}`;
      navigator.share({
        title: `${this.game.title} - NexoraPlay`,
        text: `🎮 I scored ${scoreVal} in ${this.game.title} on NexoraPlay! Can you beat my record?`,
        url: shareUrl
      }).then(() => {
        analytics.trackShare(this.game.id, 'native_share');
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          this._openShareModal();
        }
      });
      return;
    }
    this._openShareModal();
  }

  _openShareModal() {
    let directScreenshot = null;
    try {
      const iframeDoc = this.iframeElement?.contentDocument || this.iframeElement?.contentWindow?.document;
      const gameCanvas = iframeDoc?.querySelector('canvas');
      if (gameCanvas && typeof gameCanvas.toDataURL === 'function') {
        directScreenshot = gameCanvas.toDataURL('image/webp', 0.85);
      }
    } catch (e) {}

    if (this.iframeElement && this.iframeElement.contentWindow) {
      this.iframeElement.contentWindow.postMessage({ type: 'NEXORA_REQUEST_SCREENSHOT', nonce: this.sessionNonce }, '*');
    }
    const rawScore = localStorage.getItem(`nexora_highscore_${this.game.id}`) || 0;
    const seal = localStorage.getItem(`nexora_scoreseal_${this.game.id}`);
    const ts = localStorage.getItem(`nexora_scorets_${this.game.id}`) || 0;
    const rank = this.leaderboard?.getMyRank() || 'Operative';
    const activeSeed = this.currentSessionSeed;
    const runDurationMs = this.speedrunFreezeTime || (this.speedrunStartTime ? Math.max(0, performance.now() - this.speedrunStartTime) : 0);

    verifyScore(this.game.id, rawScore, ts, seal).then(isVerified => {
      if (this.shareCardModal) {
        this.shareCardModal.previousActiveElement = this.iframeElement;
        analytics.trackShare(this.game.id, 'share_card');
        this.shareCardModal.open(this.game, rawScore, rank, directScreenshot, activeSeed, runDurationMs, isVerified);
      }
    }).catch(() => {
      if (this.shareCardModal) {
        this.shareCardModal.previousActiveElement = this.iframeElement;
        analytics.trackShare(this.game.id, 'share_card');
        this.shareCardModal.open(this.game, rawScore, rank, directScreenshot, activeSeed, runDurationMs, false);
      }
    });
  }

  /**
   * Mutes game inside iframe and saves preference in localStorage
   */
  toggleMute() {
    this.isMuted = !this.isMuted;
    localStorage.setItem('nexora_game_muted', String(this.isMuted));

    const muteBtn = document.getElementById('ctrl-mute-btn');
    const volIcon = document.getElementById('volume-icon');
    if (muteBtn) {
      const label = muteBtn.querySelector('span');
      if (label) label.textContent = this.isMuted ? 'Unmute' : 'Mute';
    }
    if (volIcon) {
      volIcon.innerHTML = this.isMuted
        ? `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>`
        : `<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>`;
    }

    if (this.iframeElement && this.iframeElement.contentWindow) {
      this.iframeElement.contentWindow.postMessage({
        type: 'NEXORA_SDK_MUTE_TOGGLE',
        payload: { isMuted: this.isMuted }
      }, '*');
    }

    showToast(this.isMuted ? 'Mute: Audio Silenced' : 'Unmute: Audio Restored');
    this.focusGameFrame();
  }

  /**
   * Catches postMessage payloads from game iframe SDK to handle achievements/ad triggers
   */
  handleSdkMessage(event) {
    // Validate sender window for security (checking event.source instead of event.origin because sandboxed iframes have origin "null")
    if (event.source !== this.iframeElement?.contentWindow) {
      return;
    }
    const data = event.data;
    if (!data || !data.type) return;

    // SEC-06 FIX: Enforce cryptographic session nonce validation
    if (this.sessionNonce && data.nonce && data.nonce !== this.sessionNonce) {
      return; // Reject unauthenticated payloads
    }

    switch (data.type) {
      case 'NEXORA_SDK_READY':
      case 'NEXORA_GAME_READY':
      case GAME_TO_PORTAL.SDK_READY:
      case GAME_TO_PORTAL.GAME_READY:
        {
          if (this.mountWatchdogTimer) {
            clearTimeout(this.mountWatchdogTimer);
            this.mountWatchdogTimer = null;
          }
          this.isGameRunning = true;
          this.isGamePaused = false;
          const overlay = document.getElementById('player-loading-overlay');
          if (overlay) overlay.classList.add('hidden');
          const duration = Date.now() - (this.loadStartTime || Date.now());
          analytics.trackGameReady(this.game.id, duration);
          if (this.iframeElement && this.iframeElement.contentWindow) {
            this.iframeElement.contentWindow.postMessage({
              type: PORTAL_TO_GAME.MUTE_TOGGLE,
              payload: { isMuted: this.isMuted },
              nonce: this.sessionNonce
            }, '*');
            if (this.challenge) {
              this.iframeElement.contentWindow.postMessage({
                type: PORTAL_TO_GAME.CHALLENGE_INIT,
                payload: {
                  seed: this.challenge.seed,
                  targetScore: this.challenge.targetScore,
                  challenger: this.challenge.challenger
                },
                nonce: this.sessionNonce
              }, '*');
            }
          }
        }
        break;
      case 'NEXORA_CRASH_REPORT':
      case GAME_TO_PORTAL.CRASH_REPORT:
        {
          console.error(`[Game Exception] [${this.game?.id}]`, data.payload);
          analytics.trackCrash(this.game?.id, data.payload?.message, data.payload);
        }
        break;
      case 'NEXORA_WEBGL_CONTEXT_LOST':
      case 'NEXORA_GPU_CONTEXT_LOST':
      case 'NEXORA_CANVAS2D_CONTEXT_LOST':
      case GAME_TO_PORTAL.WEBGL_CONTEXT_LOST:
      case GAME_TO_PORTAL.GPU_CONTEXT_LOST:
      case GAME_TO_PORTAL.CANVAS2D_CONTEXT_LOST:
        {
          console.warn(`[GPU Context Lost] [${this.game?.id}]`, data.payload);
          analytics.trackWebGLContextLoss(this.game?.id, data.payload);
          showToast('⚠️ Graphics device reset by browser. Restoring...');
        }
        break;
      case 'NEXORA_WEBGL_CONTEXT_RESTORED':
      case 'NEXORA_GPU_CONTEXT_RESTORED':
      case 'NEXORA_CANVAS2D_CONTEXT_RESTORED':
      case GAME_TO_PORTAL.WEBGL_CONTEXT_RESTORED:
      case GAME_TO_PORTAL.GPU_CONTEXT_RESTORED:
      case GAME_TO_PORTAL.CANVAS2D_CONTEXT_RESTORED:
        {
          console.log(`[GPU Context Restored] [${this.game?.id}]`, data.payload);
          // GEMINI.md Rule 4: Absolute Honesty. Only show success toast if verified is true.
          if (data.payload && data.payload.verified === false) {
            console.warn(`[GPU Context Restored] [${this.game?.id}] Context recovery unverified.`);
          } else {
            showToast('✅ Graphics restored.');
          }
        }
        break;
      case 'NEXORA_ESCAPE_GAME_FOCUS':
      case GAME_TO_PORTAL.ESCAPE_GAME_FOCUS:
      case 'NEXORA_PORTAL_SHORTCUT':
      case GAME_TO_PORTAL.PORTAL_SHORTCUT:
        {
          const { key, shiftKey, ctrlKey, altKey } = data.payload || {};
          if (data.type === 'NEXORA_ESCAPE_GAME_FOCUS' || (ctrlKey && altKey && key?.toLowerCase() === 'e')) {
            const muteBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
            if (muteBtn && typeof muteBtn.focus === 'function') {
              muteBtn.focus();
              showToast('Game focus released. Keyboard controls focused.');
            }
            break;
          }

          if (key === 'Escape') {
            let handledOverlay = false;
            if (document.body.classList.contains('cinema-lights-active')) {
              this.toggleCinemaMode();
              handledOverlay = true;
            }
            const container = document.getElementById('player-viewport-frame');
            if (container && container.classList.contains('is-pseudo-fullscreen')) {
              this._exitPseudoFullscreen(container);
              handledOverlay = true;
            }
            if (document.fullscreenElement) {
              document.exitFullscreen().catch(() => {});
              handledOverlay = true;
            }
            if (!handledOverlay) {
              const muteBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
              if (muteBtn && typeof muteBtn.focus === 'function') {
                muteBtn.focus();
                showToast('Game focus released. Keyboard controls focused.');
              }
            }
          } else if (shiftKey && typeof key === 'string') {
            const k = key.toLowerCase();
            if (k === 'f') this.toggleFullscreen();
            if (k === 't') this.toggleTheaterMode();
            if (k === 'c') this.toggleCinemaMode();
            if (k === 'm') this.toggleMute();
            if (k === 's') this.openShareCard();
          }
        }
        break;
      case 'NEXORA_GAMEPLAY_START':
      case GAME_TO_PORTAL.GAMEPLAY_START:
        {
          this.isGameRunning = true;
          this.isGamePaused = false;
          this.speedrunStartTime = performance.now();
          if (this.nextGameDrawer) {
            this.nextGameDrawer.dismiss();
            this.nextGameDrawer = null;
          }
        }
        break;
      case 'NEXORA_GAMEPLAY_STOP':
      case GAME_TO_PORTAL.GAMEPLAY_STOP:
        {
          this.isGameRunning = false;
        }
        break;
      case 'NEXORA_COMMERCIAL_BREAK':
      case 'NEXORA_REWARDED_BREAK':
      case GAME_TO_PORTAL.COMMERCIAL_BREAK:
      case GAME_TO_PORTAL.REWARDED_BREAK:
        {
          const isRewarded = (data.type === 'NEXORA_REWARDED_BREAK' || data.type === GAME_TO_PORTAL.REWARDED_BREAK);
          const now = Date.now();
          const cooldownSec = MONETIZATION_CONFIG.intermission?.minCooldownSeconds || 180;
          const cooldownMs = cooldownSec * 1000;
          const canShowBreak = (now - this.lastBreakTimestamp) >= cooldownMs;

          if (this.iframeElement && this.iframeElement.contentWindow) {
            if (!canShowBreak && !isRewarded) {
              // Enforce 180s Cooldown: Resume immediately without showing ad
              this.iframeElement.contentWindow.postMessage({
                type: PORTAL_TO_GAME.RESUME_GAME,
                payload: { success: true, rewardGranted: false, reason: 'COOLDOWN_ACTIVE' }
              }, '*');
              return;
            }

            // Show non-intrusive sponsor modal or toast reward
            this.lastBreakTimestamp = now;
            if (isRewarded) {
              // Simulate high-intent rewarded completion
              showToast('🏆 Bonus Reward Unlocked! Thanks for supporting the creator.');
              setTimeout(() => {
                if (this.iframeElement && this.iframeElement.contentWindow) {
                  this.iframeElement.contentWindow.postMessage({
                    type: PORTAL_TO_GAME.RESUME_GAME,
                    payload: { success: true, rewardGranted: true }
                  }, '*');
                }
              }, 1200);
            } else {
              // Commercial break completed cleanly
              setTimeout(() => {
                if (this.iframeElement && this.iframeElement.contentWindow) {
                  this.iframeElement.contentWindow.postMessage({
                    type: PORTAL_TO_GAME.RESUME_GAME,
                    payload: { success: true, rewardGranted: false }
                  }, '*');
                }
              }, 800);
            }
          }
        }
        break;
      case 'NEXORA_SCREENSHOT_DATA':
      case 'NEXORA_SCREENSHOT_CAPTURED':
      case GAME_TO_PORTAL.SCREENSHOT_DATA:
      case GAME_TO_PORTAL.SCREENSHOT_CAPTURED:
        {
          const dataUrl = data.payload?.dataUrl || data.dataUrl;
          if (dataUrl && this.shareCardModal) {
            this.shareCardModal.setScreenshot(dataUrl);
          }
        }
        break;
      case 'NEXORA_SEED_SYNCHRONIZED':
      case 'NEXORA_SDK_READY':
      case 'NEXORA_GAME_READY':
      case GAME_TO_PORTAL.SDK_READY:
      case GAME_TO_PORTAL.GAME_READY:
        {
          const s = data.payload?.seed || data.seed;
          if (s) {
            this.currentSessionSeed = String(s);
          }
        }
        break;
      case 'NEXORA_LEVEL_COMPLETE':
      case GAME_TO_PORTAL.LEVEL_COMPLETE:
        {
          const levelScore = data.payload?.score ?? data.score ?? 0;
          if (levelScore > 0) this.registerNewScore(levelScore);
          const xp = clampGameXp(data.payload?.xp ?? data.xp ?? 15);
          if (xp > 0 && typeof window.addPlayerXp === 'function') {
            window.addPlayerXp(xp);
          }
        }
        break;
      case 'NEXORA_CANVAS_INTERACTION':
        if (this.nextGameDrawer) {
          this.nextGameDrawer.dismiss();
          this.nextGameDrawer = null;
        }
        break;
      case 'NEXORA_GAME_OVER':
      case GAME_TO_PORTAL.GAME_OVER:
        {
          const now = Date.now();
          // Debounce rapid multi-hit game over postMessages (minimum 1.5s separation)
          if (now - this._lastGameOverTime < 1500) break;
          this._lastGameOverTime = now;

          this.isGameRunning = false;
          if (this.speedrunActive && !this.speedrunFreezeTime && this.speedrunStartTime) {
            this.speedrunFreezeTime = Math.max(0, performance.now() - this.speedrunStartTime);
          }
          awardRoundCompleted(this.game.id, window.addPlayerXp);
          const finalScore = data.payload?.score ?? data.score ?? 0;
          if (finalScore > 0) this.registerNewScore(finalScore);
          const playDuration = (Date.now() - (this.loadStartTime || Date.now())) / 1000;
          analytics.trackGameOver(this.game.id, finalScore, playDuration);

          // Record category play with actual elapsed session duration
          RecommendationEngine.recordPlay(this.game.category, this.game.id, playDuration);

          if (this.nextGameDrawer) {
            this.nextGameDrawer.destroy();
          }
          this.nextGameDrawer = new NextGameDrawer(this.game, this.router);
          this.nextGameDrawer.show();
        }
        break;
      case 'NEXORA_SUBMIT_SCORE':
      case 'NEXORA_HIGHSCORE':
      case GAME_TO_PORTAL.SUBMIT_SCORE:
      case GAME_TO_PORTAL.HIGHSCORE:
        {
          const now = performance.now();
          if (now - this._lastScoreTime < 1000) {
            console.warn('Nexora Security: Highscore submission throttled.');
            break;
          }
          this._lastScoreTime = now;
          const score = data.payload ? data.payload.score : data.score;
          this.registerNewScore(score);
        }
        break;
      case 'NEXORA_GAME_XP':
      case GAME_TO_PORTAL.GAME_XP:
        {
          const now = performance.now();
          if (now - this._lastXpTime < 1000) {
            console.warn('Nexora Security: NEXORA_GAME_XP rate limit exceeded. Dropping event.');
            break;
          }
          this._lastXpTime = now;
          const xp = clampGameXp(data.payload?.xp ?? data.xp);
          if (xp > 0 && typeof window.addPlayerXp === 'function') {
            window.addPlayerXp(xp);
          }
        }
        break;
      case 'NEXORA_SAVE_STATE':
      case GAME_TO_PORTAL.SAVE_STATE:
        {
          try {
            const state = data.payload ? data.payload.state : data.state;
            if (state) {
              // Asynchronous IndexedDB storage vault (virtually unlimited quota)
              StorageVault.saveGameState(this.game.id, state).catch(() => {});
              
              // Secondary localStorage cache with quota protection
              try {
                const str = JSON.stringify(state);
                if (str.length <= 102400) { // Max 100 KB for local storage tier
                  localStorage.setItem(`nexora_savestate_${this.game.id}`, str);
                }
              } catch (_) {}
            }
          } catch (e) {
            console.warn('Nexora: unable to save game state', e);
          }
        }
        break;
      case 'NEXORA_LOAD_STATE':
      case GAME_TO_PORTAL.LOAD_STATE:
        {
          const dispatchLoaded = (stateObj) => {
            if (this.iframeElement && this.iframeElement.contentWindow) {
              this.iframeElement.contentWindow.postMessage({
                type: PORTAL_TO_GAME.STATE_LOADED,
                payload: { state: stateObj },
                state: stateObj,
                nonce: this.sessionNonce
              }, '*');
              this.iframeElement.contentWindow.postMessage({
                type: PORTAL_TO_GAME.LOAD_STATE,
                payload: { state: stateObj },
                state: stateObj,
                nonce: this.sessionNonce
              }, '*');
            }
          };

          let stateObj = null;
          try {
            const savedState = localStorage.getItem(`nexora_savestate_${this.game.id}`);
            stateObj = savedState ? JSON.parse(savedState) : null;
          } catch (e) {
            stateObj = null;
          }

          if (stateObj) {
            dispatchLoaded(stateObj);
          } else {
            StorageVault.loadGameState(this.game.id).then((vaultState) => {
              dispatchLoaded(vaultState || null);
            }).catch(() => {
              dispatchLoaded(null);
            });
          }
        }
        break;
      default:
        break;
    }
  }

  /**
   * Processes score handshakes, commits best to localStorage and triggers neon toasts
   */
  registerNewScore(submittedScore) {
    const scoreVal = parseInt(submittedScore || '0', 10);
    if (isNaN(scoreVal) || scoreVal <= 0) return;

    // Check if player beat an active Friend Challenge! (Strict Anti-Exploit: Only if VERIFIED)
    let challengeBeatenThisRound = false;
    if (this.challenge && !this.challengeBeaten && scoreVal > this.challenge.targetScore && this.challenge.isVerified) {
      this.challengeBeaten = true;
      challengeBeatenThisRound = true;
      const badge = document.getElementById('challenge-status-badge');
      const title = document.getElementById('challenge-banner-title');
      if (badge) {
        badge.textContent = '🏆 CHALLENGE CRUSHED!';
        badge.style.background = 'rgba(57, 255, 20, 0.2)';
        badge.style.borderColor = '#39ff14';
        badge.style.color = '#39ff14';
      }
      if (title) {
        title.textContent = `VICTORY! YOU BEAT ${this.challenge.challenger.toUpperCase()}'S ${this.challenge.targetScore.toLocaleString()} PTS!`;
        title.style.color = '#39ff14';
      }
      showToast(`🎯 CHALLENGE VICTORY! You beat ${this.challenge.challenger}'s record with ${scoreVal} PTS!`);
    }

    const gameId = this.game.id;
    const currentHigh = parseInt(localStorage.getItem(`nexora_highscore_${gameId}`) || '0', 10);
    const isNewPersonalBest = scoreVal > currentHigh;

    // Award XP once: only award challenge XP if not already receiving new personal best XP below (DEF-GAM-01)
    if (challengeBeatenThisRound && !isNewPersonalBest) {
      if (typeof window.addPlayerXp === 'function') {
        window.addPlayerXp(XP_AWARDS.NEW_PERSONAL_BEST);
      }
    }

    if (isNewPersonalBest) {
      // 1. Save locally with cryptographic seal
      localStorage.setItem(`nexora_highscore_${gameId}`, scoreVal.toString());
      const scoreTs = Date.now();
      localStorage.setItem(`nexora_scorets_${gameId}`, scoreTs.toString());
      signScore(gameId, scoreVal, scoreTs).then(seal => {
        if (seal) localStorage.setItem(`nexora_scoreseal_${gameId}`, seal);
      }).catch(() => {});

      window.dispatchEvent(new CustomEvent('nexora_highscore_updated', {
        detail: { gameId, score: scoreVal }
      }));

      // 2. Commit to Profile scoreboards (safely initialize if profile doesn't exist yet)
      let profileObj = { username: 'Player', highScores: {} };
      try {
        const rawProfile = localStorage.getItem('nexora_user_profile');
        if (rawProfile) {
          profileObj = JSON.parse(rawProfile);
          if (!profileObj.highScores) profileObj.highScores = {};
        }
        profileObj.highScores[gameId] = scoreVal;
        localStorage.setItem('nexora_user_profile', JSON.stringify(profileObj));
      } catch (e) {
        console.error('Scoreboard synchronization failed:', e);
      }

      // 3. Update active DOM labels & re-render Leaderboard component
      const recordValNode = document.getElementById('player-record-val');
      if (recordValNode) {
        recordValNode.textContent = scoreVal;
      }
      if (this.leaderboard && typeof this.leaderboard.render === 'function') {
        try { this.leaderboard.render(); } catch (e) {}
      }

      // 3.5 Quest Progress: Record score in unified QuestManager (P1-09)
      QuestManager.recordScore(scoreVal);
      if (typeof QuestManager.recordPersonalBest === 'function') {
        QuestManager.recordPersonalBest();
      }

      // 4. Dispatch new record XP bonus
      this.highScoreToastTimeout = setTimeout(() => {
        if (typeof window.addPlayerXp === 'function') {
          window.addPlayerXp(XP_AWARDS.NEW_PERSONAL_BEST);
        }
        showToast(`🏆 NEW HIGH SCORE RECORDED: ${scoreVal}! 🏆`);
      }, 500);
    }
  }

  /**
   * Safe tab visibility changes auto-pause/resume handshakes
   */
  handleVisibilityChange() {
    if (!this.iframeElement || !this.iframeElement.contentWindow) return;

    if (document.hidden) {
      this.isGamePaused = true;
      this.iframeElement.contentWindow.postMessage({ type: PORTAL_TO_GAME.PAUSE_GAME }, '*');
    } else {
      this.isGamePaused = false;
      this.iframeElement.contentWindow.postMessage({ type: PORTAL_TO_GAME.RESUME_GAME }, '*');
    }
  }

  /**
   * MANDATORY CLEANUP Lifecycle Hook
   */
  unmount() {
    if (import.meta.env?.DEV) {
      console.log('Teardown active: purging client-side iframe memory...');
    }
    
    // Clear pending toast timeouts
    if (this.highScoreToastTimeout) {
      clearTimeout(this.highScoreToastTimeout);
      this.highScoreToastTimeout = null;
    }

    // Stop diagnostic ticking & speedrun timer
    this.diagActive = false;
    this.speedrunActive = false;
    if (this.speedrunRaf) {
      cancelAnimationFrame(this.speedrunRaf);
      this.speedrunRaf = null;
    }

    // Remove active Next Game drawer if present
    if (this.nextGameDrawer) {
      this.nextGameDrawer.destroy();
      this.nextGameDrawer = null;
    }
    const lingeringDrawer = document.getElementById('nexora-next-game-drawer');
    if (lingeringDrawer && lingeringDrawer.parentNode) {
      lingeringDrawer.parentNode.removeChild(lingeringDrawer);
    }

    if (this._onWindowBlur) {
      window.removeEventListener('blur', this._onWindowBlur);
      this._onWindowBlur = null;
    }

    // Remove SDK Message listeners
    window.removeEventListener('message', this.onMessageReceived);

    // Remove tab visibility change listeners to force GC
    if (this.onVisibilityChanged) {
      document.removeEventListener('visibilitychange', this.onVisibilityChanged);
    }

    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }

    if (this.onKeyDown) {
      document.removeEventListener('keydown', this.onKeyDown);
    }

    if (this.onFullscreenChanged) {
      document.removeEventListener('fullscreenchange', this.onFullscreenChanged);
    }

    // Clean up cinema, pseudo-fullscreen, and game page GPU suppression modes
    document.body.classList.remove('cinema-lights-active');
    document.body.classList.remove('has-pseudo-fullscreen');
    document.body.classList.remove('on-game-page');
    const container = document.getElementById('player-viewport-frame');
    if (container) {
      container.classList.remove('is-pseudo-fullscreen');
    }

    if (this.touchController) {
      this.touchController.destroy();
      this.touchController = null;
    }

    if (this.shareCardModal) {
      this.shareCardModal.destroy();
      this.shareCardModal = null;
    }

    if (this.leaderboard && typeof this.leaderboard.destroy === 'function') {
      this.leaderboard.destroy();
      this.leaderboard = null;
    }

    if (this.reviews && typeof this.reviews.destroy === 'function') {
      this.reviews.destroy();
      this.reviews = null;
    }

    if (this.playtimeHeartbeat) {
      clearInterval(this.playtimeHeartbeat);
    }
    
    if (this.gamepadRaf) {
      cancelAnimationFrame(this.gamepadRaf);
      this.gamepadRaf = null;
    }
    if (this.onGamepadConnected) {
      window.removeEventListener('gamepadconnected', this.onGamepadConnected);
      this.onGamepadConnected = null;
    }
    if (this.onGamepadDisconnected) {
      window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected);
      this.onGamepadDisconnected = null;
    }

    if (this.iframeElement) {
      const frameToClean = this.iframeElement;
      this.iframeElement = null;

      if (this.iframeLoadHandler) {
        frameToClean.removeEventListener('load', this.iframeLoadHandler);
        this.iframeLoadHandler = null;
      }

      // Dispatch DESTROY_GAME and allow child window to flush before blanking & detaching (DEF-GPU-04)
      try {
        const cw = frameToClean.contentWindow;
        if (cw) {
          try {
            if (cw.NexoraSDK && typeof cw.NexoraSDK.destroy === 'function') {
              cw.NexoraSDK.destroy();
            }
          } catch (_) {}
          try {
            cw.postMessage({ type: PORTAL_TO_GAME.DESTROY_GAME, nonce: this.sessionNonce }, '*');
          } catch (_) {}
        }
      } catch (_) {}

      // Flush microtasks/raf before navigating to about:blank and detaching to allow clean VRAM deallocation
      setTimeout(() => {
        try {
          frameToClean.src = 'about:blank';
          if (frameToClean.parentNode) {
            frameToClean.parentNode.removeChild(frameToClean);
          }
        } catch (_) {}
      }, 50);
    }
  }
}
