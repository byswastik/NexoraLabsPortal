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

import { FocusTrap } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';

/**
 * Translated text with trusted markup slotted in: the words are escaped, then each
 * {name} placeholder is swapped for markup this file builds itself.
 */
function withMarkup(key, slots) {
  const marks = Object.keys(slots);
  const tokens = Object.fromEntries(marks.map((k, i) => [k, `%%SLOT${i}%%`]));
  let out = escapeHtml(i18n.t(key, tokens));
  marks.forEach((k, i) => { out = out.split(`%%SLOT${i}%%`).join(slots[k]); });
  return out;
}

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

const MIN_SESSIONS_BEFORE_PROMPT = 3;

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
                     (typeof window !== 'undefined' && /^\/(?:game|g|cartridge|c)\//.test(window.location.pathname));
  if (isGameplay) return;

  // Only offer the install after a few visits: a first-time visitor came to play, not to install.
  if (sessionCount < MIN_SESSIONS_BEFORE_PROMPT) return;
  if (deferredPrompt) {
    showCustomPwaPrompt();
  } else if (isIosSafari() && !iosSheetShown) {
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
  modal.className = 'profile-modal-overlay pwa-modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'pwa-prompt-title');

  modal.innerHTML = `
    <div class="profile-modal-box pwa-modal-box">
      <button class="profile-modal-close" id="pwa-close-btn" aria-label="${escapeAttribute(i18n.t('pwa.close_aria'))}" title="${escapeAttribute(i18n.t('pwa.close_aria'))}">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>

      <div class="pwa-icon-wrap">
        <svg class="pwa-cloud-icon" viewBox="0 0 24 24" width="56" height="56">
          <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/>
        </svg>
      </div>

      <h2 id="pwa-prompt-title" class="pwa-prompt-title">${withMarkup('pwa.title', { brand: '<span class="pwa-brand-accent">NexoraPlay</span>' })}</h2>

      <p class="pwa-prompt-desc">${escapeHtml(i18n.t('pwa.desc'))}</p>

      <button type="button" id="pwa-install-btn" class="btn-cyber-3d pwa-install-btn">${escapeHtml(i18n.t('pwa.install'))}</button>

      <button type="button" id="pwa-decline-btn" class="pwa-decline-btn">${escapeHtml(i18n.t('pwa.later'))}</button>
    </div>
  `;

  document.body.appendChild(modal);

  let focusTrap = null;

  const dismiss = (snoozeDays = 7) => {
    if (focusTrap) {
      focusTrap.deactivate({ restoreFocus: false });
      focusTrap = null;
    }
    snoozePrompt(snoozeDays);
    isPromptActive = false;
    modal.classList.add('pwa-dismissing');
    if (previousActiveElement && typeof previousActiveElement.focus === 'function') {
      try { previousActiveElement.focus(); } catch (_) {}
    }
    setTimeout(() => {
      if (document.body.contains(modal)) {
        document.body.removeChild(modal);
      }
    }, 250);
  };

  focusTrap = new FocusTrap(modal, {
    initialFocus: () => document.getElementById('pwa-install-btn') || document.getElementById('pwa-close-btn') || modal,
    onEscape: () => dismiss(3),
    returnFocus: false,
    isolateBackground: true
  });
  focusTrap.activate();

  // Backdrop click dismisses
  modal.addEventListener('click', (e) => {
    if (e.target === modal) dismiss(3);
  });

  const closeBtn = document.getElementById('pwa-close-btn');
  if (closeBtn) closeBtn.addEventListener('click', () => dismiss(3));

  const installBtn = document.getElementById('pwa-install-btn');
  const declineBtn = document.getElementById('pwa-decline-btn');
  if (declineBtn) declineBtn.addEventListener('click', () => dismiss(7));

  if (installBtn) installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) {
      dismiss(1);
      return;
    }
    modal.classList.add('hidden');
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
  sheet.className = 'profile-modal-overlay pwa-modal-overlay';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');

  sheet.innerHTML = `
    <div class="profile-modal-box pwa-ios-box">
      <h3 class="pwa-ios-title">${escapeHtml(i18n.t('pwa.ios_title'))}</h3>
      <p class="pwa-ios-desc">${escapeHtml(i18n.t('pwa.ios_desc'))}</p>
      <ol class="pwa-ios-steps">
        <li>${withMarkup('pwa.ios_step1', { share: `<strong>${escapeHtml(i18n.t('pwa.ios_share'))}</strong> <span class="pwa-ios-glyph" aria-hidden="true">⎋</span>` })}</li>
        <li>${withMarkup('pwa.ios_step2', { add: `<strong>${escapeHtml(i18n.t('pwa.ios_add'))}</strong> <span class="pwa-ios-glyph" aria-hidden="true">⊞</span>` })}</li>
      </ol>
      <button type="button" class="btn-cyber-3d pwa-ios-close-btn" id="ios-sheet-close">${escapeHtml(i18n.t('pwa.ios_ok'))}</button>
    </div>
  `;

  document.body.appendChild(sheet);

  let iosFocusTrap = null;

  const dismissIos = () => {
    if (iosFocusTrap) {
      iosFocusTrap.deactivate({ restoreFocus: false });
      iosFocusTrap = null;
    }
    sheet.classList.add('pwa-dismissing');
    if (previousActiveElement && typeof previousActiveElement.focus === 'function') {
      try { previousActiveElement.focus(); } catch (_) {}
    }
    setTimeout(() => {
      if (document.body.contains(sheet)) sheet.remove();
    }, 250);
  };

  iosFocusTrap = new FocusTrap(sheet, {
    initialFocus: () => document.getElementById('ios-sheet-close') || sheet,
    onEscape: () => dismissIos(),
    returnFocus: false,
    isolateBackground: true
  });
  iosFocusTrap.activate();

  // Backdrop click dismisses
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) dismissIos();
  });

  const closeBtn = document.getElementById('ios-sheet-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', dismissIos);
  }
}
