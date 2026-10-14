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
import { renderSidebar, initSidebar, AVATAR_SVGS } from './components/Sidebar.js';
import { renderHeader, initHeader } from './components/Header.js';
import { renderMobileNav, initMobileNav } from './components/MobileNav.js';
import { initPwaPrompt } from './components/PwaPrompt.js';
import { CommandPalette } from './components/CommandPalette.js';
import { DailyQuestsModal } from './components/DailyQuestsModal.js';
import { XPManager } from './utils/xpManager.js';


// Define SPA Routes mapping pathways to corresponding view controllers
const ROUTES = [
  { path: '/', view: HomeView },
  { path: '/game/:id', view: GamePlayerView },
  { path: '/category/:id', view: CategoryView },
  { path: '/search', view: SearchView },
  { path: '/favorites', view: FavoritesView }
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
      this.osc1.type = 'sine';
      this.osc1.frequency.setValueAtTime(55, this.audioCtx.currentTime); // Deep hum
      
      this.osc2 = this.audioCtx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.setValueAtTime(110, this.audioCtx.currentTime); // Warm overtone
      
      const filter = this.audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, this.audioCtx.currentTime);
      
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.setValueAtTime(0.015, this.audioCtx.currentTime);

      this.lfo = this.audioCtx.createOscillator();
      this.lfo.type = 'sine';
      this.lfo.frequency.setValueAtTime(0.18, this.audioCtx.currentTime); // Breathing speed
      
      const lfoGain = this.audioCtx.createGain();
      lfoGain.gain.setValueAtTime(0.006, this.audioCtx.currentTime);

      this.lfo.connect(lfoGain);
      lfoGain.connect(this.gainNode.gain);

      this.osc1.connect(filter);
      this.osc2.connect(filter);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 64;
      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);

      this.gainNode.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);

      this.osc1.start();
      this.osc2.start();
      this.lfo.start();
      
      this.isPlaying = true;
      localStorage.setItem('nexora_global_mute', 'false');
      
      this.drawVisualizer();
    } catch(e) {
      console.warn('Synth drone activation blocked by user gesture requirements:', e);
    }
  },

  drawVisualizer: function() {
    if (!this.isPlaying) return;
    this.animationId = requestAnimationFrame(this.drawVisualizer.bind(this));
    
    const canvas = document.getElementById('synth-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    this.analyser.getByteFrequencyData(this.dataArray);
    
    ctx.clearRect(0, 0, width, height);
    
    const barWidth = (width / 5);
    let x = 0;
    
    for(let i = 0; i < 5; i++) {
      // Pick specific low frequencies from the FFT
      const value = this.dataArray[i + 1] || 0;
      const percent = value / 255;
      const barHeight = height * percent;
      
      ctx.fillStyle = 'hsl(185, 100%, 50%)'; // Cyan glow
      ctx.fillRect(x, height - barHeight, barWidth - 2, barHeight);
      x += barWidth;
    }
  },

  stop: function() {
    if (!this.isPlaying) return;
    try {
      if (this.osc1) { this.osc1.stop(); this.osc1.disconnect(); }
      if (this.osc2) { this.osc2.stop(); this.osc2.disconnect(); }
      if (this.lfo) { this.lfo.stop(); this.lfo.disconnect(); }
      if (this.analyser) { this.analyser.disconnect(); }
      if (this.audioCtx) { this.audioCtx.close(); }
      if (this.animationId) { cancelAnimationFrame(this.animationId); }
      
      this.isPlaying = false;
      localStorage.setItem('nexora_global_mute', 'true');
      
      // Clear canvas
      const canvas = document.getElementById('synth-canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    } catch(e) {}
  }
};

// One-time interaction boot handler for the sound drone
document.addEventListener('click', function bootDrone() {
  const isMuted = localStorage.getItem('nexora_global_mute') === 'true';
  if (!isMuted && typeof window.synthDrone === 'object') {
    window.synthDrone.start();
  }
  document.removeEventListener('click', bootDrone);
}, { once: true });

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
 * Instantly silences if nexora_global_mute is true.
 */
window.playConsoleBeep = function(type = 'click') {
  const isMuted = localStorage.getItem('nexora_global_mute') === 'true';
  if (isMuted) return;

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

  // Define Achievements list and check high score triggers
  const highScores = profile.highScores || {};
  const badgeDefinitions = [
    { id: 'LEVEL_OVERLORD', title: 'Level Overlord', desc: 'Reach profile neural level 3', unlock: (profile.level || 1) >= 3, icon: 'M12 2L2 22h20L12 2zm0 3.99L19.53 19H4.47L12 5.99z' },
    { id: 'FLOPPY_CHALLENGER', title: 'Laser Flapper', desc: 'Log score in Floppy League X', unlock: !!highScores['floppy-league-x'], icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z' },
    { id: 'RHYTHM_MAESTRO', title: 'Synapse Dancer', desc: 'Log score in Neon Pulse', unlock: !!highScores['neon-pulse'], icon: 'M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9z' },
    { id: 'QUANTUM_MERGER', title: 'Fusionist', desc: 'Log score in Neon Fusion', unlock: !!highScores['neon-fusion'], icon: 'M3 3v18h18V3H3z' },
    { id: 'LASER_ARCHITECT', title: 'Laser Builder', desc: 'Log score in Laser Path', unlock: !!highScores['laser-path'], icon: 'M12 2l3.09 6.3 6.91 1-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.17 2 9.3l6.91-1L12 2z' },
    { id: 'OVERLOAD_SURVIVOR', title: 'Arena Overlord', desc: 'Log score in Grid Overload', unlock: !!highScores['grid-overload'], icon: 'M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 16H7v-2h10v2zm-2-4H9v-2h6v2zm-2-4h-2V7h2v2z' }
  ];

  const badgesGridMarkup = badgeDefinitions.map(badge => `
    <div class="badge-card ${badge.unlock ? 'unlocked' : ''}" title="${badge.unlock ? 'Achievement unlocked!' : 'Achievement locked'}">
      <div class="badge-icon-wrapper">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
          <path d="${badge.icon}"/>
        </svg>
      </div>
      <div class="badge-title">${badge.title}</div>
      <div class="badge-desc">${badge.desc}</div>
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
        [ NEURAL SYSTEM CONTROL PANEL ]
      </span>
      <h2 style="font-family: 'Outfit', sans-serif; font-size: 1.4rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-high); margin-bottom: 8px; margin-top: -6px;">
        ID NODE: <span style="color: var(--accent-cyan); text-shadow: var(--glow-cyan-sm);">${profile.username}</span>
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

      <!-- Detailed Node Logs -->
      <div style="font-family: 'Courier New', monospace; font-size: 0.68rem; color: var(--text-medium); border-top: 1px solid rgba(255,255,255,0.04); padding-top: 12px; display: flex; justify-content: space-between;">
        <span>integrity status: 100% SECURED</span>
        <span>sector priority: CORE EDGE</span>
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
 * Global Synchronized Volume Mute Toggler Hook
 * Unifies sidebar consoles, game players, iframes, and the background procedural synth drone.
 */
window.toggleGlobalMute = function() {
  const isMuted = localStorage.getItem('nexora_global_mute') === 'true';
  const newMutedState = !isMuted;
  localStorage.setItem('nexora_global_mute', newMutedState);

  // 1. Sync Synth Drone
  if (typeof window.synthDrone === 'object') {
    if (newMutedState) {
      window.synthDrone.stop();
    } else {
      window.synthDrone.start();
    }
  }

  // 2. Sync Header button visualizer class
  const synthBtn = document.getElementById('header-synth-btn');
  const synthText = document.getElementById('header-synth-text');
  if (synthBtn && synthText) {
    if (newMutedState) {
      synthBtn.classList.remove('active');
      synthText.textContent = 'OFF';
    } else {
      synthBtn.classList.add('active');
      synthText.textContent = 'ON';
    }
  }

  // 3. Sync Game Player mute buttons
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

  // 4. Send message to IFrame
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
      </main>
    </div>
    <div id="portal-mobile-nav-mount"></div>
  `;
}

/**
 * Platform Bootstrapper Entry Point
 */
function boot() {
  console.log('Initiating Nexora OS Core Bootloader...');
  
  // 1. Apply active theme settings
  applySavedTheme();

  // 2. Scaffold global DOM layout structures
  initLayout();

  // 2.3 Register Service Worker for PWA / offline support
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
      .then(reg => console.log('[ PWA ] Service Worker registered successfully with scope:', reg.scope))
      .catch(err => console.error('[ PWA ] Service Worker registration failed:', err));
  }

  //  // Initialize PWA Prompts overlay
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
  const mobileNavMount = document.getElementById('portal-mobile-nav-mount');

  if (!appViewport) {
    console.error('Critical Boot Failure: App viewport mount node not allocated.');
    return;
  }

  // 3. Initialize Router and bind matching routes
  const router = new Router(ROUTES, appViewport);

  // 4. Define navigation sidebar and header updates during transitions
  const originalHistoryPush = window.history.pushState;
  window.history.pushState = function(...args) {
    originalHistoryPush.apply(this, args);
    updateShellUI(window.location.pathname);
  };

  window.addEventListener('popstate', () => {
    updateShellUI(window.location.pathname);
  });

  /**
   * Synchronizes Sidebar & Header states with the active router path
   */
  function updateShellUI(path) {
    const searchParams = new URLSearchParams(window.location.search);
    const searchQuery = searchParams.get('q') || '';

    // Re-render sidebar active anchors
    if (sidebarMount) {
      sidebarMount.innerHTML = renderSidebar(path);
      initSidebar();
    }

    // Re-render search bar headers
    if (headerMount) {
      headerMount.innerHTML = renderHeader(searchQuery);
      initHeader(router);
    }

    // Re-render mobile nav
    if (mobileNavMount) {
      mobileNavMount.innerHTML = renderMobileNav(path);
      initMobileNav(router);
    }
  }

  // Initial UI Render Sync
  updateShellUI(window.location.pathname);




  // Performance Prefetching: Prefetch game index.html on card hover
  document.addEventListener('mouseover', (e) => {
    const card = e.target.closest('a[href^="/game/"]');
    if (card) {
      const gameUrl = card.getAttribute('href');
      const gameId = gameUrl.split('/').pop();
      const prefetchUrl = `/games/active/${gameId}/index.html`;

      if (!document.querySelector(`link[rel="prefetch"][href="${prefetchUrl}"]`)) {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = prefetchUrl;
        link.as = 'document';
        document.head.appendChild(link);
        console.log(`[ Prefetch ] Prefetched core index for game: ${gameId}`);
      }
    }
  }, { capture: true, passive: true });

  // 5. Fire initial route match resolution
  router.handleRoute();
}

// Bootstrap once DOM content is allocated
document.addEventListener('DOMContentLoaded', boot);
