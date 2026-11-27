/**
 * Nexora Sidebar Component
 * Renders logo branding, main site routing, and category indexes.
 * Upgraded with Neural Profile Card, dynamic SVG avatar arrays, and click event triggers.
 */

// Central dynamic inline SVG avatar assets
import { XPManager } from '../utils/xpManager.js';
import { QuestManager } from '../utils/questManager.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';

export const AVATAR_SVGS = [
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15.62V15h2v2.62c-1.57.19-2 1.38-2 1.38s-.43-1.19-2-1.38H7v-2h2v1.62c.76-.09 1-.62 1-.62zm5-4.62h-2v-2h2v2zm-6-2h2v2H9v-2zm3-5c2.76 0 5 2.24 5 5v2H7v-2c0-2.76 2.24-5 5-5z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2zm-4-4h-2V5h2v4z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 19.4c-.39.39-.39 1.02 0 1.41.39.39 1.02.39 1.41 0l1.9-1.9C9.17 19.57 10.53 20 12 20c4.97 0 9-4.03 9-9s-4.03-9-9-9zm0 15c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm2-4H9v-2h6v2zm-2-4h-2V7h2v2z"/></svg>`
];

export function renderSidebar(activePath = '/') {
  let savedPlaytime = '0';
  try {
    if (typeof localStorage !== 'undefined') {
      savedPlaytime = localStorage.getItem('nexora_total_playtime') || '0';
    }
  } catch (_) {}
  const categories = [
    { id: 'arcade', name: i18n.t('navigation.arcade'), icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z' },
    { id: 'action', name: i18n.t('navigation.action'), icon: 'M12 2L2 22h20L12 2zm0 3.99L19.53 19H4.47L12 5.99z' },
    { id: 'puzzle', name: i18n.t('navigation.puzzle'), icon: 'M3 3v18h18V3H3zm16 16H5V5h14v14z' },
    { id: 'racing', name: i18n.t('navigation.racing'), icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z' }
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
          <span class="scoreboard-item-name">${cleanTitle}</span>
          <span class="telemetry-value">${Number(score).toLocaleString()}</span>
        </div>
      `;
    }).join('');
  } else {
    scoresListMarkup = `
      <div style="text-align: center; color: var(--text-dim); padding: 6px 0; font-size: 0.65rem; font-style: italic;">
        ${escapeHtml(i18n.t('common.no_games_played'))}
      </div>
    `;
  }

  return `
    <aside class="sidebar" id="sidebar-node">
      <!-- Brand Header & Tablet Drawer Close -->
      <div class="sidebar-brand-row" style="margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
        <a href="/" data-link class="brand-logo" style="display: flex; align-items: center; gap: 10px;">
          <img src="/assets/logo-sm.webp" alt="NexoraPlay" width="28" height="28" decoding="async" style="height: 28px; width: 28px; border-radius: 6px;">
          <span class="brand-wordmark" dir="ltr" style="display: inline-flex; align-items: center;">NEXORA<span>PLAY</span></span>
        </a>
        <button type="button" id="sidebar-drawer-close" class="sidebar-drawer-close" aria-label="Close navigation menu" title="Close menu">&times;</button>
      </div>

      <!-- Primary Navigation Links -->
      <nav aria-label="Main Navigation">
        <ul class="nav-menu" style="margin-top: 0;">
          <li>
            <a href="/" data-link class="nav-link ${activePath === '/' ? 'active' : ''}"${activePath === '/' ? ' aria-current="page"' : ''}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
              <span>${escapeHtml(i18n.t('navigation.dashboard'))}</span>
            </a>
          </li>
          <li>
            <a href="/favorites" data-link class="nav-link ${activePath === '/favorites' ? 'active' : ''}"${activePath === '/favorites' ? ' aria-current="page"' : ''}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
              <span>${escapeHtml(i18n.t('navigation.collection'))}</span>
            </a>
          </li>
        </ul>
      </nav>

      <!-- Category Filter Header -->
      <div class="sidebar-category-label">
        ${escapeHtml(i18n.t('sidebar.categories_label'))}
      </div>
      
      <nav aria-label="${escapeAttribute(i18n.t('sidebar.categories_label'))}">
        <ul class="nav-menu" style="margin-top: 8px;">
          ${categoryMarkup}
        </ul>
      </nav>

      <!-- Player Profile Card -->
      <div class="profile-card" title="${escapeAttribute(i18n.t('sidebar.profile_card_title'))}">
        <div class="profile-card-header">
          <button type="button" id="profile-avatar-btn" class="profile-avatar-wrapper" aria-label="${escapeAttribute(i18n.t('sidebar.switch_avatar_aria'))}" title="${escapeAttribute(i18n.t('sidebar.switch_avatar_aria'))}">
            ${avatarSvg}
          </button>
          <div class="profile-info-column">
            <div class="profile-name-row" style="display: flex; align-items: center; min-width: 0;">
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
                <span class="profile-rank-label">${escapeHtml(profile.title)}</span>
                <button type="button" id="profile-open-modal-btn" class="profile-level-badge" aria-label="${escapeAttribute(i18n.t('sidebar.profile_card_title'))} (${escapeAttribute(i18n.t('sidebar.lvl_prefix'))} ${profile.level})" aria-haspopup="dialog" title="${escapeAttribute(i18n.t('sidebar.profile_card_title'))}">${escapeHtml(i18n.t('sidebar.lvl_prefix'))} ${profile.level}</button>
              </div>
              <span class="profile-xp-text">${profile.xp} / ${profile.nextLevelXp} XP</span>
            </div>
          </div>
        </div>
        <div class="profile-xp-bar-container">
          <div class="profile-xp-bar-fill" style="width: ${profile.xpPercentage}%"></div>
        </div>

        <!-- Collapsible Scoreboard Widget -->
        <div class="scoreboard-container">
          <button type="button" class="scoreboard-section-title" id="scoreboard-toggle" aria-expanded="false" aria-controls="scoreboard-scores-list">
            <span>${escapeHtml(i18n.t('sidebar.high_scores'))} <span class="sidebar-count-pill" style="opacity:0.75;font-weight:700;">(${scoreEntries.length})</span></span>
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true" id="scoreboard-chevron" style="transform: rotate(0deg); transition: transform 0.2s;">
              <path d="M7 10l5 5 5-5H7z"/>
            </svg>
          </button>
          <div class="scoreboard-list" id="scoreboard-scores-list" style="display: none;">
            ${scoresListMarkup}
          </div>
        </div>

        <!-- Global Quests Widget -->
        <div class="scoreboard-container" style="margin-top: 8px;">
          <button type="button" class="scoreboard-section-title" id="quests-toggle" aria-expanded="false" aria-controls="quests-list">
            <span>${escapeHtml(i18n.t('sidebar.daily_quests'))} <span class="sidebar-count-pill" style="opacity:0.75;font-weight:700;">(${questsDone}/${questsTotal})</span></span>
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true" id="quests-chevron" style="transform: rotate(0deg); transition: transform 0.2s;">
              <path d="M7 10l5 5 5-5H7z"/>
            </svg>
          </button>
          <div class="scoreboard-list" id="quests-list" style="display: none;">
            <!-- Rendered by JS -->
          </div>
        </div>

        <!-- Reset Data Trigger -->
        <div class="profile-reboot-wrapper">
          <button type="button" id="profile-reboot-btn" class="profile-reboot-btn" title="${escapeAttribute(i18n.t('sidebar.reset_title'))}" aria-haspopup="dialog">
            <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" aria-hidden="true" style="flex-shrink:0;"><path d="M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8c-.45-.83-.7-1.79-.7-2.8 0-3.31 2.69-6 6-6zm6.76 1.74L17.3 9.2c.44.84.7 1.79.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26z"/></svg>
            ${escapeHtml(i18n.t('sidebar.reset_data'))}
          </button>
        </div>
      </div>

      <!-- Player Recent Personal Bests & Activity Feed (Hidden until user records exist per GEMINI.md Rule 10) -->
      <div class="scoreboard-container" id="recent-records-section" style="margin-bottom: 16px; display: none;">
        <div class="scoreboard-section-title">
          <span>${escapeHtml(i18n.t('sidebar.recent_records'))}</span>
        </div>
        <div class="social-feed-list" id="social-feed-list" style="max-height: 120px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; margin-top: 6px; position: relative;">
          <!-- Populated with real personal bests & achievements from localStorage -->
        </div>
      </div>

      <!-- Persistent Sidebar PWA Install Affordance (DEF-24-14) -->
      <button type="button" id="sidebar-install-btn" class="sidebar-install-btn" style="display: none;" title="${escapeAttribute(i18n.t('sidebar.install_app'))}" aria-label="${escapeAttribute(i18n.t('sidebar.install_app'))}">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="flex-shrink:0;"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>
        <span>${escapeHtml(i18n.t('sidebar.install_app'))}</span>
      </button>

      <!-- Portal Footer Info -->
      <div class="sidebar-footer">
        <div class="sidebar-legal-links" style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; font-size: 0.76rem; color: var(--text-dim);">
          <a href="/privacy" data-link style="color: var(--text-dim); text-decoration: none;">${escapeHtml(i18n.t('sidebar.privacy'))}</a> &bull;
          <a href="/terms" data-link style="color: var(--text-dim); text-decoration: none;">${escapeHtml(i18n.t('sidebar.terms'))}</a> &bull;
          <a href="/about" data-link style="color: var(--text-dim); text-decoration: none;">${escapeHtml(i18n.t('sidebar.about'))}</a> &bull;
          <a href="/dmca" data-link style="color: var(--text-dim); text-decoration: none;">${escapeHtml(i18n.t('sidebar.dmca'))}</a>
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


  if (nameInput) {
    nameInput.addEventListener('change', () => {
      // Enforce Unicode NFC normalization, control character stripping, and alphanumeric rules (max 15 chars)
      const cleaned = nameInput.value.normalize('NFC').trim()
        .replace(/[\u200B-\u200D\uFEFF\u202A-\u202E\x00-\x1F\x7F-\x9F]/g, '')
        .replace(/[^a-zA-Z0-9_\-\s]/g, '')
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
        module.showToast(`Player name updated: ${newName}`);
      });
    });

    nameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        nameInput.blur();
      }
    });
  }

  if (sbToggle && sbList && sbChevron) {
    // Restore expand state
    let isExpanded = false;
    try { isExpanded = sessionStorage.getItem('nexora_scoreboard_expanded') === 'true'; } catch (_) {}
    sbToggle.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
    if (isExpanded) {
      sbList.style.display = 'flex';
      sbChevron.style.transform = 'rotate(180deg)';
    }

    sbToggle.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevent modal overlay opening
      const currentlyVisible = sbList.style.display === 'flex';
      const nextExpanded = !currentlyVisible;
      sbList.style.display = nextExpanded ? 'flex' : 'none';
      sbChevron.style.transform = nextExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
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
    if (isExpanded) {
      questsList.style.display = 'flex';
      questsChevron.style.transform = 'rotate(180deg)';
    }

    questsToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const currentlyVisible = questsList.style.display === 'flex';
      const nextExpanded = !currentlyVisible;
      questsList.style.display = nextExpanded ? 'flex' : 'none';
      questsChevron.style.transform = nextExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
      questsToggle.setAttribute('aria-expanded', nextExpanded ? 'true' : 'false');
      try { sessionStorage.setItem('nexora_quests_expanded', nextExpanded); } catch (_) {}
    });
    
    renderQuests(questsList);
  }

  // Profile Reset Action Handler with Dedicated Focus-Trapped Confirmation Modal
  if (rebootBtn) {
    rebootBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevent opening profile modal
      const openerEl = document.activeElement || rebootBtn;
      
      const existingModal = document.getElementById('nexora-reset-confirm-modal');
      if (existingModal) existingModal.remove();

      const modal = document.createElement('div');
      modal.id = 'nexora-reset-confirm-modal';
      modal.className = 'nexora-modal-backdrop';
      modal.style.cssText = 'position: fixed; inset: 0; background: rgba(8, 12, 22, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); display: flex; align-items: center; justify-content: center; z-index: 100000; padding: max(20px, env(safe-area-inset-top, 20px)) max(20px, env(safe-area-inset-right, 20px)) max(20px, env(safe-area-inset-bottom, 20px)) max(20px, env(safe-area-inset-left, 20px));';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'reset-modal-title');

      modal.innerHTML = `
        <div class="glass-panel" style="max-width: 400px; width: 100%; max-height: calc(100dvh - 40px); overflow-y: auto; padding: 28px; border-radius: 20px; text-align: center; border: 1px solid rgba(255, 68, 68, 0.35); box-shadow: 0 16px 48px rgba(0,0,0,0.7); background: var(--surface-modal, rgba(18, 24, 38, 0.98));">
          <div style="font-size: 2.2rem; margin-bottom: 12px;" aria-hidden="true">⚠️</div>
          <h3 id="reset-modal-title" style="margin: 0 0 8px; font-family: var(--font-display); font-size: 1.3rem; color: #ffffff;">Reset All Game Data?</h3>
          <p style="margin: 0 0 24px; font-size: 0.88rem; color: var(--text-dim); line-height: 1.5;">This will reset your local high scores, achievements, and player progress. This action cannot be undone.</p>
          <div style="display: flex; gap: 12px; justify-content: center;">
            <button type="button" id="reset-cancel-btn" class="control-btn" style="padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer;">Cancel</button>
            <button type="button" id="reset-confirm-btn" style="padding: 10px 22px; border-radius: 10px; font-weight: 800; background: #ef4444; color: #ffffff; border: 1px solid rgba(255,255,255,0.2); box-shadow: 0 4px 0 #991b1b; cursor: pointer; text-transform: uppercase; letter-spacing: 0.04em;">Reset Data</button>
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
    avatarWrapper.style.cursor = 'pointer';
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
      const avatarNames = ['Retro Pixel', 'Cyber Runner', 'Arcade Knight', 'Score Master'];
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
        detail: `+${profile.streak * 50} Daily XP`
      });
    }

    if (records.length === 0) {
      if (feedSection) feedSection.style.display = 'none';
      feedList.innerHTML = '';
    } else {
      if (feedSection) feedSection.style.display = '';
      feedList.innerHTML = '';
      records.slice(0, 5).forEach(rec => {
        const item = document.createElement('div');
        item.style.cssText = 'font-size: 0.72rem; color: var(--text-medium); line-height: 1.3; display: flex; justify-content: space-between; align-items: center; padding: 3px 0; border-bottom: 1px solid rgba(255,255,255,0.04);';
        const icon = rec.type === 'streak' ? '🔥' : rec.type === 'badge' ? '🏆' : '⭐';
        item.innerHTML = `
          <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 130px;">
            ${icon} <span style="color: var(--text-high); font-weight: 600;">${escapeHtml(rec.title)}</span>
          </span>
          <span style="color: var(--accent-cyan); font-family: var(--font-display); font-weight: 700; font-size: 0.7rem;">${escapeHtml(rec.detail)}</span>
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
    const rankLabel = document.querySelector('.profile-rank-label');
    const xpText = document.querySelector('.profile-xp-text');
    const xpBadge = document.querySelector('.profile-level-badge');
    const xpBar = document.querySelector('.profile-xp-bar-fill');
    
    if (rankLabel) {
      rankLabel.textContent = profile.title;
    }
    if (xpText) {
      xpText.textContent = `${profile.xp} / ${profile.nextLevelXp} XP`;
    }
    if (xpBadge) {
      xpBadge.textContent = `${i18n.t('sidebar.lvl_prefix')} ${profile.level}`;
    }
    if (xpBar) {
      xpBar.style.width = `${profile.xpPercentage}%`;
    }
  };
  window.addEventListener('nexora_xp_updated', window._nexoraXpUpdatedHandler);

    if (window._nexoraQuestsUpdatedHandler) {
    window.removeEventListener('nexora_quests_updated', window._nexoraQuestsUpdatedHandler);
  }
  window._nexoraQuestsUpdatedHandler = () => {
    const qList = document.getElementById('quests-list');
    if (qList && qList.style.display !== 'none') {
      renderQuests(qList);
    }
  };
  window.addEventListener('nexora_quests_updated', window._nexoraQuestsUpdatedHandler);

  // Persistent Sidebar PWA Install Pill Synchronization (DEF-24-14)
  const sidebarInstallBtn = document.getElementById('sidebar-install-btn');
  if (sidebarInstallBtn) {
    const updateSidebarInstallVisibility = () => {
      if (typeof window.nexoraCanInstallPwa === 'function' && window.nexoraCanInstallPwa()) {
        sidebarInstallBtn.style.display = 'flex';
      } else {
        sidebarInstallBtn.style.display = 'none';
      }
    };
    updateSidebarInstallVisibility();

    if (window._nexoraSidebarPwaHandler) {
      window.removeEventListener('nexora_pwa_installable', window._nexoraSidebarPwaHandler);
    }
    if (window._nexoraSidebarAppInstalledHandler) {
      window.removeEventListener('appinstalled', window._nexoraSidebarAppInstalledHandler);
    }
    window._nexoraSidebarPwaHandler = updateSidebarInstallVisibility;
    window._nexoraSidebarAppInstalledHandler = () => {
      sidebarInstallBtn.style.display = 'none';
    };
    window.addEventListener('nexora_pwa_installable', window._nexoraSidebarPwaHandler);
    window.addEventListener('appinstalled', window._nexoraSidebarAppInstalledHandler);

    sidebarInstallBtn.addEventListener('click', () => {
      if (typeof window.nexoraPromptInstall === 'function') {
        window.nexoraPromptInstall();
      }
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
    const pct = Math.min(100, (q.progress / q.target) * 100);
    return `
      <div class="scoreboard-item" style="opacity: ${q.claimed ? '0.5' : '1'}; flex-direction: column; align-items: flex-start; gap: 4px;">
        <div style="display: flex; justify-content: space-between; width: 100%;">
          <span class="scoreboard-item-name" style="color: ${isDone ? 'var(--accent-pink)' : 'var(--accent-cyan)'};">${escapeHtml(q.title)}</span>
          <span class="telemetry-value">${q.claimed ? 'CLAIMED' : `+${q.reward} XP`}</span>
        </div>
        <div style="width: 100%; background: rgba(255,255,255,0.05); height: 4px; border-radius: 2px; overflow: hidden;">
          <div style="height: 100%; background: ${isDone ? 'var(--accent-pink)' : 'var(--accent-cyan)'}; width: ${pct}%;"></div>
        </div>
      </div>
    `;
  }).join('');
}
