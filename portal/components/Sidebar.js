/**
 * Nexora Sidebar Component
 * Renders logo branding, main site routing, and category indexes.
 * Upgraded with Neural Profile Card, dynamic SVG avatar arrays, and click event triggers.
 */

// Central dynamic inline SVG avatar assets
import { XPManager } from '../utils/xpManager.js';
import { QuestManager } from '../utils/questManager.js';

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

export const AVATAR_SVGS = [
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15.62V15h2v2.62c-1.57.19-2 1.38-2 1.38s-.43-1.19-2-1.38H7v-2h2v1.62c.76-.09 1-.62 1-.62zm5-4.62h-2v-2h2v2zm-6-2h2v2H9v-2zm3-5c2.76 0 5 2.24 5 5v2H7v-2c0-2.76 2.24-5 5-5z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2zm-4-4h-2V5h2v4z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 19.4c-.39.39-.39 1.02 0 1.41.39.39 1.02.39 1.41 0l1.9-1.9C9.17 19.57 10.53 20 12 20c4.97 0 9-4.03 9-9s-4.03-9-9-9zm0 15c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm2-4H9v-2h6v2zm-2-4h-2V7h2v2z"/></svg>`
];

export function renderSidebar(activePath = '/') {
  const savedTheme = typeof localStorage !== 'undefined' ? (localStorage.getItem('nexora_theme') || 'cyan') : 'cyan';
  const categories = [
    { id: 'arcade', name: 'Arcade', icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z' },
    { id: 'action', name: 'Action', icon: 'M12 2L2 22h20L12 2zm0 3.99L19.53 19H4.47L12 5.99z' },
    { id: 'puzzle', name: 'Puzzle', icon: 'M3 3v18h18V3H3zm16 16H5V5h14v14z' },
    { id: 'racing', name: 'Racing', icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z' }
  ];

  const categoryMarkup = categories.map(cat => {
    const isCatActive = activePath === `/category/${cat.id}`;
    return `
      <li>
        <a href="/category/${cat.id}" data-link class="nav-link ${isCatActive ? 'active' : ''}">
          <svg viewBox="0 0 24 24"><path d="${cat.icon}"/></svg>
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

  // 2. Compile active high scores list
  const highScores = profile.highScores || {};
  const scoreEntries = Object.entries(highScores);
  let scoresListMarkup = '';

  if (scoreEntries.length > 0) {
    const sortedScores = scoreEntries
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    scoresListMarkup = sortedScores.map(([gameId, score]) => {
      const cleanTitle = gameId.replace(/-/g, ' ').toUpperCase();
      return `
        <div class="scoreboard-item">
          <span class="scoreboard-item-name">${cleanTitle}</span>
          <span class="telemetry-value">${score}</span>
        </div>
      `;
    }).join('');
  } else {
    scoresListMarkup = `
      <div style="text-align: center; color: var(--text-dim); padding: 6px 0; font-size: 0.65rem; font-style: italic;">
        No sectors logged
      </div>
    `;
  }

  return `
    <aside class="sidebar" id="sidebar-node">
      <!-- Cyber Logo -->
      <a href="/" data-link class="brand-logo" style="margin-bottom: 24px; display: flex; align-items: center; gap: 8px;">
        <img src="/assets/logo.png" alt="NexoraPlay" style="height: 28px; width: auto; border-radius: 4px; box-shadow: 0 0 10px var(--accent-cyan-bright);">
        NEXORA<span>PLAY</span>
      </a>

      <!-- Primary Navigation Links -->
      <nav aria-label="Main Navigation">
        <ul class="nav-menu" style="margin-top: 0;">
          <li>
            <a href="/" data-link class="nav-link ${activePath === '/' ? 'active' : ''}">
              <svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
              Dashboard
            </a>
          </li>
          <li>
            <a href="/favorites" data-link class="nav-link ${activePath === '/favorites' ? 'active' : ''}">
              <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
              My Collection
            </a>
          </li>
        </ul>
      </nav>

      <!-- Category Filter Header -->
      <div class="sidebar-category-label">
        Game Categories
      </div>
      
      <nav aria-label="Game Categories">
        <ul class="nav-menu" style="margin-top: 8px;">
          ${categoryMarkup}
        </ul>
      </nav>

      <div class="sidebar-category-label">
        Cyber Themes
      </div>
      <div class="theme-switcher-grid" style="padding: 0 12px; margin-bottom: 24px; display: flex; gap: 8px;">
          <button class="theme-dot ${savedTheme === 'cyan' ? 'active' : ''}" data-theme="cyan" style="background: hsl(185, 100%, 50%);" title="Neon Cyan" aria-label="Neon Cyan"></button>
          <button class="theme-dot ${savedTheme === 'matrix' ? 'active' : ''}" data-theme="matrix" style="background: hsl(120, 100%, 45%);" title="Matrix Green" aria-label="Matrix Green"></button>
          <button class="theme-dot ${savedTheme === 'cyberpunk' ? 'active' : ''}" data-theme="cyberpunk" style="background: hsl(50, 100%, 50%);" title="Cyberpunk Yellow" aria-label="Cyberpunk Yellow"></button>
          <button class="theme-dot ${savedTheme === 'synthwave' ? 'active' : ''}" data-theme="synthwave" style="background: hsl(325, 100%, 50%);" title="Synthwave Pink" aria-label="Synthwave Pink"></button>
          <button class="theme-dot ${savedTheme === 'oceanic' ? 'active' : ''}" data-theme="oceanic" style="background: hsl(210, 100%, 50%);" title="Oceanic Blue" aria-label="Oceanic Blue"></button>
          <button class="theme-dot ${savedTheme === 'frost' ? 'active' : ''}" data-theme="frost" style="background: hsl(195, 100%, 80%);" title="Frost White" aria-label="Frost White"></button>
          <button class="theme-dot ${savedTheme === 'hyperpop' ? 'active' : ''}" data-theme="hyperpop" style="background: linear-gradient(135deg, #ff0077 0%, #00f3ff 100%); border: 1px solid #ff0077;" title="Hyper Pop Daylight" aria-label="Hyper Pop Daylight"></button>
      </div>

      <!-- Upgraded Neural Profile Interface Card -->
      <div class="profile-card" title="Click to open Neural Interface statistics">
        <div class="profile-card-header">
          <div class="profile-avatar-wrapper">
            ${avatarSvg}
          </div>
          <div class="profile-info-column">
            <input 
              type="text" 
              class="profile-username-input" 
              value="${escapeHtml(profile.username)}" 
              id="profile-name-input" 
              maxlength="15" 
              title="Click to customize node username" 
            />
            <div class="profile-xp-stats">
              <span class="profile-xp-text" style="text-transform: uppercase; letter-spacing: 0.05em;">${escapeHtml(profile.title)} • ${profile.xp} / ${profile.nextLevelXp} XP</span>
              <span class="profile-level-badge">LVL ${profile.level}</span>
            </div>
          </div>
        </div>
        <div class="profile-xp-bar-container">
          <div class="profile-xp-bar-fill" style="width: ${profile.xpPercentage}%"></div>
        </div>

        <!-- Collapsible Scoreboard Widget -->
        <div class="scoreboard-container">
          <div class="scoreboard-section-title" id="scoreboard-toggle">
            <span>CORE HIGH SCORES</span>
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" id="scoreboard-chevron" style="transform: rotate(0deg); transition: transform 0.2s;">
              <path d="M7 10l5 5 5-5H7z"/>
            </svg>
          </div>
          <div class="scoreboard-list" id="scoreboard-scores-list" style="display: none;">
            ${scoresListMarkup}
          </div>
        </div>

        <!-- Global Quests Widget -->
        <div class="scoreboard-container" style="margin-top: 8px;">
          <div class="scoreboard-section-title" id="quests-toggle">
            <span>DAILY QUESTS</span>
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" id="quests-chevron" style="transform: rotate(0deg); transition: transform 0.2s;">
              <path d="M7 10l5 5 5-5H7z"/>
            </svg>
          </div>
          <div class="scoreboard-list" id="quests-list" style="display: none;">
            <!-- Rendered by JS -->
          </div>
        </div>

        <!-- Reset Profile Trigger -->
        <div class="profile-reboot-wrapper">
          <button id="profile-reboot-btn" class="profile-reboot-btn" title="Reset player stats and high scores">
            <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" style="flex-shrink:0;"><path d="M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8c-.45-.83-.7-1.79-.7-2.8 0-3.31 2.69-6 6-6zm6.76 1.74L17.3 9.2c.44.84.7 1.79.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26z"/></svg>
            Reset Profile
          </button>
        </div>
      </div>

      <!-- Player Recent Personal Bests & Activity Feed -->
      <div class="scoreboard-container" style="margin-bottom: 16px;">
        <div class="scoreboard-section-title">
          <span>RECENT RECORDS & ACTIVITY</span>
          <span class="status-dot" style="background: var(--accent-cyan); box-shadow: 0 0 8px var(--accent-cyan);"></span>
        </div>
        <div class="social-feed-list" id="social-feed-list" style="max-height: 120px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; margin-top: 8px; position: relative;">
          <!-- Populated with real personal bests & achievements from localStorage -->
        </div>
      </div>

      <!-- Console Telemetry Dock -->
      <div class="console-status-dock">
        <div class="telemetry-row" style="font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 2px;">PLATFORM RUNTIME</div>
        <div class="telemetry-row">
          <span>CATALOG</span>
          <span class="telemetry-value">50 TITLES</span>
        </div>
        <div class="telemetry-row">
          <span>PLAYTIME</span>
          <span class="telemetry-value" id="telemetry-playtime">${localStorage.getItem('nexora_total_playtime') || '0'} MIN</span>
        </div>
        <div class="telemetry-row">
          <span>SANDBOX</span>
          <span class="telemetry-secure">
            <span class="telemetry-secure-dot"></span>
            ACTIVE
          </span>
        </div>
        <div class="telemetry-row">
          <span>CLIENT</span>
          <span class="telemetry-value" id="telemetry-online">${navigator.onLine ? 'ONLINE' : 'OFFLINE'}</span>
        </div>
      </div>

      <!-- Portal Footer Info -->
      <div class="sidebar-footer">
        <div class="sidebar-legal-links" style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; font-size: 0.76rem; color: var(--text-dim);">
          <a href="/privacy" data-link style="color: var(--text-dim); text-decoration: none;">Privacy</a> &bull;
          <a href="/terms" data-link style="color: var(--text-dim); text-decoration: none;">Terms</a> &bull;
          <a href="/about" data-link style="color: var(--text-dim); text-decoration: none;">About</a> &bull;
          <a href="/dmca" data-link style="color: var(--text-dim); text-decoration: none;">DMCA</a>
        </div>
        NexoraPlay v1.0.4<br/>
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
    } else {
      link.classList.remove('active');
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

  const sidebarThemeDots = document.querySelectorAll('.sidebar .theme-dot');
  sidebarThemeDots.forEach(dot => {
    dot.addEventListener('click', () => {
      const selectedTheme = dot.getAttribute('data-theme');
      localStorage.setItem('nexora_theme', selectedTheme);
      document.body.classList.forEach(cls => { if (cls.startsWith('theme-')) document.body.classList.remove(cls); });
      if (selectedTheme !== 'cyan') {
        document.body.classList.add(`theme-${selectedTheme}`);
      }
      
      document.querySelectorAll('.theme-dot').forEach(d => {
         if(d.getAttribute('data-theme') === selectedTheme) d.classList.add('active');
         else d.classList.remove('active');
      });

      import('./Toast.js').then(module => {
        module.showToast(`Theme calibrated: NEON ${selectedTheme.toUpperCase()}`);
      });
      QuestManager.recordThemeSwitch();
    });
  });

  if (nameInput) {
    nameInput.addEventListener('change', () => {
      const newName = nameInput.value.trim() || 'ArcadeHero';
      
      const profile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
      profile.username = newName;
      localStorage.setItem('nexora_user_profile', JSON.stringify(profile));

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
    const isExpanded = sessionStorage.getItem('nexora_scoreboard_expanded') === 'true';
    if (isExpanded) {
      sbList.style.display = 'flex';
      sbChevron.style.transform = 'rotate(180deg)';
    }

    sbToggle.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevent modal overlay opening
      const currentlyVisible = sbList.style.display === 'flex';
      sbList.style.display = currentlyVisible ? 'none' : 'flex';
      sbChevron.style.transform = currentlyVisible ? 'rotate(0deg)' : 'rotate(180deg)';
      sessionStorage.setItem('nexora_scoreboard_expanded', !currentlyVisible);
    });
  }

  // Quests Toggle
  const questsToggle = document.getElementById('quests-toggle');
  const questsList = document.getElementById('quests-list');
  const questsChevron = document.getElementById('quests-chevron');
  
  if (questsToggle && questsList && questsChevron) {
    const isExpanded = sessionStorage.getItem('nexora_quests_expanded') === 'true';
    if (isExpanded) {
      questsList.style.display = 'flex';
      questsChevron.style.transform = 'rotate(180deg)';
    }

    questsToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const currentlyVisible = questsList.style.display === 'flex';
      questsList.style.display = currentlyVisible ? 'none' : 'flex';
      questsChevron.style.transform = currentlyVisible ? 'rotate(0deg)' : 'rotate(180deg)';
      sessionStorage.setItem('nexora_quests_expanded', !currentlyVisible);
    });
    
    renderQuests(questsList);
  }

  // Profile Reset Action Handler with Confirmation Guard
  if (rebootBtn) {
    rebootBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevent opening modal
      const confirmed = window.confirm('Reset your profile, high scores, streaks, and saved preferences on this device?');
      if (!confirmed) return;

      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && key.startsWith('nexora_')) {
          localStorage.removeItem(key);
        }
      }

      import('./Toast.js').then(module => {
        module.showToast('Profile and local saved data reset. Reloading...');
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      });
    });
  }

  // Double Click / Click to open Neural modal
  if (profileCard) {
    profileCard.addEventListener('click', (e) => {
      if (e.target.tagName.toLowerCase() === 'input' || e.target.closest('button') || e.target.closest('#scoreboard-toggle')) return;
      if (typeof window.openProfileModal === 'function') {
        window.openProfileModal();
      }
    });
  }

  // Populate Real Personal Bests & Streak Feed
  const feedList = document.getElementById('social-feed-list');
  if (feedList) {
    const records = [];
    const profile = getUserProfile();

    // Check user high scores
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('nexora_highscore_')) {
        const gameId = key.replace('nexora_highscore_', '');
        const score = parseInt(localStorage.getItem(key) || '0', 10);
        if (score > 0) {
          records.push({
            type: 'score',
            title: gameId.replace(/-/g, ' ').toUpperCase(),
            detail: `${score.toLocaleString()} PTS`
          });
        }
      }
    }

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
      feedList.innerHTML = `
        <div style="text-align: center; color: var(--text-dim); font-size: 0.65rem; padding: 12px 4px; line-height: 1.4;">
          No recorded games yet. Play any title to set your first personal best!
        </div>
      `;
    } else {
      feedList.innerHTML = '';
      records.slice(0, 5).forEach(rec => {
        const item = document.createElement('div');
        item.style.cssText = 'font-size: 0.68rem; color: var(--text-medium); line-height: 1.3; display: flex; justify-content: space-between; align-items: center; padding: 3px 0; border-bottom: 1px solid rgba(255,255,255,0.04);';
        const icon = rec.type === 'streak' ? '🔥' : rec.type === 'badge' ? '🏆' : '⭐';
        item.innerHTML = `
          <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 130px;">
            ${icon} <span style="color: var(--text-high); font-weight: 600;">${rec.title}</span>
          </span>
          <span style="color: var(--accent-cyan); font-family: monospace; font-size: 0.65rem;">${rec.detail}</span>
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
    const xpText = document.querySelector('.profile-xp-text');
    const xpBadge = document.querySelector('.profile-level-badge');
    const xpBar = document.querySelector('.profile-xp-bar-fill');
    
    if (xpText) {
      xpText.textContent = `${profile.title} • ${profile.xp} / ${profile.nextLevelXp} XP`;
    }
    if (xpBadge) {
      xpBadge.textContent = `LVL ${profile.level}`;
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
}

/**
 * Retrieves/creates the User profile object stored in localStorage
 */
function getUserProfile() {
  let profile = localStorage.getItem('nexora_user_profile');
  const friendlyNames = ['ArcadeHero', 'PixelRider', 'CyberAce', 'NovaPlayer', 'StarGamer', 'PixelKnight', 'RetroChamp'];
  const generateName = () => `${friendlyNames[Math.floor(Math.random() * friendlyNames.length)]}_${Math.floor(100 + Math.random() * 900)}`;

  if (!profile) {
    const defaultProfile = {
      username: generateName(),
      xp: 0,
      level: 1,
      avatarIdx: 0,
      highScores: {}
    };
    localStorage.setItem('nexora_user_profile', JSON.stringify(defaultProfile));
    profile = defaultProfile;
  } else {
    try {
      profile = JSON.parse(profile);
      if (!profile.username || profile.username.startsWith('USER_NODE_')) {
        profile.username = generateName();
        localStorage.setItem('nexora_user_profile', JSON.stringify(profile));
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
