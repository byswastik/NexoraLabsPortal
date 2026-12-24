/**
 * Nexora Tag Page View
 * Renders filtered grids based on standardized controlled tags.
 * Generates SEO metadata, breadcrumbs, and fast instant-play grids.
 */

import { GAME_TAGS } from '../metadata/games-db.js';
import { listingOf, listingSchema, tagLabel } from '../metadata/listing.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { SHOWCASE_LIMIT, renderShowcase } from '../components/GameShowcase.js';
import { renderMoreToPlay, initMoreToPlay } from '../components/MoreToPlay.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';

export class TagView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    this.tagId = (params.tag || '').toLowerCase().trim();
    const savedStateCount = typeof window !== 'undefined' ? window.history.state?.visibleCount : 0;
    let sessionCount = 0;
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionCount = parseInt(sessionStorage.getItem(`nexora_visible_tag_${this.tagId}`) || '0', 10) || 0;
      }
    } catch (_) {}
    const restored = Math.max(savedStateCount || 0, sessionCount || 0);
    this.visibleCount = restored >= 24 ? restored : 24;
  }

  async render() {
    const listing = listingOf('tag', this.tagId);
    const tagGames = listing.games;
    const visibleGames = tagGames.slice(0, this.visibleCount);

    // Dynamic Game Cards List
    let cardsMarkup = '';
    if (tagGames.length > 0) {
      cardsMarkup = tagGames.length <= SHOWCASE_LIMIT ? visibleGames.map(renderShowcase).join('') : visibleGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('');
    } else {
      cardsMarkup = `
        <div class="glass-panel empty-state-panel">
          <h2 class="player-section-subhead">${escapeHtml(i18n.t('pages.tag_empty_title', { tag: tagLabel(this.tagId) }))}</h2>
          <p class="player-sheet-body">${escapeHtml(i18n.t('pages.tag_empty_desc'))}</p>
          <a href="/" data-link class="btn-cyber">${escapeHtml(i18n.t('common.back_to_home'))}</a>
        </div>
      `;
    }

    const allTags = GAME_TAGS;
    const tagPillsMarkup = allTags.map(tag => {
      const isActive = tag === this.tagId;
      return `
        <a href="/tag/${encodeURIComponent(tag)}" data-link class="btn-filter ${isActive ? 'active' : ''}">
          #${escapeHtml(tagLabel(tag))}
        </a>
      `;
    }).join('');

    const showLoadMore = tagGames.length > this.visibleCount;

    return `
      <div class="page-container">
        <header class="category-head">
          <span class="profile-eyebrow">#${escapeHtml(tagLabel(this.tagId))}</span>
          <h1>${escapeHtml(listing.title)}</h1>
          <p>${escapeHtml(listing.about)}</p>
        </header>

        <div class="filter-pills">
          ${tagPillsMarkup}
        </div>

        <div class="section-title">
          <span class="section-meta-count">${escapeHtml(i18n.t('pages.games_count', { count: tagGames.length }))}</span>
        </div>

        <div class="${tagGames.length > 0 && tagGames.length <= SHOWCASE_LIMIT ? 'genre-shows' : 'game-grid'}" id="tag-grid">
          ${cardsMarkup}
        </div>

        ${showLoadMore ? `
          <div class="load-more-wrapper">
            <button type="button" id="load-more-btn" class="btn-cyber">${escapeHtml(i18n.t('home.load_more'))}</button>
          </div>
        ` : ''}

        ${tagGames.length <= 6 ? renderMoreToPlay({ exclude: tagGames.map((g) => g.id) }) : ''}
      </div>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) {
      viewport.scrollTop = 0;
    }

    initGameCards(document.getElementById('tag-grid'));
    initMoreToPlay();

    const loadMoreBtn = document.getElementById('load-more-btn');
    if (loadMoreBtn) {
      this._onLoadMore = () => this._loadMore();
      loadMoreBtn.addEventListener('click', this._onLoadMore);
    }

    const listing = listingOf('tag', this.tagId);
    const tagGames = listing.games;
    updatePageSEO(listing.seoTitle, listing.seoDesc, tagGames[0]?.thumbnail || null, listingSchema(listing));
  }

  _loadMore() {
    const tagGames = listingOf('tag', this.tagId).games;
    const prevCount = this.visibleCount;
    this.visibleCount = Math.min(this.visibleCount + 24, tagGames.length);

    try {
      const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
      window.history.replaceState({ ...state, visibleCount: this.visibleCount }, '', window.location.href);
    } catch (_) {}
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(`nexora_visible_tag_${this.tagId}`, String(this.visibleCount));
      }
    } catch (_) {}

    const newGames = tagGames.slice(prevCount, this.visibleCount);
    const grid = document.getElementById('tag-grid');
    if (grid && newGames.length) {
      const fragment = document.createRange().createContextualFragment(
        newGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('')
      );
      grid.appendChild(fragment);
      initGameCards(grid);
    }

    if (this.visibleCount >= tagGames.length) {
      const btn = document.getElementById('load-more-btn');
      if (btn && btn.parentElement) btn.parentElement.classList.add('hidden');
    }
  }

  unmount() {
    const loadMoreBtn = document.getElementById('load-more-btn');
    if (loadMoreBtn && this._onLoadMore) {
      loadMoreBtn.removeEventListener('click', this._onLoadMore);
      this._onLoadMore = null;
    }
  }
}
