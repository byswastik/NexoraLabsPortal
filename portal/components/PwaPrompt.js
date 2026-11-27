/**
 * Nexora Platform - Ergonomic PWA Installation Engine
 * Features:
 * - 7-Day Snooze Policy (Never permanently bans installation)
 * - Route Transition Re-checking (Presents prompt after exiting gameplay)
 * - Dedicated iOS Safari "Add to Home Screen" Instruction Sheet
 * - Full Keyboard Trap and Focus Management with Event Cleanup
 * - Backdrop Click Dismissal
 * - Safe Legacy Dismissal Flag Auto-Migration
 */

let deferredPrompt = null;
let isPromptActive = false;

export function isIosSafari() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  const isWebkit = /WebKit/i.test(ua);
  const isStandalone = ('standalone' in window.navigator) && Boolean(window.navigator.standalone);
  return isIos && isWebkit && !isStandalone && !/CriOS|FxiOS|OPiOS/i.test(ua);
}

export function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  const matchMode = (mode) => typeof window.matchMedia === 'function' && window.matchMedia(`(display-mode: ${mode})`).matches;
  return matchMode('window-controls-overlay') ||
         matchMode('standalone') ||
         matchMode('minimal-ui') ||
         matchMode('fullscreen') ||
         (typeof navigator !== 'undefined' && (navigator.standalone === true || Boolean(navigator.windowControlsOverlay?.visible)));
}

export function canInstallPwa() {
  if (isStandaloneMode()) return false;
  try {
    if (localStorage.getItem('nexora_pwa_installed') === 'true') return false;
  } catch (_) {}
  return Boolean(deferredPrompt) || isIosSafari();
}

export function initPwaPrompt() {
  if (isStandaloneMode()) return;

  // Auto-migrate legacy permanent dismissal flag into a 7-day snooze so players aren't permanently locked out
  try {
    if (localStorage.getItem('nexora_pwa_dismissed') === 'true') {
      localStorage.removeItem('nexora_pwa_dismissed');
      if (!localStorage.getItem('nexora_pwa_snooze_until')) {
        snoozePrompt(7);
      }
    }
  } catch (_) {}

  // Track sessions
  try {
    if (typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
      if (!sessionStorage.getItem('nexora_session_tracked')) {
        sessionStorage.setItem('nexora_session_tracked', '1');
        const count = parseInt(localStorage.getItem('nexora_session_count') || '0', 10);
        localStorage.setItem('nexora_session_count', String(count + 1));
      }
    }
  } catch (_) {}

  // Listen for native Chromium prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    window.dispatchEvent(new CustomEvent('nexora_pwa_installable'));
    evaluatePromptTrigger();
  });

  // Listen for route changes to show prompt after exiting game
  window.addEventListener('nexora:route', () => {
    setTimeout(evaluatePromptTrigger, 800);
  });

  // Handle successful installation
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    try { localStorage.setItem('nexora_pwa_installed', 'true'); } catch (_) {}
    const modal = document.getElementById('pwa-install-modal');
    if (modal) modal.remove();
    const sheet = document.getElementById('ios-pwa-sheet');
    if (sheet) sheet.remove();
    window.dispatchEvent(new CustomEvent('nexora_pwa_installable'));
  });

  // Also evaluate trigger on initial page load
  setTimeout(evaluatePromptTrigger, 1200);

  // Expose global manual triggers for header/sidebar/settings buttons
  if (typeof window !== 'undefined') {
    window.nexoraPromptInstall = promptInstall;
    window.nexoraCanInstallPwa = canInstallPwa;
    if (canInstallPwa()) {
      window.dispatchEvent(new CustomEvent('nexora_pwa_installable'));
    }
  }
}

export function promptInstall() {
  if (deferredPrompt) {
    showCustomPwaPrompt(true);
  } else if (isIosSafari()) {
    showIosSafariSheet();
  }
}

