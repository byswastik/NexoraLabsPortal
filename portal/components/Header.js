import { GAMES_DATABASE } from '../metadata/games-db.js';
import { fuzzySearch } from '../utils/fuzzySearch.js';
import { showToast } from './Toast.js';
import { XPManager } from '../utils/xpManager.js';
import { QuestManager } from '../utils/questManager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n, SUPPORTED_LOCALES } from '../utils/i18n.js';
import { announcer } from '../utils/a11y.js';

export function renderHeader(searchValue = '') {
  let savedTheme = 'cyan';
  try {
    if (typeof localStorage !== 'undefined') {
      savedTheme = localStorage.getItem('nexora_theme') || 'cyan';
    }
  } catch (_) {}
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
      <button type="button" class="mobile-toggle" id="mobile-toggle-btn" aria-label="Toggle Navigation" aria-expanded="false" aria-controls="sidebar-node">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
        </svg>
      </button>

      <!-- Global Search Container -->
      <form class="search-container" id="global-search-form" autocomplete="off">
        <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
        </svg>
        <div class="search-input-wrap" style="position: relative; flex-grow: 1; display: flex; align-items: center;">
          <input 
            type="text" 
            id="global-search-input"
            class="search-input" 
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="false"
            aria-controls="header-search-dropdown"
            aria-activedescendant=""
            placeholder="${escapeAttribute(searchPlaceholder)}" 
            value="${escapeAttribute(searchValue)}"
            aria-label="Search Games"
            maxlength="64"
            style="width: 100%; padding-inline-end: 42px;"
          />
          <span class="search-hotkey" aria-hidden="true" style="position: absolute; inset-inline-end: 10px; font-size: 0.7rem; color: var(--text-dim); background: rgba(255,255,255,0.05); padding: 2px 7px; border-radius: 4px; pointer-events: none; border: 1px solid rgba(255,255,255,0.1); font-family: var(--font-display); font-weight: 700;">/</span>
          <div id="header-search-dropdown" class="header-search-dropdown" role="listbox" aria-label="Search Suggestions" style="display: none;"></div>
        </div>
      </form>
      <button type="button" id="header-cmd-palette-btn" class="control-btn header-action-btn header-cmd-btn" aria-label="Quick Search (Ctrl+K)" aria-haspopup="dialog" aria-expanded="false" aria-controls="command-palette-modal" title="Quick Search (Ctrl+K)">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
        <kbd class="cmd-kbd-hint">Ctrl K</kbd>
      </button>

      <!-- Daily Quests Trigger -->
      <button type="button" id="header-quests-badge" class="control-btn header-action-btn header-pill-btn header-quests-btn" aria-label="Daily Quests &amp; Challenges" aria-haspopup="dialog" aria-expanded="false" aria-controls="daily-quests-modal" title="Daily Quests &amp; Challenges">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>
        <span class="quests-label">${escapeHtml(questsText)}</span>
        <span id="quests-unclaimed-dot" aria-hidden="true" style="position: absolute; top: -2px; inset-inline-end: -2px; width: 8px; height: 8px; background: var(--accent-coral, #f43f5e); border-radius: 50%; ${hasUnclaimedQuests ? '' : 'display: none;'}"></span>
      </button>

      <!-- Mystery Shuffle Roulette Button -->
      <button type="button" id="header-mystery-shuffle-btn" class="control-btn mystery-shuffle-btn header-action-btn header-pill-btn header-shuffle-btn" title="Play a Random Top-Rated Game!">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"/></svg>
        <span class="shuffle-label">${escapeHtml(shuffleText)}</span>
      </button>

      <!-- Ambient PWA Install Pill (Shown when browser supports installation) -->
      <button type="button" id="header-install-btn" class="control-btn pwa-install-pill header-action-btn header-pill-btn" style="display: none;" title="Install NexoraPlay App" aria-label="Install App">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>
        <span class="install-label">${escapeHtml(installText)}</span>
      </button>

      <!-- Theme Switcher, Language Selector & Audio Toggle -->
      <div class="header-right-section" style="display: flex; align-items: center; gap: 8px;">
        <!-- Clean Single Pill Ambient Audio Toggle (Default OFF on boot per GEMINI.md Rule 6, DEF-BOOT-05) -->
        <button type="button" id="header-synth-btn" class="control-btn synth-btn-inner ${isSynthPlaying ? 'active' : ''}" aria-label="Toggle Ambient Music" aria-pressed="${isSynthPlaying ? 'true' : 'false'}" title="Toggle Background Music">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
          <span class="synth-label">Audio</span>
          <span class="synth-status-text" id="header-synth-text">${isSynthPlaying ? 'ON' : 'OFF'}</span>
        </button>

        <!-- Language Selector Dropdown (DEF-I18N-06) -->
        <div class="header-lang-container" style="position: relative;">
          <button type="button" id="header-lang-btn" class="control-btn lang-pill" aria-label="${escapeAttribute(selectLangTitle)}" aria-haspopup="menu" aria-expanded="false" aria-controls="header-lang-dropdown" title="${escapeAttribute(selectLangTitle)}">
            <span aria-hidden="true" style="font-size: 0.92rem;">${currentLocale.flag}</span>
            <span class="lang-code-text">${currentLocale.label || currentLocale.code.toUpperCase()}</span>
            <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" aria-hidden="true" style="opacity: 0.7;"><path d="M7 10l5 5 5-5z"/></svg>
          </button>
          <div id="header-lang-dropdown" class="header-lang-dropdown" role="menu" aria-label="${escapeAttribute(selectLangTitle)}" style="display: none;">
            ${Object.values(SUPPORTED_LOCALES).map(loc => `
              <button type="button" class="lang-dropdown-item ${loc.code === currentLocaleKey ? 'active' : ''}" role="menuitemradio" aria-checked="${loc.code === currentLocaleKey ? 'true' : 'false'}" data-locale="${loc.code}">
                <span class="lang-flag" aria-hidden="true">${loc.flag}</span>
                <span class="lang-name">${loc.name}</span>
                <span class="lang-code">${loc.code.toUpperCase()}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Mobile-Only Theme Popover Trigger (keeps <= 600px header a crisp single 56px row) -->
        <button type="button" id="header-theme-toggle-btn" class="control-btn header-theme-toggle-btn" aria-label="Color Theme" aria-expanded="false" aria-controls="header-theme-grid" title="Color Theme">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>
        </button>

        <!-- Slim Swatch Pill (visible on desktop >= 601px; popover on <= 600px mobile) -->
        <div class="theme-switcher-grid" id="header-theme-grid" role="radiogroup" aria-label="Color Theme">
          <span class="header-label">${escapeHtml(themeText)}</span>
          <button type="button" class="theme-dot ${getThemeActive('cyan')}" data-theme="cyan" style="background: hsl(165, 85%, 45%);" title="Slate Mint" role="radio" aria-checked="${savedTheme === 'cyan' ? 'true' : 'false'}" tabindex="${savedTheme === 'cyan' ? '0' : '-1'}" aria-label="Slate Mint"></button>
          <button type="button" class="theme-dot ${getThemeActive('matrix')}" data-theme="matrix" style="background: hsl(150, 82%, 44%);" title="Forest Canopy" role="radio" aria-checked="${savedTheme === 'matrix' ? 'true' : 'false'}" tabindex="${savedTheme === 'matrix' ? '0' : '-1'}" aria-label="Forest Canopy"></button>
          <button type="button" class="theme-dot ${getThemeActive('cyberpunk')}" data-theme="cyberpunk" style="background: hsl(42, 95%, 52%);" title="Warm Espresso" role="radio" aria-checked="${savedTheme === 'cyberpunk' ? 'true' : 'false'}" tabindex="${savedTheme === 'cyberpunk' ? '0' : '-1'}" aria-label="Warm Espresso"></button>
          <button type="button" class="theme-dot ${getThemeActive('synthwave')}" data-theme="synthwave" style="background: hsl(265, 85%, 60%);" title="Twilight Plum" role="radio" aria-checked="${savedTheme === 'synthwave' ? 'true' : 'false'}" tabindex="${savedTheme === 'synthwave' ? '0' : '-1'}" aria-label="Twilight Plum"></button>
          <button type="button" class="theme-dot ${getThemeActive('oceanic')}" data-theme="oceanic" style="background: hsl(205, 95%, 52%);" title="Abyssal Ocean" role="radio" aria-checked="${savedTheme === 'oceanic' ? 'true' : 'false'}" tabindex="${savedTheme === 'oceanic' ? '0' : '-1'}" aria-label="Abyssal Ocean"></button>
          <button type="button" class="theme-dot ${getThemeActive('frost')}" data-theme="frost" style="background: hsl(195, 90%, 65%);" title="Nordic Frost" role="radio" aria-checked="${savedTheme === 'frost' ? 'true' : 'false'}" tabindex="${savedTheme === 'frost' ? '0' : '-1'}" aria-label="Nordic Frost"></button>
          <button type="button" class="theme-dot ${getThemeActive('hyperpop')}" data-theme="hyperpop" style="background: linear-gradient(135deg, #f43f5e 0%, #6366f1 100%); border: 1px solid #f43f5e;" title="Daylight Paper" role="radio" aria-checked="${savedTheme === 'hyperpop' ? 'true' : 'false'}" tabindex="${savedTheme === 'hyperpop' ? '0' : '-1'}" aria-label="Daylight Paper"></button>
        </div>

        <div class="portal-status-badge" id="header-status-badge">
          <span class="status-dot" id="header-status-dot"></span>
          <span id="header-status-text">${escapeHtml(onlineText)}</span>
        </div>
      </div>
    </header>
  `;
}

export function initHeader(routerInstance) {
  initWindowControlsOverlay();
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
        const isAmbientOn = Boolean(window.synthDrone.isPlaying);
        if (!isAmbientOn) {
          window.synthDrone.start();
          synthBtn.classList.add('active');
          synthBtn.setAttribute('aria-pressed', 'true');
          synthText.textContent = 'ON';
          showToast('Ambient synth drone activated');
        } else {
          window.synthDrone.stop();
          synthBtn.classList.remove('active');
          synthBtn.setAttribute('aria-pressed', 'false');
          synthText.textContent = 'OFF';
          showToast('Ambient synth drone silenced');
        }
      }
    });
  }

  // Dynamic Theme click & WAI-ARIA radiogroup keyboard bindings
  const themeDots = Array.from(document.querySelectorAll('.theme-dot'));
  const syncThemeAttributes = (themeName) => {
    const normalized = themeName || 'cyan';
    document.body.classList.forEach(cls => { if (cls.startsWith('theme-')) document.body.classList.remove(cls); });
    if (normalized !== 'cyan') {
      document.body.classList.add(`theme-${normalized}`);
    }
    document.documentElement.setAttribute('data-theme', normalized);
    document.body.setAttribute('data-theme', normalized);
  };

  // Sync initial data-theme attribute with body class / saved theme
  let initialTheme = 'cyan';
  try {
    initialTheme = localStorage.getItem('nexora_theme') || '';
  } catch (_) {}
  if (!initialTheme) {
    const bodyThemeClass = Array.from(document.body.classList).find(c => c.startsWith('theme-'));
    initialTheme = bodyThemeClass ? bodyThemeClass.replace('theme-', '') : 'cyan';
  }
  syncThemeAttributes(initialTheme);
  themeDots.forEach(d => {
    const isSelected = d.getAttribute('data-theme') === initialTheme;
    d.classList.toggle('active', isSelected);
    d.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    d.setAttribute('tabindex', isSelected ? '0' : '-1');
  });

  const applyThemeSelection = (dot, moveFocus = false) => {
    const selectedTheme = dot.getAttribute('data-theme');
    try {
      localStorage.setItem('nexora_theme', selectedTheme);
    } catch (_) {}

    syncThemeAttributes(selectedTheme);

    themeDots.forEach(d => {
      const isSelected = d.getAttribute('data-theme') === selectedTheme;
      d.classList.toggle('active', isSelected);
      d.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      d.setAttribute('tabindex', isSelected ? '0' : '-1');
    });

    if (moveFocus) {
      dot.focus();
    }

    const themeLabel = dot.getAttribute('title') || selectedTheme.toUpperCase();
    showToast(`Theme: ${themeLabel}`);

    const themeGrid = document.getElementById('header-theme-grid');
    const themeToggleBtn = document.getElementById('header-theme-toggle-btn');
    if (themeGrid && themeGrid.classList.contains('mobile-open')) {
      themeGrid.classList.remove('mobile-open');
      if (themeToggleBtn) themeToggleBtn.setAttribute('aria-expanded', 'false');
    }

    try {
      QuestManager.recordThemeSwitch();
    } catch (_) {}
  };

  const themeToggleBtn = document.getElementById('header-theme-toggle-btn');
  const themeGrid = document.getElementById('header-theme-grid');
  if (themeToggleBtn && themeGrid) {
    themeToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = themeGrid.classList.toggle('mobile-open');
      themeToggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    if (window._nexoraThemeOutsideClickHandler) {
      document.removeEventListener('click', window._nexoraThemeOutsideClickHandler);
    }
    window._nexoraThemeOutsideClickHandler = (e) => {
      if (themeGrid.classList.contains('mobile-open') && !themeGrid.contains(e.target) && !themeToggleBtn.contains(e.target)) {
        themeGrid.classList.remove('mobile-open');
        themeToggleBtn.setAttribute('aria-expanded', 'false');
      }
    };
    document.addEventListener('click', window._nexoraThemeOutsideClickHandler);
  }

  themeDots.forEach((dot, idx) => {
    dot.addEventListener('click', () => applyThemeSelection(dot, false));
    dot.addEventListener('keydown', (e) => {
      if (!themeDots.length) return;
      let nextIdx = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % themeDots.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + themeDots.length) % themeDots.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = themeDots.length - 1;

      if (nextIdx !== null) {
        e.preventDefault();
        applyThemeSelection(themeDots[nextIdx], true);
      }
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

  // Instant Shuffle Navigation (zero fake 600ms delay or premature badge)
  const shuffleBtn = document.getElementById('header-mystery-shuffle-btn');
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', () => {
      const randomIndex = Math.floor(Math.random() * GAMES_DATABASE.length);
      const chosen = GAMES_DATABASE[randomIndex];
      showToast(`Random pick: ${chosen.title}`);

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
    if (searchInput) {
      searchInput.setAttribute('aria-expanded', 'false');
      searchInput.setAttribute('aria-activedescendant', '');
    }
  };

  const updateDropdownSelection = () => {
    if (!searchDropdown) return;
    const items = searchDropdown.querySelectorAll('.search-dropdown-item');
    let activeOptId = '';
    items.forEach((item, idx) => {
      const isSelected = idx === selectedIndex;
      item.classList.toggle('selected', isSelected);
      item.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      if (isSelected) {
        activeOptId = item.id || '';
        item.scrollIntoView({ block: 'nearest' });
      }
    });
    if (searchInput) {
      searchInput.setAttribute('aria-activedescendant', activeOptId);
    }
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
    if (searchInput) {
      searchInput.setAttribute('aria-expanded', 'true');
      searchInput.setAttribute('aria-activedescendant', '');
    }

    if (currentMatches.length === 0) {
      searchDropdown.innerHTML = `
        <div class="search-dropdown-empty">
          No games found matching "${escapeHtml(trimmed.slice(0, 20))}"
        </div>
      `;
      announcer.announce(`No games found matching "${trimmed.slice(0, 20)}".`, 'polite');
    } else {
      announcer.announce(`${currentMatches.length} game suggestion${currentMatches.length === 1 ? '' : 's'} shown for "${trimmed.slice(0, 20)}".`, 'polite');
      searchDropdown.innerHTML = `
        <div class="header-search-results">
          ${currentMatches.map((m, idx) => `
            <div class="search-dropdown-item" id="header-search-opt-${idx}" role="option" aria-selected="false" data-game-id="${escapeAttribute(m.game.id)}" data-idx="${idx}">
              <img src="${escapeAttribute(m.game.thumbnail || '/assets/logos/og-image.png')}" alt="" width="40" height="40" class="search-item-thumb">
              <div class="search-item-info">
                <div class="search-item-title">${m.highlightedTitle}</div>
                <div class="search-item-meta">
                  <span class="search-item-cat">${escapeHtml(m.game.category)}</span>
                  <span class="search-item-creator">by ${escapeHtml(m.game.creator)}</span>
                </div>
              </div>
              <div class="search-item-action" aria-hidden="true">
                <span>PLAY</span>
                <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="search-dropdown-footer" aria-hidden="true">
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
          const currentState = (typeof window !== 'undefined' ? window.history.state : null) || {};
          window.history.replaceState(currentState, '', query ? `/search?q=${encodeURIComponent(query)}` : '/search');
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

  // Responsive Sidebar Toggle (with backdrop, close button, focus transfer & Escape dismissal for <= 991px drawer)
  if (mobileToggle && sidebar) {
    let backdrop = document.getElementById('sidebar-backdrop');
    if (!backdrop && sidebar.parentNode) {
      backdrop = document.createElement('div');
      backdrop.id = 'sidebar-backdrop';
      backdrop.className = 'sidebar-backdrop';
      backdrop.setAttribute('aria-hidden', 'true');
      sidebar.parentNode.insertBefore(backdrop, sidebar);
    }
    const drawerCloseBtn = document.getElementById('sidebar-drawer-close');

    const closeSidebarDrawer = (restoreFocus = false) => {
      if (!sidebar.classList.contains('open')) return;
      sidebar.classList.remove('open');
      if (backdrop) backdrop.classList.remove('active');
      mobileToggle.setAttribute('aria-expanded', 'false');
      if (restoreFocus && typeof mobileToggle.focus === 'function') {
        try { mobileToggle.focus({ preventScroll: true }); } catch (_) {}
      }
    };

    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = sidebar.classList.toggle('open');
      if (backdrop) backdrop.classList.toggle('active', isOpen);
      mobileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) {
        const firstFocusable = sidebar.querySelector('a[href], button:not([disabled]), input:not([disabled])');
        if (firstFocusable && typeof firstFocusable.focus === 'function') {
          try { firstFocusable.focus({ preventScroll: true }); } catch (_) {}
        }
      }
    });

    if (drawerCloseBtn) {
      drawerCloseBtn.addEventListener('click', () => closeSidebarDrawer(true));
    }
    if (backdrop) {
      backdrop.addEventListener('click', () => closeSidebarDrawer(true));
    }

    if (window._nexoraSidebarEscHandler) {
      document.removeEventListener('keydown', window._nexoraSidebarEscHandler);
    }
    window._nexoraSidebarEscHandler = (e) => {
      if (e.key === 'Escape' && sidebar.classList.contains('open')) {
        e.preventDefault();
        closeSidebarDrawer(true);
      }
    };
    document.addEventListener('keydown', window._nexoraSidebarEscHandler);

    if (window._nexoraSidebarOutsideClickHandler) {
      document.removeEventListener('click', window._nexoraSidebarOutsideClickHandler);
    }
    window._nexoraSidebarOutsideClickHandler = (e) => {
      if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== mobileToggle && !mobileToggle.contains(e.target)) {
        closeSidebarDrawer(false);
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
    const langItems = Array.from(langDropdown.querySelectorAll('.lang-dropdown-item'));
    const setLangMenuOpen = (open, focusActive = false) => {
      langDropdown.style.display = open ? 'block' : 'none';
      langBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && focusActive) {
        const activeItem = langDropdown.querySelector('.lang-dropdown-item.active') || langItems[0];
        activeItem?.focus();
      }
    };

    langBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isVisible = langDropdown.style.display === 'block';
      setLangMenuOpen(!isVisible, false);
    });

    langBtn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        if (langDropdown.style.display !== 'block') {
          e.preventDefault();
          setLangMenuOpen(true, true);
        }
      }
    });

    langItems.forEach((item, idx) => {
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
        setLangMenuOpen(false, false);
        langBtn.focus();
      });

      item.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          setLangMenuOpen(false, false);
          langBtn.focus();
        } else if (e.key === 'Tab') {
          setLangMenuOpen(false, false);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          langItems[(idx + 1) % langItems.length]?.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          langItems[(idx - 1 + langItems.length) % langItems.length]?.focus();
        }
      });
    });

    const langContainer = langBtn.closest('.header-lang-container');
    if (langContainer) {
      langContainer.addEventListener('focusout', (e) => {
        if (!langContainer.contains(e.relatedTarget)) {
          setLangMenuOpen(false, false);
        }
      });
    }

    if (window._nexoraLangDropdownClickHandler) {
      document.removeEventListener('click', window._nexoraLangDropdownClickHandler);
    }
    window._nexoraLangDropdownClickHandler = (e) => {
      if (!langBtn.contains(e.target) && !langDropdown.contains(e.target)) {
        setLangMenuOpen(false, false);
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
        const isCurrent = it.getAttribute('data-locale') === detail.locale;
        it.classList.toggle('active', isCurrent);
        it.setAttribute('aria-checked', isCurrent ? 'true' : 'false');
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

/**
 * Observes OS Window Controls Overlay (WCO) titlebar geometry changes and updates
 * physical CSS clearance variables without macOS traffic-light or Windows caption collisions.
 */
export function initWindowControlsOverlay() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  const rootStyle = document.documentElement.style;
  const clearProps = () => {
    document.body.classList.remove('wco-active');
    rootStyle.removeProperty('--wco-h');
    rootStyle.removeProperty('--wco-x');
    rootStyle.removeProperty('--wco-width');
    rootStyle.removeProperty('--wco-pad-left');
    rootStyle.removeProperty('--wco-pad-right');
    rootStyle.removeProperty('--wco-header-pad-left');
    rootStyle.removeProperty('--wco-header-pad-right');
    rootStyle.removeProperty('--wco-sidebar-pad-top');
  };

  if (typeof navigator === 'undefined' || !('windowControlsOverlay' in navigator)) {
    document.body.classList.remove('wco-hidden');
    clearProps();
    return;
  }

  const wco = navigator.windowControlsOverlay;
  const updateGeometry = () => {
    const isVisible = Boolean(wco && wco.visible);
    document.body.classList.toggle('wco-active', isVisible);
    document.body.classList.toggle('wco-hidden', !isVisible);

    if (!isVisible) {
      clearProps();
      return;
    }

    const rect = wco.getTitlebarAreaRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    const rx = Math.max(0, Math.round(rect.x || 0));
    const rw = Math.max(0, Math.round(rect.width || vw));
    const rh = Math.max(40, Math.round(rect.height || 40));
    const safeRightEdge = rx + rw;
    const rawPadLeft = Math.max(16, rx + 8);
    const rawPadRight = Math.max(16, Math.round(vw - safeRightEdge) + 12);

    rootStyle.setProperty('--wco-h', `${rh}px`);
    rootStyle.setProperty('--wco-x', `${rx}px`);
    rootStyle.setProperty('--wco-width', `${rw}px`);
    rootStyle.setProperty('--wco-pad-left', `${rawPadLeft}px`);
    rootStyle.setProperty('--wco-pad-right', `${rawPadRight}px`);

    const topHeader = document.querySelector('.top-header');
    let headerPadLeft = rawPadLeft;
    let headerPadRight = rawPadRight;
    if (topHeader) {
      const hdrRect = topHeader.getBoundingClientRect();
      if (hdrRect.width > 0) {
        const leftOverlap = Math.max(0, rx - hdrRect.left);
        const rightOverlap = Math.max(0, hdrRect.right - safeRightEdge);
        headerPadLeft = Math.max(16, Math.round(leftOverlap > 0 ? leftOverlap + 8 : 16));
        headerPadRight = Math.max(16, Math.round(rightOverlap > 0 ? rightOverlap + 12 : 16));
      }
    }
    rootStyle.setProperty('--wco-header-pad-left', `${headerPadLeft}px`);
    rootStyle.setProperty('--wco-header-pad-right', `${headerPadRight}px`);

    const sidebarEl = document.getElementById('sidebar-node');
    let sidebarPadTop = 24;
    if (sidebarEl) {
      const sbStyle = window.getComputedStyle(sidebarEl);
      if (sbStyle.display !== 'none' && sbStyle.position !== 'fixed') {
        const sbRect = sidebarEl.getBoundingClientRect();
        const overlapsLeftControls = rx > 0 && sbRect.left < rx;
        const overlapsRightControls = safeRightEdge < vw && sbRect.right > safeRightEdge;
        if (overlapsLeftControls || overlapsRightControls) {
          sidebarPadTop = Math.max(24, rh + 16);
        } else {
          sidebarPadTop = Math.max(24, rh + 12);
        }
      }
    }
    rootStyle.setProperty('--wco-sidebar-pad-top', `${sidebarPadTop}px`);
  };

  if (window._nexoraWcoGeometryHandler) {
    try { wco.removeEventListener('geometrychange', window._nexoraWcoGeometryHandler); } catch (_) {}
  }
  if (window._nexoraWcoResizeHandler) {
    window.removeEventListener('resize', window._nexoraWcoResizeHandler);
  }
  window._nexoraWcoGeometryHandler = updateGeometry;
  window._nexoraWcoResizeHandler = updateGeometry;
  wco.addEventListener('geometrychange', window._nexoraWcoGeometryHandler);
  window.addEventListener('resize', window._nexoraWcoResizeHandler, { passive: true });
  updateGeometry();
}
