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
    this.games = GAMES_DATABASE || [];
    this.filteredResults = [];
    this.selectedIndex = 0;
    this.activeCategory = 'All';
    this.debounceTimer = null;
    this.isScrolling = false;
    this.scrollTimeout = null;
    this.focusTrap = null;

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
      <div class="command-palette" role="dialog" aria-modal="true" aria-labelledby="cp-modal-title">
        <h2 id="cp-modal-title" class="sr-only" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); border: 0;">Command Palette Search</h2>
        <div class="cp-header">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="var(--accent-cyan)" aria-hidden="true" style="margin-right: 8px; flex-shrink: 0;"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
          <input 
            type="text" 
            id="cp-search" 
            role="combobox" 
            aria-autocomplete="list" 
            aria-expanded="true" 
            aria-controls="cp-results" 
            aria-activedescendant=""
            placeholder="Search 50+ games, genres, creators..." 
            autocomplete="off"
            spellcheck="false"
            maxlength="64"
          >
          <button id="cp-close" class="cp-close-btn" aria-label="Close command palette">&times;</button>
        </div>
        <div class="cp-categories" role="tablist" aria-label="Filter Categories">
          <button class="cp-cat-btn active" role="tab" aria-selected="true" data-cat="All">All Games</button>
          <button class="cp-cat-btn" role="tab" aria-selected="false" data-cat="action">Action</button>
          <button class="cp-cat-btn" role="tab" aria-selected="false" data-cat="racing">Racing</button>
          <button class="cp-cat-btn" role="tab" aria-selected="false" data-cat="puzzle">Puzzle</button>
          <button class="cp-cat-btn" role="tab" aria-selected="false" data-cat="arcade">Arcade</button>
          <button class="cp-cat-btn" role="tab" aria-selected="false" data-cat="2-player">2-Player</button>
        </div>
        <div class="cp-results" id="cp-results" role="listbox" aria-label="Search Results"></div>
        <div class="cp-footer" aria-hidden="true">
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
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.launchSelected();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });

    // Category button filters
    this.element.querySelectorAll('.cp-cat-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.element.querySelectorAll('.cp-cat-btn').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        const clicked = e.currentTarget;
        clicked.classList.add('active');
        clicked.setAttribute('aria-selected', 'true');
        this.activeCategory = clicked.dataset.cat;
        this.filterGames(input.value);
        input.focus();
      });
    });
  }

  filterGames(query = '') {
    const q = String(query || '').trim().slice(0, 64);
    let searchMatches = fuzzySearch(q, this.games);

    if (this.activeCategory !== 'All') {
      const cat = this.activeCategory.toLowerCase();
      searchMatches = searchMatches.filter(item => {
        const g = item.game;
        return g.category.toLowerCase() === cat ||
          (Array.isArray(g.tags) && g.tags.some(t => t.toLowerCase() === cat));
      });
    }

    this.filteredResults = searchMatches;
    this.selectedIndex = 0;
    this.renderResults();

    // Announce count to screen reader (A11Y-07)
    if (q) {
      const count = this.filteredResults.length;
      announcer.announce(`${count} game${count === 1 ? '' : 's'} found for "${q}".`, 'polite');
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
        >
          <img src="${escapeAttribute(game.thumbnail || '/assets/logos/og-image.png')}" alt="" class="cp-item-thumb">
          <div class="cp-item-info">
            <h4>${item.highlightedTitle || escapeHtml(game.title)}</h4>
            <div class="cp-item-tags">
              <span class="cp-tag">${escapeHtml(game.category)}</span>
              ${(game.tags || []).slice(0, 2).map(t => `<span class="cp-tag outline">${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>
          <div class="cp-item-launch" aria-hidden="true">Launch ➜</div>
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
      this.close();

      const targetUrl = `/game/${match.game.id}`;
      if (this.router && typeof this.router.navigateTo === 'function') {
        this.router.navigateTo(targetUrl);
      } else {
        window.history.pushState(null, null, targetUrl);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    }
  }

  isOpen() {
    return !this.element.classList.contains('hidden');
  }

  open() {
    this.element.classList.remove('hidden');
    document.body.classList.add('modal-open');

    const input = this.element.querySelector('#cp-search');
    if (input) {
      input.value = '';
      this.filterGames('');
    }

    // Announce open to screen readers
    announcer.announce('Command palette search opened. Type to search games, press up and down arrows to navigate.', 'polite');

    // Centralized FocusTrap activation
    if (this.focusTrap) {
      this.focusTrap.deactivate();
      this.focusTrap = null;
    }
    this.focusTrap = new FocusTrap(this.element, {
      initialFocus: () => this.element.querySelector('#cp-search'),
      onEscape: () => this.close(),
      returnFocus: true
    });
    this.focusTrap.activate();
  }

  close() {
    if (this.focusTrap) {
      this.focusTrap.deactivate();
      this.focusTrap = null;
    }
    this.element.classList.add('hidden');
    document.body.classList.remove('modal-open');
  }

  toggle() {
    if (this.isOpen()) this.close();
    else this.open();
  }

  destroy() {
    if (this.globalKeydownHandler) {
      document.removeEventListener('keydown', this.globalKeydownHandler);
    }
    if (this.focusTrap) {
      this.focusTrap.deactivate();
      this.focusTrap = null;
    }
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    document.body.classList.remove('modal-open');
  }
}
