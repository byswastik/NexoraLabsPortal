/**
 * Nexora Portal Shell Core Bootstrapper
 * Orchestrates main layout scaffolding, registers SPA routing pathways, and initializes global events.
 * Upgraded with global synthesized click SFX wrappers, neural profile modals, achievements registries, and theme Matrix loads.
 */

import { Router } from './router/router.js';
import { renderSidebar, initSidebar, updateSidebarActive, AVATAR_SVGS } from './components/Sidebar.js';
import { renderHeader, initHeader } from './components/Header.js';
import { renderMobileNav, initMobileNav, updateMobileNavActive } from './components/MobileNav.js';
import { initPwaPrompt } from './components/PwaPrompt.js';
import { XPManager } from './utils/xpManager.js';
import { escapeHtml } from './utils/escapeHtml.js';
import { AchievementsManager } from './utils/achievements.js';
import { renderFooter } from './components/Footer.js';
import { initConsentManager } from './components/ConsentBanner.js';
import { HomeView } from './pages/Home.js';
import { i18n } from './utils/i18n.js';
import { GamepadNavigation } from './components/GamepadNavigation.js';

// Asynchronous Route Registry enabling dynamic chunk code-splitting (DEF-BOOT-02, DEF-BOOT-04)
const ROUTES = [
  { path: '/', view: HomeView },
  { path: '/game/:id', loader: () => import('./pages/GamePlayer.js').then(m => m.GamePlayerView) },
  { path: '/category/:id', loader: () => import('./pages/Category.js').then(m => m.CategoryView) },
  { path: '/tag/:tag', loader: () => import('./pages/Tag.js').then(m => m.TagView) },
  { path: '/search', loader: () => import('./pages/Search.js').then(m => m.SearchView) },
  { path: '/favorites', loader: () => import('./pages/Favorites.js').then(m => m.FavoritesView) },
  { path: '/privacy', loader: () => import('./pages/Legal.js').then(m => m.LegalView) },
  { path: '/terms', loader: () => import('./pages/Legal.js').then(m => m.LegalView) },
  { path: '/about', loader: () => import('./pages/Legal.js').then(m => m.LegalView) },
  { path: '/contact', loader: () => import('./pages/Legal.js').then(m => m.LegalView) },
  { path: '/dmca', loader: () => import('./pages/Legal.js').then(m => m.LegalView) },
  { path: '/legal/:section', loader: () => import('./pages/Legal.js').then(m => m.LegalView) }
];

/**
 * Procedural Space Ambient Drone Synthesizer Node
 * Creates breathing reactor hums using low-frequency oscillators.
 * Decoupled strictly from game audio mute (nexora_game_muted) per GEMINI.md Rule 6.
 * Ambient synth defaults to OFF on fresh boot.
 */
try {
  localStorage.setItem('nexora_ambient_on', 'false');
} catch (_) {}

/**
 * Single-Context Audio Multiplexing (FEEL-P0-03)
 * Mobile Safari enforces a strict process-wide ceiling of 4-6 hardware AudioContexts.
 * Multiplex host portal UI audio and ambient synth through a single shared AudioContext.
 */
function getPortalHostAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!window._nexoraUIAudioCtx || window._nexoraUIAudioCtx.state === 'closed') {
    try {
      window._nexoraUIAudioCtx = new AudioContextClass();
    } catch (e) {
      console.warn('Portal AudioContext creation failed:', e);
      return null;
    }
  }
  return window._nexoraUIAudioCtx;
}

