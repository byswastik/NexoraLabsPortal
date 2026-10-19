/**
 * Nexora Portal Shell Core Bootstrapper
 * Orchestrates main layout scaffolding, registers SPA routing pathways, and initializes global events.
 * Upgraded with global synthesized click SFX wrappers, neural profile modals, achievements registries, and theme Matrix loads.
 */

import { Router } from './router/router.js';
import { HomeView } from './pages/Home.js';
import { GamePlayerView } from './pages/GamePlayer.js';
import { CategoryView } from './pages/Category.js';
import { SearchView } from './pages/Search.js';
import { FavoritesView } from './pages/Favorites.js';
import { renderSidebar, initSidebar, updateSidebarActive, AVATAR_SVGS } from './components/Sidebar.js';
import { renderHeader, initHeader } from './components/Header.js';
import { renderMobileNav, initMobileNav, updateMobileNavActive } from './components/MobileNav.js';
import { initPwaPrompt } from './components/PwaPrompt.js';
import { CommandPalette } from './components/CommandPalette.js';
import { DailyQuestsModal } from './components/DailyQuestsModal.js';
import { XPManager } from './utils/xpManager.js';
import { escapeHtml } from './utils/escapeHtml.js';
import { AchievementsManager } from './utils/achievements.js';
import { LegalView } from './pages/Legal.js';
import { TagView } from './pages/Tag.js';
import { renderFooter } from './components/Footer.js';
import { initConsentManager } from './components/ConsentBanner.js';

// Define SPA Routes mapping pathways to corresponding view controllers
const ROUTES = [
  { path: '/', view: HomeView },
  { path: '/game/:id', view: GamePlayerView },
  { path: '/category/:id', view: CategoryView },
  { path: '/tag/:tag', view: TagView },
  { path: '/search', view: SearchView },
  { path: '/favorites', view: FavoritesView },
  { path: '/privacy', view: LegalView },
  { path: '/terms', view: LegalView },
  { path: '/about', view: LegalView },
  { path: '/contact', view: LegalView },
  { path: '/dmca', view: LegalView },
  { path: '/legal/:section', view: LegalView }
];

/**
 * Procedural Space Ambient Drone Synthesizer Node
 * Creates breathing reactor hums using low-frequency oscillators.
 */
window.synthDrone = {
  audioCtx: null,
  osc1: null,
  osc2: null,
  lfo: null,
  gainNode: null,
  analyser: null,
  dataArray: null,
  animationId: null,
  isPlaying: false,

  start: function() {
    if (this.isPlaying) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      this.audioCtx = new AudioContextClass();
      
      this.osc1 = this.audioCtx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc1.frequency.setValueAtTime(110, this.audioCtx.currentTime); // A2 root
      
      this.osc2 = this.audioCtx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.setValueAtTime(164.81, this.audioCtx.currentTime); // E3 fifth
      
      const filter = this.audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, this.audioCtx.currentTime);
      filter.Q.setValueAtTime(3.5, this.audioCtx.currentTime);
      
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.setValueAtTime(0.025, this.audioCtx.currentTime);

      this.lfo = this.audioCtx.createOscillator();
      this.lfo.type = 'sine';
      this.lfo.frequency.setValueAtTime(0.35, this.audioCtx.currentTime);
      
      const lfoGain = this.audioCtx.createGain();
      lfoGain.gain.setValueAtTime(280, this.audioCtx.currentTime);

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

      this.osc1.start();
      this.osc2.start();
      this.lfo.start();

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
        const now = this.audioCtx.currentTime;
        this.osc1.frequency.setTargetAtTime(chords[step][0], now, 0.15);
        this.osc2.frequency.setTargetAtTime(chords[step][1], now, 0.15);
      }, 2400);
      
      this.isPlaying = true;
      localStorage.setItem('nexora_ambient_on', 'true');
      
      this.drawVisualizer();
    } catch(e) {
      console.warn('Synth drone activation blocked by user gesture requirements:', e);
    }
  },

  drawVisualizer: function() {
    if (!this.isPlaying) return;
    
    const canvas = document.getElementById('synth-canvas');
    if (!canvas || !canvas.isConnected) {
      if (this.animationId) cancelAnimationFrame(this.animationId);
      this.animationId = null;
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
      if (this.osc1) { this.osc1.stop(); this.osc1.disconnect(); }
      if (this.osc2) { this.osc2.stop(); this.osc2.disconnect(); }
      if (this.lfo) { this.lfo.stop(); this.lfo.disconnect(); }
      if (this.analyser) { this.analyser.disconnect(); }
      if (this.audioCtx) { this.audioCtx.close(); }
      if (this.animationId) { cancelAnimationFrame(this.animationId); }
      
      this.isPlaying = false;
      localStorage.setItem('nexora_ambient_on', 'false');
      
      // Clear canvas
      const canvas = document.getElementById('synth-canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    } catch(e) {}
  }
};

// Auto-suspend portal ambient synth when tab is hidden or while playing a game
document.addEventListener('visibilitychange', () => {
  if (!window.synthDrone?.isPlaying || !window.synthDrone?.audioCtx) return;
  const onGamePage = document.body.classList.contains('on-game-page');
  if (document.hidden || onGamePage) {
    window.synthDrone.audioCtx.suspend().catch(() => {});
  } else {
    window.synthDrone.audioCtx.resume().catch(() => {});
  }
});

window.addEventListener('nexora:route', (e) => {
  if (!window.synthDrone?.isPlaying || !window.synthDrone?.audioCtx) return;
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
      savedTheme = 'pink'; // Night Mode Matrix
    }
  }

  document.body.classList.forEach(cls => { if (cls.startsWith('theme-')) document.body.classList.remove(cls); });
  if (savedTheme !== 'cyan') {
    document.body.classList.add(`theme-${savedTheme}`);
  }
}

