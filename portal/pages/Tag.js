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
        <div class="glass-panel" style="grid-column: 1 / -1; padding: 40px; text-align: center; color: var(--text-dim);">
          No active games mapped to the #${escapeHtml(this.tagId)} tag yet.
        </div>
      `;
    }

    // Tag pills navigation to explore other controlled tags
    const allTags = Object.keys(TAGS_METADATA);
    const tagPillsMarkup = allTags.map(tag => {
      const isActive = tag === this.tagId;
      return `
        <a href="/tag/${encodeURIComponent(tag)}" data-link class="btn-filter ${isActive ? 'active' : ''}" style="text-decoration: none; padding: 6px 14px; font-size: 0.8rem; border-radius: 999px;">
          #${escapeHtml(tag)}
        </a>
      `;
    }).join('');

    const showLoadMore = tagGames.length > this.visibleCount;

    return `
      <div class="page-container">
        <!-- Section Hero Block -->
        <div class="glass-panel" style="padding: 32px; border-left: 3px solid var(--accent-cyan); margin-bottom: 24px;">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
            <span style="color: var(--accent-cyan); font-weight: 700; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.05em;">TAG DIRECTORY</span>
          </div>
          <h1 style="font-family: 'Outfit', sans-serif; font-size: 1.8rem; font-weight: 800; text-transform: uppercase; color: var(--text-high); margin-bottom: 8px;">
            ${escapeHtml(details.title)}
          </h1>
          <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.5; max-width: 700px;">
            ${escapeHtml(details.description)}
          </p>
        </div>

        <!-- Tag Navigator Pills -->
        <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 32px;">
          ${tagPillsMarkup}
        </div>

        <!-- Filtered Grid Feed -->
        <div class="section-title">
          <span>Games in #${escapeHtml(this.tagId)}</span>
          <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-dim); text-transform: none;">
            ${tagGames.length} titles available
          </span>
        </div>

        <div class="game-grid">
          ${cardsMarkup}
        </div>

        ${showLoadMore ? `
          <div style="text-align: center; margin-top: 32px;">
            <button id="load-more-btn" class="btn-cyber" style="cursor: pointer;">LOAD MORE GAMES</button>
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
      `Free ${details.title} Online (Instant Play) | NexoraPlay`,
      `Play the best collection of ${details.title} on NexoraPlay. ${details.description} High performance, instant loading, no downloads.`,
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
      if (btn && btn.parentElement) btn.parentElement.style.display = 'none';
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
