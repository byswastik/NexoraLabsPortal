/**
 * Nexora Tag Page View
 * Renders filtered grids based on standardized controlled tags.
 * Generates SEO metadata, breadcrumbs, and fast instant-play grids.
 */

import { GAMES_DATABASE, getTagDetails, TAGS_METADATA } from '../metadata/games-db.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { SITE_CONFIG } from '../../site.config.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';

/** A tag's name in the player's language, or the tag itself when no name is written. */
function tagName(tag) {
  const key = `tag_names.${tag}`;
  const val = i18n.t(key);
  return typeof val === 'string' && val !== key ? val : tag;
}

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
    const details = getTagDetails(this.tagId);
    const tagGames = GAMES_DATABASE.filter(game => 
      Array.isArray(game.tags) && game.tags.some(t => t.toLowerCase() === this.tagId)
    );
    const visibleGames = tagGames.slice(0, this.visibleCount);

    // Dynamic Game Cards List
    let cardsMarkup = '';
    if (tagGames.length > 0) {
      cardsMarkup = visibleGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('');
    } else {
      cardsMarkup = `
        <div class="glass-panel empty-state-panel">
          <h2 class="player-section-subhead">${escapeHtml(i18n.t('pages.tag_empty_title', { tag: tagName(this.tagId) }))}</h2>
          <p class="player-sheet-body">${escapeHtml(i18n.t('pages.tag_empty_desc'))}</p>
          <a href="/" data-link class="btn-cyber">${escapeHtml(i18n.t('common.back_to_home'))}</a>
        </div>
      `;
    }

    const allTags = Object.keys(TAGS_METADATA);
    const tagPillsMarkup = allTags.map(tag => {
      const isActive = tag === this.tagId;
      return `
        <a href="/tag/${encodeURIComponent(tag)}" data-link class="btn-filter ${isActive ? 'active' : ''}">
          #${escapeHtml(tagName(tag))}
        </a>
      `;
    }).join('');

    const showLoadMore = tagGames.length > this.visibleCount;

    return `
      <div class="page-container">
        <div class="glass-panel category-hero-card">
          <span class="profile-eyebrow">#${escapeHtml(tagName(this.tagId))}</span>
          <h1>${escapeHtml((this.tagId === '2-player' ? i18n.t('pages.two_player_title') : i18n.t('pages.tag_title', { tag: tagName(this.tagId) })))}</h1>
          <p>${escapeHtml(i18n.getLocale() === 'en' ? details.description : i18n.t('pages.tag_subtitle', { tag: tagName(this.tagId) }))}</p>
        </div>

        <div class="filter-pills">
          ${tagPillsMarkup}
        </div>

        <div class="section-title">
          <span>${escapeHtml((this.tagId === '2-player' ? i18n.t('pages.two_player_title') : i18n.t('pages.tag_title', { tag: tagName(this.tagId) })))}</span>
          <span class="section-meta-count">${escapeHtml(i18n.t('pages.games_count', { count: tagGames.length }))}</span>
        </div>

        <div class="game-grid">
          ${cardsMarkup}
        </div>

        ${showLoadMore ? `
          <div class="load-more-wrapper">
            <button type="button" id="load-more-btn" class="btn-cyber">${escapeHtml(i18n.t('home.load_more'))}</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) {
      viewport.scrollTop = 0;
    }

    initGameCards(document.querySelector('.game-grid'));

    const loadMoreBtn = document.getElementById('load-more-btn');
    if (loadMoreBtn) {
      this._onLoadMore = () => this._loadMore();
      loadMoreBtn.addEventListener('click', this._onLoadMore);
    }

    const details = getTagDetails(this.tagId);
    const tagGames = GAMES_DATABASE.filter(game => 
      Array.isArray(game.tags) && game.tags.some(t => t.toLowerCase() === this.tagId)
    );
    const canonical = `${SITE_CONFIG.url}/tag/${this.tagId}`;
    updatePageSEO(
      i18n.t('seo.tag_title', { tag: tagName(this.tagId), site: SITE_CONFIG.name }),
      i18n.getLocale() === 'en'
        ? `${details.description} Free to play in your browser, with no download and no account.`
        : i18n.t('seo.tag_desc', { tag: tagName(this.tagId), site: SITE_CONFIG.name }),
      tagGames[0]?.thumbnail || null,
      {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage",
            "@id": `${canonical}#tag`,
            "name": `Free ${details.title} Online`,
            "description": `Play the best collection of ${details.title} on NexoraPlay.`,
            "url": canonical,
            "numberOfItems": tagGames.length
          },
          {
            "@type": "ItemList",
            "@id": `${canonical}#itemlist`,
            "name": `${details.title} Games List`,
            "itemListElement": tagGames.slice(0, 24).map((g, idx) => ({
              "@type": "ListItem",
              "position": idx + 1,
              "name": g.title,
              "url": `${SITE_CONFIG.url}/game/${g.id}`
            }))
          },
          {
            "@type": "BreadcrumbList",
            "@id": `${canonical}#breadcrumb`,
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": `${SITE_CONFIG.url}/` },
              { "@type": "ListItem", "position": 2, "name": details.title, "item": canonical }
            ]
          }
        ]
      }
    );
  }

  _loadMore() {
    const tagGames = GAMES_DATABASE.filter(game => 
      Array.isArray(game.tags) && game.tags.some(t => t.toLowerCase() === this.tagId)
    );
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
    const grid = document.querySelector('.game-grid');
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