window.synthDrone = {
  audioCtx: null,
  osc1: null,
  osc2: null,
  lfo: null,
  gainNode: null,
  analyser: null,
  dataArray: null,
  animationId: null,
  arpInterval: null,
  isPlaying: false,

  start: async function() {
    if (this.isPlaying) return;
    try {
      const ctx = getPortalHostAudioContext();
      if (!ctx) return;
      this.audioCtx = ctx;

      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }
      const now = this.audioCtx.currentTime;
      
      this.osc1 = this.audioCtx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc1.frequency.setValueAtTime(110, now); // A2 root
      
      this.osc2 = this.audioCtx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.setValueAtTime(164.81, now); // E3 fifth
      
      const filter = this.audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, now);
      filter.Q.setValueAtTime(3.5, now);
      
      this.gainNode = this.audioCtx.createGain();
      // Ramp up smoothly from zero to prevent transient start click
      this.gainNode.gain.setValueAtTime(0.0001, now);
      this.gainNode.gain.exponentialRampToValueAtTime(0.025, now + 0.1);

      this.lfo = this.audioCtx.createOscillator();
      this.lfo.type = 'sine';
      this.lfo.frequency.setValueAtTime(0.35, now);
      
      const lfoGain = this.audioCtx.createGain();
      lfoGain.gain.setValueAtTime(280, now);

      this.lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.75;
      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);

      // Connect filter -> analyser (full dynamic range for visualizer) -> gainNode -> destination
      this.osc1.connect(filter);
      this.osc2.connect(filter);
      filter.connect(this.analyser);
      this.analyser.connect(this.gainNode);
      this.gainNode.connect(this.audioCtx.destination);

      this.osc1.start(now);
      this.osc2.start(now);
      this.lfo.start(now);

      // Gentle synthwave chord progression stepper
      const chords = [
        [110.00, 164.81], // Am
        [87.31, 130.81],  // F
        [130.81, 196.00], // C
        [98.00, 146.83]   // G
      ];
      let step = 0;
      this.arpInterval = setInterval(() => {
        if (!this.isPlaying || !this.audioCtx || this.audioCtx.state !== 'running') return;
        step = (step + 1) % chords.length;
        const cur = this.audioCtx.currentTime;
        this.osc1.frequency.setTargetAtTime(chords[step][0], cur, 0.15);
        this.osc2.frequency.setTargetAtTime(chords[step][1], cur, 0.15);
      }, 2400);
      
      this.isPlaying = true;
      localStorage.setItem('nexora_ambient_on', 'true');
      
      this.drawVisualizer();
    } catch(e) {
      console.warn('Synth drone activation blocked by user gesture requirements:', e);
    }
  },

  drawVisualizer: function() {
    if (!this.isPlaying || !this.analyser) return;
    
    const canvas = document.getElementById('synth-canvas');
    if (!canvas || !canvas.isConnected) {
      // Re-poll on next animation frame rather than permanently killing visualizer on route change (AUD-P1-05)
      this.animationId = requestAnimationFrame(this.drawVisualizer.bind(this));
      return;
    }
    this.animationId = requestAnimationFrame(this.drawVisualizer.bind(this));
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    this.analyser.getByteFrequencyData(this.dataArray);
    
    ctx.clearRect(0, 0, width, height);
    
    const barWidth = (width / 5);
    let x = 0;
    
    for(let i = 0; i < 5; i++) {
      const value = this.dataArray[i + 1] || 0;
      const percent = Math.max(0.15, value / 255);
      const barHeight = height * percent;
      
      ctx.fillStyle = 'hsl(185, 100%, 50%)';
      ctx.fillRect(x, height - barHeight, barWidth - 2, barHeight);
      x += barWidth;
    }
  },

  stop: function() {
    if (!this.isPlaying) return;
    try {
      if (this.arpInterval) { clearInterval(this.arpInterval); this.arpInterval = null; }
      if (this.animationId) { cancelAnimationFrame(this.animationId); this.animationId = null; }

      if (this.osc1) { try { this.osc1.stop(); this.osc1.disconnect(); } catch (_) {} this.osc1 = null; }
      if (this.osc2) { try { this.osc2.stop(); this.osc2.disconnect(); } catch (_) {} this.osc2 = null; }
      if (this.lfo) { try { this.lfo.stop(); this.lfo.disconnect(); } catch (_) {} this.lfo = null; }
      if (this.gainNode) { try { this.gainNode.disconnect(); } catch (_) {} this.gainNode = null; }
      if (this.analyser) { try { this.analyser.disconnect(); } catch (_) {} this.analyser = null; }
      if (this.audioCtx) {
        if (this.audioCtx.state === 'running') {
          try { this.audioCtx.suspend().catch(() => {}); } catch (_) {}
        }
      }
      
      this.isPlaying = false;
      try {
        localStorage.setItem('nexora_ambient_on', 'false');
      } catch (_) {}
      
      // Clear canvas
      const canvas = document.getElementById('synth-canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    } catch(e) {}
  }
};

// Auto-suspend portal ambient synth when tab is hidden or while playing a game
document.addEventListener('visibilitychange', () => {
  if (!window.synthDrone?.isPlaying || !window.synthDrone?.audioCtx || window.synthDrone.audioCtx.state === 'closed') return;
  const onGamePage = document.body.classList.contains('on-game-page');
  if (document.hidden || onGamePage) {
    window.synthDrone.audioCtx.suspend().catch(() => {});
  } else {
    window.synthDrone.audioCtx.resume().catch(() => {});
  }
});

window.addEventListener('nexora:route', (e) => {
  if (!window.synthDrone?.isPlaying || !window.synthDrone?.audioCtx || window.synthDrone.audioCtx.state === 'closed') return;
  const isGameRoute = (e.detail?.path || '').startsWith('/game/');
  if (isGameRoute) {
    window.synthDrone.audioCtx.suspend().catch(() => {});
  } else if (!document.hidden) {
    window.synthDrone.audioCtx.resume().catch(() => {});
  }
});

/**
 * Loads the player's saved theme from localStorage and applies it to body
 */
function applySavedTheme() {
  let savedTheme = localStorage.getItem('nexora_theme');
  
  // Dynamic Time-of-Day Cyber Themes if not manually overridden
  if (!savedTheme) {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 18) {
      savedTheme = 'cyan'; // Day Mode
    } else {
      savedTheme = 'synthwave'; // Night Mode Cyber Synthwave
    }
  }

  document.body.classList.forEach(cls => { if (cls.startsWith('theme-')) document.body.classList.remove(cls); });
  if (savedTheme !== 'cyan') {
    document.body.classList.add(`theme-${savedTheme}`);
  }
}

