import { GAMES_DATABASE } from '../metadata/games-db.js';
import { fuzzySearch } from '../utils/fuzzySearch.js';
import { showToast } from './Toast.js';
import { XPManager } from '../utils/xpManager.js';
import { QuestManager } from '../utils/questManager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n, SUPPORTED_LOCALES } from '../utils/i18n.js';

export function renderHeader(searchValue = '') {
  const savedTheme = localStorage.getItem('nexora_theme') || 'cyan';
  const getThemeActive = (themeName) => savedTheme === themeName ? 'active' : '';
  const hasUnclaimedQuests = typeof QuestManager !== 'undefined' && QuestManager.getQuests().some(q => q.progress >= q.target && !q.claimed);
  const isSynthPlaying = typeof window !== 'undefined' && window.synthDrone ? window.synthDrone.isPlaying : false;

  const currentLocaleKey = typeof i18n !== 'undefined' ? i18n.getLocale() : 'en';
  const currentLocale = (typeof SUPPORTED_LOCALES !== 'undefined' && SUPPORTED_LOCALES[currentLocaleKey]) || { code: 'en', name: 'English', flag: '🇺🇸', label: 'EN' };
  const searchPlaceholder = (typeof i18n !== 'undefined' && i18n.t('header.search_placeholder')) || 'Search 50+ games...';
  const questsText = (typeof i18n !== 'undefined' && i18n.t('header.quests')) || 'QUESTS';
  const shuffleText = (typeof i18n !== 'undefined' && i18n.t('header.shuffle')) || 'SHUFFLE';
  const installText = (typeof i18n !== 'undefined' && i18n.t('header.install')) || 'INSTALL';
  const onlineText = (typeof i18n !== 'undefined' && i18n.t('header.online')) || 'PORTAL ONLINE';
  const themeText = (typeof i18n !== 'undefined' && i18n.t('header.theme')) || 'THEME';
  const selectLangTitle = (typeof i18n !== 'undefined' && i18n.t('header.select_language')) || 'Select Language';

  return `
    <header class="top-header">
      <!-- Mobile Sidebar Toggle -->
      <button class="mobile-toggle" id="mobile-toggle-btn" aria-label="Toggle Navigation">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
          <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
        </svg>
      </button>

      <!-- Global Search Container -->
      <form class="search-container" id="global-search-form" autocomplete="off">
        <svg class="search-icon" viewBox="0 0 24 24">
          <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
        </svg>
        <div style="position: relative; flex-grow: 1; max-width: 400px; display: flex; align-items: center;">
          <input 
            type="text" 
            id="global-search-input"
            class="search-input" 
            placeholder="${escapeAttribute(searchPlaceholder)}" 
            value="${escapeAttribute(searchValue)}"
            aria-label="Search Games"
            maxlength="64"
            style="width: 100%; padding-inline-end: 48px;"
          />
          <span class="search-hotkey" style="position: absolute; inset-inline-end: 12px; font-size: 0.7rem; color: var(--text-dim); background: rgba(255,255,255,0.05); padding: 2px 7px; border-radius: 4px; pointer-events: none; border: 1px solid rgba(255,255,255,0.1); font-family: monospace;">/</span>
          <div id="header-search-dropdown" class="header-search-dropdown" style="display: none;"></div>
        </div>
      </form>
      <button id="header-cmd-palette-btn" class="control-btn" style="margin-inline-start: 10px;" aria-label="Command Palette" title="Command Palette (Ctrl+K)">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M20 19V7H4v12h16m0-16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16m-7 14v-2h5v2h-5m-3.42-4L5.57 9H7.8l3.3 3.3-3.3 3.3H5.57l4.01-4z"/></svg>
      </button>

      <!-- Daily Quests Trigger -->
      <button id="header-quests-badge" class="control-btn" style="margin-inline-start: 8px; padding: 6px 12px; border-radius: 20px; border-color: rgba(255, 170, 0, 0.35); background: rgba(255, 170, 0, 0.08); display: flex; align-items: center; gap: 6px; position: relative;" title="Daily Quests & Challenges">
        <span style="font-size: 0.9rem;">🎯</span>
        <span class="quests-label" style="font-family: var(--font-display); font-size: 0.72rem; font-weight: 700; color: #ffaa00; letter-spacing: 0.5px;">${escapeHtml(questsText.toUpperCase())}</span>
        <span id="quests-unclaimed-dot" style="position: absolute; top: -3px; inset-inline-end: -3px; width: 8px; height: 8px; background: var(--accent-magenta); border-radius: 50%; box-shadow: 0 0 6px var(--accent-magenta); ${hasUnclaimedQuests ? '' : 'display: none;'}"></span>
      </button>

      <!-- Mystery Shuffle Roulette Button -->
      <button id="header-mystery-shuffle-btn" class="control-btn mystery-shuffle-btn" style="margin-inline-start: 8px; padding: 6px 12px; border-radius: 20px; border-color: rgba(181, 55, 242, 0.4); background: linear-gradient(135deg, rgba(181, 55, 242, 0.15), rgba(0, 243, 255, 0.1)); display: flex; align-items: center; gap: 6px;" title="Play a Random Top-Rated Game!">
        <span style="font-size: 0.9rem;">🎲</span>
        <span class="shuffle-label" style="font-family: var(--font-display); font-size: 0.72rem; font-weight: 700; color: var(--text-high); letter-spacing: 0.5px;">${escapeHtml(shuffleText.toUpperCase())}</span>
      </button>

      <!-- Ambient PWA Install Pill (Shown when browser supports installation) -->
      <button id="header-install-btn" class="control-btn pwa-install-pill" style="display: none; margin-inline-start: 8px; padding: 6px 12px; border-radius: 20px; border-color: rgba(0, 243, 255, 0.4); background: rgba(0, 243, 255, 0.1); color: var(--accent-cyan); align-items: center; gap: 6px;" title="Install NexoraPlay App" aria-label="Install App">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>
        <span class="install-label" style="font-family: var(--font-display); font-size: 0.72rem; font-weight: 700; letter-spacing: 0.5px;">${escapeHtml(installText.toUpperCase())}</span>
      </button>

      <!-- Theme Switcher, Language Selector & Status Indicators -->
      <div class="header-right-section" style="display: flex; align-items: center; gap: 10px;">
        <!-- Clean Single Pill Ambient Synth Toggle (Default OFF on boot per GEMINI.md Rule 6, DEF-BOOT-05) -->
        <button id="header-synth-btn" class="control-btn synth-btn-inner ${isSynthPlaying ? 'active' : ''}" aria-label="Toggle Ambient Synth" title="Toggle Background Synth Audio" style="padding: 6px 12px; border-radius: 20px; display: flex; align-items: center; gap: 6px;">
          <span class="synth-label" style="font-family: var(--font-display); font-size: 0.7rem; font-weight: 700; letter-spacing: 0.5px;">SYNTH</span>
          <canvas id="synth-canvas" width="30" height="16" style="margin: 0 2px;"></canvas>
          <span class="synth-status-text" id="header-synth-text" style="font-size: 0.68rem; font-family: var(--font-display); color: var(--text-low);">${isSynthPlaying ? 'ON' : 'OFF'}</span>
        </button>

        <!-- Sleek Cyber-Glass Language Selector (DEF-I18N-06) -->
        <div class="header-lang-container" style="position: relative;">
          <button id="header-lang-btn" class="control-btn lang-pill" aria-label="${escapeAttribute(selectLangTitle)}" title="${escapeAttribute(selectLangTitle)}" style="padding: 6px 10px; border-radius: 20px; display: flex; align-items: center; gap: 5px;">
            <span style="font-size: 0.95rem;">${currentLocale.flag}</span>
            <span class="lang-code-text" style="font-size: 0.72rem; font-weight: 700; font-family: var(--font-display); letter-spacing: 0.5px;">${currentLocale.label || currentLocale.code.toUpperCase()}</span>
            <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" style="opacity: 0.7;"><path d="M7 10l5 5 5-5z"/></svg>
          </button>
          <div id="header-lang-dropdown" class="header-lang-dropdown" style="display: none;">
            ${Object.values(SUPPORTED_LOCALES).map(loc => `
              <button type="button" class="lang-dropdown-item ${loc.code === currentLocaleKey ? 'active' : ''}" data-locale="${loc.code}">
                <span class="lang-flag">${loc.flag}</span>
                <span class="lang-name">${loc.name}</span>
                <span class="lang-code">${loc.code.toUpperCase()}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Glowing theme dot selector grid -->
        <div class="theme-switcher-grid">
          <span class="header-label">${escapeHtml(themeText.toUpperCase())}</span>
          <button class="theme-dot ${getThemeActive('cyan')}" data-theme="cyan" style="background: hsl(185, 100%, 50%);" title="Neon Cyan" role="button" tabindex="0" aria-label="Neon Cyan"></button>
          <button class="theme-dot ${getThemeActive('matrix')}" data-theme="matrix" style="background: hsl(120, 100%, 45%);" title="Matrix Green" role="button" tabindex="0" aria-label="Matrix Green"></button>
          <button class="theme-dot ${getThemeActive('cyberpunk')}" data-theme="cyberpunk" style="background: hsl(50, 100%, 50%);" title="Solar Amber" role="button" tabindex="0" aria-label="Solar Amber"></button>
          <button class="theme-dot ${getThemeActive('synthwave')}" data-theme="synthwave" style="background: hsl(325, 100%, 50%);" title="Synthwave Pink" role="button" tabindex="0" aria-label="Synthwave Pink"></button>
          <button class="theme-dot ${getThemeActive('oceanic')}" data-theme="oceanic" style="background: hsl(210, 100%, 50%);" title="Oceanic Blue" role="button" tabindex="0" aria-label="Oceanic Blue"></button>
          <button class="theme-dot ${getThemeActive('frost')}" data-theme="frost" style="background: hsl(195, 100%, 80%);" title="Frost White" role="button" tabindex="0" aria-label="Frost White"></button>
          <button class="theme-dot ${getThemeActive('hyperpop')}" data-theme="hyperpop" style="background: linear-gradient(135deg, #ff0077 0%, #00f3ff 100%); border: 1px solid #ff0077;" title="Hyper Pop Daylight" role="button" tabindex="0" aria-label="Hyper Pop Daylight"></button>
        </div>

        <div class="portal-status-badge" id="header-status-badge">
          <span class="status-dot" id="header-status-dot"></span>
          <span id="header-status-text">${escapeHtml(onlineText.toUpperCase())}</span>
        </div>
      </div>
    </header>
  `;
}

export function initHeader(routerInstance) {
  const searchForm = document.getElementById('global-search-form');
  const searchInput = document.getElementById('global-search-input');
  const mobileToggle = document.getElementById('mobile-toggle-btn');
  const sidebar = document.getElementById('sidebar-node');

  // Dynamic Synth Link Toggle
  const synthBtn = document.getElementById('header-synth-btn');
  const synthText = document.getElementById('header-synth-text');
  if (synthBtn && synthText) {
    synthBtn.addEventListener('click', () => {
      if (typeof window.synthDrone === 'object') {
        const isAmbientOn = localStorage.getItem('nexora_ambient_on') === 'true';
        if (!isAmbientOn) {
          window.synthDrone.start();
          synthBtn.classList.add('active');
          synthText.textContent = 'ON';
          showToast('Ambient synth drone activated');
        } else {
          window.synthDrone.stop();
          synthBtn.classList.remove('active');
          synthText.textContent = 'OFF';
          showToast('Ambient synth drone silenced');
        }
      }
    });
  }

  // Dynamic Theme click selector bindings
  const themeDots = document.querySelectorAll('.theme-dot');
  themeDots.forEach(dot => {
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

      showToast(`Theme calibrated: NEON ${selectedTheme.toUpperCase()}`);
    });
  });

  const cmdBtn = document.getElementById('header-cmd-palette-btn');
  if (cmdBtn) {
      cmdBtn.addEventListener('click', () => {
          if (window.commandPalette) {
            window.commandPalette.open();
          } else if (typeof window.openCommandPalette === 'function') {
            window.openCommandPalette();
          }
      });
  }

  const questsBadge = document.getElementById('header-quests-badge');
  if (questsBadge) {
      questsBadge.addEventListener('click', () => {
          if (window.dailyQuestsModal) {
            window.dailyQuestsModal.open();
          } else if (typeof window.openDailyQuests === 'function') {
            window.openDailyQuests();
          }
      });
  }

  const updateQuestNotificationDot = () => {
    const dot = document.getElementById('quests-unclaimed-dot');
    if (dot && typeof QuestManager !== 'undefined') {
      const hasUnclaimed = QuestManager.getQuests().some(q => q.progress >= q.target && !q.claimed);
      dot.style.display = hasUnclaimed ? 'block' : 'none';
    }
  };
  if (window._nexoraQuestUpdateHandler) {
    window.removeEventListener('nexora_quests_updated', window._nexoraQuestUpdateHandler);
  }
  window._nexoraQuestUpdateHandler = updateQuestNotificationDot;
  window.addEventListener('nexora_quests_updated', window._nexoraQuestUpdateHandler);

  // Mystery Shuffle Roulette Interaction (R4)
  const shuffleBtn = document.getElementById('header-mystery-shuffle-btn');
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', () => {
      shuffleBtn.classList.add('spinning');
      const randomIndex = Math.floor(Math.random() * GAMES_DATABASE.length);
      const chosen = GAMES_DATABASE[randomIndex];

      XPManager.unlockBadge('MYSTERY_GAMBLER', 'Mystery Gambler');
      showToast(`🎲 MYSTERY SHUFFLE: Rolling the dice... Selected: ${chosen.title}! 🎲`);

      setTimeout(() => {
        shuffleBtn.classList.remove('spinning');
        if (routerInstance && typeof routerInstance.navigateTo === 'function') {
          routerInstance.navigateTo('/game/' + chosen.id);
        } else {
          window.location.href = '/game/' + chosen.id;
        }
      }, 600);
    });
  }

  // Dynamic Fuzzy Search Dropdown & Keyboard Navigation (R2)
  const searchDropdown = document.getElementById('header-search-dropdown');
  let selectedIndex = -1;
  let currentMatches = [];

  const hideDropdown = () => {
    if (searchDropdown) {
      searchDropdown.style.display = 'none';
      searchDropdown.innerHTML = '';
      selectedIndex = -1;
      currentMatches = [];
    }
  };

  const updateDropdownSelection = () => {
    if (!searchDropdown) return;
    const items = searchDropdown.querySelectorAll('.search-dropdown-item');
    items.forEach((item, idx) => {
      if (idx === selectedIndex) {
        item.classList.add('selected');
        item.scrollIntoView({ block: 'nearest' });
      } else {
        item.classList.remove('selected');
      }
    });
  };

  const renderDropdown = (query) => {
    if (!searchDropdown) return;
    const trimmed = query.trim();
    if (!trimmed) {
      hideDropdown();
      return;
    }

    currentMatches = fuzzySearch(trimmed, GAMES_DATABASE).slice(0, 6);
    selectedIndex = -1;

    if (currentMatches.length === 0) {
      searchDropdown.innerHTML = `
        <div class="search-dropdown-empty">
          No games found matching "${escapeHtml(trimmed.slice(0, 20))}"
        </div>
      `;
    } else {
      searchDropdown.innerHTML = `
        <div class="header-search-results">
          ${currentMatches.map((m, idx) => `
            <div class="search-dropdown-item" data-game-id="${escapeAttribute(m.game.id)}" data-idx="${idx}">
              <img src="${escapeAttribute(m.game.thumbnail || '/assets/logos/og-image.png')}" alt="${escapeAttribute(m.game.title)}" class="search-item-thumb">
              <div class="search-item-info">
                <div class="search-item-title">${m.highlightedTitle}</div>
                <div class="search-item-meta">
                  <span class="card-badge" style="position: static; padding: 2px 6px; font-size: 0.6rem;">${escapeHtml(m.game.category)}</span>
                  <span>by ${escapeHtml(m.game.creator)}</span>
                </div>
              </div>
              <div class="search-item-action">
                <span>PLAY</span>
                <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="search-dropdown-footer">
          <span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span>
          <span><kbd>Enter</kbd> launch</span>
          <span><kbd>Esc</kbd> dismiss</span>
        </div>
      `;

      searchDropdown.querySelectorAll('.search-item-thumb').forEach(img => {
        img.addEventListener('error', () => { img.src = '/assets/logos/og-image.png'; }, { once: true });
      });

      searchDropdown.querySelectorAll('.search-dropdown-item').forEach(item => {
        item.addEventListener('mouseenter', () => {
          selectedIndex = parseInt(item.dataset.idx, 10);
          updateDropdownSelection();
        });
        item.addEventListener('click', (e) => {
          e.preventDefault();
          const gameId = item.dataset.gameId;
          if (gameId) {
            hideDropdown();
            routerInstance.navigateTo(`/game/${gameId}`);
          }
        });
      });
    }

    searchDropdown.style.display = 'flex';
  };

  if (searchForm && searchInput) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (selectedIndex >= 0 && currentMatches[selectedIndex]) {
        const gameId = currentMatches[selectedIndex].game.id;
        hideDropdown();
        routerInstance.navigateTo(`/game/${gameId}`);
        return;
      }
      const query = searchInput.value.trim();
      hideDropdown();
      routerInstance.navigateTo(query ? `/search?q=${encodeURIComponent(query)}` : '/');
    });

    // "/" focuses inline search bar; Ctrl+K is handled exclusively by CommandPalette (leak-safe)
    if (window._nexoraHeaderKeyHandler) {
      window.removeEventListener('keydown', window._nexoraHeaderKeyHandler);
    }
    window._nexoraHeaderKeyHandler = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
        if (searchInput.value.trim() && window.location.pathname !== '/search') {
          renderDropdown(searchInput.value.trim());
        }
      }
    };
    window.addEventListener('keydown', window._nexoraHeaderKeyHandler);

    let headerSearchDebounce = null;

    searchInput.addEventListener('input', () => {
      clearTimeout(headerSearchDebounce);
      const query = searchInput.value.trim().slice(0, 64);
      const currentPath = window.location.pathname;

      headerSearchDebounce = setTimeout(() => {
        if (currentPath === '/search') {
          // User is on Search Results Page: update page grid directly & suppress floating dropdown
          hideDropdown();
          window.history.replaceState(null, null, query ? `/search?q=${encodeURIComponent(query)}` : '/search');
          if (routerInstance.currentView && typeof routerInstance.currentView.updateSearch === 'function') {
            routerInstance.currentView.updateSearch(query);
          }
        } else {
          // User is on any other page: render floating instant dropdown
          renderDropdown(query);
        }
      }, 180);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (searchDropdown && searchDropdown.style.display !== 'none' && currentMatches.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          selectedIndex = (selectedIndex + 1) % currentMatches.length;
          updateDropdownSelection();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          selectedIndex = (selectedIndex - 1 + currentMatches.length) % currentMatches.length;
          updateDropdownSelection();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          hideDropdown();
        } else if (e.key === 'Enter' && selectedIndex >= 0 && currentMatches[selectedIndex]) {
          e.preventDefault();
          const gameId = currentMatches[selectedIndex].game.id;
          hideDropdown();
          routerInstance.navigateTo(`/game/${gameId}`);
        }
      }
    });

    // Close dropdown on outside click (leak-safe)
    if (window._nexoraSearchDropdownClickHandler) {
      document.removeEventListener('click', window._nexoraSearchDropdownClickHandler);
    }
    window._nexoraSearchDropdownClickHandler = (e) => {
      if (!searchForm.contains(e.target)) {
        hideDropdown();
      }
    };
    document.addEventListener('click', window._nexoraSearchDropdownClickHandler);
  }

  // Responsive Sidebar Toggle
  if (mobileToggle && sidebar) {
    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      sidebar.classList.toggle('open');
    });

    if (window._nexoraSidebarOutsideClickHandler) {
      document.removeEventListener('click', window._nexoraSidebarOutsideClickHandler);
    }
    window._nexoraSidebarOutsideClickHandler = (e) => {
      if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== mobileToggle) {
        sidebar.classList.remove('open');
      }
    };
    document.addEventListener('click', window._nexoraSidebarOutsideClickHandler);
  }

  // Dynamic Offline Mode Status
  const statusBadge = document.getElementById('header-status-badge');
  const statusText = document.getElementById('header-status-text');
  const statusDot = document.getElementById('header-status-dot');

  const updateOnlineStatus = () => {
    if (!statusBadge) return;
    if (navigator.onLine) {
      statusText.textContent = 'PORTAL ONLINE';
      statusDot.style.background = 'var(--accent-cyan-bright)';
      statusDot.style.boxShadow = '0 0 8px var(--accent-cyan)';
    } else {
      statusText.textContent = 'OFFLINE MODE';
      statusDot.style.background = 'var(--color-danger)';
      statusDot.style.boxShadow = '0 0 8px var(--color-danger)';
    }
  };

  // Reactive PWA Install Button Handler
  const installBtn = document.getElementById('header-install-btn');
  if (installBtn) {
    const updateInstallVisibility = () => {
      if (typeof window.nexoraCanInstallPwa === 'function' && window.nexoraCanInstallPwa()) {
        installBtn.style.display = 'inline-flex';
      } else {
        installBtn.style.display = 'none';
      }
    };
    updateInstallVisibility();
    if (window._nexoraPwaInstallableHandler) {
      window.removeEventListener('nexora_pwa_installable', window._nexoraPwaInstallableHandler);
    }
    if (window._nexoraAppInstalledHandler) {
      window.removeEventListener('appinstalled', window._nexoraAppInstalledHandler);
    }
    window._nexoraPwaInstallableHandler = updateInstallVisibility;
    window._nexoraAppInstalledHandler = () => {
      installBtn.style.display = 'none';
    };
    window.addEventListener('nexora_pwa_installable', window._nexoraPwaInstallableHandler);
    window.addEventListener('appinstalled', window._nexoraAppInstalledHandler);

    installBtn.addEventListener('click', () => {
      if (typeof window.nexoraPromptInstall === 'function') {
        window.nexoraPromptInstall();
      }
    });
  }

  // Dynamic Offline Mode Status (leak-safe handler cleanup)
  if (window._nexoraOnlineHandler) {
    window.removeEventListener('online', window._nexoraOnlineHandler);
  }
  if (window._nexoraOfflineHandler) {
    window.removeEventListener('offline', window._nexoraOfflineHandler);
  }
  window._nexoraOnlineHandler = updateOnlineStatus;
  window._nexoraOfflineHandler = updateOnlineStatus;

  window.addEventListener('online', window._nexoraOnlineHandler);
  window.addEventListener('offline', window._nexoraOfflineHandler);
  updateOnlineStatus(); // Initialize state

  // Dynamic Language Selector Dropdown (DEF-I18N-06)
  const langBtn = document.getElementById('header-lang-btn');
  const langDropdown = document.getElementById('header-lang-dropdown');
  if (langBtn && langDropdown) {
    langBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isVisible = langDropdown.style.display === 'block';
      langDropdown.style.display = isVisible ? 'none' : 'block';
    });

    const langItems = langDropdown.querySelectorAll('.lang-dropdown-item');
    langItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetLocale = item.getAttribute('data-locale');
        if (targetLocale && targetLocale !== i18n.getLocale()) {
          i18n.setLocale(targetLocale);
          const locObj = SUPPORTED_LOCALES[targetLocale];
          showToast(`Language switched: ${locObj ? locObj.name : targetLocale.toUpperCase()}`);

          // Localize current URL path cleanly via router if present
          if (routerInstance && typeof routerInstance.localizePath === 'function') {
            const rawPath = window.location.pathname;
            const { cleanPath } = routerInstance._decomposeLocalePath(rawPath);
            const localized = routerInstance.localizePath(cleanPath, targetLocale);
            const currentFull = rawPath + window.location.search + window.location.hash;
            const targetFull = localized + window.location.search + window.location.hash;
            if (currentFull !== targetFull) {
              routerInstance.navigateTo(targetFull, { replace: true });
            }
          }
        }
        langDropdown.style.display = 'none';
      });
    });

    if (window._nexoraLangDropdownClickHandler) {
      document.removeEventListener('click', window._nexoraLangDropdownClickHandler);
    }
    window._nexoraLangDropdownClickHandler = (e) => {
      if (!langBtn.contains(e.target) && !langDropdown.contains(e.target)) {
        langDropdown.style.display = 'none';
      }
    };
    document.addEventListener('click', window._nexoraLangDropdownClickHandler);
  }

  // Reactive UI update on locale change
  const handleLocaleChange = (e) => {
    const detail = e.detail || {};
    const loc = SUPPORTED_LOCALES[detail.locale] || SUPPORTED_LOCALES.en;

    if (langBtn) {
      const flagSpan = langBtn.querySelector('span:first-child');
      const codeSpan = langBtn.querySelector('.lang-code-text');
      if (flagSpan) flagSpan.textContent = loc.flag;
      if (codeSpan) codeSpan.textContent = loc.label || loc.code.toUpperCase();
    }

    if (langDropdown) {
      langDropdown.querySelectorAll('.lang-dropdown-item').forEach(it => {
        if (it.getAttribute('data-locale') === detail.locale) {
          it.classList.add('active');
        } else {
          it.classList.remove('active');
        }
      });
    }

    if (searchInput) {
      searchInput.placeholder = i18n.t('header.search_placeholder') || 'Search 50+ games...';
    }

    const questsLabel = document.querySelector('.quests-label');
    if (questsLabel) questsLabel.textContent = (i18n.t('header.quests') || 'QUESTS').toUpperCase();

    const shuffleLabel = document.querySelector('.shuffle-label');
    if (shuffleLabel) shuffleLabel.textContent = (i18n.t('header.shuffle') || 'SHUFFLE').toUpperCase();

    const installLabel = document.querySelector('.install-label');
    if (installLabel) installLabel.textContent = (i18n.t('header.install') || 'INSTALL').toUpperCase();

    const themeLabel = document.querySelector('.theme-switcher-grid .header-label');
    if (themeLabel) themeLabel.textContent = (i18n.t('header.theme') || 'THEME').toUpperCase();

    const statusTextNode = document.getElementById('header-status-text');
    if (statusTextNode) {
      statusTextNode.textContent = navigator.onLine ? (i18n.t('header.online') || 'PORTAL ONLINE').toUpperCase() : (i18n.t('header.offline') || 'OFFLINE MODE').toUpperCase();
    }
  };

  if (window._nexoraLocaleChangeHandler) {
    window.removeEventListener('nexora:locale_change', window._nexoraLocaleChangeHandler);
  }
  window._nexoraLocaleChangeHandler = handleLocaleChange;
  window.addEventListener('nexora:locale_change', window._nexoraLocaleChangeHandler);
}
