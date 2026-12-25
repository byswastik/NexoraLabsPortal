/**
 * Nexora Global Command Palette & Quick Launcher Modal
 * Solves: DEF-17-01, DEF-17-02, DEF-17-04, DEF-17-07, DEF-17-08, DEF-17-09, DEF-17-10
 * Features WAI-ARIA 1.2 Combobox semantics, 180ms debouncing, circular wrap-around navigation,
 * mouse-scroll collision guard, body scroll lock, and clean SPA router integration.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { SMALL_GAMES, playPath } from '../metadata/small-games.js';
import { fuzzySearch } from '../utils/fuzzySearch.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap, announcer, isWriting } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';

const pp = (key, params) => i18n.t(`common.palette.${key}`, params);

/** A category's name in the player's language, falling back to the stored label. */
function catName(cat) {
  const key = String(cat || '').toLowerCase();
  if (key === '2-player') return i18n.t('navigation.two_player');
  const val = i18n.t(`common.categories.${key}`);
  return val && val !== `common.categories.${key}` ? val : String(cat || '');
}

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
      <div class="command-palette">
        <h2 id="cp-modal-title" class="sr-only">${escapeHtml(pp('title'))}</h2>
        <div class="cp-header">
          <svg class="cp-search-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
          <input 
            type="text" 
            id="cp-search" 
            role="combobox" 
            aria-autocomplete="list" 
            aria-expanded="false" 
            aria-controls="cp-results" 
            aria-activedescendant=""
            placeholder="${escapeAttribute(i18n.t('common.command_palette_placeholder'))}" 
            autocomplete="off"
            spellcheck="false"
            maxlength="64"
          >
          <button type="button" id="cp-close" class="cp-close-btn" aria-label="${escapeAttribute(pp('close_aria'))}">&times;</button>
        </div>
        <div class="cp-categories" role="tablist" aria-label="${escapeAttribute(pp('cats_aria'))}">
          <button type="button" class="cp-cat-btn active" role="tab" aria-selected="true" tabindex="0" data-cat="All">${escapeHtml(i18n.t('common.all_games'))}</button>
          <button type="button" class="cp-cat-btn" role="tab" aria-selected="false" tabindex="-1" data-cat="action">${escapeHtml(catName('action'))}</button>
          <button type="button" class="cp-cat-btn" role="tab" aria-selected="false" tabindex="-1" data-cat="racing">${escapeHtml(catName('racing'))}</button>
          <button type="button" class="cp-cat-btn" role="tab" aria-selected="false" tabindex="-1" data-cat="puzzle">${escapeHtml(catName('puzzle'))}</button>
          <button type="button" class="cp-cat-btn" role="tab" aria-selected="false" tabindex="-1" data-cat="arcade">${escapeHtml(catName('arcade'))}</button>
          <button type="button" class="cp-cat-btn" role="tab" aria-selected="false" tabindex="-1" data-cat="2-player">${escapeHtml(catName('2-player'))}</button>
        </div>
        <div class="cp-results" id="cp-results" role="listbox" aria-label="${escapeAttribute(pp('results_aria'))}"></div>
        <div class="cp-footer" aria-hidden="true">
          <span><kbd>↑</kbd> <kbd>↓</kbd> ${escapeHtml(pp('nav'))}</span>
          <span><kbd>Enter</kbd> ${escapeHtml(pp('launch'))}</span>
          <span><kbd>Esc</kbd> ${escapeHtml(pp('close'))}</span>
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
        this.debounceTimer = null;
        this.filterGames(val);
      }, 180);
    });

    // Keyboard navigation with circular wrap-around & mouse-scroll collision guard
    input.addEventListener('keydown', (e) => {
      if (isWriting(e)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        // Someone who types fast presses Enter before the list has caught up with the words.
        if (this.debounceTimer) {
          clearTimeout(this.debounceTimer);
          this.debounceTimer = null;
          this.filterGames(input.value);
        }
        if (this.filteredResults.length > 0) this.launchSelected();
        else this.searchEverywhere();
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

    const small = q ? SMALL_GAMES.filter((g) => this.activeCategory === 'All' || g.category === this.activeCategory.toLowerCase()) : [];
    const searchMatches = fuzzySearch(q, [...pool, ...small]);

    this.filteredResults = searchMatches;
    this.selectedIndex = 0;
    this.renderResults();

    // Announce count to screen reader (A11Y-07, DEF-35-11: announce tab category filters even when query is empty)
    if (this.isOpen()) {
      const count = this.filteredResults.length;
      if (q) {
        announcer.announce(pp('announce_query', { count, q }), 'polite');
      } else if (this.activeCategory !== 'All') {
        announcer.announce(pp('announce_cat', { count, cat: catName(this.activeCategory) }), 'polite');
      } else {
        announcer.announce(pp('announce_all', { count }), 'polite');
      }
    }
  }

  renderResults() {
    const resultsEl = this.element.querySelector('#cp-results');
    const input = this.element.querySelector('#cp-search');

    if (this.filteredResults.length === 0) {
      const query = input.value.trim().slice(0, 64);
      resultsEl.innerHTML = `<div class="cp-no-results"><span>${escapeHtml(pp('no_results'))}</span>${query
        ? `<button type="button" class="search-look-ai">${escapeHtml(i18n.t('pages.search_make_look'))}</button>` : ''}</div>`;
      resultsEl.querySelector('.search-look-ai')?.addEventListener('click', () => this.searchEverywhere());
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
          <img src="${escapeAttribute(game.thumbnail || '/assets/logos/og-image.jpg')}" alt="" class="cp-item-thumb">
          <div class="cp-item-info">
            <h4>${item.highlightedTitle || escapeHtml(game.title)}</h4>
            <div class="cp-item-tags">
              <span class="cp-tag">${escapeHtml(catName(game.category))}</span>
            </div>
          </div>
          <div class="cp-item-launch" aria-hidden="true">${escapeHtml(pp('play'))}</div>
        </div>
      `;
    }).join('');

    // Update ARIA active descendant on combobox input
    if (this.filteredResults[this.selectedIndex]) {
      input.setAttribute('aria-activedescendant', `cp-item-${this.filteredResults[this.selectedIndex].game.id}`);
    }

    resultsEl.querySelectorAll('.cp-item-thumb').forEach(img => {
      img.addEventListener('error', () => { img.src = '/assets/logos/og-image.jpg'; }, { once: true });
    });

    // Attach mouse listeners with scroll fighting guard
    resultsEl.querySelectorAll('.cp-item').forEach(el => {
      el.addEventListener('mouseenter', (e) => {
        if (this.isScrolling) return; // Prevent hover from fighting active keyboard scroll
        this.selectedIndex = parseInt(e.currentTarget.dataset.index, 10);
        this.updateSelection();
      });
      el.addEventListener('click', (e) => {
        const clickedIndex = parseInt(e.currentTarget.dataset.index, 10);
        if (!Number.isNaN(clickedIndex)) {
          this.selectedIndex = clickedIndex;
        }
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

  /** None of our own games fit: the search page also asks the gallery, and offers a prompt to make one. */
  searchEverywhere() {
    const query = this.element.querySelector('#cp-search').value.trim().slice(0, 64);
    if (query) this._goTo(`/search?q=${encodeURIComponent(query)}`);
  }

  _goTo(url) {
    this.element.querySelector('#cp-search')?.blur(); // puts a phone's keyboard away
    this.close({ restoreFocus: false }); // the opener is about to leave the page
    if (typeof this.router?.navigateTo === 'function') {
      this.router.navigateTo(url);
    } else {
      window.history.pushState(window.history.state || {}, '', url);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }

  launchSelected() {
    const match = this.filteredResults[this.selectedIndex];
    if (match?.game) this._goTo(playPath(match.game.id));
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
    announcer.announce(pp('opened'), 'polite');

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
