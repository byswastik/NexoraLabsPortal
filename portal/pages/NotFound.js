/**
 * Nexora 404 Not Found Page View (Hardened & SEO Compliant - DEF-02-08)
 * - Restores complete Document Title and Meta tags via updatePageSEO
 * - Enforces noindex, nofollow robots directive
 * - Provides intelligent fuzzy-matched game recommendations based on failed path
 * - Dispatches 404 telemetry tracking event
 */

import { escapeHtml } from '../utils/escapeHtml.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { analytics } from '../utils/analytics.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';
import { i18n } from '../utils/i18n.js';
import { SITE_CONFIG } from '../../site.config.js';

export class NotFoundView {
  constructor(params = {}, router = null) {
    this.params = params;
    this.router = router;
    this.attemptedPath = params?.attemptedPath || (typeof window !== 'undefined' ? window.location.pathname : '');
    this._previousRobots = null;
  }

  /** Up to four games: whatever the end of the address sounds like, or else some to start with. */
  async _getSuggestedGames() {
    // Part of every page's code, so the search itself comes only here; without it the trending games do
    const { fuzzySearch } = await import('../utils/fuzzySearch.js').catch(() => ({ fuzzySearch: () => [] }));
    let slug = (this.attemptedPath || '').split('/').filter(Boolean).pop() || '';
    try { slug = decodeURIComponent(slug); } catch { /* a broken address: search it as it is */ }
    const words = slug.replace(/\.\w{2,4}$/, '').replace(/[-_+.]+/g, ' ').trim();
    let matches = words.length > 2 ? fuzzySearch(words, GAMES_DATABASE) : [];
    // An address holds words we do not know next to one we do: "old-drift-racer-2".
    for (const word of matches.length ? [] : words.split(' ')) {
      const found = word.length > 3 ? fuzzySearch(word, GAMES_DATABASE) : [];
      if (found.length > 0 && found.length <= 4) matches = found;
    }
    if (matches.length > 0) return matches.slice(0, 4).map(m => m.game);
    return RecommendationEngine.getTrendingGames(GAMES_DATABASE, 4);
  }

  async render() {
    const suggested = await this._getSuggestedGames();
    const suggestedCardsMarkup = suggested.map((g, idx) => renderGameCard(g, { staggerIndex: idx })).join('');

    return `
      <div class="page-container notfound-page">
        <div class="search-empty notfound-head">
          <p class="notfound-num" dir="ltr" aria-hidden="true">4<span class="notfound-stick"></span>4</p>
          <h1 class="search-empty-title"><span class="sr-only">404: </span>${escapeHtml(i18n.t('pages.not_found_title'))}</h1>
          <p class="search-empty-desc">${escapeHtml(i18n.t('pages.not_found_desc'))}</p>
          <div class="search-empty-actions">
            <a href="/" data-link class="btn-cyber">${escapeHtml(i18n.t('pages.back_home'))}</a>
            <a href="/search" data-link class="btn-cyber-outline">${escapeHtml(i18n.t('common.all_games'))}</a>
          </div>
        </div>

        <h2 class="section-title search-suggest-title"><span>${escapeHtml(i18n.t('pages.recommended_games'))}</span></h2>
        <div class="game-grid" id="notfound-suggested-grid">
          ${suggestedCardsMarkup}
        </div>
      </div>
    `;
  }

  init() {
    // 1. Maintain document SEO and inject noindex directive (DEF-02-08)
    if (typeof updatePageSEO === 'function') {
      try {
        updatePageSEO(
          `${i18n.t('pages.not_found_title')} | ${SITE_CONFIG.name}`,
          i18n.t('pages.not_found_desc'),
          null
        );
      } catch (_) {}
    }

    if (typeof document !== 'undefined') {
      let robotsMeta = document.querySelector('meta[name="robots"]');
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.name = 'robots';
        document.head.appendChild(robotsMeta);
      }
      this._previousRobots = robotsMeta.getAttribute('content');
      robotsMeta.setAttribute('content', 'noindex, nofollow');

      // 2. Initialize interactive cards in suggestion grid
      const grid = document.getElementById('notfound-suggested-grid');
      if (grid && typeof initGameCards === 'function') {
        try {
          initGameCards(grid);
        } catch (_) {}
      }
    }

    // 3. Track 404 Telemetry (GDPR Legitimate Interest operational route diagnostic)
    if (analytics && typeof analytics.track === 'function') {
      try {
        analytics.track('404_view', { attemptedPath: this.attemptedPath }, true);
      } catch (_) {}
    }
  }

  unmount() {
    // Restore robots meta directive when navigating away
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
}
