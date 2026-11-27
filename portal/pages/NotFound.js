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

    // Default to top 4 games
    return Array.isArray(GAMES_DATABASE) ? GAMES_DATABASE.slice(0, 4) : [];
  }

  async render() {
    const suggested = this._getSuggestedGames();
    const suggestedCardsMarkup = suggested.map((g, idx) => renderGameCard(g, { staggerIndex: idx })).join('');

    return `
      <div class="page-container" style="max-width: 900px; margin: 40px auto; padding: 32px 16px; text-align: center;">
        <div class="glass-panel" style="padding: 48px 32px; border-radius: 20px; background: rgba(13, 17, 28, 0.85); border: 1px solid rgba(255, 0, 122, 0.3); box-shadow: 0 10px 40px rgba(0,0,0,0.6); margin-bottom: 40px;">
          <div style="font-family: 'Outfit', sans-serif; font-size: 5.5rem; font-weight: 900; color: #ff007a; text-shadow: 0 0 35px rgba(255, 0, 122, 0.6); line-height: 1; margin-bottom: 16px;">
            404
          </div>
          <h1 style="font-family: 'Outfit', sans-serif; font-size: 1.9rem; font-weight: 800; color: #fff; margin: 0 0 12px 0;">
            Sector Not Found
          </h1>
          <p style="color: var(--text-dim); font-size: 1rem; line-height: 1.6; margin: 0 0 24px 0; max-width: 520px; margin-left: auto; margin-right: auto;">
            We couldn't find a game at <code style="background: rgba(255,255,255,0.08); padding: 3px 8px; border-radius: 4px; color: var(--accent-cyan); font-family: var(--font-display); font-weight: 700;">${escapeHtml(this.attemptedPath)}</code>. Don't worry—there are 50+ free games waiting for you below!
          </p>
          <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
            <a href="/" data-link class="btn-cyber" style="padding: 12px 28px; text-decoration: none;">
              Return to Home
            </a>
            <a href="/category/arcade" data-link class="btn-subtle" style="padding: 12px 24px; text-decoration: none; border-radius: 8px;">
              Explore Catalog
            </a>
          </div>
        </div>

        <!-- Smart Fallback Game Suggestions -->
        <div style="text-align: left;">
          <div class="section-title">
            <span>Recommended Arcade Hits</span>
            <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-dim); text-transform: none;">Instant Play</span>
          </div>
          <div class="game-grid" id="notfound-suggested-grid" style="grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));">
            ${suggestedCardsMarkup}
          </div>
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
          'The requested page or game does not exist on NexoraPlay. Explore our catalog of 50+ free high-performance instant browser games.',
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
