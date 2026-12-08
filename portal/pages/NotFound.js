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

export class NotFoundView {
  constructor(params = {}, router = null) {
    this.params = params;
    this.router = router;
    this.attemptedPath = params?.attemptedPath || (typeof window !== 'undefined' ? window.location.pathname : '');
    this._previousRobots = null;
  }

  /**
   * Finds up to 4 recommended games matching tokens in the attempted slug
   */
  _getSuggestedGames() {
    const slug = (this.attemptedPath || '').split('/').filter(Boolean).pop() || '';
    const cleanTokens = slug.toLowerCase().replace(/[^a-z0-9]/g, ' ').split(/\s+/).filter(t => t.length > 2);

    if (cleanTokens.length > 0 && Array.isArray(GAMES_DATABASE)) {
      const matches = GAMES_DATABASE.filter(game => {
        const titleLower = (game.title || '').toLowerCase();
        const idLower = (game.id || '').toLowerCase();
        return cleanTokens.some(tok => titleLower.includes(tok) || idLower.includes(tok));
      });
      if (matches.length > 0) return matches.slice(0, 4);
    }

    // Default to personalized / trending recommendations from RecommendationEngine
    return RecommendationEngine.getTrendingGames(Array.isArray(GAMES_DATABASE) ? GAMES_DATABASE : [], 4);
  }

  async render() {
    const suggested = this._getSuggestedGames();
    const suggestedCardsMarkup = suggested.map((g, idx) => renderGameCard(g, { staggerIndex: idx })).join('');

    return `
      <div class="page-container legal-page-container">
        <div class="glass-panel empty-state-panel">
          <div class="player-game-title">404</div>
          <h1>${escapeHtml(i18n.t('pages.not_found_title'))}</h1>
          <p class="player-sheet-body">
            ${escapeHtml(i18n.t('pages.not_found_desc'))} <code>${escapeHtml(this.attemptedPath)}</code>
          </p>
          <div class="consent-banner-actions">
            <a href="/" data-link class="btn-cyber">${escapeHtml(i18n.t('pages.back_home'))}</a>
            <a href="/category/arcade" data-link class="btn-subtle">${escapeHtml(i18n.t('pages.explore_games'))}</a>
          </div>
        </div>

        <div class="section-title">
          <span>${escapeHtml(i18n.t('pages.recommended_games'))}</span>
          <span class="section-meta-count">${escapeHtml(i18n.t('common.play_now'))}</span>
        </div>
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
          '404 Page Not Found | NexoraPlay Arcade',
          'The requested page or game does not exist on NexoraPlay. Explore our catalog of curated instant browser games.',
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
