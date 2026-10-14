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

// ── Nav Item Definitions ──────────────────────────────────────────────

const NAV_ITEMS = [
  {
    id: 'home',
    label: 'Home',
    path: '/',
    icon: '<svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>'
  },
  {
    id: 'arcade',
    label: 'Arcade',
    path: '/category/arcade',
    matchPaths: ['/category/'],
    icon: '<svg viewBox="0 0 24 24"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>'
  },
  {
    id: 'shuffle',
    label: 'Shuffle',
    path: '#shuffle',
    icon: '<span class="mobile-shuffle-dice" style="font-size: 1.25rem; line-height: 1; display: inline-block;">🎲</span>'
  },
  {
    id: 'search',
    label: 'Search',
    path: '/search',
    icon: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>'
  },
  {
    id: 'profile',
    label: 'Profile',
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

    const tag = item.path.startsWith('#') ? 'button' : 'a';
    const hrefAttr = item.path.startsWith('#') ? '' : `href="${item.path}" data-link`;
    const dataAction = item.path.startsWith('#') ? `data-action="${item.path.slice(1)}"` : '';
    const dataMatch = item.matchPaths ? `data-match="${item.matchPaths.join(',')}"` : '';

    return `
      <${tag} class="mobile-nav-item ${isActive ? 'active' : ''}" ${hrefAttr} ${dataAction} ${dataMatch} aria-label="${item.label}">
        ${item.icon}
        <span>${item.label}</span>
      </${tag}>
    `;
  }).join('');

  return `
    <nav class="mobile-bottom-nav" id="mobile-bottom-nav" aria-label="Mobile Navigation">
      <div class="mobile-bottom-nav-inner">
        ${items}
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
      return;
    }
    const matchAttr = el.getAttribute('data-match');
    const matches = matchAttr ? matchAttr.split(',').filter(Boolean) : [];
    const isActive = matches.some(p => activePath.startsWith(p)) || activePath === href;
    if (isActive) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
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

  // Handle Mystery Shuffle action
  const shuffleBtn = nav.querySelector('[data-action="shuffle"]');
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', () => {
      const dice = shuffleBtn.querySelector('.mobile-shuffle-dice') || shuffleBtn;
      dice.classList.add('spinning');
      const randomIndex = Math.floor(Math.random() * GAMES_DATABASE.length);
      const chosen = GAMES_DATABASE[randomIndex];

      XPManager.unlockBadge('MYSTERY_GAMBLER', 'Mystery Gambler');
      showToast(`🎲 MYSTERY SHUFFLE: Rolling... Selected: ${chosen.title}! 🎲`);

      setTimeout(() => {
        dice.classList.remove('spinning');
        if (routerInstance && typeof routerInstance.navigateTo === 'function') {
          routerInstance.navigateTo('/game/' + chosen.id);
        } else {
          window.location.href = '/game/' + chosen.id;
        }
      }, 600);
    });
  }
}
