import { GAMES_DATABASE } from '../metadata/games-db.js';
import { fuzzySearch } from '../utils/fuzzySearch.js';
import { showToast } from './Toast.js';
import { XPManager } from '../utils/xpManager.js';

export function renderHeader(searchValue = '') {
  const savedTheme = localStorage.getItem('nexora_theme') || 'cyan';
  const getThemeActive = (themeName) => savedTheme === themeName ? 'active' : '';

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
            placeholder="Scan catalog..." 
            value="${searchValue}"
            aria-label="Search Games"
            style="width: 100%; padding-right: 60px;"
          />
          <span class="search-hotkey" style="position: absolute; right: 12px; font-size: 0.65rem; color: var(--text-dim); background: rgba(255,255,255,0.05); padding: 2px 6px; border-radius: 4px; pointer-events: none; border: 1px solid rgba(255,255,255,0.1); font-family: monospace;">Ctrl K</span>
          <div id="header-search-dropdown" class="header-search-dropdown" style="display: none;"></div>
        </div>
      </form>
      <button id="header-cmd-palette-btn" class="control-btn" style="margin-left: 12px;" aria-label="Command Palette">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
      </button>

      <button id="header-quests-badge" class="control-btn" style="margin-left: 12px; position: relative;" aria-label="Quests">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>
        <span style="position: absolute; top: -5px; right: -5px; background: var(--accent-magenta); color: white; font-size: 0.6rem; padding: 2px 4px; border-radius: 4px; font-weight: bold;">!</span>
      </button>

      <!-- Mystery Shuffle Roulette Button -->
      <button id="header-mystery-shuffle-btn" class="control-btn mystery-shuffle-btn" style="margin-left: 12px;" aria-label="Mystery Shuffle" title="Mystery Shuffle: Spin to play a random game!">
        <span class="shuffle-dice">🎲</span>
        <span class="shuffle-text">MYSTERY SHUFFLE</span>
      </button>

      <!-- Theme Switcher & Status Indicators -->
      <div class="header-right-section">
        <!-- Cyber Synth Link Node -->
        <div class="synth-node-wrapper">
          <span class="header-label">SYNTH LINK</span>
          <button id="header-synth-btn" class="control-btn ${localStorage.getItem('nexora_global_mute') === 'false' ? 'active' : ''}" title="Toggle Synth Link Sound & Drone">
            <div class="synth-btn-inner">
              <canvas id="synth-canvas" width="40" height="20" style="margin-right: 8px;"></canvas>
              <span class="synth-status-text" id="header-synth-text">
                ${localStorage.getItem('nexora_global_mute') === 'false' ? 'ON' : 'OFF'}
              </span>
            </div>
          </button>
        </div>

        <!-- Glowing theme dot selector grid -->
        <div class="theme-switcher-grid">
          <span class="header-label">THEME</span>
          <button class="theme-dot ${getThemeActive('cyan')}" data-theme="cyan" style="background: hsl(185, 100%, 50%);" title="Neon Cyan" role="button" tabindex="0" aria-label="Neon Cyan"></button>
          <button class="theme-dot ${getThemeActive('matrix')}" data-theme="matrix" style="background: hsl(120, 100%, 45%);" title="Matrix Green" role="button" tabindex="0" aria-label="Matrix Green"></button>
          <button class="theme-dot ${getThemeActive('cyberpunk')}" data-theme="cyberpunk" style="background: hsl(50, 100%, 50%);" title="Cyberpunk Yellow" role="button" tabindex="0" aria-label="Cyberpunk Yellow"></button>
          <button class="theme-dot ${getThemeActive('synthwave')}" data-theme="synthwave" style="background: hsl(325, 100%, 50%);" title="Synthwave Pink" role="button" tabindex="0" aria-label="Synthwave Pink"></button>
          <button class="theme-dot ${getThemeActive('oceanic')}" data-theme="oceanic" style="background: hsl(210, 100%, 50%);" title="Oceanic Blue" role="button" tabindex="0" aria-label="Oceanic Blue"></button>
          <button class="theme-dot ${getThemeActive('frost')}" data-theme="frost" style="background: hsl(195, 100%, 80%);" title="Frost White" role="button" tabindex="0" aria-label="Frost White"></button>
        </div>

        <div class="portal-status-badge" id="header-status-badge">
          <span class="status-dot" id="header-status-dot"></span>
          <span id="header-status-text">PORTAL ONLINE</span>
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
        const isMuted = localStorage.getItem('nexora_global_mute') === 'true';
        if (isMuted) {
          window.synthDrone.start();
          synthBtn.classList.add('active');
          synthText.textContent = 'ON';
          showToast('🎧 NEURAL SYNTH-LINK ONLINE: AMBIENT DRONE ACTIVATED 🎧');
        } else {
          window.synthDrone.stop();
          synthBtn.classList.remove('active');
          synthText.textContent = 'OFF';
          showToast('Muted: Synth-Link connection dropped.');
        }
        
        // Broadcast mute change events to active game frames if loaded
        const iframe = document.getElementById('nexora-game-frame');
        if (iframe && iframe.contentWindow) {
          const currentlyMuted = localStorage.getItem('nexora_global_mute') === 'true';
          iframe.contentWindow.postMessage({
            type: 'NEXORA_SDK_MUTE_TOGGLE',
            payload: { isMuted: currentlyMuted }
          }, '*');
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
          if (window.commandPalette) window.commandPalette.open();
      });
  }

  const questsBadge = document.getElementById('header-quests-badge');
  if (questsBadge) {
      questsBadge.addEventListener('click', () => {
          if (window.dailyQuestsModal) window.dailyQuestsModal.open();
      });
  }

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
          No game operatives found matching "${trimmed.slice(0, 20)}"
        </div>
      `;
    } else {
      searchDropdown.innerHTML = `
        <div class="header-search-results">
          ${currentMatches.map((m, idx) => `
            <div class="search-dropdown-item" data-game-id="${m.game.id}" data-idx="${idx}">
              <img src="${m.game.thumbnail || '/assets/logos/og-image.png'}" alt="${m.game.title}" class="search-item-thumb" onerror="this.src='/assets/logos/og-image.png'">
              <div class="search-item-info">
                <div class="search-item-title">${m.highlightedTitle}</div>
                <div class="search-item-meta">
                  <span class="card-badge" style="position: static; padding: 2px 6px; font-size: 0.6rem;">${m.game.category}</span>
                  <span>by ${m.game.creator}</span>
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

    // Global Ctrl+K Hotkey
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInput.focus();
        if (searchInput.value.trim()) {
          renderDropdown(searchInput.value.trim());
        }
      }
    });

    searchInput.addEventListener('input', () => {
      const query = searchInput.value.trim();
      const currentPath = window.location.pathname;

      if (currentPath === '/search') {
        window.history.replaceState(null, null, `/search?q=${encodeURIComponent(query)}`);
        if (routerInstance.currentView && typeof routerInstance.currentView.updateSearch === 'function') {
          routerInstance.currentView.updateSearch(query);
        }
      }

      renderDropdown(query);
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

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
      if (!searchForm.contains(e.target)) {
        hideDropdown();
      }
    });
  }

  // Responsive Sidebar Toggle
  if (mobileToggle && sidebar) {
    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      sidebar.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== mobileToggle) {
        sidebar.classList.remove('open');
      }
    });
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
}
