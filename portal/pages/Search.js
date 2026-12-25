/**
 * Nexora Search Results View
 * Filters active games database using unified fuzzy search engine.
 * Solves: DEF-17-01, DEF-17-02, DEF-17-05, DEF-17-06
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { SMALL_GAMES } from '../metadata/small-games.js';
import { fuzzySearch } from '../utils/fuzzySearch.js';
import { starterCard } from '../creator/starters.js';
import { pickGamesToPlay } from '../components/MoreToPlay.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { SITE_CONFIG } from '../../site.config.js';
import { announcer } from '../utils/a11y.js';
import { offerTools } from '../creator/toolLinks.js';
import { i18n } from '../utils/i18n.js';
import { listGames } from '../creator/gamesApi.js';
import { renderCreatorGrid, renderCreatorGameCard } from '../creator/creatorCards.js';
import { showMoreButton } from '../creator/showMore.js';
import { STARTER_PROMPT } from '../creator/starterPrompt.js';
import { copyText } from '../utils/clipboard.js';
import { showToast } from '../components/Toast.js';

export class SearchView {
  constructor(params = {}, router) {
    this.params = params || {};
    this.router = router;
    this.query = this.params.query ? this.params.query.trim().slice(0, 64) : '';
  }

  /** The small starter games that fit the words; none without words. */
  _small() { return this.query ? fuzzySearch(this.query, SMALL_GAMES).map((r) => r.game) : []; }

  _renderResultCards(results) {
    return results.map((res, i) => {
      const cardHtml = renderGameCard(res.game, { staggerIndex: i });
      if (this.query && res.highlightedTitle) {
        return cardHtml.replace(
          /(<div class="card-info-title"[^>]*>)[\s\S]*?(<\/div>)/,
          (_, open, close) => `${open}${res.highlightedTitle}${close}`
        );
      }
      return cardHtml;
    }).join('');
  }

  _renderEmptyState() {
    const picks = pickGamesToPlay(6).map(game => ({ game }));
    return `
      <div class="search-empty">
        <svg class="search-empty-icon" viewBox="0 0 24 24" width="36" height="36" fill="currentColor" aria-hidden="true">
          <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
        </svg>
        <h2 class="search-empty-title">${escapeHtml(i18n.t('pages.search_make_title'))}</h2>
        <p class="search-empty-desc">${escapeHtml(i18n.t('pages.search_make_desc', { query: this.query }))}</p>
        <div class="search-empty-actions">
          <button type="button" class="btn-cyber" id="search-make-copy">${escapeHtml(i18n.t('pages.search_make_btn'))}</button>
          <a href="/create" data-link class="btn-cyber-outline">${escapeHtml(i18n.t('pages.search_make_drop'))}</a>
        </div>
        <textarea class="search-make-text hidden" id="search-make-text" rows="6" readonly aria-label="${escapeAttribute(i18n.t('pages.search_make_btn'))}"></textarea>
        <p class="search-empty-hint">${escapeHtml(i18n.t('pages.search_empty_desc'))}</p>
      </div>
      <h2 class="section-title search-suggest-title"><span>${escapeHtml(i18n.t('pages.search_suggest'))}</span></h2>
      <div class="game-grid search-suggest-grid">
        ${picks.map((p, i) => renderGameCard(p.game, { staggerIndex: i })).join('')}
      </div>
    `;
  }

  _seoTitle() {
    const site = SITE_CONFIG.name;
    return this.query
      ? i18n.t('pages.search_seo_title', { query: this.query, site })
      : i18n.t('pages.search_seo_title_all', { site });
  }

  _seoDesc() {
    const site = SITE_CONFIG.name;
    return this.query
      ? i18n.t('pages.search_seo_desc', { query: this.query, site })
      : i18n.t('pages.search_seo_desc_all', { site });
  }

  /** Heading text for the current query and total count (built-in plus creator games found so far). */
  _titleText(total) {
    if (!this.query) return i18n.t('common.all_games');
    if (total === 0) {
      const none = i18n.t('pages.search_none', { query: this.query });
      if (typeof none === 'string' && none !== 'pages.search_none') return none;
    }
    return i18n.t('pages.search_results', { count: total, query: this.query });
  }

  /**
   * Keeps the heading, the count and the empty state true once both lookups are known.
   * The empty state shows only when neither the built-in games nor the creator gallery matched,
   * so the page never says "0 results" above a game it found.
   */
  _syncSummary() {
    const total = this._builtInCount + (this._creatorCount || 0);
    const title = document.getElementById('search-title-text');
    const count = document.getElementById('search-count');
    const empty = document.getElementById('search-empty');
    if (title) title.textContent = this._titleText(total);
    if (count) {
      count.textContent = i18n.t('pages.games_count', { count: total });
      // With a query the heading already says how many were found.
      count.hidden = total === 0 || Boolean(this.query);
    }
    this._syncMore(total);
    if (!empty) return;
    const settled = this._creatorCount !== null;
    const showEmpty = this._builtInCount === 0 && settled && total === 0;
    if (showEmpty && this._emptyFor !== this.query) {
      this._emptyFor = this.query;
      empty.innerHTML = this._renderEmptyState();
      initGameCards(empty.querySelector('.search-suggest-grid'));
      empty.querySelector('#search-make-copy')?.addEventListener('click', async () => {
        const prompt = `${STARTER_PROMPT}${this.query}`;
        if (await copyText(prompt)) {
          showToast(i18n.t('pages.search_make_copied'));
          offerTools(empty.querySelector('.search-empty-actions'));
          return;
        }
        const box = empty.querySelector('#search-make-text');
        box.value = prompt;
        box.classList.remove('hidden');
        box.select();
      });
    }
    if (!showEmpty) {
      empty.innerHTML = '';
      this._emptyFor = null;
    }
    empty.classList.toggle('hidden', !showEmpty);
  }

  async render() {
    const results = fuzzySearch(this.query, GAMES_DATABASE);
    const small = this._small();
    this._builtInCount = results.length + small.length;
    this._creatorCount = this.query.length < 2 ? 0 : null;

    return `
      <div class="page-container search-page">
        <h1 class="section-title">
          <span id="search-title-text">${escapeHtml(this._titleText(this._builtInCount))}</span>
          <span class="section-meta-count" id="search-count"${results.length === 0 || this.query ? ' hidden' : ''}>${escapeHtml(i18n.t('pages.games_count', { count: results.length }))}</span>
        </h1>

        <div class="game-grid" id="search-grid">
          ${results.length > 0 ? this._renderResultCards(results) : ''}
        </div>

        <section class="search-small${small.length ? '' : ' hidden'}" id="search-small">
          <h2 class="section-title"><span>${escapeHtml(i18n.t('pages.search_small'))}</span></h2>
          <div class="starters-row">${small.map(starterCard).join('')}</div>
        </section>

        <section class="search-creator-results hidden" id="search-creator-results" aria-live="polite">
          <h2 class="section-title"><span>${escapeHtml(i18n.t('pages.search_made_with_ai'))}</span></h2>
          <div id="search-creator-grid"></div>
        </section>

        <section class="search-more hidden" id="search-more" aria-labelledby="search-more-title">
          <h2 class="section-title" id="search-more-title"><span>${escapeHtml(i18n.t('creator.more_to_play'))}</span></h2>
          <div class="game-grid" id="search-more-grid"></div>
        </section>

        <div class="search-empty-wrap hidden" id="search-empty" aria-live="polite"></div>
      </div>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) {
      viewport.scrollTop = 0;
    }

    initGameCards(document.getElementById('search-grid'));
    this._syncSummary();
    this._loadCreatorResults();

    updatePageSEO(this._seoTitle(), this._seoDesc(), null, null);

    // Prevent indexing internal search result pages per Google Search Essentials
    if (typeof document !== 'undefined') {
      let robotsMeta = document.querySelector('meta[name="robots"]');
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.name = 'robots';
        document.head.appendChild(robotsMeta);
      }
      this._previousRobots = robotsMeta.getAttribute('content');
      robotsMeta.setAttribute('content', 'noindex, follow');
    }
  }

  /**
   * With only a few matches, our own games fill the rest of the page so a short result
   * list still leads somewhere to play. Waits until the creator gallery has answered.
   */
  _syncMore(total) {
    const section = document.getElementById('search-more');
    const grid = document.getElementById('search-more-grid');
    if (!section || !grid) return;
    const show = Boolean(this.query) && this._creatorCount !== null && total > 0 && total < 4;
    if (!show) {
      section.classList.add('hidden');
      grid.innerHTML = '';
      this._moreKey = '';
      return;
    }
    if (this._moreKey === this.query) return;
    this._moreKey = this.query;
    const shown = new Set(fuzzySearch(this.query, GAMES_DATABASE).map(r => (r.game || r).id));
    const picks = pickGamesToPlay(6, shown);
    grid.innerHTML = picks.map((g, i) => renderGameCard(g, { staggerIndex: i })).join('');
    initGameCards(grid);
    section.classList.toggle('hidden', picks.length === 0);
  }

  /** Asks the gallery for approved creator games whose name or maker matches the query. */
  async _loadCreatorResults() {
    const token = (this._creatorToken = (this._creatorToken || 0) + 1);
    const section = document.getElementById('search-creator-results');
    const grid = document.getElementById('search-creator-grid');
    if (!section || !grid) return;
    if (this.query.length < 2) {
      section.classList.add('hidden');
      grid.innerHTML = '';
      this._creatorCount = 0;
      this._syncSummary();
      return;
    }
    const res = await listGames({ sort: 'popular', q: this.query });
    if (token !== this._creatorToken) return;
    const games = res.ok && Array.isArray(res.games) ? res.games : [];
    this._creatorCount = games.length;
    this._creatorMore?.remove();
    this._creatorMore = null;
    if (games.length === 0) {
      section.classList.add('hidden');
      grid.innerHTML = '';
    } else {
      grid.innerHTML = renderCreatorGrid(games);
      section.classList.remove('hidden');
      if (res.hasMore) {
        const query = this.query;
        this._creatorMore = showMoreButton(grid.querySelector('.ugc-grid'), games, (page) => listGames({ sort: 'popular', q: query, page }), (g) => renderCreatorGameCard(g));
      }
    }
    this._syncSummary();
  }

  unmount() {
    this._creatorToken = (this._creatorToken || 0) + 1;
    clearTimeout(this._creatorSearchTimer);
    if (typeof document !== 'undefined') {
      const robotsMeta = document.querySelector('meta[name="robots"]');
      if (robotsMeta) {
        if (this._previousRobots) {
          robotsMeta.setAttribute('content', this._previousRobots);
        } else {
          robotsMeta.removeAttribute('content');
        }
      }
    }
  }

  /**
   * Performs an in-place fast filter of matched games without full page re-creation
   * @param {string} newQuery - Updated search string
   */
  updateSearch(newQuery) {
    this.query = (newQuery || '').trim().slice(0, 64);
    this.params.query = this.query;
    if (typeof document !== 'undefined') {
      document.title = this._seoTitle();
    }

    const results = fuzzySearch(this.query, GAMES_DATABASE);
    const small = this._small(), row = document.getElementById('search-small');
    if (row) {
      row.classList.toggle('hidden', !small.length);
      row.querySelector('.starters-row').innerHTML = small.map(starterCard).join('');
    }
    this._builtInCount = results.length + small.length;
    // The creator gallery is asked again below; until it answers, the empty state waits.
    this._creatorCount = this.query.length < 2 ? 0 : null;

    const grid = document.getElementById('search-grid');
    if (grid) {
      grid.innerHTML = results.length > 0 ? this._renderResultCards(results) : '';
      initGameCards(grid);
    }
    this._syncSummary();

    clearTimeout(this._creatorSearchTimer);
    this._creatorSearchTimer = setTimeout(() => this._loadCreatorResults(), 250);

    announcer.announce(
      this.query
        ? i18n.t('pages.search_announce', { count: this._builtInCount, query: this.query })
        : i18n.t('pages.search_announce_all', { count: results.length }),
      'polite'
    );
  }
}