export function evaluatePromptTrigger() {
  if (isStandaloneMode() || isPromptActive) return;
  if (document.getElementById('pwa-install-modal')) return;
  if (document.getElementById('ios-pwa-sheet')) return;

  let isInstalled = false;
  let snoozeUntil = 0;
  let sessionCount = 1;
  let iosSheetShown = false;
  try {
    isInstalled = localStorage.getItem('nexora_pwa_installed') === 'true';
    snoozeUntil = parseInt(localStorage.getItem('nexora_pwa_snooze_until') || '0', 10);
    sessionCount = parseInt(localStorage.getItem('nexora_session_count') || '1', 10);
    iosSheetShown = Boolean(localStorage.getItem('nexora_ios_sheet_shown'));
  } catch (_) {}

  if (isInstalled) return;

  // Check 7-day snooze
  if (Date.now() < snoozeUntil) return;

  // Do not interrupt active gameplay
  const isGameplay = document.body.classList.contains('on-game-page') || 
                     (typeof window !== 'undefined' && window.location.pathname.startsWith('/game/'));
  if (isGameplay) return;

  if (deferredPrompt && sessionCount >= 1) {
    showCustomPwaPrompt();
  } else if (isIosSafari() && sessionCount >= 1 && !iosSheetShown) {
    showIosSafariSheet();
  }
}

function snoozePrompt(days = 7) {
  try {
    localStorage.setItem('nexora_pwa_snooze_until', String(Date.now() + days * 86400000));
    localStorage.removeItem('nexora_pwa_dismissed');
  } catch (_) {}
}

export function showCustomPwaPrompt(force = false) {
  if (!deferredPrompt && !force) return;
  if (document.getElementById('pwa-install-modal')) return;
  isPromptActive = true;

  const previousActiveElement = document.activeElement;
  const modal = document.createElement('div');
  modal.id = 'pwa-install-modal';
  modal.className = 'profile-modal-overlay';
  modal.style.zIndex = '9999';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'pwa-prompt-title');

  modal.innerHTML = `
    <div class="profile-modal-box" style="text-align: center; max-width: 420px; animation: cyberFadeInSlide 0.35s ease-out;">
      <button class="profile-modal-close" id="pwa-close-btn" aria-label="Dismiss install prompt" title="Dismiss">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>

      <div style="margin-bottom: 16px;">
        <svg viewBox="0 0 24 24" width="56" height="56" fill="var(--accent-cyan)" style="filter: drop-shadow(0 0 12px rgba(0, 243, 255, 0.4));">
          <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/>
        </svg>
      </div>

      <h2 id="pwa-prompt-title" style="font-size: 1.4rem; font-weight: 800; margin-bottom: 8px; color: var(--text-high);">
        Install <span style="color: var(--accent-cyan);">NexoraPlay</span>
      </h2>

      <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.5; margin-bottom: 20px;">
        Get instant fullscreen gaming, zero lag, and full access to our 50+ game Offline Vault on Chromebook, desktop, and mobile.
      </p>

      <button id="pwa-install-btn" class="btn-cyber-3d" style="width: 100%; justify-content: center; margin-bottom: 10px; font-size: 1rem; padding: 12px 20px;">
        INSTALL APP
      </button>

      <button id="pwa-decline-btn" style="background: none; border: none; color: var(--text-dim); font-size: 0.85rem; cursor: pointer; padding: 8px;">
        Maybe Later
      </button>
    </div>
  `;

  document.body.appendChild(modal);

  const installBtn = document.getElementById('pwa-install-btn');
  if (installBtn) installBtn.focus();

  const keyHandler = (e) => {
    if (e.key === 'Escape') {
      dismiss(3);
    } else if (e.key === 'Tab') {
      const focusables = modal.querySelectorAll('button:not([disabled])');
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  document.addEventListener('keydown', keyHandler);

  const dismiss = (snoozeDays = 7) => {
    document.removeEventListener('keydown', keyHandler);
    snoozePrompt(snoozeDays);
    isPromptActive = false;
    modal.style.opacity = '0';
    if (previousActiveElement && typeof previousActiveElement.focus === 'function') {
      try { previousActiveElement.focus(); } catch (_) {}
    }
    setTimeout(() => {
      if (document.body.contains(modal)) {
        document.body.removeChild(modal);
      }
    }, 250);
  };

  // Backdrop click dismisses
  modal.addEventListener('click', (e) => {
    if (e.target === modal) dismiss(3);
  });

  const closeBtn = document.getElementById('pwa-close-btn');
  if (closeBtn) closeBtn.addEventListener('click', () => dismiss(3));

  const declineBtn = document.getElementById('pwa-decline-btn');
  if (declineBtn) declineBtn.addEventListener('click', () => dismiss(7));

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) {
      dismiss(1);
      return;
    }
    modal.style.display = 'none';
    try {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (import.meta.env?.DEV) {
        console.log(`User response to the install prompt: ${outcome}`);
      }
      if (outcome === 'accepted') {
        try { localStorage.setItem('nexora_pwa_installed', 'true'); } catch (_) {}
      }
      deferredPrompt = null;
      window.dispatchEvent(new CustomEvent('nexora_pwa_installable'));
      dismiss(outcome === 'accepted' ? 365 : 7);
    } catch (_) {
      deferredPrompt = null;
      dismiss(1);
    }
  });
}

