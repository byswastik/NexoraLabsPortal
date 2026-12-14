import { GAMES_DATABASE } from '../metadata/games-db.js';
import { fuzzySearch } from '../utils/fuzzySearch.js';
import { showToast } from './Toast.js';
import { XPManager } from '../utils/xpManager.js';
import { QuestManager } from '../utils/questManager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n, SUPPORTED_LOCALES } from '../utils/i18n.js';
import { announcer } from '../utils/a11y.js';

export function normalizeThemeName(rawTheme) {
  if (!rawTheme || rawTheme === 'sunlit' || rawTheme === 'hyperpop') return 'sunlit';
  if (rawTheme === 'oled' || ['cyan', 'matrix', 'cyberpunk', 'synthwave', 'oceanic', 'frost'].includes(rawTheme)) {
    return rawTheme === 'oled' ? 'oled' : (rawTheme === 'cyan' ? 'sunlit' : 'oled');
  }
  return 'sunlit';
}

export function renderHeader(searchValue = '', activePath = '/') {
  let savedTheme = 'sunlit';
  try {
    if (typeof localStorage !== 'undefined') {
      savedTheme = normalizeThemeName(localStorage.getItem('nexora_theme'));
    }
  } catch (_) {}

  const hasUnclaimedQuests = typeof QuestManager !== 'undefined' && QuestManager.getQuests().some(q => q.progress >= q.target && !q.claimed);
  const isSynthPlaying = typeof window !== 'undefined' && window.synthDrone ? window.synthDrone.isPlaying : false;

  const currentLocaleKey = typeof i18n !== 'undefined' ? i18n.getLocale() : 'en';
  const currentLocale = (typeof SUPPORTED_LOCALES !== 'undefined' && SUPPORTED_LOCALES[currentLocaleKey]) || { code: 'en', name: 'English', flag: '🇺🇸', label: 'EN' };
  const searchPlaceholder = (typeof i18n !== 'undefined' && i18n.t('header.search_placeholder')) || 'Search games...';
  const questsText = (typeof i18n !== 'undefined' && i18n.t('header.quests')) || 'Quests';
  const shuffleText = (typeof i18n !== 'undefined' && i18n.t('header.shuffle')) || 'Shuffle';
  const installText = (typeof i18n !== 'undefined' && i18n.t('header.install')) || 'Install';
  const selectLangTitle = (typeof i18n !== 'undefined' && i18n.t('header.select_language')) || 'Select Language';
  const byogText = (typeof i18n !== 'undefined' && i18n.t('header.byog')) || 'AI Game';
  const byogTitle = (typeof i18n !== 'undefined' && i18n.t('header.byog_title')) || 'Drop & Play AI HTML Games';
  const themeAria = (typeof i18n !== 'undefined' && i18n.t('header.theme_aria')) || 'Color Theme';
  const sunlitText = (typeof i18n !== 'undefined' && i18n.t('header.theme_sunlit')) || 'Sunlit';
  const oledText = (typeof i18n !== 'undefined' && i18n.t('header.theme_oled')) || 'OLED';
  const audioText = (typeof i18n !== 'undefined' && i18n.t('header.audio')) || 'Audio';
  const audioTitle = (typeof i18n !== 'undefined' && i18n.t('header.audio_title')) || 'Toggle Ambient Music';
  const onText = (typeof i18n !== 'undefined' && i18n.t('header.on')) || 'ON';
  const offText = (typeof i18n !== 'undefined' && i18n.t('header.off')) || 'OFF';
  const lvlText = (typeof i18n !== 'undefined' && i18n.t('header.lvl')) || 'LVL';
  const menuAria = (typeof i18n !== 'undefined' && i18n.t('header.menu_aria')) || 'Open Vault & Menu';
  const quickCatsAria = (typeof i18n !== 'undefined' && i18n.t('header.quick_categories_aria')) || 'Quick Categories';
  const searchAria = (typeof i18n !== 'undefined' && i18n.t('header.search_aria')) || 'Search Games';
  const searchSuggestionsAria = (typeof i18n !== 'undefined' && i18n.t('header.search_suggestions_aria')) || 'Search Suggestions';
  const shuffleTitle = (typeof i18n !== 'undefined' && i18n.t('header.shuffle_title')) || 'Play a Random Game';
  const questsTitle = (typeof i18n !== 'undefined' && i18n.t('header.quests_title')) || 'Daily Quests & Streak';
  const vaultTitle = (typeof i18n !== 'undefined' && i18n.t('header.vault_title')) || 'Player Profile & Vault';
  const installTitle = (typeof i18n !== 'undefined' && i18n.t('header.install_title')) || 'Install NexoraPlay App';

  const navLinks = [
    { href: '/', key: 'navigation.home', label: i18n.t('navigation.home') || 'Home' },
    { href: '/explore', key: 'navigation.made_with_ai', label: i18n.t('navigation.made_with_ai') || 'Made with AI' },
    { href: '/category/racing', key: 'navigation.racing', label: i18n.t('navigation.racing') || 'Racing' },
    { href: '/category/action', key: 'navigation.action', label: i18n.t('navigation.action') || 'Action' },
    { href: '/category/puzzle', key: 'navigation.puzzle', label: i18n.t('navigation.puzzle') || 'Puzzle' },
    { href: '/category/arcade', key: 'navigation.arcade', label: i18n.t('navigation.arcade') || 'Arcade' },
    { href: '/category/2-player', key: 'navigation.two_player', label: i18n.t('navigation.two_player') || '2-Player' }
  ];

  const rank = typeof XPManager !== 'undefined' ? XPManager.getCurrentRank() : { level: 1 };
  const prefsText = (typeof i18n !== 'undefined' && i18n.t('header.prefs')) || 'Preferences';
  const prefsAria = (typeof i18n !== 'undefined' && i18n.t('header.prefs_aria')) || 'Theme, Language & Audio Preferences';
  const cmdPaletteAria = (typeof i18n !== 'undefined' && i18n.t('header.command_palette_aria')) || 'Quick search and commands';
  const dailyText = (typeof i18n !== 'undefined' && i18n.t('header.daily')) || questsText;
  const aiLabText = (typeof i18n !== 'undefined' && i18n.t('navigation.ai_lab')) || 'AI Lab';

  return `
    <header class="top-header">
      <div class="header-left-group">
        <a href="/" data-link class="brand-logo-link" dir="ltr">
          <img src="/assets/logo-sm.webp" alt="" width="28" height="28" class="brand-logo-img" decoding="async">
          <span class="brand-wordmark">Nexora<span class="brand-wordmark-accent">Play</span></span>
        </a>

        <nav class="header-nav-links" aria-label="${escapeAttribute(quickCatsAria)}">
          ${navLinks.map(link => {
            const isActive = activePath === link.href;
            return `<a href="${link.href}" data-link data-nav-i18n="${escapeAttribute(link.key)}" class="header-nav-pill ${isActive ? 'active' : ''}"${isActive ? ' aria-current="page"' : ''}>${escapeHtml(link.label)}</a>`;
          }).join('')}
        </nav>
      </div>

      <form class="search-container" id="global-search-form" autocomplete="off">
        <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
        </svg>
        <div class="search-input-wrap">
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
            aria-label="${escapeAttribute(searchAria)}"
            maxlength="64"
          />
          <button type="button" id="header-cmd-palette-btn" class="search-hotkey" aria-label="${escapeAttribute(cmdPaletteAria)}" aria-haspopup="dialog" aria-expanded="false" aria-controls="command-palette-modal" title="${escapeAttribute(cmdPaletteAria)}">/</button>
          <div id="header-search-dropdown" class="header-search-dropdown hidden" role="listbox" aria-label="${escapeAttribute(searchSuggestionsAria)}"></div>
        </div>
      </form>

      <div class="header-right-section">
        <button type="button" id="header-quests-badge" class="header-action-btn header-quests-btn" aria-label="${escapeAttribute(questsTitle)}" aria-haspopup="dialog" aria-expanded="false" aria-controls="daily-quests-modal" title="${escapeAttribute(questsTitle)}">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>
          <span class="quests-label">${escapeHtml(dailyText)}</span>
          <span id="quests-unclaimed-dot" class="quests-unclaimed-dot${hasUnclaimedQuests ? '' : ' hidden'}" aria-hidden="true"></span>
        </button>

        <button type="button" id="header-byog-btn" class="header-action-btn header-byog-btn" aria-label="${escapeAttribute(byogTitle)}" aria-haspopup="dialog" aria-expanded="false" aria-controls="cartridge-studio-modal" title="${escapeAttribute(byogTitle)}">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
          <span class="byog-label">${escapeHtml(aiLabText)}</span>
        </button>

        <div class="header-prefs-container">
          <button type="button" id="header-prefs-btn" class="header-action-btn header-prefs-btn" aria-label="${escapeAttribute(prefsAria)}" aria-haspopup="dialog" aria-expanded="false" aria-controls="header-prefs-popover" title="${escapeAttribute(prefsAria)}">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z"/></svg>
            <span class="prefs-code-label">${currentLocale.label || currentLocale.code.toUpperCase()}</span>
          </button>

          <div id="header-prefs-popover" class="header-prefs-popover hidden" role="dialog" aria-label="${escapeAttribute(prefsAria)}">
            <div class="prefs-section">
              <div class="prefs-section-label">${escapeHtml(themeAria)}</div>
              <div class="theme-switcher-grid" id="header-theme-grid" role="radiogroup" aria-label="${escapeAttribute(themeAria)}">
                <button type="button" class="theme-dot ${savedTheme === 'sunlit' ? 'active' : ''}" data-theme="sunlit" title="${escapeAttribute(sunlitText)}" role="radio" aria-checked="${savedTheme === 'sunlit' ? 'true' : 'false'}" tabindex="${savedTheme === 'sunlit' ? '0' : '-1'}" aria-label="${escapeAttribute(sunlitText)}">
                  <span aria-hidden="true">☀️</span>
                  <span class="theme-label-text" data-theme-label="sunlit">${escapeHtml(sunlitText)}</span>
                </button>
                <button type="button" class="theme-dot ${savedTheme === 'oled' ? 'active' : ''}" data-theme="oled" title="${escapeAttribute(oledText)}" role="radio" aria-checked="${savedTheme === 'oled' ? 'true' : 'false'}" tabindex="${savedTheme === 'oled' ? '0' : '-1'}" aria-label="${escapeAttribute(oledText)}">
                  <span aria-hidden="true">🌙</span>
                  <span class="theme-label-text" data-theme-label="oled">${escapeHtml(oledText)}</span>
                </button>
              </div>
            </div>

            <div class="prefs-section">
              <div class="prefs-section-label">${escapeHtml(audioText)}</div>
              <button type="button" id="header-synth-btn" class="header-action-btn synth-btn-inner ${isSynthPlaying ? 'active' : ''}" aria-label="${escapeAttribute(audioTitle)}" aria-pressed="${isSynthPlaying ? 'true' : 'false'}" title="${escapeAttribute(audioTitle)}">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
                <span class="synth-label">${escapeHtml(audioText)}</span>
                <span class="synth-status-text" id="header-synth-text">${escapeHtml(isSynthPlaying ? onText : offText)}</span>
              </button>
            </div>

            <div class="prefs-section header-lang-container">
              <div class="prefs-section-label">${escapeHtml(selectLangTitle)}</div>
              <button type="button" id="header-lang-btn" class="header-action-btn lang-pill" aria-label="${escapeAttribute(selectLangTitle)}" aria-haspopup="menu" aria-expanded="false" aria-controls="header-lang-dropdown" title="${escapeAttribute(selectLangTitle)}">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
                <span class="lang-code-text">${currentLocale.flag} ${currentLocale.name}</span>
              </button>
              <div id="header-lang-dropdown" class="header-lang-dropdown hidden" role="menu" aria-label="${escapeAttribute(selectLangTitle)}">
                ${Object.values(SUPPORTED_LOCALES).map(loc => `
                  <button type="button" class="lang-dropdown-item ${loc.code === currentLocaleKey ? 'active' : ''}" role="menuitemradio" aria-checked="${loc.code === currentLocaleKey ? 'true' : 'false'}" data-locale="${loc.code}">
                    <span class="lang-flag" aria-hidden="true">${loc.flag}</span>
                    <span class="lang-name">${loc.name}</span>
                    <span class="lang-code">${loc.code.toUpperCase()}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <button type="button" id="header-vault-btn" class="header-action-btn header-profile-btn" aria-label="${escapeAttribute(vaultTitle)}" aria-expanded="false" aria-controls="sidebar-node" title="${escapeAttribute(vaultTitle)}">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
          <span class="vault-lvl-label">${escapeHtml(lvlText)} ${rank.level}</span>
        </button>

        <button type="button" id="header-install-btn" class="header-action-btn pwa-install-pill hidden" title="${escapeAttribute(installTitle)}" aria-label="${escapeAttribute(installTitle)}">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>
          <span class="install-label">${escapeHtml(installText)}</span>
        </button>
      </div>
    </header>
  `;
}

export function updateHeaderActive(path = '/') {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('.header-nav-pill[data-link]').forEach(link => {
    const href = link.getAttribute('href');
    const isActive = href === path;
    link.classList.toggle('active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

export function initHeader(routerInstance) {
  initWindowControlsOverlay();
  const searchForm = document.getElementById('global-search-form');
  const searchInput = document.getElementById('global-search-input');
  const mobileToggle = document.getElementById('mobile-toggle-btn');
  const vaultBtn = document.getElementById('header-vault-btn');
  const sidebar = document.getElementById('sidebar-node');

  const cmdPaletteBtn = document.getElementById('header-cmd-palette-btn');
  if (cmdPaletteBtn) {
    cmdPaletteBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (window.commandPalette) window.commandPalette.open();
      else if (typeof window.openCommandPalette === 'function') window.openCommandPalette();
    });
  }

  // Preferences Popover (consolidates Theme + Audio + Language cleanly)
  const prefsBtn = document.getElementById('header-prefs-btn');
  const prefsPopover = document.getElementById('header-prefs-popover');
  if (prefsBtn && prefsPopover) {
    const setPrefsOpen = (open) => {
      prefsPopover.classList.toggle('hidden', !open);
      prefsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    prefsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setPrefsOpen(prefsPopover.classList.contains('hidden'));
    });
    if (window._nexoraPrefsOutsideHandler) {
      document.removeEventListener('click', window._nexoraPrefsOutsideHandler);
    }
    window._nexoraPrefsOutsideHandler = (e) => {
      if (!prefsPopover.classList.contains('hidden') && !prefsPopover.contains(e.target) && !prefsBtn.contains(e.target)) {
        setPrefsOpen(false);
      }
    };
    document.addEventListener('click', window._nexoraPrefsOutsideHandler);
    if (window._nexoraPrefsEscHandler) {
      document.removeEventListener('keydown', window._nexoraPrefsEscHandler);
    }
    window._nexoraPrefsEscHandler = (e) => {
      if (e.key === 'Escape' && !prefsPopover.classList.contains('hidden')) {
        setPrefsOpen(false);
        prefsBtn.focus();
      }
    };
    document.addEventListener('keydown', window._nexoraPrefsEscHandler);
  }

  // Ambient Synth Toggle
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
          synthText.textContent = i18n.t('header.on') || 'ON';
          showToast(i18n.t('header.synth_on_toast') || 'Ambient synth activated');
        } else {
          window.synthDrone.stop();
          synthBtn.classList.remove('active');
          synthBtn.setAttribute('aria-pressed', 'false');
          synthText.textContent = i18n.t('header.off') || 'OFF';
          showToast(i18n.t('header.synth_off_toast') || 'Ambient synth silenced');
        }
      }
    });
  }

  // Two Master Themes (Sunlit Playground / Midnight OLED)
  const themeDots = Array.from(document.querySelectorAll('.theme-dot'));
  const syncThemeAttributes = (themeName) => {
    const normalized = normalizeThemeName(themeName);
    document.body.classList.forEach(cls => {
      if (cls.startsWith('theme-')) document.body.classList.remove(cls);
    });
    document.body.classList.add(`theme-${normalized}`);
    document.documentElement.setAttribute('data-theme', normalized);
    document.body.setAttribute('data-theme', normalized);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', normalized === 'oled' ? '#0b0d12' : '#f4f6fb');
  };

  let initialTheme = 'sunlit';
  try {
    initialTheme = normalizeThemeName(localStorage.getItem('nexora_theme'));
  } catch (_) {}
  syncThemeAttributes(initialTheme);
  themeDots.forEach(d => {
    const isSelected = d.getAttribute('data-theme') === initialTheme;
    d.classList.toggle('active', isSelected);
    d.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    d.setAttribute('tabindex', isSelected ? '0' : '-1');
  });

  const applyThemeSelection = (dot, moveFocus = false) => {
    const selectedTheme = normalizeThemeName(dot.getAttribute('data-theme'));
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

    if (moveFocus) dot.focus();
    const themeLabel = dot.getAttribute('title') || selectedTheme.toUpperCase();
    showToast(`Theme: ${themeLabel}`);
    try {
      QuestManager.recordThemeSwitch();
    } catch (_) {}
  };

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

  const byogBtn = document.getElementById('header-byog-btn');
  if (byogBtn) {
    byogBtn.addEventListener('click', () => {
      if (window.cartridgeStudioModal) window.cartridgeStudioModal.open();
      else if (typeof window.openCartridgeStudio === 'function') window.openCartridgeStudio();
    });
  }

  const questsBadge = document.getElementById('header-quests-badge');
  if (questsBadge) {
    questsBadge.addEventListener('click', () => {
      if (window.dailyQuestsModal) window.dailyQuestsModal.open();
      else if (typeof window.openDailyQuests === 'function') window.openDailyQuests();
    });
  }

  const updateQuestNotificationDot = () => {
    const dot = document.getElementById('quests-unclaimed-dot');
    if (dot && typeof QuestManager !== 'undefined') {
      const hasUnclaimed = QuestManager.getQuests().some(q => q.progress >= q.target && !q.claimed);
      dot.classList.toggle('hidden', !hasUnclaimed);
    }
  };
  if (window._nexoraQuestUpdateHandler) {
    window.removeEventListener('nexora_quests_updated', window._nexoraQuestUpdateHandler);
  }
  window._nexoraQuestUpdateHandler = updateQuestNotificationDot;
  window.addEventListener('nexora_quests_updated', window._nexoraQuestUpdateHandler);

  // Instant Shuffle Navigation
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

  // Fuzzy Search Dropdown & Keyboard Navigation
  const searchDropdown = document.getElementById('header-search-dropdown');
  let selectedIndex = -1;
  let currentMatches = [];

  const hideDropdown = () => {
    if (searchDropdown) {
      searchDropdown.classList.add('hidden');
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
    if (searchInput) searchInput.setAttribute('aria-activedescendant', activeOptId);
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

    searchDropdown.classList.remove('hidden');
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
          hideDropdown();
          const currentState = (typeof window !== 'undefined' ? window.history.state : null) || {};
          window.history.replaceState(currentState, '', query ? `/search?q=${encodeURIComponent(query)}` : '/search');
          if (routerInstance.currentView && typeof routerInstance.currentView.updateSearch === 'function') {
            routerInstance.currentView.updateSearch(query);
          }
        } else {
          renderDropdown(query);
        }
      }, 180);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (searchDropdown && !searchDropdown.classList.contains('hidden') && currentMatches.length > 0) {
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

    if (window._nexoraSearchDropdownClickHandler) {
      document.removeEventListener('click', window._nexoraSearchDropdownClickHandler);
    }
    window._nexoraSearchDropdownClickHandler = (e) => {
      if (!searchForm.contains(e.target)) hideDropdown();
    };
    document.addEventListener('click', window._nexoraSearchDropdownClickHandler);
  }

  // Slide-Over Vault / Menu Drawer (#sidebar-node)
  if (sidebar) {
    let backdrop = document.getElementById('sidebar-backdrop');
    if (!backdrop && sidebar.parentNode) {
      backdrop = document.createElement('div');
      backdrop.id = 'sidebar-backdrop';
      backdrop.className = 'sidebar-backdrop';
      backdrop.setAttribute('aria-hidden', 'true');
      sidebar.parentNode.insertBefore(backdrop, sidebar);
    }
    const drawerCloseBtn = document.getElementById('sidebar-drawer-close');
    let lastDrawerOpener = null;

    const closeDrawer = (restoreFocus = false) => {
      if (!sidebar.classList.contains('open')) return;
      sidebar.classList.remove('open');
      if (backdrop) backdrop.classList.remove('open');
      if (vaultBtn) vaultBtn.setAttribute('aria-expanded', 'false');
      const targetBtn = lastDrawerOpener || vaultBtn;
      if (restoreFocus && targetBtn && typeof targetBtn.focus === 'function') {
        try { targetBtn.focus({ preventScroll: true }); } catch (_) {}
      }
    };

    const toggleDrawer = (triggerBtn) => {
      lastDrawerOpener = triggerBtn;
      const isOpen = sidebar.classList.toggle('open');
      if (backdrop) backdrop.classList.toggle('open', isOpen);
      if (vaultBtn) vaultBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) {
        const firstFocusable = sidebar.querySelector('a[href], button:not([disabled]), input:not([disabled])');
        if (firstFocusable && typeof firstFocusable.focus === 'function') {
          try { firstFocusable.focus({ preventScroll: true }); } catch (_) {}
        }
      }
    };

    if (vaultBtn) vaultBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleDrawer(vaultBtn); });
    if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', () => closeDrawer(true));
    if (backdrop) backdrop.addEventListener('click', () => closeDrawer(true));

    if (window._nexoraSidebarEscHandler) {
      document.removeEventListener('keydown', window._nexoraSidebarEscHandler);
    }
    window._nexoraSidebarEscHandler = (e) => {
      if (e.key === 'Escape' && sidebar.classList.contains('open')) {
        if (
          e.defaultPrevented ||
          document.getElementById('nexora-reset-confirm-modal') ||
          document.getElementById('profile-modal') ||
          document.querySelector('#nexora-consent-modal:not(.hidden), #daily-quests-modal.show, #command-palette-modal.show, #cartridge-studio-modal:not(.hidden)')
        ) return;
        e.preventDefault();
        closeDrawer(true);
      }
    };
    document.addEventListener('keydown', window._nexoraSidebarEscHandler);

    if (window._nexoraSidebarOutsideClickHandler) {
      document.removeEventListener('click', window._nexoraSidebarOutsideClickHandler);
    }
    window._nexoraSidebarOutsideClickHandler = (e) => {
      const hitTrigger = Boolean(vaultBtn && vaultBtn.contains(e.target));
      if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && !hitTrigger) {
        closeDrawer(false);
      }
    };
    document.addEventListener('click', window._nexoraSidebarOutsideClickHandler);
  }

  // Reactive PWA Install Button
  const installBtn = document.getElementById('header-install-btn');
  if (installBtn) {
    const updateInstallVisibility = () => {
      const canInstall = typeof window.nexoraCanInstallPwa === 'function' && window.nexoraCanInstallPwa();
      installBtn.classList.toggle('hidden', !canInstall);
    };
    updateInstallVisibility();
    if (window._nexoraPwaInstallableHandler) window.removeEventListener('nexora_pwa_installable', window._nexoraPwaInstallableHandler);
    if (window._nexoraAppInstalledHandler) window.removeEventListener('appinstalled', window._nexoraAppInstalledHandler);
    window._nexoraPwaInstallableHandler = updateInstallVisibility;
    window._nexoraAppInstalledHandler = () => installBtn.classList.add('hidden');
    window.addEventListener('nexora_pwa_installable', window._nexoraPwaInstallableHandler);
    window.addEventListener('appinstalled', window._nexoraAppInstalledHandler);
    installBtn.addEventListener('click', () => {
      if (typeof window.nexoraPromptInstall === 'function') window.nexoraPromptInstall();
    });
  }

  // Language Selector Dropdown
  const langBtn = document.getElementById('header-lang-btn');
  const langDropdown = document.getElementById('header-lang-dropdown');
  if (langBtn && langDropdown) {
    const langItems = Array.from(langDropdown.querySelectorAll('.lang-dropdown-item'));
    const setLangMenuOpen = (open, focusActive = false) => {
      langDropdown.classList.toggle('hidden', !open);
      langBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && focusActive) {
        const activeItem = langDropdown.querySelector('.lang-dropdown-item.active') || langItems[0];
        activeItem?.focus();
      }
    };

    langBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isVisible = !langDropdown.classList.contains('hidden');
      setLangMenuOpen(!isVisible, false);
    });

    langBtn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        if (langDropdown.classList.contains('hidden')) {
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
          if (routerInstance && typeof routerInstance.localizePath === 'function') {
            const rawPath = window.location.pathname;
            const { cleanPath } = routerInstance._decomposeLocalePath(rawPath);
            const localized = routerInstance.localizePath(cleanPath, targetLocale);
            const currentFull = rawPath + window.location.search + window.location.hash;
            const targetFull = localized + window.location.search + window.location.hash;
            if (currentFull !== targetFull) routerInstance.navigateTo(targetFull, { replace: true });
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
        if (!langContainer.contains(e.relatedTarget)) setLangMenuOpen(false, false);
      });
    }

    if (window._nexoraLangDropdownClickHandler) {
      document.removeEventListener('click', window._nexoraLangDropdownClickHandler);
    }
    window._nexoraLangDropdownClickHandler = (e) => {
      if (!langBtn.contains(e.target) && !langDropdown.contains(e.target)) setLangMenuOpen(false, false);
    };
    document.addEventListener('click', window._nexoraLangDropdownClickHandler);
  }

  // Reactive Locale UI Updates
  const handleLocaleChange = (e) => {
    const detail = e.detail || {};
    const loc = SUPPORTED_LOCALES[detail.locale] || SUPPORTED_LOCALES.en;
    if (langBtn) {
      const codeSpan = langBtn.querySelector('.lang-code-text');
      if (codeSpan) codeSpan.textContent = `${loc.flag} ${loc.name}`;
    }
    const prefsCode = document.querySelector('.prefs-code-label');
    if (prefsCode) prefsCode.textContent = loc.label || loc.code.toUpperCase();
    if (langDropdown) {
      langDropdown.querySelectorAll('.lang-dropdown-item').forEach(it => {
        const isCurrent = it.getAttribute('data-locale') === detail.locale;
        it.classList.toggle('active', isCurrent);
        it.setAttribute('aria-checked', isCurrent ? 'true' : 'false');
      });
    }
    if (searchInput) searchInput.placeholder = i18n.t('header.search_placeholder') || 'Search instant games...';
    document.querySelectorAll('.header-nav-pill[data-nav-i18n]').forEach(pill => {
      const key = pill.getAttribute('data-nav-i18n');
      if (key) pill.textContent = i18n.t(key) || pill.textContent;
    });
    const byogLabel = document.querySelector('.byog-label');
    if (byogLabel) byogLabel.textContent = i18n.t('navigation.ai_lab') || 'AI Lab';
    const questsLabel = document.querySelector('.quests-label');
    if (questsLabel) questsLabel.textContent = i18n.t('header.daily') || 'Daily';
    const shuffleLabel = document.querySelector('.shuffle-label');
    if (shuffleLabel) shuffleLabel.textContent = i18n.t('header.shuffle') || 'Shuffle';
    const installLabel = document.querySelector('.install-label');
    if (installLabel) installLabel.textContent = i18n.t('header.install') || 'Install';
    const sunlitLabel = document.querySelector('[data-theme-label="sunlit"]');
    if (sunlitLabel) sunlitLabel.textContent = i18n.t('header.theme_sunlit') || 'Sunlit';
    const oledLabel = document.querySelector('[data-theme-label="oled"]');
    if (oledLabel) oledLabel.textContent = i18n.t('header.theme_oled') || 'OLED';
    const synthLabel = document.querySelector('.synth-label');
    if (synthLabel) synthLabel.textContent = i18n.t('header.audio') || 'Audio';
    if (synthText) {
      const synthActive = Boolean(typeof window !== 'undefined' && window.synthDrone && window.synthDrone.isPlaying);
      synthText.textContent = synthActive ? (i18n.t('header.on') || 'ON') : (i18n.t('header.off') || 'OFF');
    }
    const vaultLvlLabel = document.querySelector('.vault-lvl-label');
    if (vaultLvlLabel && typeof XPManager !== 'undefined') {
      const currentRank = XPManager.getCurrentRank();
      vaultLvlLabel.textContent = `${i18n.t('header.lvl') || 'LVL'} ${currentRank.level}`;
    }
  };

  if (window._nexoraLocaleChangeHandler) window.removeEventListener('nexora:locale_change', window._nexoraLocaleChangeHandler);
  window._nexoraLocaleChangeHandler = handleLocaleChange;
  window.addEventListener('nexora:locale_change', window._nexoraLocaleChangeHandler);
}

export function initWindowControlsOverlay() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const rootStyle = document.documentElement.style;
  const clearProps = () => {
    document.body.classList.remove('wco-active');
    ['--wco-h', '--wco-x', '--wco-width', '--wco-pad-left', '--wco-pad-right'].forEach(p => rootStyle.removeProperty(p));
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
    if (!isVisible) { clearProps(); return; }
    const rect = wco.getTitlebarAreaRect();
    const rh = Math.max(40, Math.round(rect.height || 40));
    rootStyle.setProperty('--wco-h', `${rh}px`);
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
