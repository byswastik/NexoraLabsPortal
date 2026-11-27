/**
 * Nexora Global Command Palette & Quick Launcher Modal
 * Solves: DEF-17-01, DEF-17-02, DEF-17-04, DEF-17-07, DEF-17-08, DEF-17-09, DEF-17-10
 * Features WAI-ARIA 1.2 Combobox semantics, 180ms debouncing, circular wrap-around navigation,
 * mouse-scroll collision guard, body scroll lock, and clean SPA router integration.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { fuzzySearch } from '../utils/fuzzySearch.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap, announcer } from '../utils/a11y.js';

export class CommandPalette {
  constructor(router = null) {
    this.router = router;
    this.element = document.createElement('div');
    this.element.id = 'command-palette-modal';
    this.element.className = 'command-palette-overlay hidden';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'cp-modal-title');
    this.games = GAMES_DATABASE || [];
    this.filteredResults = [];
    this.selectedIndex = 0;
    this.activeCategory = 'All';
    this.debounceTimer = null;
    this.isScrolling = false;
    this.scrollTimeout = null;
    this.focusTrap = null;
    this.previousActiveElement = null;

    this.init();
  }

  init() {
    this.render();
    document.body.appendChild(this.element);
    this.bindEvents();
    this.filterGames('');
  }

  render() {
    this.element.innerHTML = `
      <div class="command-palette" style="width: min(94vw, 600px); max-width: 100%; box-sizing: border-box; background: var(--surface-modal, rgba(13, 18, 30, 0.97)); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);">
        <h2 id="cp-modal-title" class="sr-only" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); border: 0;">Command Palette Search</h2>
        <div class="cp-header" style="min-width: 0; gap: 8px; padding: 12px 14px;">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="var(--accent-cyan)" aria-hidden="true" style="flex-shrink: 0;"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
          <input 
            type="text" 
            id="cp-search" 
            role="combobox" 
            aria-autocomplete="list" 
            aria-expanded="false" 
            aria-controls="cp-results" 
            aria-activedescendant=""
            placeholder="Search 50+ games, genres..." 
            autocomplete="off"
            spellcheck="false"
            maxlength="64"
            style="min-width: 0; width: 100%; font-size: clamp(0.95rem, 3.6vw, 1.12rem);"
          >
          <button type="button" id="cp-close" class="cp-close-btn" aria-label="Close command palette" style="flex-shrink: 0; width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px;">&times;</button>
        </div>
        <div class="cp-categories" role="tablist" aria-label="Filter Categories" style="min-width: 0; max-width: 100%; flex-wrap: wrap; gap: 6px; padding: 10px 14px;">
          <button type="button" class="cp-cat-btn active" role="tab" aria-selected="true" tabindex="0" data-cat="All">All Games</button>
          <button type="button" class="cp-cat-btn" role="tab" aria-selected="false" tabindex="-1" data-cat="action">Action</button>
          <button type="button" class="cp-cat-btn" role="tab" aria-selected="false" tabindex="-1" data-cat="racing">Racing</button>
          <button type="button" class="cp-cat-btn" role="tab" aria-selected="false" tabindex="-1" data-cat="puzzle">Puzzle</button>
          <button type="button" class="cp-cat-btn" role="tab" aria-selected="false" tabindex="-1" data-cat="arcade">Arcade</button>
          <button type="button" class="cp-cat-btn" role="tab" aria-selected="false" tabindex="-1" data-cat="2-player">2-Player</button>
        </div>
        <div class="cp-results" id="cp-results" role="listbox" aria-label="Search Results" style="overflow-x: hidden;"></div>
        <div class="cp-footer" aria-hidden="true" style="flex-wrap: wrap; gap: 8px 14px;">
          <span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span>
          <span><kbd>Enter</kbd> launch</span>
          <span><kbd>Esc</kbd> close</span>
        </div>
      </div>
    `;
  }

  bindEvents() {
    this.globalKeydownHandler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        this.toggle();
      }
    };
    document.addEventListener('keydown', this.globalKeydownHandler);

    // Backdrop dismissal (pointerdown handles both mobile touch and mouse click reliably)
    this.element.addEventListener('pointerdown', (e) => {
      if (e.target === this.element) this.close();
    });

    const closeBtn = this.element.querySelector('#cp-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.close());
    }

    const input = this.element.querySelector('#cp-search');

    // 180ms Input debouncing (DEF-17-04)
    input.addEventListener('input', (e) => {
      clearTimeout(this.debounceTimer);
      const val = e.target.value;
      this.debounceTimer = setTimeout(() => {
        this.filterGames(val);
      }, 180);
    });

    // Keyboard navigation with circular wrap-around & mouse-scroll collision guard
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
        return;
      }

      const count = this.filteredResults.length;
      if (count === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.isScrolling = true;
        clearTimeout(this.scrollTimeout);
        this.selectedIndex = (this.selectedIndex + 1) % count;
        this.updateSelection();
        this.scrollTimeout = setTimeout(() => { this.isScrolling = false; }, 120);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.isScrolling = true;
        clearTimeout(this.scrollTimeout);
        this.selectedIndex = (this.selectedIndex - 1 + count) % count;
        this.updateSelection();
        this.scrollTimeout = setTimeout(() => { this.isScrolling = false; }, 120);
      } else if (e.key === 'Home') {
        e.preventDefault();
        this.selectedIndex = 0;
        this.updateSelection();
      } else if (e.key === 'End') {
        e.preventDefault();
        this.selectedIndex = count - 1;
        this.updateSelection();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.launchSelected();
      }
    });

    // Category button filters with roving tabindex & ArrowLeft/ArrowRight support (WAI-ARIA Tabs)
    const catButtons = Array.from(this.element.querySelectorAll('.cp-cat-btn'));
    const activateCategoryTab = (tabBtn, { refocusInput = true } = {}) => {
      catButtons.forEach(b => {
        const isCurrent = b === tabBtn;
        b.classList.toggle('active', isCurrent);
        b.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
        b.setAttribute('tabindex', isCurrent ? '0' : '-1');
      });
      this.activeCategory = tabBtn.dataset.cat;
      this.filterGames(input.value);
      if (refocusInput && input) {
        input.focus();
      }
    };

    catButtons.forEach((btn, idx) => {
      btn.addEventListener('click', (e) => {
        activateCategoryTab(e.currentTarget, { refocusInput: true });
      });

      btn.addEventListener('keydown', (e) => {
        if (!catButtons.length) return;
        let nextIdx = null;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % catButtons.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + catButtons.length) % catButtons.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = catButtons.length - 1;

        if (nextIdx !== null) {
          e.preventDefault();
          const targetTab = catButtons[nextIdx];
          activateCategoryTab(targetTab, { refocusInput: false });
          targetTab.focus();
        }
      });
    });
  }

  filterGames(query = '') {
    const q = String(query || '').trim().slice(0, 64);
    let pool = this.games;
    if (this.activeCategory !== 'All') {
      const cat = this.activeCategory.toLowerCase();
      pool = pool.filter(g =>
        g.category.toLowerCase() === cat ||
        (Array.isArray(g.tags) && g.tags.some(t => t.toLowerCase() === cat))
      );
    }

    const searchMatches = fuzzySearch(q, pool);

    this.filteredResults = searchMatches;
    this.selectedIndex = 0;
    this.renderResults();

    // Announce count to screen reader (A11Y-07, DEF-35-11: announce tab category filters even when query is empty)
    if (this.isOpen()) {
      const count = this.filteredResults.length;
      if (q) {
        announcer.announce(`${count} game${count === 1 ? '' : 's'} found for "${q}".`, 'polite');
      } else if (this.activeCategory !== 'All') {
        announcer.announce(`${count} ${this.activeCategory} game${count === 1 ? '' : 's'} available.`, 'polite');
      } else {
        announcer.announce(`${count} games available.`, 'polite');
      }
    }
  }

  renderResults() {
    const resultsEl = this.element.querySelector('#cp-results');
    const input = this.element.querySelector('#cp-search');

    if (this.filteredResults.length === 0) {
      resultsEl.innerHTML = '<div class="cp-no-results" style="padding: 24px; text-align: center; color: var(--text-dim);">No games found matching your search.</div>';
      input.setAttribute('aria-activedescendant', '');
      return;
    }

    resultsEl.innerHTML = this.filteredResults.map((item, index) => {
      const game = item.game;
      const itemId = `cp-item-${game.id}`;
      const isSelected = index === this.selectedIndex;
      return `
        <div 
          class="cp-item ${isSelected ? 'selected' : ''}" 
          id="${itemId}"
          role="option" 
          aria-selected="${isSelected ? 'true' : 'false'}"
          data-index="${index}"
          style="min-width: 0; max-width: 100%; box-sizing: border-box;"
        >
          <img src="${escapeAttribute(game.thumbnail || '/assets/logos/og-image.png')}" alt="" class="cp-item-thumb" style="flex-shrink: 0;">
          <div class="cp-item-info" style="min-width: 0; overflow: hidden;">
            <h4 style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.highlightedTitle || escapeHtml(game.title)}</h4>
            <div class="cp-item-tags" style="flex-wrap: wrap;">
              <span class="cp-tag">${escapeHtml(game.category)}</span>
              ${(game.tags || []).slice(0, 2).map(t => `<span class="cp-tag outline">${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>
          <div class="cp-item-launch" aria-hidden="true" style="flex-shrink: 0; white-space: nowrap;">Launch ➜</div>
        </div>
      `;
    }).join('');

    // Update ARIA active descendant on combobox input
    if (this.filteredResults[this.selectedIndex]) {
      input.setAttribute('aria-activedescendant', `cp-item-${this.filteredResults[this.selectedIndex].game.id}`);
    }

    resultsEl.querySelectorAll('.cp-item-thumb').forEach(img => {
      img.addEventListener('error', () => { img.src = '/assets/logos/og-image.png'; }, { once: true });
    });

    // Attach mouse listeners with scroll fighting guard
    resultsEl.querySelectorAll('.cp-item').forEach(el => {
      el.addEventListener('mouseenter', (e) => {
        if (this.isScrolling) return; // Prevent hover from fighting active keyboard scroll
        this.selectedIndex = parseInt(e.currentTarget.dataset.index, 10);
        this.updateSelection();
      });
      el.addEventListener('click', () => {
        this.launchSelected();
      });
    });
  }

  updateSelection() {
    const items = this.element.querySelectorAll('.cp-item');
    const input = this.element.querySelector('#cp-search');

    items.forEach((item, idx) => {
      const isSelected = idx === this.selectedIndex;
      item.classList.toggle('selected', isSelected);
      item.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      if (isSelected) {
        input.setAttribute('aria-activedescendant', item.id);
        item.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  launchSelected() {
    const match = this.filteredResults[this.selectedIndex];
    if (match && match.game) {
      const input = this.element.querySelector('#cp-search');
      if (input) input.blur(); // Dismiss mobile software keyboard
      // Do not restore opener focus when navigating directly into a newly launched route
      this.close({ restoreFocus: false });

      const targetUrl = `/game/${match.game.id}`;
      if (this.router && typeof this.router.navigateTo === 'function') {
        this.router.navigateTo(targetUrl);
      } else {
        const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
        window.history.pushState(state, '', targetUrl);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    }
  }

  _syncTriggerExpanded(expanded) {
    if (typeof document === 'undefined') return;
    const triggers = document.querySelectorAll(
      '#header-cmd-palette-btn, #home-cmd-palette-btn, [aria-controls="command-palette-modal"]'
    );
    triggers.forEach(btn => {
      if (typeof btn.setAttribute === 'function') {
        btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }
    });
  }

  isOpen() {
    return !this.element.classList.contains('hidden');
  }

  open() {
    // Capture opener element cleanly BEFORE modifying visibility or activating trap
    this.previousActiveElement = typeof document !== 'undefined' ? document.activeElement : null;

    this.element.classList.remove('hidden');
    document.body.classList.add('modal-open');
    this._syncTriggerExpanded(true);

    const input = this.element.querySelector('#cp-search');
    if (input) {
      input.setAttribute('aria-expanded', 'true');
      input.value = '';
      this.filterGames('');
    }

    // Announce open to screen readers
    announcer.announce('Command palette search opened. Type to search games, press up and down arrows to navigate.', 'polite');

    // Centralized FocusTrap activation
    if (this.focusTrap) {
      this.focusTrap.deactivate({ restoreFocus: false });
      this.focusTrap = null;
    }
    this.focusTrap = new FocusTrap(this.element, {
      initialFocus: () => this.element.querySelector('#cp-search'),
      onEscape: () => this.close(),
      returnFocus: true,
      returnFocusElement: this.previousActiveElement
    });
    this.focusTrap.activate();
  }

  close({ restoreFocus = true } = {}) {
    if (!this.isOpen() && !this.focusTrap) return;

    clearTimeout(this.debounceTimer);
    clearTimeout(this.scrollTimeout);
    this.debounceTimer = null;
    this.scrollTimeout = null;
    this.isScrolling = false;

    const opener = this.previousActiveElement;
    this.previousActiveElement = null;

    if (this.focusTrap) {
      this.focusTrap.deactivate({ restoreFocus: false });
      this.focusTrap = null;
    }

    const input = this.element.querySelector('#cp-search');
    if (input) {
      input.setAttribute('aria-expanded', 'false');
    }

    this.element.classList.add('hidden');
    document.body.classList.remove('modal-open');
    this._syncTriggerExpanded(false);

    if (
      restoreFocus !== false &&
      opener &&
      opener.isConnected !== false &&
      (!document.body || document.body.contains(opener)) &&
      !opener.disabled &&
      typeof opener.focus === 'function'
    ) {
      try {
        opener.focus({ preventScroll: true });
      } catch (_) {
        try { opener.focus(); } catch (_) {}
      }
    }
  }

  toggle() {
    if (this.isOpen()) this.close();
    else this.open();
  }

  destroy() {
    clearTimeout(this.debounceTimer);
    clearTimeout(this.scrollTimeout);
    this.debounceTimer = null;
    this.scrollTimeout = null;
    if (this.globalKeydownHandler) {
      document.removeEventListener('keydown', this.globalKeydownHandler);
      this.globalKeydownHandler = null;
    }
    if (this.focusTrap) {
      this.focusTrap.deactivate({ restoreFocus: false });
      this.focusTrap = null;
    }
    this.previousActiveElement = null;
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    document.body.classList.remove('modal-open');
  }
}
