/**
 * Nexora Mobile Bottom Navigation Component
 * Thumb-friendly bottom nav bar for mobile devices, replacing the
 * sidebar / hamburger pattern on small viewports.
 * Features:
 * - Active-path highlighting
 * - Category path matching
 * - Mystery Shuffle roulette quick button with 720° spin animation
 * - Profile modal integration
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { showToast } from './Toast.js';
import { XPManager } from '../utils/xpManager.js';
import { i18n } from '../utils/i18n.js';

// ── Nav Item Definitions ──────────────────────────────────────────────

const NAV_ITEMS = [
  {
    id: 'arcade',
    labelKey: 'mobile_nav.arcade',
    path: '/',
    icon: '<svg viewBox="0 0 24 24"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>'
  },
  {
    id: 'gallery',
    labelKey: 'mobile_nav.gallery',
    path: '/explore',
    matchPaths: ['/explore', '/g/', '/u/', '/me'],
    icon: '<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/></svg>'
  },
  {
    id: 'two_player',
    labelKey: 'mobile_nav.two_player',
    path: '/category/2-player',
    matchPaths: ['/category/2-player', '/tag/2-player'],
    icon: '<svg viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>'
  },
  {
    id: 'daily',
    labelKey: 'mobile_nav.daily',
    path: '#daily',
    icon: '<svg viewBox="0 0 24 24"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>'
  },
  {
    id: 'ai_lab',
    labelKey: 'mobile_nav.ai_lab',
    path: '/create',
    matchPaths: ['/create', '/cartridge', '/c/'],
    icon: '<svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>'
  }
];

// ── Render ─────────────────────────────────────────────────────────────

/**
 * Renders the mobile bottom navigation bar HTML.
 * Automatically highlights the active item based on the current path.
 * @param {string} [activePath='/'] - Current route path for active state matching
 * @returns {string} HTML string for the mobile bottom navigation
 */
export function renderMobileNav(activePath = '/') {
  const items = NAV_ITEMS.map(item => {
    const isActive = item.matchPaths
      ? item.matchPaths.some(p => activePath.startsWith(p)) || activePath === item.path
      : activePath === item.path;

    const label = i18n.t(item.labelKey);
    const tag = item.path.startsWith('#') ? 'button' : 'a';
    const typeAttr = tag === 'button' ? 'type="button"' : '';
    const hrefAttr = item.path.startsWith('#') ? '' : `href="${item.path}" data-link`;
    const dataAction = item.path.startsWith('#') ? `data-action="${item.path.slice(1)}"` : '';
    const dataMatch = item.matchPaths ? `data-match="${item.matchPaths.join(',')}"` : '';
    const currentAttr = (!item.path.startsWith('#') && isActive) ? 'aria-current="page"' : '';

    return `
      <${tag} ${typeAttr} class="mobile-nav-item ${isActive ? 'active' : ''}" ${hrefAttr} ${dataAction} ${dataMatch} ${currentAttr} aria-label="${label}">
        ${item.icon}
        <span>${label}</span>
      </${tag}>
    `;
  }).join('');

  return `
    <nav class="mobile-bottom-nav" id="mobile-bottom-nav" aria-label="${i18n.t('mobile_nav.nav_aria')}">
      <div class="mobile-bottom-nav-inner">
        ${items}
        <button type="button" class="mobile-nav-item mobile-nav-install-btn hidden" id="mobile-nav-install-btn" data-action="install" aria-label="${i18n.t('mobile_nav.install_aria')}">
          <svg viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>
          <span>${i18n.t('mobile_nav.install')}</span>
        </button>
      </div>
    </nav>
  `;
}

/**
 * Updates active navigation link states in mobile nav without re-rendering the DOM
 * @param {string} [activePath='/']
 */
export function updateMobileNavActive(activePath = '/') {
  const nav = document.getElementById('mobile-bottom-nav');
  if (!nav) return;
  const items = nav.querySelectorAll('.mobile-nav-item');
  items.forEach(el => {
    const href = el.getAttribute('href');
    if (!href) {
      el.classList.remove('active');
      el.removeAttribute('aria-current');
      return;
    }
    const matchAttr = el.getAttribute('data-match');
    const matches = matchAttr ? matchAttr.split(',').filter(Boolean) : [];
    const isActive = matches.some(p => activePath.startsWith(p)) || activePath === href;
    if (isActive) {
      el.classList.add('active');
      el.setAttribute('aria-current', 'page');
    } else {
      el.classList.remove('active');
      el.removeAttribute('aria-current');
    }
  });
}

// ── Init ───────────────────────────────────────────────────────────────

/**
 * Attaches event handlers to the mobile bottom nav.
 * Binds the profile button to the global profile modal opener,
 * and binds the Mystery Shuffle roulette button.
 * @param {Object} routerInstance - SPA router instance
 */
export function initMobileNav(routerInstance) {
  const nav = document.getElementById('mobile-bottom-nav');
  if (!nav) return;

  // Handle Daily Quests action
  const dailyBtn = nav.querySelector('[data-action="daily"]');
  if (dailyBtn) {
    dailyBtn.addEventListener('click', () => {
      if (window.dailyQuestsModal?.open) window.dailyQuestsModal.open();
      else if (typeof window.openDailyQuests === 'function') window.openDailyQuests();
    });
  }

  // Handle profile button action
  const profileBtn = nav.querySelector('[data-action="profile"]');
  if (profileBtn) {
    profileBtn.addEventListener('click', () => {
      if (typeof window.openProfileModal === 'function') {
        window.openProfileModal();
      }
    });
  }

  // Handle Mystery Shuffle action (instant navigation, zero artificial delay or premature badge)
  const shuffleBtn = nav.querySelector('[data-action="shuffle"]');
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', () => {
      const randomIndex = Math.floor(Math.random() * GAMES_DATABASE.length);
      const chosen = GAMES_DATABASE[randomIndex];
      showToast(i18n.t('mobile_nav.shuffle_toast', { title: chosen.title }));

      if (routerInstance && typeof routerInstance.navigateTo === 'function') {
        const localized = typeof routerInstance.localizePath === 'function'
          ? routerInstance.localizePath('/game/' + chosen.id)
          : '/game/' + chosen.id;
        routerInstance.navigateTo(localized);
      } else {
        window.location.href = '/game/' + chosen.id;
      }
    });
  }

  // Handle persistent mobile PWA Install affordance (DEF-24-14)
  const installBtn = document.getElementById('mobile-nav-install-btn');
  if (installBtn) {
    const syncMobileInstallVisibility = () => {
      if (typeof window.nexoraCanInstallPwa === 'function' && window.nexoraCanInstallPwa()) {
        installBtn.classList.remove('hidden');
      } else {
        installBtn.classList.add('hidden');
      }
    };
    syncMobileInstallVisibility();

    if (window._nexoraMobilePwaHandler) {
      window.removeEventListener('nexora_pwa_installable', window._nexoraMobilePwaHandler);
    }
    if (window._nexoraMobileAppInstalledHandler) {
      window.removeEventListener('appinstalled', window._nexoraMobileAppInstalledHandler);
    }
    window._nexoraMobilePwaHandler = syncMobileInstallVisibility;
    window._nexoraMobileAppInstalledHandler = () => {
      installBtn.classList.add('hidden');
    };
    window.addEventListener('nexora_pwa_installable', window._nexoraMobilePwaHandler);
    window.addEventListener('appinstalled', window._nexoraMobileAppInstalledHandler);

    installBtn.addEventListener('click', () => {
      if (typeof window.nexoraPromptInstall === 'function') {
        window.nexoraPromptInstall();
      }
    });
  }
}
