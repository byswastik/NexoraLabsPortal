/**
 * Nexora Platform - Ergonomic PWA Installation Engine
 * Features:
 * - 7-Day Snooze Policy (Never permanently bans installation)
 * - Route Transition Re-checking (Presents prompt after exiting gameplay)
 * - Dedicated iOS Safari "Add to Home Screen" Instruction Sheet
 * - A small corner card that leaves the page usable, closed with Escape, its cross or "Not now"
 * - Safe Legacy Dismissal Flag Auto-Migration
 */

import { i18n } from '../utils/i18n.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { buildProgressBackup } from '../utils/progress.js';
import { downloadText } from '../utils/download.js';
import { showToast } from './Toast.js';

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
  // The browser inside Instagram, Facebook or TikTok has no Add to Home Screen, and does not call itself Safari
  const isSafari = /Version\/[\d.]+.*Safari\//.test(ua) && !/GSA\/|FBA[NV]|Instagram|Line\/|Snapchat|musical_ly|BytedanceWebview/i.test(ua);
  return isIos && isWebkit && isSafari && !isStandalone && !/CriOS|FxiOS|OPiOS/i.test(ua);
}

export function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  const matchMode = (mode) => typeof window.matchMedia === 'function' && window.matchMedia(`(display-mode: ${mode})`).matches;
  return matchMode('standalone') ||
         matchMode('minimal-ui') ||
         matchMode('fullscreen') ||
         (typeof navigator !== 'undefined' && navigator.standalone === true);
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
    askBrowser(); // the player asked for it: no second question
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

const SHARE_ICON = '<svg class="pwa-ios-glyph" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 9H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1h-2M12 15V3M8.5 6.5 12 3l3.5 3.5"/></svg>';
const ADD_ICON = '<svg class="pwa-ios-glyph" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';

/**
 * A small card in the corner. The page behind it stays usable and keeps the focus:
 * an offer to install must never stand between a player and a game.
 */
function openCard(id, title, body, snoozeOnEscape) {
  isPromptActive = true;
  const card = document.createElement('section');
  card.id = id;
  card.className = 'pwa-card';
  card.setAttribute('role', 'region');
  card.setAttribute('aria-labelledby', `${id}-title`);
  card.innerHTML = `
    <button type="button" class="pwa-card-close" id="${id}-close" aria-label="${escapeAttribute(i18n.t('pwa.close_aria'))}">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
    </button>
    <img class="pwa-card-icon" src="/assets/logos/icon-192.png" alt="" width="48" height="48">
    <div class="pwa-card-text">
      <h2 class="pwa-card-title" id="${id}-title">${title}</h2>
      ${body}
    </div>
  `;
  let open = true;
  const onKey = (e) => { if (e.key === 'Escape') dismiss(snoozeOnEscape); };
  const dismiss = (days = 0) => {
    if (!open) return;
    open = false;
    isPromptActive = false;
    document.removeEventListener('keydown', onKey);
    if (days) snoozePrompt(days);
    card.classList.add('pwa-dismissing');
    setTimeout(() => card.remove(), 250);
  };
  document.addEventListener('keydown', onKey);
  document.body.appendChild(card);
  document.getElementById(`${id}-close`)?.addEventListener('click', () => dismiss(snoozeOnEscape));
  return dismiss;
}

/** The browser's own install window, straight away. */
async function askBrowser() {
  const prompt = deferredPrompt;
  if (!prompt) return '';
  deferredPrompt = null;
  let outcome = '';
  try {
    prompt.prompt();
    ({ outcome } = await prompt.userChoice);
    if (outcome === 'accepted') {
      try { localStorage.setItem('nexora_pwa_installed', 'true'); } catch (_) {}
    }
  } catch (_) { /* the browser said no; it offers again when it wants to */ }
  window.dispatchEvent(new CustomEvent('nexora_pwa_installable'));
  return outcome;
}

export function showCustomPwaPrompt() {
  if (!deferredPrompt || document.getElementById('pwa-install-modal')) return;
  const dismiss = openCard('pwa-install-modal',
    withMarkup('pwa.title', { brand: '<span class="pwa-brand-accent">NexoraPlay</span>' }),
    `<p class="pwa-card-desc">${escapeHtml(i18n.t('pwa.desc'))}</p>
      <div class="pwa-card-actions">
        <button type="button" id="pwa-install-btn" class="btn-cyber pwa-install-btn">${escapeHtml(i18n.t('pwa.install'))}</button>
        <button type="button" id="pwa-decline-btn" class="pwa-decline-btn">${escapeHtml(i18n.t('pwa.later'))}</button>
      </div>`, 3);
  document.getElementById('pwa-decline-btn')?.addEventListener('click', () => dismiss(7));
  document.getElementById('pwa-install-btn')?.addEventListener('click', async () => {
    const outcome = await askBrowser();
    dismiss(outcome === 'accepted' ? 365 : 7);
  });
}

export function showIosSafariSheet() {
  if (document.getElementById('ios-pwa-sheet')) return;
  try {
    localStorage.setItem('nexora_ios_sheet_shown', 'true');
  } catch (_) {}
  // On an iPhone the app on the home screen has a memory of its own and knows nothing of Safari's
  let played = false;
  try { played = Number(localStorage.getItem('nexora_player_xp')) > 0; } catch (_) {}
  const dismiss = openCard('ios-pwa-sheet', escapeHtml(i18n.t('pwa.ios_title')),
    `<ol class="pwa-ios-steps">
        <li>${withMarkup('pwa.ios_step1', { share: `<strong>${escapeHtml(i18n.t('pwa.ios_share'))}</strong> ${SHARE_ICON}` })}</li>
        <li>${withMarkup('pwa.ios_step2', { add: `<strong>${escapeHtml(i18n.t('pwa.ios_add'))}</strong> ${ADD_ICON}` })}</li>
      </ol>
      ${played ? `<p class="pwa-ios-keep">${escapeHtml(i18n.t('pwa.ios_keep'))}</p>` : ''}
      <div class="pwa-card-actions">
        <button type="button" class="btn-cyber pwa-ios-close-btn" id="ios-sheet-close">${escapeHtml(i18n.t('pwa.ios_ok'))}</button>
        ${played ? `<button type="button" class="pwa-decline-btn" id="ios-sheet-save">${escapeHtml(i18n.t('profile.backup_save'))}</button>` : ''}
      </div>`, 0);
  document.getElementById('ios-sheet-close')?.addEventListener('click', () => dismiss());
  document.getElementById('ios-sheet-save')?.addEventListener('click', async () => {
    downloadText(`nexoraplay-progress-${new Date().toISOString().slice(0, 10)}.json`, await buildProgressBackup());
    showToast(i18n.t('profile.backup_saved'));
  });
}
