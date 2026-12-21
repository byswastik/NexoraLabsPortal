/**
 * Nexora Sidebar Component
 * Renders logo branding, main site routing, and category indexes.
 * Upgraded with Neural Profile Card, dynamic SVG avatar arrays, and click event triggers.
 */

// Central dynamic inline SVG avatar assets
import { XPManager } from '../utils/xpManager.js';
import { QuestManager, questText } from '../utils/questManager.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';
import { rankLabel } from '../utils/rankLabel.js';
import { StarRoad } from '../utils/starRoad.js';

export const AVATAR_SVGS = [
  // Gamepad, star, lightning bolt and a little ghost: plain shapes that read at 20px.
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M7 2v11h3v9l7-12h-4l4-8z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="M12 2a8 8 0 0 0-8 8v12l2.67-2 2.66 2L12 20l2.67 2 2.66-2L20 22V10a8 8 0 0 0-8-8zM9 12a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm6 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>`
];

/** One line for the menu: how many stars are on the player's Star Road and its milestone. */
function starRoadLine() {
  let total = 0;
  try { total = StarRoad.total(); } catch (_) { total = 0; }
  if (total <= 0) return i18n.t('star_road.menu_first');
  const { current } = StarRoad.milestone(total);
  const line = i18n.t('star_road.menu_total', { count: total });
  return current ? `${line} · ${i18n.t(`star_road.titles.${current.id}`)}` : line;
}