// In-memory cache eliminates synchronous localStorage read storms on document click (DEF-BOOT-07)
let _cachedUiSound = null;
function isUiSoundActive() {
  if (_cachedUiSound === null) {
    try {
      _cachedUiSound = localStorage.getItem('nexora_ui_sound') !== 'false';
    } catch (_) {
      _cachedUiSound = true;
    }
  }
  return _cachedUiSound;
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'nexora_ui_sound') {
      _cachedUiSound = e.newValue !== 'false';
    }
  });
}

/**
 * Global Parent Console click SFX Synthesizer
 * Programmatically generates futuristic beep cues using the Web Audio API.
 * Self-cleaning voice lifecycle guarantees zero native AudioNode memory leaks.
 * Decoupled strictly from nexora_game_muted per GEMINI.md Rule 6.
 */
window.playConsoleBeep = function(type = 'click') {
  // Tactile UI audio enabled by default unless explicitly disabled via nexora_ui_sound (DEF-BOOT-06, DEF-BOOT-07)
  if (!isUiSoundActive()) return;

  try {
    const ctx = getPortalHostAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    const bindVoiceCleanup = (nodes, delayMs) => {
      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        nodes.forEach(n => {
          if (n && typeof n.disconnect === 'function') {
            try { n.disconnect(); } catch (_) {}
          }
        });
      };
      const primary = nodes[0];
      if (primary && 'onended' in primary) primary.onended = cleanup;
      setTimeout(cleanup, delayMs);
    };

    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1400, now);
      gain.gain.setValueAtTime(0.015, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      gain.gain.linearRampToValueAtTime(0, now + 0.05);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      bindVoiceCleanup([osc, gain], 80);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'modal') {
      // Futuristic dual chime chord
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      gain.gain.linearRampToValueAtTime(0, now + 0.12);
      
      osc.connect(gain);
      gain.connect(ctx.destination);

      bindVoiceCleanup([osc, gain], 160);
      osc.start(now);
      osc.stop(now + 0.12);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1100, now + 0.04);
      gain2.gain.setValueAtTime(0.015, now + 0.04);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.155);
      gain2.gain.linearRampToValueAtTime(0, now + 0.16);
      
      osc2.connect(gain2);
      gain2.connect(ctx.destination);

      bindVoiceCleanup([osc2, gain2], 220);
      osc2.start(now + 0.04);
      osc2.stop(now + 0.16);
    }
  } catch (e) {}
};