export function showIosSafariSheet() {
  if (document.getElementById('ios-pwa-sheet')) return;
  try {
    localStorage.setItem('nexora_ios_sheet_shown', 'true');
  } catch (_) {}

  const previousActiveElement = document.activeElement;
  const sheet = document.createElement('div');
  sheet.id = 'ios-pwa-sheet';
  sheet.className = 'profile-modal-overlay';
  sheet.style.zIndex = '9999';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');

  sheet.innerHTML = `
    <div class="profile-modal-box" style="text-align: center; max-width: 360px; animation: cyberFadeInSlide 0.3s ease-out;">
      <h3 style="font-size: 1.25rem; font-weight: 800; margin-bottom: 8px; color: var(--text-high);">Install NexoraPlay on iOS</h3>
      <p style="color: var(--text-medium); font-size: 0.9rem; line-height: 1.4; margin-bottom: 16px;">
        Enjoy fullscreen play and offline games on your iPhone or iPad in 2 quick steps:
      </p>
      <div style="background: rgba(255, 255, 255, 0.05); border-radius: 8px; padding: 12px; text-align: left; margin-bottom: 16px; font-size: 0.9rem; line-height: 1.6;">
        <div>1. Tap the <strong>Share</strong> button <span style="font-size: 1.2rem;">⎋</span> at the bottom of Safari.</div>
        <div>2. Scroll down and tap <strong>Add to Home Screen</strong> <span style="font-size: 1.2rem;">⊞</span>.</div>
      </div>
      <button class="btn-cyber-3d" id="ios-sheet-close" style="width: 100%; justify-content: center;">
        GOT IT
      </button>
    </div>
  `;

  document.body.appendChild(sheet);

  const dismissIos = () => {
    document.removeEventListener('keydown', iosKeyHandler);
    sheet.style.opacity = '0';
    if (previousActiveElement && typeof previousActiveElement.focus === 'function') {
      try { previousActiveElement.focus(); } catch (_) {}
    }
    setTimeout(() => {
      if (document.body.contains(sheet)) sheet.remove();
    }, 250);
  };

  const iosKeyHandler = (e) => {
    if (e.key === 'Escape') dismissIos();
  };
  document.addEventListener('keydown', iosKeyHandler);

  // Backdrop click dismisses
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) dismissIos();
  });

  const closeBtn = document.getElementById('ios-sheet-close');
  if (closeBtn) {
    closeBtn.focus();
    closeBtn.addEventListener('click', dismissIos);
  }
}
