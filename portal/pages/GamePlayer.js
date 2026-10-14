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
import { mountBannerAd, mountIntermissionAd } from '../components/AdContainer.js';
import { showToast } from '../components/Toast.js';
import { NextGameDrawer } from '../components/NextGameDrawer.js';

// Student Zero-KYC Monetization: Opera GX affiliate tracking link
export const OPERA_GX_AFFILIATE_LINK = MONETIZATION_CONFIG?.affiliates?.operaGx?.url || 'https://opera.pxf.io/nexora';
// External affiliate links enforce secure target="_blank" and rel="noopener noreferrer" attributes

export class GamePlayerView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    
    // Find active game details in database
    this.game = GAMES_DATABASE.find(item => item.id === params.id);
    this.iframeElement = null;
    this.onMessageReceived = this.handleSdkMessage.bind(this);
    
    // Diagnostic FPS frame tracker variables
    this.diagTime = 0;
    this.diagFrames = 0;
    this.diagActive = false;

    if (this.game) {
      this.touchController = new TouchController();
      this.shareCardModal = new ShareCardModal();
      this.leaderboard = new Leaderboard(this.game.id);
      this.reviews = new Reviews(this.game.id);
    }
  }

  async render() {
    if (!this.game) {
      return `
        <div class="page-container">
          <div class="glass-panel" style="padding: 40px; text-align: center;">
            <h2 style="color: var(--accent-cyan); margin-bottom: 12px;">SYSTEM ERROR: 404</h2>
            <p style="color: var(--text-medium); margin-bottom: 24px;">The requested game console could not be mapped to active catalog indices.</p>
            <a href="/" data-link class="btn-cyber-3d">REBOOT CORE</a>
          </div>
        </div>
      `;
    }

    // Generate dynamic category-based related games carousel using shared component
    const relatedGames = GAMES_DATABASE
      .filter(item => item.category === this.game.category && item.id !== this.game.id)
      .slice(0, 6);

    const relatedMarkup = relatedGames.map((rg, i) => renderGameCard(rg, { staggerIndex: i })).join('');

    // Dynamic Tags
    const tagsMarkup = this.game.tags.map(tag => `
      <span class="player-tag">#${escapeHtml(tag)}</span>
    `).join('');

    // Determine if mobile for fullscreen prompt
    const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;

    // Generate graphical controls diagram markup
    const controlsData = this.game.controls || {
      keyboard: ['WASD', 'Space'],
      keybindings: [
        { keys: ['W', 'A', 'S', 'D'], label: 'Steer / Move' },
        { keys: ['Space'], label: 'Primary Action' }
      ],
      touch: 'Virtual Analog Stick / Touch',
      summary: 'Use keyboard or touch gestures to play.'
    };

    const keybindingsMarkup = (controlsData.keybindings || []).map(kb => `
      <div class="controls-binding-row">
        <div class="controls-keycap-cluster">
          ${kb.keys.map(k => `<kbd class="cyber-keycap">${escapeHtml(k)}</kbd>`).join('')}
        </div>
        <span class="controls-binding-label">${escapeHtml(kb.label)}</span>
      </div>
    `).join('');

    const visualIconGuidesMarkup = `
      <div class="visual-icon-guide-banner">
        <div class="visual-guide-item" title="Move / Steer">
          <div class="visual-glyph-box glyph-steer">
            <svg viewBox="0 0 24 24" class="visual-glyph-svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2v6m0 8v6M2 12h6m8 0h6"/>
              <path d="M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>
              <circle cx="12" cy="12" r="2.5" fill="currentColor"/>
            </svg>
          </div>
          <span class="visual-guide-label">STEER / MOVE</span>
          <span class="visual-guide-sub">WASD • ARROWS • STICK</span>
        </div>

        <div class="visual-guide-item" title="Jump / Evade">
          <div class="visual-glyph-box glyph-jump">
            <svg viewBox="0 0 24 24" class="visual-glyph-svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="5" r="2" fill="currentColor"/>
              <path d="M12 7v5l3 3m-3-3l-3 3M8 10l4-2 4 2"/>
              <path d="M6 21c2-3 4-4 6-4s4 1 6 4" stroke-dasharray="2 2"/>
            </svg>
          </div>
          <span class="visual-guide-label">JUMP / LEAP</span>
          <span class="visual-guide-sub">UP • SPACE • B</span>
        </div>

        <div class="visual-guide-item" title="Action / Fire">
          <div class="visual-glyph-box glyph-action">
            <svg viewBox="0 0 24 24" class="visual-glyph-svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2l2.5 6.5L21 11l-5.5 4.5L17 22l-5-3.5L7 22l1.5-6.5L3 11l6.5-2.5z" fill="rgba(255, 230, 0, 0.2)"/>
              <circle cx="12" cy="12" r="2" fill="currentColor"/>
            </svg>
          </div>
          <span class="visual-guide-label">ACTION / FIRE</span>
          <span class="visual-guide-sub">SPACE • ENTER • A</span>
        </div>

        <div class="visual-guide-item" title="Touch / Drag">
          <div class="visual-glyph-box glyph-touch">
            <svg viewBox="0 0 24 24" class="visual-glyph-svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 11V7.5a2 2 0 0 1 4 0v3.74c1.21-.81 2-2.18 2-3.74C18 5.01 16 3 13.5 3S9 5.01 9 7.5c0 1.56.79 2.93 2 3.74zm6.84 4.63l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.02-.24-.02-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.43 1.06.43h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z" fill="rgba(0, 243, 255, 0.2)"/>
              <path d="M2 12h4m-2-2l2 2-2 2M22 12h-4m2-2l-2 2 2 2"/>
            </svg>
          </div>
          <span class="visual-guide-label">TOUCH / GESTURE</span>
          <span class="visual-guide-sub">TAP • SWIPE • THUMBSTICK</span>
        </div>
      </div>
    `;

    const controlsMarkup = `
      <div class="glass-panel controls-diagram-card">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 12px;">
          <h2 style="font-size: 1.05rem; font-weight: 700; text-transform: uppercase; color: var(--accent-cyan); display: flex; align-items: center; gap: 8px; margin: 0;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>
            SYSTEM CONTROLS & COMMAND SCHEMAS
          </h2>
          <span style="font-size: 0.72rem; color: #39ff14; background: rgba(57,255,20,0.1); border: 1px solid rgba(57,255,20,0.3); border-radius: 4px; padding: 3px 8px; font-weight: 700; letter-spacing: 0.05em;">
            ALL-AGES NON-VERBAL &amp; KEYBOARD OPTIMIZED
          </span>
        </div>

        ${visualIconGuidesMarkup}

        <div class="controls-diagram-grid">
          <!-- Keyboard Bindings Column -->
          <div class="controls-group-box">
            <div class="controls-group-title">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>
              Keyboard Commands
            </div>
            <div style="display: flex; flex-direction: column; gap: 4px;">
              ${keybindingsMarkup}
            </div>
          </div>

          <!-- Touch & Gestures Column -->
          <div class="controls-group-box">
            <div class="controls-group-title">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M9 11.24V7.5a2.5 2.5 0 0 1 5 0v3.74c1.21-.81 2-2.18 2-3.74C16 5.01 13.99 3 11.5 3S7 5.01 7 7.5c0 1.56.79 2.93 2 3.74zm9.84 4.63l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.02-.24-.02-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.43 1.06.43h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z"/></svg>
              Mobile & Touch Gestures
            </div>
            <div class="touch-control-badge">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="var(--accent-cyan)"><path d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z"/></svg>
              <span>${escapeHtml(controlsData.touch)}</span>
            </div>
            <div style="font-size: 0.82rem; color: var(--text-dim); line-height: 1.5; margin-top: 6px;">
              ${escapeHtml(controlsData.summary)}
            </div>
          </div>
        </div>
      </div>
    `;

    return `
      <!-- Cinema Lights-Out Ambient Backdrop -->
      <div id="cinema-backdrop" class="cinema-backdrop"></div>

      <div class="page-container player-wrapper">
        <!-- Back Navigation Row -->
        <div class="back-btn-container">
          <a href="/" data-link class="control-btn" style="border: none; padding-left: 0; font-size: 0.95rem;">
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
            Back to Dashboard
          </a>
        </div>

        <!-- Dynamic Game Player Iframe Container -->
        <div class="iframe-container" id="player-viewport-frame">
          <!-- Cyberpunk booting loading overlay -->
          <div id="player-loading-overlay" class="player-loading-overlay">
            <!-- Interactive Loading Minigame -->
            <div id="loading-minigame" style="display: flex; flex-direction: column; align-items: center; margin-bottom: 16px; cursor: pointer; user-select: none;">
              <div id="loading-core" class="player-loading-spinner" style="width: 60px; height: 60px; border-top-color: var(--accent-magenta);"></div>
              <div style="font-size: 0.75rem; color: var(--text-high); margin-top: 12px; font-weight: bold; letter-spacing: 0.1em; text-transform: uppercase;">
                TAP CORE TO BOOST LOAD: <span id="loading-score" style="color: var(--accent-cyan); text-shadow: var(--glow-cyan-sm);">0</span>%
              </div>
            </div>
            
            <div class="player-progress-bar" style="width: 80%;"><div class="player-progress-fill" id="loading-progress-fill"></div></div>
            <div id="boot-log-terminal" style="font-family: 'Courier New', monospace; font-size: 0.8rem; color: var(--text-medium); max-width: 480px; width: 100%; height: 130px; background: rgba(0,0,0,0.55); border: var(--border-glass); border-radius: var(--radius-sm); padding: 14px; overflow-y: auto; text-align: left; line-height: 1.6; box-shadow: inset 0 0 12px rgba(0,0,0,0.85); margin-top: 16px;">
            </div>
          </div>
          
          <!-- System Diagnostics Performance Monitor Overlay -->
          <div id="player-diag-overlay" class="player-diag-overlay" style="display: none;">
            <div style="font-weight: bold; border-bottom: 1px solid rgba(57,255,20,0.2); padding-bottom: 2px; margin-bottom: 2px; color: #39ff14;">[ NEXORA OS DIAGNOSTICS ]</div>
            <div>STABILITY : SECURE MATRIX</div>
            <div>LATENCY   : 0.08 ms (LOCAL CDN)</div>
            <div>HEAP STACK: EXCELLENT</div>
            <div>FPS RATE  : <span id="diag-fps-val" style="font-weight: bold;">60</span></div>
            <div>GFX VECTOR: HTML5 WebGL</div>
          </div>

          ${isMobile ? `
          <button class="fullscreen-prompt" id="mobile-fs-prompt" aria-label="Enter fullscreen">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
            TAP FOR FULLSCREEN
          </button>
          ` : ''}

          <iframe 
            src="${this.game.src}" 
            class="game-iframe" 
            id="nexora-game-frame"
            sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen"
            allow="fullscreen; gamepad; autoplay"
          ></iframe>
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
            <button class="control-btn" id="ctrl-mute-btn" title="Mute Game Volume" aria-label="Toggle Mute">
              <svg viewBox="0 0 24 24" id="volume-icon" width="16" height="16"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
              <span>Mute</span>
            </button>
            <button class="control-btn" id="ctrl-reload-btn" title="Reset Console Link" aria-label="Reload Game">
              <svg viewBox="0 0 24 24" width="16" height="16"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
              Reload
            </button>
            <button class="control-btn" id="ctrl-diag-btn" title="Toggle System Diagnostics" aria-label="Toggle Diagnostics">
              <svg viewBox="0 0 24 24" width="16" height="16"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zm-4-4h2v2h-2v-2zm-4-4h2v6h-2v-6zm-4 2h2v4H7v-4z"/></svg>
              Diag
            </button>
            <button class="control-btn" id="ctrl-fs-btn" style="border-color: var(--accent-cyan-bright); color: var(--accent-cyan);" title="Maximize Viewport (Shortcut: F)" aria-label="Toggle Fullscreen">
              <svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
              <span>Fullscreen</span>
            </button>
            <button class="control-btn" id="ctrl-theater-btn" title="Toggle Theater Mode (Shortcut: T)" aria-label="Theater Mode">
              <svg viewBox="0 0 24 24" width="16" height="16"><path d="M19 6H5c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 10H5V8h14v8z"/></svg>
              <span>Theater</span>
            </button>
            <button class="control-btn" id="ctrl-cinema-btn" title="Toggle Cinema Lights-Out Mode (Shortcut: C)" aria-label="Cinema Lights-Out">
              <svg viewBox="0 0 24 24" width="16" height="16" id="cinema-icon"><path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/></svg>
              <span>Lights Out</span>
            </button>
            <button class="control-btn" id="ctrl-touch-btn" title="Toggle Virtual Touch Controller" aria-label="Toggle Touch">
              TouchHUD
            </button>
            <button class="control-btn" id="ctrl-share-btn" title="Share Card (Shortcut: S)" aria-label="Share Card">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
              <span>Share</span>
            </button>
          </div>
        </div>

        <!-- Graphical Shortcuts Diagram Bar -->
        <div class="shortcuts-diagram-bar">
          <div class="shortcut-item"><kbd class="cyber-keycap">F</kbd> <span>Fullscreen</span></div>
          <div class="shortcut-item"><kbd class="cyber-keycap">T</kbd> <span>Theater Mode</span></div>
          <div class="shortcut-item"><kbd class="cyber-keycap">C</kbd> <span>Lights Out</span></div>
          <div class="shortcut-item"><kbd class="cyber-keycap">M</kbd> <span>Mute Audio</span></div>
          <div class="shortcut-item"><kbd class="cyber-keycap">R</kbd> <span>Restart Console</span></div>
          <div class="shortcut-item"><kbd class="cyber-keycap">P</kbd> <span>Pause / Resume</span></div>
          <div class="shortcut-item"><kbd class="cyber-keycap">S</kbd> <span>Share Card</span></div>
        </div>

        <!-- Sleek Cyberpunk A-Ads Ad Slot -->
        <div style="margin: 24px 0; width: 100%; max-width: 728px; margin-left: auto; margin-right: auto;">
          <div class="ad-cyber-frame" id="aads-banner-container" style="min-height: 120px; width: 100%;">
            <div class="ad-cyber-corners"></div>
            <div class="ad-cyber-header">
              <span>[ SPONSOR SECURE FEED ]</span>
              <div style="display: flex; align-items: center; gap: 6px;">
                <span class="ad-cyber-header-dot"></span>
                <span>A-ADS PANEL ONLINE</span>
              </div>
            </div>
            <div id="aads-banner-slot" style="display: flex; align-items: center; justify-content: center; width: 100%; min-height: 90px;">
              <span style="font-family: 'Courier New', monospace; font-size: 0.72rem; color: var(--text-medium); letter-spacing: 0.05em; font-weight: 600; opacity: 0.6;">
                LOADING SECURE DIRECTORY CONSOLE...
              </span>
            </div>
          </div>
        </div>

        <!-- Graphical Controls Diagram -->
        ${controlsMarkup}

        <!-- Under Player Metadata Description Sheet -->
        <div class="player-meta-grid">
          <div class="glass-panel" style="padding: 24px; border-radius: var(--radius-md); display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <h2 style="font-size: 1.1rem; font-weight: 600; text-transform: uppercase; color: var(--accent-cyan); margin-bottom: 12px;">SYSTEM SYNOPSIS</h2>
              <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.6; margin-bottom: 16px;">
                ${escapeHtml(this.game.description)}
              </p>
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
              <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-dim); text-transform: uppercase; margin-bottom: 6px;">Developer Core</div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <div style="font-size: 1rem; font-weight: 700; color: var(--text-high);">${escapeHtml(this.game.creator)}</div>
                <span style="background: rgba(0, 243, 255, 0.1); color: var(--accent-cyan); font-size: 0.65rem; font-weight: 700; padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(0, 243, 255, 0.25);">VERIFIED DEV</span>
              </div>
            </div>
            <div>
              <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-dim); text-transform: uppercase; margin-bottom: 8px;">Index Classifiers</div>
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
            SYSTEMS RECOMMENDED / UP NEXT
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

    // Centralized Zero-KYC Monetization Config
    this.monetizationConfig = MONETIZATION_CONFIG;

    // Scroll view to top
    const viewport = document.querySelector('.main-viewport');
    if (viewport) viewport.scrollTop = 0;

    // Dynamically update Search Engine Optimization tags & structured schema JSON-LD
    updatePageSEO(
      `${this.game.title} - Play Free Online (Zero Video Ads) | NexoraGames`,
      `Play ${this.game.title} for free instantly on NexoraGames. A premium HTML5 game with absolutely ZERO video ads. Mobile-optimized, ultra-smooth responsive controls.`,
      generateGameSchema(this.game)
    );

    this.iframeElement = document.getElementById('nexora-game-frame');
    const loadingOverlay = document.getElementById('player-loading-overlay');

    // Mark as locally cached for offline mode filtering
    localStorage.setItem(`nexora_cached_${this.game.id}`, 'true');

    // Retrieve Global Volume mute settings from localStorage
    this.isMuted = localStorage.getItem('nexora_global_mute') === 'true';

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

    // Trigger Cyber Terminal Progressive Log Sequence
    this.runBootLogs();
    this.initLoadingMinigame();

    // Fast loading simulation overlay removal linked to log outputs
    if (this.iframeElement && loadingOverlay) {
      this.iframeElement.addEventListener('load', () => {
        // Send initial mute state to the newly booted game frame
        if (this.iframeElement.contentWindow) {
          this.iframeElement.contentWindow.postMessage({
            type: 'NEXORA_SDK_MUTE_TOGGLE',
            payload: { isMuted: this.isMuted }
          }, '*');
        }
        
        setTimeout(() => {
          loadingOverlay.classList.add('hidden');
        }, 1250);

        // Dynamically mount Zero-CLS ad container with dual-probe adblock fallback
        const slot = document.getElementById('aads-banner-slot');
        if (slot) {
          mountBannerAd(slot);
        }

        // Add game launch XP (+100 XP)
        if (typeof window.addPlayerXp === 'function') {
          window.addPlayerXp(100);
        }
        
        // Record category play for recommendations
        RecommendationEngine.recordPlay(this.game.category);

        // Quest Progress: Play 3 different games
        let quests = JSON.parse(localStorage.getItem('nexora_quests') || '[]');
        let q1 = quests.find(q => q.id === 'q1');
        if (q1 && !q1.done) {
          let playedGames = JSON.parse(localStorage.getItem('nexora_played_unique') || '[]');
          if (!playedGames.includes(this.game.id)) {
            playedGames.push(this.game.id);
            localStorage.setItem('nexora_played_unique', JSON.stringify(playedGames));
            q1.progress = playedGames.length;
            if (q1.progress >= q1.target) {
              q1.progress = q1.target;
              q1.done = true;
              if (typeof window.addPlayerXp === 'function') {
                window.addPlayerXp(q1.reward);
                showToast(`QUEST COMPLETE: ${q1.title} (+${q1.reward} XP)`);
              }
            }
            localStorage.setItem('nexora_quests', JSON.stringify(quests));
          }
          
          // Track recently played games (up to 10)
          let recentGames = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
          recentGames = recentGames.filter(id => id !== this.game.id);
          recentGames.unshift(this.game.id);
          if (recentGames.length > 10) recentGames.pop();
          localStorage.setItem('nexora_recent_games', JSON.stringify(recentGames));
        }
      });
    }

    // Attach control listeners
    const reloadBtn = document.getElementById('ctrl-reload-btn');
    const diagBtn = document.getElementById('ctrl-diag-btn');
    const fsBtn = document.getElementById('ctrl-fs-btn');
    const mobileFsPrompt = document.getElementById('mobile-fs-prompt');

    if (reloadBtn) {
      reloadBtn.addEventListener('click', () => this.reloadGame());
    }

    if (fsBtn) {
      fsBtn.addEventListener('click', () => this.toggleFullscreen());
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

    if (diagBtn) {
      diagBtn.addEventListener('click', () => this.toggleDiagnostics());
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
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;

        // Prevent parent page scrolling while on game page when pressing Space or Arrow keys
        if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          if (e.target === document.body || e.target.closest('#player-viewport-frame')) {
            e.preventDefault();
          }
        }

        const key = e.key.toLowerCase();
        if (e.key === 'Escape') {
          if (document.body.classList.contains('cinema-lights-active')) {
            this.toggleCinemaMode();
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

    // Auto-focus game iframe when clicking viewport frame
    const viewportFrame = document.getElementById('player-viewport-frame');
    if (viewportFrame) {
      viewportFrame.addEventListener('click', () => {
        if (this.iframeElement) {
          try { this.iframeElement.focus(); } catch (e) {}
        }
      });
    }

    // Mount Leaderboard and Reviews
    const lbMount = document.getElementById('player-leaderboard-mount');
    if (lbMount) lbMount.appendChild(this.leaderboard.getElement());

    const revMount = document.getElementById('player-reviews-mount');
    if (revMount) revMount.appendChild(this.reviews.getElement());

    // System ratings click event handlers
    this.initRatings();

    // Initialize 3D card effects for related games scroller
    const relatedScroller = document.querySelector('.related-scroller');
    if (relatedScroller) {
      initGameCards(relatedScroller);
    }

    // Listen to SDK iframe messages
    window.addEventListener('message', this.onMessageReceived);

    // Attach tab visibility change auto-pause listeners
    this.onVisibilityChanged = this.handleVisibilityChange.bind(this);
    document.addEventListener('visibilitychange', this.onVisibilityChanged);

    // Attach PiP scroll listener
    const viewportNode = document.querySelector('.main-viewport');
    this.pipScrollHandler = () => {
      const container = document.getElementById('player-viewport-frame');
      if (!container) return;

      const rect = container.parentElement.getBoundingClientRect(); // Use parent as anchor
      // If we scroll past the parent, snap to PiP
      if (rect.bottom < window.innerHeight * 0.3) {
        if (!container.classList.contains('pip-mode')) {
          container.classList.add('pip-mode');
        }
      } else {
        if (container.classList.contains('pip-mode')) {
          container.classList.remove('pip-mode');
        }
      }
    };
    if (viewportNode) {
      viewportNode.addEventListener('scroll', this.pipScrollHandler);
    }

    // Heartbeat logic for Playtime tracking (Award 15 XP per minute of active play)
    this.playtimeHeartbeat = setInterval(() => {
      if (document.hidden) return;
      
      let playtime = parseInt(localStorage.getItem('nexora_total_playtime') || '0');
      playtime++;
      localStorage.setItem('nexora_total_playtime', playtime.toString());

      if (typeof window.addPlayerXp === 'function') {
        window.addPlayerXp(15);
      }
    }, 60000);

    // Initialize Gamepad API support
    this.initGamepadSupport();
  }

  /**
   * Hardware Gamepad Controller API Integration
   */
  initGamepadSupport() {
    this.lastGamepadCommands = null;
    this.gamepadInterval = setInterval(() => {
      if (document.hidden) return;
      const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = gamepads[0];
      if (!gp || !this.iframeElement || !this.iframeElement.contentWindow) return;

      const axes = gp.axes;
      const buttons = gp.buttons;

      let commands = {
        up: axes[1] < -0.5 || buttons[12]?.pressed,
        down: axes[1] > 0.5 || buttons[13]?.pressed,
        left: axes[0] < -0.5 || buttons[14]?.pressed,
        right: axes[0] > 0.5 || buttons[15]?.pressed,
        action: buttons[0]?.pressed || buttons[1]?.pressed,
        pause: buttons[9]?.pressed
      };

      const cmdStr = JSON.stringify(commands);
      if (cmdStr !== this.lastGamepadCommands) {
        this.iframeElement.contentWindow.postMessage({
          type: 'NEXORA_GAMEPAD_INPUT',
          payload: commands
        }, '*');
        this.lastGamepadCommands = cmdStr;
      }
    }, 50);
  }

  /**
   * Typewriter simulated OS boot logs
   */
  runBootLogs() {
    const terminal = document.getElementById('boot-log-terminal');
    if (!terminal) return;
    terminal.innerHTML = '';

    const logs = [
      { text: '[ CONNECTING ] Allocating graphics context...', delay: 80 },
      { text: '[    OK    ] WebGL surface mapped (800x600 px)', delay: 240 },
      { text: '[ CONNECTING ] Initializing synth nodes...', delay: 420 },
      { text: '[    OK    ] Sound drivers loaded securely', delay: 580 },
      { text: '[ CONNECTING ] Syncing Nexora SDK handshake...', delay: 750 },
      { text: '[    OK    ] Safe sandboxed frame connected', delay: 900 },
      { text: '[ BOOT OK ] Running core system file.', delay: 1100 }
    ];

    logs.forEach(log => {
      setTimeout(() => {
        const line = document.createElement('div');
        line.style.cssText = 'margin-bottom: 4px; font-size: 0.78rem;';
        
        if (log.text.includes('BOOT OK')) {
          line.innerHTML = log.text.replace('BOOT OK', '<span style="color: var(--accent-cyan); font-weight: bold; text-shadow: var(--glow-cyan-sm);">BOOT OK</span>');
        } else if (log.text.includes('OK')) {
          line.innerHTML = log.text.replace('OK', '<span style="color: var(--accent-cyan); text-shadow: var(--glow-cyan-sm); font-weight: bold;">OK</span>');
        } else {
          line.textContent = log.text;
        }

        if (terminal) {
          terminal.appendChild(line);
          terminal.scrollTop = terminal.scrollHeight;
        }

        const progressFill = document.getElementById('loading-progress-fill');
        if (progressFill) {
          const percent = ((logs.indexOf(log) + 1) / logs.length) * 100;
          progressFill.style.width = `${percent}%`;
        }
      }, log.delay);
    });
  }

  /**
   * Initialize interactive loading minigame
   */
  initLoadingMinigame() {
    const minigame = document.getElementById('loading-minigame');
    const scoreVal = document.getElementById('loading-score');
    const core = document.getElementById('loading-core');
    if (!minigame || !scoreVal || !core) return;

    let taps = 0;
    const maxTaps = 20;

    minigame.addEventListener('click', (e) => {
      if (taps >= maxTaps) return;
      taps++;
      scoreVal.textContent = Math.floor((taps / maxTaps) * 100);
      
      // Visual feedback
      core.style.transform = `scale(${1 + (taps * 0.05)}) rotate(${taps * 45}deg)`;
      core.style.boxShadow = `0 0 ${taps * 2}px var(--accent-magenta)`;

      // Play beep
      if (typeof window.playConsoleBeep === 'function') window.playConsoleBeep('click');

      if (taps === maxTaps) {
        scoreVal.textContent = "MAXIMUM OVERDRIVE";
        scoreVal.style.color = "var(--accent-magenta)";
        if (typeof window.addPlayerXp === 'function') {
          window.addPlayerXp(25);
          showToast(`BOOT OVERDRIVE ENGAGED (+25 XP)`);
        }
      }
    });
  }

  /**
   * Toggle visual diagnostics monitor
   */
  toggleDiagnostics() {
    const diagOverlay = document.getElementById('player-diag-overlay');
    if (!diagOverlay) return;

    this.diagActive = !this.diagActive;
    diagOverlay.style.display = this.diagActive ? 'flex' : 'none';

    if (this.diagActive) {
      this.diagTime = performance.now();
      this.diagFrames = 0;
      this.runDiagnosticsLoop();
    }
  }

  runDiagnosticsLoop() {
    if (!this.diagActive || !this.iframeElement) return;

    this.diagFrames++;
    const now = performance.now();
    const fpsVal = document.getElementById('diag-fps-val');

    if (now >= this.diagTime + 1000) {
      if (fpsVal) {
        fpsVal.textContent = Math.min(240, this.diagFrames);
      }
      this.diagFrames = 0;
      this.diagTime = now;
    }

    requestAnimationFrame(() => this.runDiagnosticsLoop());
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
        } else {
          currentFavs.push(this.game.id);
          favoriteBtn.classList.add('active');
          favoriteBtn.style.color = 'var(--accent-pink)';
          favoriteBtn.style.borderColor = 'var(--accent-pink)';
          showToast(`Saved to My Collection`);
        }
        localStorage.setItem('nexora_favorites', JSON.stringify(currentFavs));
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
    });

    dislikeBtn.addEventListener('click', () => {
      localStorage.setItem(`nexora_rating_${this.game.id}`, 'dislike');
      dislikeBtn.classList.add('active');
      dislikeBtn.style.borderColor = 'var(--color-danger)';
      dislikeBtn.style.color = 'var(--color-danger)';
      likeBtn.classList.remove('active');
    });
  }

  /**
   * Safe reload without router teardown
   */
  reloadGame() {
    if (this.iframeElement) {
      const loadingOverlay = document.getElementById('player-loading-overlay');
      if (loadingOverlay) {
        loadingOverlay.classList.remove('hidden');
      }
      this.runBootLogs();
      this.iframeElement.src = this.game.src;
    }
  }

  /**
   * Fullscreen API Orchestrator
   */
  toggleFullscreen() {
    const container = document.getElementById('player-viewport-frame');
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(err => {
        console.error('Fullscreen allocation fault:', err);
      });
    } else {
      document.exitFullscreen().catch(err => {
        console.error('Exit fullscreen fault:', err);
      });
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
  }

  /**
   * Opens Social Share Card Modal and requests screenshot capture via SDK postMessage
   */
  openShareCard() {
    if (this.iframeElement && this.iframeElement.contentWindow) {
      this.iframeElement.contentWindow.postMessage({ type: 'NEXORA_REQUEST_SCREENSHOT' }, '*');
    }
    const score = localStorage.getItem(`nexora_highscore_${this.game.id}`) || 0;
    const rank = this.leaderboard?.getMyRank() || 'Operative';
    if (this.shareCardModal) {
      this.shareCardModal.open(this.game, score, rank);
    }
  }

  /**
   * Mutes game inside iframe and saves preference in localStorage
   */
  toggleMute() {
    if (typeof window.toggleGlobalMute === 'function') {
      window.toggleGlobalMute();
    }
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

    switch (data.type) {
      case 'NEXORA_SDK_READY':
        console.log('Nexora SDK Handshake succeeded inside game frame:', this.game.id);
        break;
      case 'NEXORA_SCREENSHOT_DATA':
        {
          const dataUrl = data.payload?.dataUrl || data.dataUrl;
          if (dataUrl && this.shareCardModal) {
            console.log('Received game screenshot capture for achievement card:', this.game.id);
            this.shareCardModal.setScreenshot(dataUrl);
          }
        }
        break;
      case 'NEXORA_GAME_OVER':
        console.log('Game Over Event registered. Triggering Next Game retention loop...');
        if (typeof window.addPlayerXp === 'function') {
          window.addPlayerXp(50);
        }
        if (this.nextGameDrawer) {
          this.nextGameDrawer.destroy();
        }
        this.nextGameDrawer = new NextGameDrawer(this.game, this.router);
        this.nextGameDrawer.show();
        break;
      case 'NEXORA_SUBMIT_SCORE':
      case 'NEXORA_HIGHSCORE':
        {
          const score = data.payload ? data.payload.score : data.score;
          console.log('Player score committed to cloud pipeline:', score);
          this.registerNewScore(score);
        }
        break;
      case 'NEXORA_GAME_XP':
        {
          const xp = data.payload?.xp ?? data.xp ?? data.payload?.score ?? data.score;
          if (xp && typeof window.addPlayerXp === 'function') {
            window.addPlayerXp(xp);
          }
        }
        break;
      case 'NEXORA_SAVE_STATE':
        {
          try {
            const state = data.payload ? data.payload.state : data.state;
            if (state) {
              const str = JSON.stringify(state);
              if (str.length <= 102400) { // Max 100 KB
                localStorage.setItem(`nexora_savestate_${this.game.id}`, str);
              }
            }
          } catch (e) {
            console.warn('Nexora: unable to save game state', e);
          }
        }
        break;
      case 'NEXORA_LOAD_STATE':
        {
          let stateObj = null;
          try {
            const savedState = localStorage.getItem(`nexora_savestate_${this.game.id}`);
            stateObj = savedState ? JSON.parse(savedState) : null;
          } catch (e) {
            stateObj = null;
          }
          if (this.iframeElement && this.iframeElement.contentWindow) {
            // Post both events and formats for backwards and forwards compatibility
            this.iframeElement.contentWindow.postMessage({
              type: 'NEXORA_STATE_LOADED',
              payload: { state: stateObj },
              state: stateObj
            }, '*');
            this.iframeElement.contentWindow.postMessage({
              type: 'NEXORA_LOAD_STATE',
              payload: { state: stateObj },
              state: stateObj
            }, '*');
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
    const scoreVal = parseInt(submittedScore || '0');
    if (isNaN(scoreVal) || scoreVal <= 0) return;

    const gameId = this.game.id;
    const currentHigh = parseInt(localStorage.getItem(`nexora_highscore_${gameId}`) || '0');

    // Add score submit XP points (+50 XP)
    if (typeof window.addPlayerXp === 'function') {
      window.addPlayerXp(50);
    }

    if (scoreVal > currentHigh) {
      // 1. Save locally
      localStorage.setItem(`nexora_highscore_${gameId}`, scoreVal);

      // 2. Commit to Profile scoreboards
      let profile = localStorage.getItem('nexora_user_profile');
      if (profile) {
        try {
          profile = JSON.parse(profile);
          if (!profile.highScores) profile.highScores = {};
          profile.highScores[gameId] = scoreVal;
          localStorage.setItem('nexora_user_profile', JSON.stringify(profile));
        } catch (e) {
          console.error('Scoreboard synchronization failed:', e);
        }
      }

      // 3. Update active DOM labels
      const recordValNode = document.getElementById('player-record-val');
      if (recordValNode) {
        recordValNode.textContent = scoreVal;
      }

      // 3.5 Quest Progress: Earn a high score
      let quests = JSON.parse(localStorage.getItem('nexora_quests') || '[]');
      let q2 = quests.find(q => q.id === 'q2');
      if (q2 && !q2.done) {
        q2.progress = 1;
        q2.done = true;
        localStorage.setItem('nexora_quests', JSON.stringify(quests));
        setTimeout(() => {
          if (typeof window.addPlayerXp === 'function') {
            window.addPlayerXp(q2.reward);
            showToast(`QUEST COMPLETE: ${q2.title} (+${q2.reward} XP)`);
          }
        }, 1500);
      }

      // 4. Dispatch new record XP bonus (+100 XP) and alert toasts
      setTimeout(() => {
        if (typeof window.addPlayerXp === 'function') {
          window.addPlayerXp(100);
        }
        showToast(`🏆 NEW HIGH SCORE RECORDED: ${scoreVal}! 🏆`);
      }, 500);
    }
  }

  /**
   * Generates a dynamic interstitial full-screen intermission modal overlay with a 3s countdown dismiss loop
   */
  triggerAdIntermission() {
    // Prevent duplicated panels
    if (document.getElementById('nexora-intermission')) return;

    // Add game over XP (+50 XP)
    if (typeof window.addPlayerXp === 'function') {
      window.addPlayerXp(50);
    }

    // Interstitial simulated A-Ads banner (300x250 Medium rectangle)
    const INTERSTITIAL_AADS_ID = this.INTERSTITIAL_AADS_ID; 

    // Get 3 recommended quick play games
    const sortedGames = RecommendationEngine.sortGamesByAffinity(GAMES_DATABASE);
    const quickPlayGames = sortedGames.filter(g => g.id !== this.game.id).slice(0, 3);
    const quickPlayMarkup = quickPlayGames.map((g, i) => renderGameCard(g, { staggerIndex: i })).join('');

    const intermission = document.createElement('div');
    intermission.id = 'nexora-intermission';
    intermission.className = 'intermission-overlay';
    // Use a slightly different style to accommodate games
    intermission.innerHTML = `
      <div class="intermission-box" style="max-width: 800px; width: 90%;">
        <div class="intermission-grid-glow"></div>
        <h2 style="color: var(--accent-cyan); font-weight: 800; font-size: 1.5rem; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 6px; text-shadow: var(--glow-cyan-sm);">
          GAME OVER
        </h2>
        <p style="color: var(--text-medium); font-size: 0.9rem; line-height: 1.5; max-width: 480px; margin: 0 auto 24px auto;">
          Your telemetry has been synced. Choose your next node.
        </p>

        <div class="ad-cyber-frame ad-slot-intermission" id="aads-intermission-slot" style="max-width: 300px; width: 100%; min-height: 250px; margin: 20px auto; padding: 12px; box-sizing: border-box;">
          <div class="ad-cyber-corners"></div>
          <div class="ad-cyber-header">
            <span>[ CONSOLE INTERMISSION ]</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="ad-cyber-header-dot"></span>
              <span>LIVE</span>
            </div>
          </div>
          <div id="aads-intermission-ad-container" style="display: flex; align-items: center; justify-content: center; width: 300px; height: 250px;">
            <span style="font-family: 'Courier New', monospace; font-size: 0.72rem; color: var(--text-medium); opacity: 0.6;">
              BUFFERING DATA UNIT...
            </span>
          </div>
        </div>

        <!-- Quick Play Game Grid -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px;" class="quick-play-grid">
          ${quickPlayMarkup}
        </div>
        <!-- Intermission Like/Dislike Rating -->
        <div style="margin: 20px 0; text-align: center;">
          <div style="font-size: 0.9rem; color: var(--text-dim); margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.1em;">Rate this game</div>
          <div style="display: flex; justify-content: center; gap: 16px;">
            <button class="btn-cyber-3d intermission-rate-btn" data-rate="like" style="padding: 8px 16px; min-width: 100px;">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="margin-right: 8px;"><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg> LIKE
            </button>
            <button class="btn-cyber-3d intermission-rate-btn" data-rate="dislike" style="padding: 8px 16px; min-width: 100px;">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="margin-right: 8px; transform: scaleY(-1);"><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg> DISLIKE
            </button>
          </div>
        </div>

        <div class="countdown-number" id="intermission-countdown" style="font-size: 2rem;">3</div>
        
        <button class="btn-cyber-3d" id="intermission-dismiss-btn" style="display: none; width: 100%; justify-content: center; margin-top: 16px; max-width: 300px; margin-left: auto; margin-right: auto;">
          REPLAY CURRENT NODE
        </button>
      </div>
    `;

    document.body.appendChild(intermission);
    
    // Dynamically mount Zero-CLS intermission ad container with fallback
    const intermissionSlot = document.getElementById('aads-intermission-ad-container');
    if (intermissionSlot) {
      mountIntermissionAd(intermissionSlot);
    }
    
    // Initialize 3D cards
    const qpGrid = intermission.querySelector('.quick-play-grid');
    if (qpGrid) initGameCards(qpGrid);

    // Countdown interval cycle
    let timeLeft = 3;
    const countdownNode = document.getElementById('intermission-countdown');
    const dismissBtn = document.getElementById('intermission-dismiss-btn');

    // Bind intermission rating buttons
    const rateBtns = intermission.querySelectorAll('.intermission-rate-btn');
    rateBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const type = btn.dataset.rate;
        localStorage.setItem(`nexora_rating_${this.game.id}`, type);
        btn.style.boxShadow = type === 'like' ? 'var(--glow-cyan-pulse)' : '0 0 15px var(--color-danger)';
        btn.style.borderColor = type === 'like' ? 'var(--accent-cyan)' : 'var(--color-danger)';
        showToast(`RATING SAVED: ${type.toUpperCase()}`);
        // Re-sync main player UI buttons if they exist
        const mainLikeBtn = document.getElementById('ctrl-like-btn');
        const mainDislikeBtn = document.getElementById('ctrl-dislike-btn');
        if (mainLikeBtn) mainLikeBtn.classList.toggle('active', type === 'like');
        if (mainDislikeBtn) mainDislikeBtn.classList.toggle('active', type === 'dislike');
      });
    });

    const countdownTimer = setInterval(() => {
      timeLeft--;
      if (countdownNode) {
        countdownNode.textContent = timeLeft;
      }

      if (timeLeft <= 0) {
        clearInterval(countdownTimer);
        
        // Hide countdown and unlock dismissal
        if (countdownNode) countdownNode.style.display = 'none';
        if (dismissBtn) {
          dismissBtn.style.display = 'flex';
          dismissBtn.style.animation = 'cyberFadeInSlide 0.3s forwards';
        }
      }
    }, 1000);

    // Dismiss click action
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        intermission.style.opacity = '0';
        intermission.style.transition = 'opacity 0.4s ease';
        setTimeout(() => {
          if (intermission.parentNode) {
            intermission.parentNode.removeChild(intermission);
          }
          this.reloadGame(); // Replay the current game
        }, 400);
      });
    }

    // Intercept clicks on Quick Play links to do SPA routing and clean up overlay
    intermission.addEventListener('click', (e) => {
      const link = e.target.closest('[data-link]');
      if (link) {
        e.preventDefault();
        const url = link.getAttribute('href');
        intermission.style.opacity = '0';
        setTimeout(() => {
          if (intermission.parentNode) {
            intermission.parentNode.removeChild(intermission);
          }
          this.router.navigateTo(url);
        }, 300);
      }
    });
  }

  /**
   * Safe tab visibility changes auto-pause/resume handshakes
   */
  handleVisibilityChange() {
    if (!this.iframeElement || !this.iframeElement.contentWindow) return;

    if (document.hidden) {
      console.log('Tab hidden: triggering pause handshakes...');
      this.iframeElement.contentWindow.postMessage({ type: 'NEXORA_PAUSE_GAME' }, '*');
      showToast('OS Alert: Console throttled (Paused)');
    } else {
      console.log('Tab visible: triggering resume handshakes...');
      this.iframeElement.contentWindow.postMessage({ type: 'NEXORA_RESUME_GAME' }, '*');
      showToast('OS Alert: Console online (Resumed)');
    }
  }

  /**
   * MANDATORY CLEANUP Lifecycle Hook
   */
  unmount() {
    console.log('Teardown active: purging client-side iframe memory...');
    
    // Stop diagnostic ticking
    this.diagActive = false;

    // Remove active Next Game drawer if present
    if (this.nextGameDrawer) {
      this.nextGameDrawer.destroy();
      this.nextGameDrawer = null;
    }
    const lingeringDrawer = document.getElementById('nexora-next-game-drawer');
    if (lingeringDrawer && lingeringDrawer.parentNode) {
      lingeringDrawer.parentNode.removeChild(lingeringDrawer);
    }

    // Remove active fullscreen intermissions if lingering
    const intermission = document.getElementById('nexora-intermission');
    if (intermission && intermission.parentNode) {
      intermission.parentNode.removeChild(intermission);
    }

    // Remove SDK Message listeners
    window.removeEventListener('message', this.onMessageReceived);

    // Remove tab visibility change listeners to force GC
    if (this.onVisibilityChanged) {
      document.removeEventListener('visibilitychange', this.onVisibilityChanged);
    }

    if (this.onKeyDown) {
      document.removeEventListener('keydown', this.onKeyDown);
    }

    if (this.onFullscreenChanged) {
      document.removeEventListener('fullscreenchange', this.onFullscreenChanged);
    }

    // Clean up cinema mode
    document.body.classList.remove('cinema-lights-active');

    if (this.touchController) {
      this.touchController.hide();
    }

    if (this.shareCardModal) {
      this.shareCardModal.close();
    }

    const viewportNode = document.querySelector('.main-viewport');
    if (viewportNode && this.pipScrollHandler) {
      viewportNode.removeEventListener('scroll', this.pipScrollHandler);
    }

    if (this.playtimeHeartbeat) {
      clearInterval(this.playtimeHeartbeat);
    }
    
    if (this.gamepadInterval) {
      clearInterval(this.gamepadInterval);
    }

    if (this.iframeElement) {
      try {
        if (this.iframeElement.contentWindow) {
          this.iframeElement.contentWindow.postMessage({ type: 'NEXORA_DESTROY_GAME' }, '*');
        }
        this.iframeElement.src = 'about:blank';
        this.iframeElement.parentNode.removeChild(this.iframeElement);
        this.iframeElement = null;
        console.log('Purge successful: sandbox context deleted.');
      } catch (err) {
        console.error('Iframe memory cleanup failed:', err);
      }
    }
  }
}

/**
 * Simple HTML escaper for safe text insertion
 */
function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
