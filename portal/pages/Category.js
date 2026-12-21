/**
 * Nexora Category Page View
 * Renders filtered grids based on primary categories.
 */

import { GAMES_DATABASE, getCategoryDetails } from '../metadata/games-db.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { SITE_CONFIG } from '../../site.config.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';

const CATEGORY_IDS = ['arcade', 'action', 'puzzle', 'racing', '2-player'];
const MORE_GAMES_LIMIT = 6;

function categoryLabel(catKey) {
  return catKey === '2-player'
    ? i18n.t('navigation.two_player')
    : i18n.t(`common.categories.${catKey}`);
}

function filterGamesForCategory(categoryId) {
  const catLower = String(categoryId || '').toLowerCase();
  if (catLower === '2-player') {
    return GAMES_DATABASE.filter(game =>
      String(game.category || '').toLowerCase() === '2-player' ||
      (Array.isArray(game.tags) && game.tags.some(t => t.toLowerCase() === '2-player')) ||
      Number(game.players) >= 2
    );
  }
  return GAMES_DATABASE.filter(game => String(game.category || '').toLowerCase() === catLower);
}

export class CategoryView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    this.categoryId = params.id;
    const savedStateCount = typeof window !== 'undefined' ? window.history.state?.visibleCount : 0;
    let sessionCount = 0;
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionCount = parseInt(sessionStorage.getItem(`nexora_visible_cat_${this.categoryId}`) || '0', 10) || 0;
      }
    } catch (_) {}
    const restored = Math.max(savedStateCount || 0, sessionCount || 0);
    this.visibleCount = restored >= 24 ? restored : 24;
  }

  /** True when the card's genre is this page's genre, so its genre pill would say nothing new. */
  _isOwnGenre(game) {
    return String(game?.category || '').toLowerCase() === String(this.categoryId || '').toLowerCase();
  }

  async render() {
    const details = getCategoryDetails(this.categoryId);
    const catKey = String(this.categoryId || '').toLowerCase();
    const localizedCat = categoryLabel(catKey) || details.title;
    const catKeyIsTwoPlayer = catKey === '2-player';
    const filteredGames = filterGamesForCategory(this.categoryId);
    const visibleGames = filteredGames.slice(0, this.visibleCount);
    const inCategory = new Set(filteredGames.map(g => g.id));
    // A short category should not end the page after two cards: the rest of
    // the catalogue follows under its own heading, so there is always a next game.
    const moreGames = GAMES_DATABASE.filter(g => !inCategory.has(g.id)).slice(0, MORE_GAMES_LIMIT);

    let cardsMarkup = '';
    if (filteredGames.length > 0) {
      cardsMarkup = visibleGames.map((game, i) => renderGameCard(game, { staggerIndex: i, hideGenre: this._isOwnGenre(game) })).join('');
    } else {
      cardsMarkup = `
        <div class="glass-panel empty-state-panel">
          <h2 class="player-section-subhead">${escapeHtml(i18n.t('pages.category_empty_title', { cat: localizedCat }))}</h2>
          <p class="player-sheet-body">${escapeHtml(i18n.t('pages.category_empty_desc'))}</p>
          <a href="/" data-link class="btn-cyber">${escapeHtml(i18n.t('common.back_to_home'))}</a>
        </div>
      `;
    }

    const chips = CATEGORY_IDS.map(id => {
      const current = id === catKey;
      return `<a href="/category/${id}" data-link class="category-chip${current ? ' is-current' : ''}"${current ? ' aria-current="page"' : ''}>${escapeHtml(categoryLabel(id))}</a>`;
    }).join('');

    const showLoadMore = filteredGames.length > this.visibleCount;

    return `
      <div class="page-container category-page">
        <header class="category-head">
          <h1>${escapeHtml(catKeyIsTwoPlayer ? i18n.t('pages.two_player_title') : i18n.t('pages.category_title', { cat: localizedCat }))}</h1>
          <p>${escapeHtml(i18n.getLocale() === 'en' ? details.description : i18n.t('pages.category_subtitle', { cat: localizedCat }))}</p>
          <span class="category-count">${escapeHtml(i18n.t('pages.games_count', { count: filteredGames.length }))}</span>
        </header>

        <nav class="category-chips" aria-label="${escapeHtml(i18n.t('pages.category_browse'))}">${chips}</nav>

        <div class="game-grid" id="category-grid">
          ${cardsMarkup}
        </div>

        ${showLoadMore ? `
          <div class="load-more-wrapper">
            <button type="button" id="load-more-btn" class="btn-cyber-3d">${escapeHtml(i18n.t('home.load_more'))}</button>
          </div>
        ` : ''}

        ${moreGames.length ? `
          <section class="category-more" aria-labelledby="category-more-title">
            <h2 id="category-more-title" class="category-more-title">${escapeHtml(i18n.t('pages.category_more'))}</h2>
            <div class="game-grid" id="category-more-grid">
              ${moreGames.map((game, i) => renderGameCard(game, { staggerIndex: i })).join('')}
            </div>
          </section>
        ` : ''}
      </div>
    `;
  }

  init() {
    // Scroll view to top
    const viewport = document.querySelector('.main-viewport');
    if (viewport) {
      viewport.scrollTop = 0;
    }

    // Initialize shared GameCard animations (stagger + 3D tilt)
    initGameCards(document.getElementById('category-grid'));
    const moreGrid = document.getElementById('category-more-grid');
    if (moreGrid) initGameCards(moreGrid);

    // Bind load-more button
    const loadMoreBtn = document.getElementById('load-more-btn');
    if (loadMoreBtn) {
      this._onLoadMore = () => this._loadMore();
      loadMoreBtn.addEventListener('click', this._onLoadMore);
    }

    const details = getCategoryDetails(this.categoryId);
    const categoryGames = filterGamesForCategory(this.categoryId);
    const canonical = `${SITE_CONFIG.url}/category/${this.categoryId}`;
    updatePageSEO(
      this.categoryId === '2-player'
        ? `${i18n.t('pages.two_player_title')} | ${SITE_CONFIG.name}`
        : i18n.t('seo.category_title', { cat: categoryLabel(this.categoryId), site: SITE_CONFIG.name }),
      i18n.getLocale() === 'en'
        ? `${details.description} Free to play in your browser on phone or computer, with no download and no account.`
        : i18n.t('seo.category_desc', { cat: categoryLabel(this.categoryId), site: SITE_CONFIG.name }),
      categoryGames[0]?.thumbnail || null,
      {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage",
            "@id": `${canonical}#category`,
            "name": `Free ${details.title} Games Online`,
            "description": details.description,
            "url": canonical,
            "numberOfItems": categoryGames.length
          },
          {
            "@type": "ItemList",
            "@id": `${canonical}#itemlist`,
            "name": `${details.title} Games List`,
            "itemListElement": categoryGames.slice(0, 24).map((g, idx) => ({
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
              { "@type": "ListItem", "position": 2, "name": `${details.title} Games`, "item": canonical }
            ]
          }
        ]
      }
    );
  }

  _loadMore() {
    const categoryGames = filterGamesForCategory(this.categoryId);
    const prevCount = this.visibleCount;
    this.visibleCount = Math.min(this.visibleCount + 24, categoryGames.length);

    try {
      const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
      window.history.replaceState({ ...state, visibleCount: this.visibleCount }, '', window.location.href);
    } catch (_) {}
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(`nexora_visible_cat_${this.categoryId}`, String(this.visibleCount));
      }
    } catch (_) {}

    const newGames = categoryGames.slice(prevCount, this.visibleCount);
    const grid = document.getElementById('category-grid');
    if (grid && newGames.length) {
      const fragment = document.createRange().createContextualFragment(
        newGames.map((game, i) => renderGameCard(game, { staggerIndex: i, hideGenre: this._isOwnGenre(game) })).join('')
      );
      grid.appendChild(fragment);
      initGameCards(grid);
    }

    // Hide button if all games are now visible
    if (this.visibleCount >= categoryGames.length) {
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