export function renderSidebar(activePath = '/') {
  let savedPlaytime = '0';
  try {
    if (typeof localStorage !== 'undefined') {
      savedPlaytime = localStorage.getItem('nexora_total_playtime') || '0';
    }
  } catch (_) {}
  const categories = [
    { id: 'arcade', name: i18n.t('navigation.arcade'), icon: 'M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z' },
    { id: 'action', name: i18n.t('navigation.action'), icon: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z' },
    { id: 'puzzle', name: i18n.t('navigation.puzzle'), icon: 'M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5C13 2.12 11.88 1 10.5 1S8 2.12 8 3.5V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7 1.49 0 2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5c1.38 0 2.5-1.12 2.5-2.5S21.88 11 20.5 11z' },
    { id: 'racing', name: i18n.t('navigation.racing'), icon: 'M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6z' },
    { id: '2-player', name: i18n.t('navigation.two_player'), icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z' }
  ];

  const categoryMarkup = categories.map(cat => {
    const isCatActive = activePath === `/category/${cat.id}`;
    return `
      <li>
        <a href="/category/${cat.id}" data-link class="nav-link ${isCatActive ? 'active' : ''}"${isCatActive ? ' aria-current="page"' : ''}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${cat.icon}"/></svg>
          ${cat.name}
        </a>
      </li>
    `;
  }).join('');

  // 1. Fetch gamified profile stats from localStorage
  const profile = getUserProfile();

  // Determine active avatar representation
  const avatarIdx = profile.avatarIdx || 0;
  const avatarSvg = AVATAR_SVGS[avatarIdx] || AVATAR_SVGS[0];

  // 2. Compile active high scores list & live quest counts
  const highScores = profile.highScores || {};
  const scoreEntries = Object.entries(highScores);
  let questsTotal = 4;
  let questsDone = 0;
  try {
    const activeQuests = QuestManager.getQuests();
    if (Array.isArray(activeQuests) && activeQuests.length > 0) {
      questsTotal = activeQuests.length;
      questsDone = activeQuests.filter(q => q.claimed || q.progress >= q.target).length;
    }
  } catch (_) {}
  let scoresListMarkup = '';

  if (scoreEntries.length > 0) {
    const sortedScores = scoreEntries
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    scoresListMarkup = sortedScores.map(([gameId, score]) => {
      const gameMeta = GAMES_DATABASE.find(g => g.id === gameId);
      const cleanTitle = gameMeta ? gameMeta.title.toUpperCase() : gameId.replace(/-/g, ' ').toUpperCase();
      return `
        <div class="scoreboard-item">
          <span class="scoreboard-item-name">${escapeHtml(cleanTitle)}</span>
          <span class="telemetry-value">${Number(score).toLocaleString()}</span>
        </div>
      `;
    }).join('');
  } else {
    scoresListMarkup = `
      <div class="scoreboard-item">
        <span>${escapeHtml(i18n.t('common.no_games_played'))}</span>
      </div>
    `;
  }

  return `
    <aside class="sidebar" id="sidebar-node" aria-label="Player Vault &amp; Navigation">
      <div class="sidebar-brand-row">
        <a href="/" data-link class="brand-logo-link">
          <img src="/assets/logo-sm.webp" alt="NexoraPlay" width="28" height="28" decoding="async" class="brand-logo-img">
          <span class="brand-wordmark" dir="ltr">Nexora<span class="brand-wordmark-accent">Play</span></span>
        </a>
        <button type="button" id="sidebar-drawer-close" class="sidebar-drawer-close" aria-label="${escapeHtml(i18n.t('common.close_menu'))}" title="${escapeHtml(i18n.t('common.close_menu'))}">&times;</button>
      </div>

      <nav aria-label="${escapeHtml(i18n.t('common.main_nav'))}">
        <ul class="nav-menu">
          <li>
            <a href="/" data-link class="nav-link ${activePath === '/' ? 'active' : ''}"${activePath === '/' ? ' aria-current="page"' : ''}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
              <span>${escapeHtml(i18n.t('navigation.dashboard'))}</span>
            </a>
          </li>
          <li>
            <a href="/explore" data-link class="nav-link ${activePath === '/explore' ? 'active' : ''}"${activePath === '/explore' ? ' aria-current="page"' : ''}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/></svg>
              <span>${escapeHtml(i18n.t('navigation.made_with_ai'))}</span>
            </a>
          </li>
          <li>
            <a href="/me" data-link class="nav-link ${activePath === '/me' ? 'active' : ''}"${activePath === '/me' ? ' aria-current="page"' : ''}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
              <span>${escapeHtml(i18n.t('navigation.my_games'))}</span>
            </a>
          </li>
          <li>
            <a href="/favorites" data-link class="nav-link ${activePath === '/favorites' ? 'active' : ''}"${activePath === '/favorites' ? ' aria-current="page"' : ''}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
              <span>${escapeHtml(i18n.t('navigation.collection'))}</span>
            </a>
          </li>
          <li>
            <a href="/jam" data-link class="nav-link ${String(activePath).startsWith('/jam') ? 'active' : ''}"${String(activePath).startsWith('/jam') ? ' aria-current="page"' : ''}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"/></svg>
              <span>${escapeHtml(i18n.t('jams.this_week_link'))}</span>
            </a>
          </li>
        </ul>
      </nav>

      <div class="sidebar-category-label">
        ${escapeHtml(i18n.t('sidebar.categories_label'))}
      </div>

      <nav aria-label="${escapeAttribute(i18n.t('sidebar.categories_label'))}">
        <ul class="nav-menu">
          ${categoryMarkup}
        </ul>
      </nav>

      <div class="profile-card" title="${escapeAttribute(i18n.t('sidebar.profile_card_title'))}">
        <div class="profile-card-header">
          <button type="button" id="profile-avatar-btn" class="profile-avatar-wrapper" aria-label="${escapeAttribute(i18n.t('sidebar.switch_avatar_aria'))}" title="${escapeAttribute(i18n.t('sidebar.switch_avatar_aria'))}">
            ${avatarSvg}
          </button>
          <div class="profile-info-column">
            <div class="profile-name-row">
              <input
                type="text"
                class="profile-username-input"
                value="${escapeAttribute(profile.username)}"
                id="profile-name-input"
                aria-label="${escapeAttribute(i18n.t('sidebar.username_aria'))}"
                maxlength="15"
                title="${escapeAttribute(i18n.t('sidebar.username_aria'))}"
              />
            </div>
            <div class="profile-xp-stats">
              <div class="profile-rank-row">
                <span class="profile-rank-label">${escapeHtml(rankLabel(profile.title))}</span>
                <button type="button" id="profile-open-modal-btn" class="profile-level-badge" aria-label="${escapeAttribute(i18n.t('sidebar.profile_card_title'))} (${escapeAttribute(i18n.t('sidebar.lvl_prefix'))} ${profile.level})" aria-haspopup="dialog" title="${escapeAttribute(i18n.t('sidebar.profile_card_title'))}">${escapeHtml(i18n.t('sidebar.lvl_prefix'))} ${profile.level}</button>
              </div>
              <span class="profile-xp-text">${profile.xp} / ${profile.nextLevelXp} XP</span>
            </div>
          </div>
        </div>
        <div class="profile-xp-bar-container">
          <div class="profile-xp-bar-fill" data-pct="${Number(profile.xpPercentage) || 0}"></div>
        </div>
        <a href="/" data-link class="profile-stars-link" id="profile-stars-link">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
          <span id="profile-stars-text">${escapeHtml(starRoadLine())}</span>
        </a>

        <div class="scoreboard-container">
          <button type="button" class="scoreboard-section-title" id="scoreboard-toggle" aria-expanded="false" aria-controls="scoreboard-scores-list">
            <span>${escapeHtml(i18n.t('sidebar.high_scores'))} <span class="sidebar-count-pill">(${scoreEntries.length})</span></span>
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true" id="scoreboard-chevron">
              <path d="M7 10l5 5 5-5H7z"/>
            </svg>
          </button>
          <div class="scoreboard-list hidden" id="scoreboard-scores-list">
            ${scoresListMarkup}
          </div>
        </div>

        <div class="scoreboard-container">
          <button type="button" class="scoreboard-section-title" id="quests-toggle" aria-expanded="false" aria-controls="quests-list">
            <span>${escapeHtml(i18n.t('sidebar.daily_quests'))} <span class="sidebar-count-pill">(${questsDone}/${questsTotal})</span></span>
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true" id="quests-chevron">
              <path d="M7 10l5 5 5-5H7z"/>
            </svg>
          </button>
          <div class="scoreboard-list hidden" id="quests-list"></div>
        </div>

        <div class="profile-reboot-wrapper">
          <button type="button" id="profile-reboot-btn" class="profile-reboot-btn" title="${escapeAttribute(i18n.t('sidebar.reset_title'))}" aria-haspopup="dialog">
            <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" aria-hidden="true"><path d="M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8c-.45-.83-.7-1.79-.7-2.8 0-3.31 2.69-6 6-6zm6.76 1.74L17.3 9.2c.44.84.7 1.79.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26z"/></svg>
            ${escapeHtml(i18n.t('sidebar.reset_data'))}
          </button>
        </div>
      </div>

      <div class="scoreboard-container hidden" id="recent-records-section">
        <div class="scoreboard-section-title">
          <span>${escapeHtml(i18n.t('sidebar.recent_records'))}</span>
        </div>
        <div class="social-feed-list" id="social-feed-list"></div>
      </div>

      <button type="button" id="sidebar-install-btn" class="header-action-btn pwa-install-pill hidden" title="${escapeAttribute(i18n.t('sidebar.install_app'))}" aria-label="${escapeAttribute(i18n.t('sidebar.install_app'))}">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>
        <span>${escapeHtml(i18n.t('sidebar.install_app'))}</span>
      </button>

      <div class="sidebar-footer">
        <div class="sidebar-legal-links">
          <a href="/privacy" data-link>${escapeHtml(i18n.t('sidebar.privacy'))}</a> &bull;
          <a href="/terms" data-link>${escapeHtml(i18n.t('sidebar.terms'))}</a> &bull;
          <a href="/about" data-link>${escapeHtml(i18n.t('sidebar.about'))}</a> &bull;
          <a href="/dmca" data-link>${escapeHtml(i18n.t('sidebar.dmca'))}</a>
        </div>
        &copy; 2026 NexoraPlay
      </div>
    </aside>
  `;
}

/**
 * Updates active navigation link states in the sidebar without re-rendering the DOM
 */
export function updateSidebarActive(path) {
  const links = document.querySelectorAll('#portal-sidebar-mount a[data-link]');
  links.forEach(link => {
    const href = link.getAttribute('href');
    if (href === path || (href !== '/' && path.startsWith(href))) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    } else {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    }
  });
}

/**
 * Attaches event handlers to the sidebar components (username, scoreboard togglers, profile modal)
 */
export function initSidebar() {
  const nameInput = document.getElementById('profile-name-input');
  const sbToggle = document.getElementById('scoreboard-toggle');
  const sbList = document.getElementById('scoreboard-scores-list');
  const sbChevron = document.getElementById('scoreboard-chevron');
  const rebootBtn = document.getElementById('profile-reboot-btn');
  const profileCard = document.querySelector('.profile-card');

  const xpFill = document.querySelector('.profile-xp-bar-fill');
  if (xpFill) {
    const pct = Math.max(0, Math.min(100, Number(xpFill.dataset.pct) || 0));
    xpFill.style.setProperty('--xp-pct', `${pct}%`);
  }

  const starsText = document.getElementById('profile-stars-text');
  if (starsText) {
    if (window._nexoraSidebarStarsHandler) window.removeEventListener(StarRoad.CHANGE_EVENT, window._nexoraSidebarStarsHandler);
    window._nexoraSidebarStarsHandler = () => {
      const el = document.getElementById('profile-stars-text');
      if (el) el.textContent = starRoadLine();
    };
    window.addEventListener(StarRoad.CHANGE_EVENT, window._nexoraSidebarStarsHandler);
  }


  if (nameInput) {
    nameInput.addEventListener('change', () => {
      // Enforce Unicode NFC normalization, control character stripping, and international letter/digit rules (max 15 chars)
      const cleaned = nameInput.value.normalize('NFC').trim()
        .replace(/[\u200B-\u200D\uFEFF\u202A-\u202E\x00-\x1F\x7F-\x9F]/g, '')
        .replace(/[^\p{L}\p{N}_\-\s]/gu, '')
        .slice(0, 15);
      const newName = cleaned || 'ArcadeHero';
      nameInput.value = newName;
      
      let profile = {};
      try {
        profile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
        if (!profile || typeof profile !== 'object') profile = {};
      } catch (_) {
        profile = {};
      }
      profile.username = newName;
      try {
        localStorage.setItem('nexora_user_profile', JSON.stringify(profile));
      } catch (_) {}

      import('./Toast.js').then(module => {
        module.showToast(i18n.t('sidebar.name_updated', { name: newName }));
      });
    });

    nameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        nameInput.blur();
      }
    });
  }

  if (sbToggle && sbList && sbChevron) {
    let isExpanded = false;
    try { isExpanded = sessionStorage.getItem('nexora_scoreboard_expanded') === 'true'; } catch (_) {}
    sbToggle.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
    sbList.classList.toggle('hidden', !isExpanded);

    sbToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const nextExpanded = sbList.classList.contains('hidden');
      sbList.classList.toggle('hidden', !nextExpanded);
      sbToggle.setAttribute('aria-expanded', nextExpanded ? 'true' : 'false');
      try { sessionStorage.setItem('nexora_scoreboard_expanded', nextExpanded); } catch (_) {}
    });
  }

  // Quests Toggle
  const questsToggle = document.getElementById('quests-toggle');
  const questsList = document.getElementById('quests-list');
  const questsChevron = document.getElementById('quests-chevron');

  if (questsToggle && questsList && questsChevron) {
    let isExpanded = false;
    try { isExpanded = sessionStorage.getItem('nexora_quests_expanded') === 'true'; } catch (_) {}
    questsToggle.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
    questsList.classList.toggle('hidden', !isExpanded);

    questsToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const nextExpanded = questsList.classList.contains('hidden');
      questsList.classList.toggle('hidden', !nextExpanded);
      questsToggle.setAttribute('aria-expanded', nextExpanded ? 'true' : 'false');
      try { sessionStorage.setItem('nexora_quests_expanded', nextExpanded); } catch (_) {}
    });

    renderQuests(questsList);
  }

  // Profile Reset Action Handler with Dedicated Focus-Trapped Confirmation Modal
  if (rebootBtn) {
    rebootBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const openerEl = document.activeElement || rebootBtn;

      const existingModal = document.getElementById('nexora-reset-confirm-modal');
      if (existingModal) existingModal.remove();

      const modal = document.createElement('div');
      modal.id = 'nexora-reset-confirm-modal';
      modal.className = 'nexora-modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'reset-modal-title');

      modal.innerHTML = `
        <div class="modal-box">
          <h3 id="reset-modal-title" class="profile-modal-title">${escapeHtml(i18n.t('reset_modal.title'))}</h3>
          <p class="player-sheet-body">${escapeHtml(i18n.t('reset_modal.desc'))}</p>
          <div class="consent-banner-actions">
            <button type="button" id="reset-cancel-btn" class="consent-btn-reject">${escapeHtml(i18n.t('reset_modal.cancel_btn'))}</button>
            <button type="button" id="reset-confirm-btn" class="consent-btn-accept">${escapeHtml(i18n.t('reset_modal.confirm_btn'))}</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      const cancelBtn = modal.querySelector('#reset-cancel-btn');
      const confirmBtn = modal.querySelector('#reset-confirm-btn');

      let modalTrap = null;
      const closeModal = ({ restoreFocus = true } = {}) => {
        if (modalTrap) {
          modalTrap.deactivate({ restoreFocus });
          modalTrap = null;
        }
        if (modal.parentNode) modal.remove();
      };

      modalTrap = new FocusTrap(modal, {
        initialFocus: () => cancelBtn,
        returnFocus: true,
        returnFocusElement: openerEl,
        onEscape: () => closeModal({ restoreFocus: true })
      });
      modalTrap.activate();

      cancelBtn.addEventListener('click', () => closeModal({ restoreFocus: true }));
      modal.addEventListener('click', (ev) => {
        if (ev.target === modal) closeModal({ restoreFocus: true });
      });

      confirmBtn.addEventListener('click', () => {
        try {
          for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i);
            if (key && key.startsWith('nexora_')) {
              localStorage.removeItem(key);
            }
          }
        } catch (_) {}
        closeModal({ restoreFocus: false });
        import('./Toast.js').then(module => {
          module.showToast('🔄 Game data reset successfully. Reloading...');
          setTimeout(() => {
            window.location.reload();
          }, 700);
        });
      });
    });
  }

  // Avatar switcher: Click to switch between unlocked avatar tiers (P1-10)
  const avatarWrapper = document.querySelector('.profile-avatar-wrapper');
  if (avatarWrapper) {
    avatarWrapper.title = i18n.t('sidebar.switch_avatar_aria');
    avatarWrapper.addEventListener('click', (e) => {
      e.stopPropagation();
      const currentRank = XPManager.getCurrentRank();
      const maxUnlocked = currentRank.level >= 20 ? 3 : (currentRank.level >= 10 ? 2 : (currentRank.level >= 5 ? 1 : 0));
      let profile = {};
      try {
        profile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
        if (!profile || typeof profile !== 'object') profile = {};
      } catch (_) {
        profile = {};
      }
      let nextIdx = ((profile.avatarIdx || 0) + 1) % (maxUnlocked + 1);
      profile.avatarIdx = nextIdx;
      try {
        localStorage.setItem('nexora_user_profile', JSON.stringify(profile));
      } catch (_) {}
      avatarWrapper.innerHTML = AVATAR_SVGS[nextIdx] || AVATAR_SVGS[0];
      const avatarNames = ['Retro Pixel', 'Grid Runner', 'Arcade Knight', 'Score Master'];
      import('./Toast.js').then(module => {
        module.showToast(i18n.t('sidebar.avatar_updated', { name: avatarNames[nextIdx] || 'Arcade Hero' }));
      });
    });
  }

  // Dedicated button and non-interactive card surface click to open Profile Modal
  const profileModalBtn = document.getElementById('profile-open-modal-btn');
  if (profileModalBtn) {
    profileModalBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof window.openProfileModal === 'function') {
        window.openProfileModal();
      }
    });
  }
  if (profileCard) {
    profileCard.addEventListener('click', (e) => {
      if (e.target.tagName.toLowerCase() === 'input' || e.target.closest('button') || e.target.closest('#scoreboard-toggle') || e.target.closest('#quests-toggle')) return;
      if (typeof window.openProfileModal === 'function') {
        window.openProfileModal();
      }
    });
  }

  // Populate Real Personal Bests & Streak Feed (only visible when player records exist)
  const feedSection = document.getElementById('recent-records-section');
  const feedList = document.getElementById('social-feed-list');
  if (feedList) {
    const records = [];
    const profile = getUserProfile();

    // Check user high scores
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('nexora_highscore_')) {
          const gameId = key.replace('nexora_highscore_', '');
          const score = parseInt(localStorage.getItem(key) || '0', 10);
          if (score > 0) {
            const gameMeta = GAMES_DATABASE.find(g => g.id === gameId);
            const name = gameMeta ? gameMeta.title.toUpperCase() : gameId.replace(/-/g, ' ').toUpperCase();
            records.push({
              type: 'score',
              title: name,
              detail: `${score.toLocaleString()} PTS`
            });
          }
        }
      }
    } catch (_) {}

    // Check badges / achievements
    if (profile && Array.isArray(profile.badges) && profile.badges.length > 0) {
      profile.badges.slice(-3).forEach(b => {
        records.push({
          type: 'badge',
          title: (typeof b === 'object' ? (b.title || b.name) : b) || 'Achievement',
          detail: 'Badge'
        });
      });
    }

    // Check daily streak
    if (profile && profile.streak > 0) {
      records.unshift({
        type: 'streak',
        title: `${profile.streak} Day Streak`,
        detail: `+${25 * Math.min(profile.streak, 7)} Daily XP`
      });
    }

    if (records.length === 0) {
      if (feedSection) feedSection.classList.add('hidden');
      feedList.innerHTML = '';
    } else {
      if (feedSection) feedSection.classList.remove('hidden');
      feedList.innerHTML = '';
      records.slice(0, 5).forEach(rec => {
        const item = document.createElement('div');
        item.className = 'scoreboard-item';
        const icon = rec.type === 'streak' ? '🔥' : rec.type === 'badge' ? '🏆' : '⭐';
        item.innerHTML = `
          <span>${icon} <strong>${escapeHtml(rec.title)}</strong></span>
          <span class="telemetry-value">${escapeHtml(rec.detail)}</span>
        `;
        feedList.appendChild(item);
      });
    }
  }

  // Listen for real-time XP updates (leak-safe handler cleanup)
  if (window._nexoraXpUpdatedHandler) {
    window.removeEventListener('nexora_xp_updated', window._nexoraXpUpdatedHandler);
  }
  window._nexoraXpUpdatedHandler = () => {
    const profile = getUserProfile();
    const rankEl = document.querySelector('.profile-rank-label');
    const xpText = document.querySelector('.profile-xp-text');
    const xpBadge = document.querySelector('.profile-level-badge');
    const xpBar = document.querySelector('.profile-xp-bar-fill');

    if (rankEl) rankEl.textContent = rankLabel(profile.title);
    if (xpText) xpText.textContent = `${profile.xp} / ${profile.nextLevelXp} XP`;
    if (xpBadge) xpBadge.textContent = `${i18n.t('sidebar.lvl_prefix')} ${profile.level}`;
    if (xpBar) xpBar.style.setProperty('--xp-pct', `${profile.xpPercentage}%`);
  };
  window.addEventListener('nexora_xp_updated', window._nexoraXpUpdatedHandler);

  if (window._nexoraQuestsUpdatedHandler) {
    window.removeEventListener('nexora_quests_updated', window._nexoraQuestsUpdatedHandler);
  }
  window._nexoraQuestsUpdatedHandler = () => {
    const qList = document.getElementById('quests-list');
    if (qList && !qList.classList.contains('hidden')) {
      renderQuests(qList);
    }
  };
  window.addEventListener('nexora_quests_updated', window._nexoraQuestsUpdatedHandler);

  // Persistent Drawer PWA Install Pill Synchronization
  const sidebarInstallBtn = document.getElementById('sidebar-install-btn');
  if (sidebarInstallBtn) {
    const updateSidebarInstallVisibility = () => {
      const canInstall = typeof window.nexoraCanInstallPwa === 'function' && window.nexoraCanInstallPwa();
      sidebarInstallBtn.classList.toggle('hidden', !canInstall);
    };
    updateSidebarInstallVisibility();

    if (window._nexoraSidebarPwaHandler) window.removeEventListener('nexora_pwa_installable', window._nexoraSidebarPwaHandler);
    if (window._nexoraSidebarAppInstalledHandler) window.removeEventListener('appinstalled', window._nexoraSidebarAppInstalledHandler);
    window._nexoraSidebarPwaHandler = updateSidebarInstallVisibility;
    window._nexoraSidebarAppInstalledHandler = () => sidebarInstallBtn.classList.add('hidden');
    window.addEventListener('nexora_pwa_installable', window._nexoraSidebarPwaHandler);
    window.addEventListener('appinstalled', window._nexoraSidebarAppInstalledHandler);

    sidebarInstallBtn.addEventListener('click', () => {
      if (typeof window.nexoraPromptInstall === 'function') window.nexoraPromptInstall();
    });
  }
}

/**
 * Retrieves/creates the User profile object stored in localStorage
 */
function getUserProfile() {
  let profile = null;
  try {
    if (typeof localStorage !== 'undefined') {
      profile = localStorage.getItem('nexora_user_profile');
    }
  } catch (_) {}
  const friendlyNames = ['ArcadeHero', 'PixelRider', 'NeonAce', 'NovaPlayer', 'StarGamer', 'PixelKnight', 'RetroChamp'];
  const generateName = () => `${friendlyNames[Math.floor(Math.random() * friendlyNames.length)]}_${Math.floor(100 + Math.random() * 900)}`;

  if (!profile) {
    const defaultProfile = {
      username: generateName(),
      xp: 0,
      level: 1,
      avatarIdx: 0,
      highScores: {}
    };
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem('nexora_user_profile', JSON.stringify(defaultProfile)); } catch (_) {}
    }
    profile = defaultProfile;
  } else {
    try {
      profile = JSON.parse(profile);
      if (!profile.username || profile.username.startsWith('USER_NODE_')) {
        profile.username = generateName();
        if (typeof localStorage !== 'undefined') {
          try { localStorage.setItem('nexora_user_profile', JSON.stringify(profile)); } catch (_) {}
        }
      }
    } catch (e) {
      profile = {
        username: generateName(),
        xp: 0,
        level: 1,
        avatarIdx: 0,
        highScores: {}
      };
    }
  }

  // Calculate dynamic levels via XPManager
  const currentRank = XPManager.getCurrentRank();
  const nextRank = XPManager.getNextRank();
  const xpPercentage = XPManager.getProgressToNextLevel();
  const xp = XPManager.getXP();

  return {
    ...profile,
    level: currentRank.level,
    title: currentRank.title,
    xp: xp,
    nextLevelXp: nextRank.xpNeeded,
    xpPercentage
  };
}

/**
 * Render daily quests from centralized QuestManager (P1-09)
 */
function renderQuests(container) {
  if (!container) return;
  const quests = QuestManager.getQuests();
  container.innerHTML = quests.map(q => {
    const isDone = q.progress >= q.target;
    const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
    const title = questText(q);
    const state = q.claimed
      ? i18n.t('quests_modal.claimed')
      : (isDone ? i18n.t('quests_modal.ready') : i18n.t('quests_modal.reward', { reward: q.reward }));
    return `
      <div class="quest-card">
        <div class="quest-info">
          <h4>${escapeHtml(title)}</h4>
          <div class="quest-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(i18n.t('quests_modal.progress_aria', { title }))}">
            <div class="progress-bar" data-pct="${pct}"></div>
          </div>
        </div>
        <span class="telemetry-value">${escapeHtml(state)}</span>
      </div>
    `;
  }).join('');
  container.querySelectorAll('.progress-bar[data-pct]').forEach(bar => {
    bar.style.setProperty('--quest-pct', `${bar.dataset.pct}%`);
  });
}
