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
    id: 'home',
    labelKey: 'mobile_nav.home',
    path: '/',
    icon: '<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>'
  },
  {
    id: 'arcade',
    labelKey: 'mobile_nav.arcade',
    path: '/category/arcade',
    matchPaths: ['/category/'],
    icon: '<svg viewBox="0 0 24 24"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>'
  },
  {
    id: 'shuffle',
    labelKey: 'mobile_nav.shuffle',
    path: '#shuffle',
    icon: '<svg class="mobile-shuffle-dice" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM7.5 18c-.83 0-1.5-.67-1.5-1.5S6.67 15 7.5 15s1.5.67 1.5 1.5S8.33 18 7.5 18zm0-9C6.67 9 6 8.33 6 7.5S6.67 6 7.5 6 9 6.67 9 7.5 8.33 9 7.5 9zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm0-9c-.83 0-1.5-.67-1.5-1.5S15.67 6 16.5 6s1.5.67 1.5 1.5S17.33 9 16.5 9z"/></svg>'
  },
  {
    id: 'search',
    labelKey: 'mobile_nav.search',
    path: '/search',
    icon: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>'
  },
  {
    id: 'profile',
    labelKey: 'mobile_nav.profile',
    path: '#profile',
    icon: '<svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>'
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
        <button type="button" class="mobile-nav-item mobile-nav-install-btn" id="mobile-nav-install-btn" data-action="install" aria-label="${i18n.t('mobile_nav.install_aria')}" style="display: none;">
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
        installBtn.style.display = 'flex';
      } else {
        installBtn.style.display = 'none';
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
      installBtn.style.display = 'none';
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