/**
 * Global Parent Console click SFX Synthesizer
 * Programmatically generates futuristic beep cues using the Web Audio API.
 * Instantly silences if nexora_game_muted is true or nexora_ui_sound is not enabled.
 */
window.playConsoleBeep = function(type = 'click') {
  // Tactile UI audio enabled by default unless explicitly muted
  if (localStorage.getItem('nexora_ui_sound') === 'false' || localStorage.getItem('nexora_game_muted') === 'true') return;

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!window._nexoraUIAudioCtx) {
      window._nexoraUIAudioCtx = new AudioContextClass();
    }
    const ctx = window._nexoraUIAudioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1400, ctx.currentTime);
      gain.gain.setValueAtTime(0.015, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } else if (type === 'modal') {
      // Futuristic dual chime chord
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.02, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1100, ctx.currentTime + 0.04);
      gain2.gain.setValueAtTime(0.015, ctx.currentTime + 0.04);
      gain2.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
      
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(ctx.currentTime + 0.04);
      osc2.stop(ctx.currentTime + 0.16);
    }
  } catch (e) {}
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
    <div class="avatar-card ${index === activeAvatarIdx ? 'active' : ''}" onclick="window.updateProfileAvatar(${index})">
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
        <div class="avatar-selection-title">Select Avatar Matrix</div>
        <div class="avatar-grid">
          ${avatarGridMarkup}
        </div>
      </div>

      <!-- Badges selection matrix -->
      <div>
        <div class="avatar-selection-title">Matrix Achievements & Badges</div>
        <div class="achievements-grid">
          ${badgesGridMarkup}
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // Global window avatar switcher hook
  window.updateProfileAvatar = function(idx) {
    window.playConsoleBeep('click');
    
    // Save to localStorage
    const pStr = localStorage.getItem('nexora_user_profile') || '{}';
    try {
      const p = JSON.parse(pStr);
      p.avatarIdx = idx;
      localStorage.setItem('nexora_user_profile', JSON.stringify(p));
      
      // Flash dynamic toast
      import('./components/Toast.js').then(module => {
        module.showToast(`Neural avatar matrix synced.`);
      });

      // Instantly redraw modal and sidebar
      document.body.removeChild(modal);
      window.openProfileModal();

      const sidebarMount = document.getElementById('portal-sidebar-mount');
      if (sidebarMount) {
        sidebarMount.innerHTML = renderSidebar(window.location.pathname);
        initSidebar();
      }
    } catch(e) {}
  };

  // Bind close action
  const closeBtn = document.getElementById('profile-modal-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      window.playConsoleBeep('click');
      document.body.removeChild(modal);
      delete window.updateProfileAvatar;
    });
  }
};

/**
 * Global Synchronized Game Audio Mute Toggler Hook
 * Unifies game players, iframes, and game controls.
 */
window.toggleGlobalMute = function() {
  const isMuted = localStorage.getItem('nexora_game_muted') === 'true';
  const newMutedState = !isMuted;
  localStorage.setItem('nexora_game_muted', String(newMutedState));

  // 1. Sync Game Player mute buttons
  const muteBtn = document.getElementById('ctrl-mute-btn');
  const volIcon = document.getElementById('volume-icon');
  if (muteBtn) {
    const label = muteBtn.querySelector('span');
    if (label) label.textContent = newMutedState ? 'Unmute' : 'Mute';
  }
  if (volIcon) {
    volIcon.innerHTML = newMutedState
      ? `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>`
      : `<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>`;
  }

  // 2. Send message to IFrame
  const iframe = document.getElementById('nexora-game-frame');
  if (iframe && iframe.contentWindow) {
    iframe.contentWindow.postMessage({
      type: 'NEXORA_SDK_MUTE_TOGGLE',
      payload: { isMuted: newMutedState }
    }, '*');
  }
};

/**
 * Initializes the persistent outer layout scaffolding of Nexora OS
 */
function initLayout() {
  const root = document.getElementById('app');
  if (!root) return;

  // Render main structural framework once
  root.innerHTML = `
    <div class="portal-container">
      <div id="portal-sidebar-mount"></div>
      <main class="main-viewport">
        <div id="portal-header-mount"></div>
        <div id="app-viewport-mount"></div>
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
  }

  // Initialize PWA Prompts overlay
  initPwaPrompt();
  
  // Initialize Global Components
  if (!window.commandPalette) {
      window.commandPalette = new CommandPalette();
  }
  if (!window.dailyQuestsModal) {
      window.dailyQuestsModal = new DailyQuestsModal();
  }
  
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




  // Performance Prefetching: Prefetch game index.html only after pointer rests 150ms (P2-03)
  let prefetchTimer = null;
  document.addEventListener('mouseover', (e) => {
    if (navigator.connection && navigator.connection.saveData) return;
    const card = e.target.closest('a[href^="/game/"]');
    if (!card) return;

    const gameUrl = card.getAttribute('href');
    const gameId = gameUrl.split('/').filter(Boolean).pop();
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
    if (card) {
      clearTimeout(prefetchTimer);
    }
  }, { capture: true, passive: true });

  // 5. Fire initial route match resolution
  router.handleRoute();
}

// Bootstrap once DOM content is allocated
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