/**
 * Global Host Audio Bus Coordinator: Toggles game audio mute and broadcasts to active iframes.
 * Decoupled strictly from portal ambient synth (nexora_ambient_on) per GEMINI.md Rule 6.
 */
window.toggleGlobalMute = function() {
  const isCurrentlyMuted = localStorage.getItem('nexora_game_muted') === 'true';
  const newMuted = !isCurrentlyMuted;
  localStorage.setItem('nexora_game_muted', String(newMuted));

  const muteBtn = document.getElementById('ctrl-mute-btn');
  const volIcon = document.getElementById('volume-icon');
  if (muteBtn) {
    const label = muteBtn.querySelector('span');
    if (label) label.textContent = newMuted ? 'Unmute' : 'Mute';
  }
  if (volIcon) {
    volIcon.innerHTML = newMuted
      ? `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>`
      : `<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>`;
  }

  // Broadcast to all active iframes (GamePlayer sandbox)
  document.querySelectorAll('iframe').forEach(frame => {
    try {
      if (frame.contentWindow) {
        frame.contentWindow.postMessage({
          type: 'NEXORA_SDK_MUTE_TOGGLE',
          payload: { isMuted: newMuted }
        }, '*');
      }
    } catch (_) {}
  });

  return newMuted;
};

// Global click capturer listener to trigger interact SFX
document.addEventListener('click', (e) => {
  const interactive = e.target.closest('a, button, .theme-dot, .avatar-card, .profile-card');
  if (interactive) {
    if (interactive.classList.contains('profile-card')) {
      window.playConsoleBeep('modal');
    } else {
      window.playConsoleBeep('click');
    }
  }
}, { capture: true });

/**
 * Global UI overlay: Neural Interface Profile Modal Overlay
 * Maps selectable cyber avatars and collapsible gamified achievement badge unlocks.
 */
window.openProfileModal = function() {
  // Prevent duplicated panels
  if (document.getElementById('profile-modal')) return;

  const profileStr = localStorage.getItem('nexora_user_profile') || '{}';
  let profile = {};
  try {
    profile = JSON.parse(profileStr);
  } catch(e) {
    return;
  }

  // Compile Avatars grid markup
  const activeAvatarIdx = profile.avatarIdx || 0;
  const avatarGridMarkup = AVATAR_SVGS.map((svg, index) => `
    <div class="avatar-card ${index === activeAvatarIdx ? 'active' : ''}" data-avatar-idx="${index}">
      ${svg}
    </div>
  `).join('');

  // Render achievements dynamically from unified registry (P1-05)
  const badgesList = AchievementsManager.getAchievementsList();
  const badgesGridMarkup = badgesList.map(badge => `
    <div class="badge-card ${badge.unlocked ? 'unlocked' : ''}" title="${badge.unlocked ? 'Achievement unlocked!' : 'Achievement locked'}">
      <div class="badge-icon-wrapper">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
          <path d="${badge.icon}"/>
        </svg>
      </div>
      <div class="badge-title">${escapeHtml(badge.title)}</div>
      <div class="badge-desc">${escapeHtml(badge.desc)}</div>
    </div>
  `).join('');

  // Build full Overlay modal HTML
  const modal = document.createElement('div');
  modal.id = 'profile-modal';
  modal.className = 'profile-modal-overlay';
  modal.innerHTML = `
    <div class="profile-modal-box">
      <button class="profile-modal-close" id="profile-modal-close" title="Close interface">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>

      <span style="font-size: 0.65rem; font-weight: 800; color: var(--accent-cyan); text-transform: uppercase; letter-spacing: 0.15em; text-shadow: var(--glow-cyan-sm);">
        [ PLAYER PROFILE ]
      </span>
      <h2 style="font-family: 'Outfit', sans-serif; font-size: 1.4rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-high); margin-bottom: 8px; margin-top: -6px;">
        PLAYER: <span style="color: var(--accent-cyan); text-shadow: var(--glow-cyan-sm);">${escapeHtml(profile.username || 'Player')}</span>
      </h2>

      <!-- Avatar Selection Grid -->
      <div>
        <div class="avatar-selection-title">Select Player Avatar</div>
        <div class="avatar-grid">
          ${avatarGridMarkup}
        </div>
      </div>

      <!-- Badges selection matrix -->
      <div>
        <div class="avatar-selection-title">Player Achievements & Badges</div>
        <div class="achievements-grid">
          ${badgesGridMarkup}
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // Delegated avatar selection click listener
  modal.addEventListener('click', (e) => {
    const card = e.target.closest('.avatar-card');
    if (card && card.dataset.avatarIdx !== undefined) {
      window.updateProfileAvatar(parseInt(card.dataset.avatarIdx, 10));
    }
  });

  // Bind close action
  const closeBtn = document.getElementById('profile-modal-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      window.playConsoleBeep('click');
      if (modal.parentNode) document.body.removeChild(modal);
    });
  }
};

/**
 * Global player avatar switcher hook (permanent function to preserve V8 hidden class shape)
 */
window.updateProfileAvatar = function(idx) {
  if (typeof window.playConsoleBeep === 'function') {
    window.playConsoleBeep('click');
  }
  
  // Save to localStorage
  const pStr = localStorage.getItem('nexora_user_profile') || '{}';
  try {
    const p = JSON.parse(pStr);
    p.avatarIdx = idx;
    localStorage.setItem('nexora_user_profile', JSON.stringify(p));
    
    // Flash dynamic toast
    import('./components/Toast.js').then(module => {
      module.showToast(`Player avatar updated.`);
    }).catch(() => {});

    // Instantly redraw modal and sidebar
    const modal = document.getElementById('profile-modal');
    if (modal && modal.parentNode) {
      document.body.removeChild(modal);
    }
    window.openProfileModal();

    const sidebarMount = document.getElementById('portal-sidebar-mount');
    if (sidebarMount) {
      sidebarMount.innerHTML = renderSidebar(window.location.pathname);
      initSidebar();
    }
  } catch(e) {}
};

/**
 * Initializes the persistent outer layout scaffolding of Nexora OS
 */
function initLayout() {
  const root = document.getElementById('app');
  if (!root) return;

  // Non-destructive hydration guard (DEF-BOOT-09):
  // If pre-rendered structure already exists, preserve it!
  if (root.querySelector('#app-viewport-mount')) {
    return;
  }

  // Render main structural framework once
  root.innerHTML = `
    <div class="portal-container">
      <div id="portal-sidebar-mount"></div>
      <main class="main-viewport">
        <div id="portal-header-mount"></div>
        <div id="app-viewport-mount" tabindex="-1"></div>
        <div id="portal-footer-mount"></div>
      </main>
    </div>
    <div id="portal-mobile-nav-mount"></div>
  `;
}

/**
 * Platform Bootstrapper Entry Point
 */
function boot() {
  if (import.meta.env?.DEV) {
    console.log('Initiating Nexora OS Core Bootloader...');
  }
  
  // Initialize internationalization engine and synchronize DOM attributes (DEF-I18N-06)
  i18n.init();

  // Ambient synth audio must always default to OFF on page load (GEMINI.md Rule 6, DEF-BOOT-05)
  try {
    localStorage.setItem('nexora_ambient_on', 'false');
  } catch (_) {}

  // 1. Apply active theme settings
  applySavedTheme();

  // 1.1 Reconcile username storage key (P1-27)
  try {
    const legacyUsername = localStorage.getItem('nexora_username');
    if (legacyUsername) {
      const pStr = localStorage.getItem('nexora_user_profile');
      const profile = pStr ? JSON.parse(pStr) : {};
      if (!profile.username || profile.username === 'Cyber Operative') {
        profile.username = legacyUsername;
        localStorage.setItem('nexora_user_profile', JSON.stringify(profile));
      }
      localStorage.removeItem('nexora_username');
    }
  } catch (e) {}

  // 2. Scaffold global DOM layout structures
  initLayout();

  // 2.2 Initialize Consent Manager (GDPR / CCPA / ePrivacy CMP)
  initConsentManager();

  // 2.3 Register Service Worker for PWA / offline support
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
      .then(reg => {
        if (import.meta.env?.DEV) {
          console.log('[ PWA ] Service Worker registered successfully with scope:', reg.scope);
        }
      })
      .catch(err => console.error('[ PWA ] Service Worker registration failed:', err));

    navigator.serviceWorker.ready.then(() => {
      // Background Offline Arcade Vault Sync (PWA-01/02)
      // Safely schedule during browser idle time so initial load is 100% instantaneous
      const scheduleVaultSync = () => {
        import('./utils/prefetcher.js').then(({ Prefetcher }) => {
          Prefetcher.syncAllGames();
        }).catch(() => {});
      };

      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(scheduleVaultSync, { timeout: 8000 });
      } else {
        setTimeout(scheduleVaultSync, 4000);
      }
    });
  }

  // Expose manual vault sync helper for UI triggers and testing
  window.nexoraVaultSync = () => {
    import('./utils/prefetcher.js').then(({ Prefetcher }) => {
      Prefetcher.syncAllGames();
    }).catch(() => {});
  };

  // Initialize PWA Prompts overlay
  initPwaPrompt();
  
  // Check streak
  XPManager.checkStreak();

  const sidebarMount = document.getElementById('portal-sidebar-mount');
  const headerMount = document.getElementById('portal-header-mount');
  const appViewport = document.getElementById('app-viewport-mount');
  const footerMount = document.getElementById('portal-footer-mount');
  const mobileNavMount = document.getElementById('portal-mobile-nav-mount');

  if (footerMount) {
    footerMount.innerHTML = renderFooter();
  }

  if (!appViewport) {
    console.error('Critical Boot Failure: App viewport mount node not allocated.');
    return;
  }

  // 3. Initialize Router and bind matching routes
  const router = new Router(ROUTES, appViewport);

  // Initialize Spatial Gamepad Navigation for 10-foot couch & console browsing (DEF-27-01)
  window.gamepadNav = new GamepadNavigation(router);
  window.gamepadNav.init();

  // Defer heavy non-critical overlays to idle callback (DEF-BOOT-04)
  const initCommandPalette = () => {
    if (window.commandPalette) return Promise.resolve(window.commandPalette);
    return import('./components/CommandPalette.js').then(m => {
      if (!window.commandPalette) window.commandPalette = new m.CommandPalette(router);
      return window.commandPalette;
    }).catch(err => {
      console.warn('CommandPalette lazy load failed:', err);
      return null;
    });
  };

  const initDailyQuests = () => {
    if (window.dailyQuestsModal) return Promise.resolve(window.dailyQuestsModal);
    return import('./components/DailyQuestsModal.js').then(m => {
      if (!window.dailyQuestsModal) window.dailyQuestsModal = new m.DailyQuestsModal();
      return window.dailyQuestsModal;
    }).catch(err => {
      console.warn('DailyQuestsModal lazy load failed:', err);
      return null;
    });
  };

  window.openCommandPalette = () => initCommandPalette().then(cp => cp && cp.open());
  window.openDailyQuests = () => initDailyQuests().then(dq => dq && dq.open());

  const initIdleComponents = () => {
    initCommandPalette();
    initDailyQuests();
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(initIdleComponents, { timeout: 2000 });
  } else {
    setTimeout(initIdleComponents, 1200);
  }

  // Pre-emptively load if keyboard shortcut occurs before idle timeout
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      if (!window.commandPalette) {
        e.preventDefault();
        initCommandPalette().then(cp => {
          if (cp) cp.open();
        });
      }
    }
  }, { passive: false });

  // 4. Initial shell mount
  const searchParams = new URLSearchParams(window.location.search);
  const searchQuery = searchParams.get('q') || '';

  if (sidebarMount) {
    sidebarMount.innerHTML = renderSidebar(window.location.pathname);
    initSidebar();
  }

  if (headerMount) {
    headerMount.innerHTML = renderHeader(searchQuery);
    initHeader(router);
  }

  if (mobileNavMount) {
    mobileNavMount.innerHTML = renderMobileNav(window.location.pathname);
    initMobileNav(router);
  }

  // 5. Update active link states on route change without destroying shell DOM (P1-06)
  window.addEventListener('nexora:route', (e) => {
    const { path, query } = e.detail || {};
    const currentPath = path || window.location.pathname;

    updateSidebarActive(currentPath);
    updateMobileNavActive(currentPath);

    // Sync header search input value if navigated away from search or to new query
    const searchInput = document.getElementById('global-search-input');
    if (searchInput) {
      if (currentPath === '/search') {
        if (query !== undefined && searchInput.value !== query) {
          searchInput.value = query;
        }
      } else if (searchInput.value) {
        searchInput.value = '';
      }
    }
  });

  // Performance Prefetching: Prefetch game index.html only after pointer rests 150ms (DEF-BOOT-09)
  let prefetchTimer = null;
  document.addEventListener('mouseover', (e) => {
    if (navigator.connection && navigator.connection.saveData) return;
    const card = e.target.closest('a[href^="/game/"]');
    if (!card) return;

    const rawUrl = card.getAttribute('href') || '';
    const pathname = rawUrl.split('?')[0].split('#')[0];
    const gameId = pathname.split('/').filter(Boolean).pop();
    if (!gameId) return;
    const prefetchUrl = `/games/active/${gameId}/index.html`;

    clearTimeout(prefetchTimer);
    prefetchTimer = setTimeout(() => {
      if (!document.querySelector(`link[rel="prefetch"][href="${prefetchUrl}"]`)) {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = prefetchUrl;
        link.as = 'document';
        document.head.appendChild(link);
      }
    }, 150);
  }, { capture: true, passive: true });

  document.addEventListener('mouseout', (e) => {
    const card = e.target.closest('a[href^="/game/"]');
    if (card && (!e.relatedTarget || !card.contains(e.relatedTarget))) {
      clearTimeout(prefetchTimer);
    }
  }, { capture: true, passive: true });

  // 5. Fire initial route match resolution
  router.handleRoute();

  // 6. Service Worker Registration, Controller Change Handling & Offline Vault Sync
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  console.log('[SW] New version available');
                }
              });
            }
          });
        })
        .catch((err) => {
          console.warn('[SW] Registration failed:', err);
        });

      // Handle controller change cleanly (DEF-P2-10)
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        console.log('[SW] Controller changed to new version');
      });

      // Synchronize offline vault in background after idle
      const scheduleVaultSync = () => {
        import('./utils/prefetcher.js').then(({ Prefetcher }) => {
          Prefetcher.syncAllGames();
        }).catch(() => {});
      };

      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(scheduleVaultSync, { timeout: 8000 });
      } else {
        setTimeout(scheduleVaultSync, 5000);
      }
    });

    // Listen for progress/readiness messages from SW
    navigator.serviceWorker.addEventListener('message', (event) => {
      const data = event.data || {};
      if (data.type === 'VAULT_SYNC_PROGRESS' && data.payload?.currentSlug) {
        try {
          localStorage.setItem(`nexora_cached_${data.payload.currentSlug}`, 'true');
        } catch (_) {}
      } else if (data.type === 'NEXORA_OFFLINE_VAULT_READY' || data.type === 'VAULT_SYNC_COMPLETE') {
        try {
          localStorage.setItem('nexora_vault_synced_at', String(Date.now()));
        } catch (_) {}
      }
    });
  }
}

// Bootstrap once DOM content is allocated
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
