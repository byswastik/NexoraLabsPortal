/**
 * Nexora Search Results View
 * Filters active games database by dynamic search query.
 * Upgraded with dynamic neon-glowing search highlight match spans.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';

export class SearchView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    this.query = params.query ? params.query.toLowerCase() : '';
  }

  /**
   * Escapes HTML entities to prevent XSS when inserting user input into innerHTML.
   * Local copy kept for safe query display in empty state / title bar.
   */
  escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  levenshtein(a, b) {
    if (a.length === 0) return b.length;
    if (b.length === 0) return a.length;
    const matrix = [];
    for (let i = 0; i <= b.length; i++) matrix[i] = [i];
    for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) == a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1)
          );
        }
      }
    }
    return matrix[b.length][a.length];
  }

  isMatch(query, target) {
    if (!query) return true;
    query = query.toLowerCase();
    target = target.toLowerCase();
    if (target.includes(query)) return true;
    
    const qWords = query.split(/\s+/);
    const tWords = target.split(/\s+/);
    
    return qWords.every(qw => {
       return tWords.some(tw => this.levenshtein(qw, tw) <= (qw.length > 4 ? 2 : 1));
    });
  }

  async render() {
    const matchedGames = GAMES_DATABASE.filter(game => {
      return this.isMatch(this.query, game.title) || 
             this.isMatch(this.query, (game.id || '').replace(/-/g, ' ')) ||
             (Array.isArray(game.slugAliases) && game.slugAliases.some(a => this.isMatch(this.query, a.replace(/-/g, ' ')))) ||
             this.isMatch(this.query, game.category) ||
             this.isMatch(this.query, game.creator) ||
             this.isMatch(this.query, game.description || '') ||
             (Array.isArray(game.tags) && game.tags.some(tag => this.isMatch(this.query, tag)));
    });

    let cardsMarkup = '';
    if (matchedGames.length > 0) {
      cardsMarkup = matchedGames.map((game, i) => renderGameCard(game, { highlight: this.query, staggerIndex: i })).join('');
    } else {
      cardsMarkup = `
        <div style="grid-column: 1 / -1; padding: 60px 20px; text-align: center; border-radius: var(--radius-md);" class="glass-panel">
          <svg viewBox="0 0 24 24" width="48" height="48" fill="var(--text-dim)" style="margin-bottom: 16px;">
            <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
          </svg>
          <h2 style="color: var(--accent-cyan); text-transform: uppercase; font-size: 1.25rem; font-weight: 700; margin-bottom: 8px;">No Games Found</h2>
          <p style="color: var(--text-medium); font-size: 0.9rem;">No games found matching "${this.escapeHtml(this.params.query || '')}". Try searching by genre, title, or tags!</p>
        </div>
      `;
    }

    return `
      <div class="page-container">
        <!-- Title bar -->
        <div class="section-title">
          <span>Search Results: "${this.escapeHtml(this.params.query || '')}"</span>
          <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-dim); text-transform: none;">
            ${matchedGames.length} games matching
          </span>
        </div>

        <div class="game-grid">
          ${cardsMarkup}
        </div>
      </div>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) {
      viewport.scrollTop = 0;
    }

    initGameCards(document.querySelector('.game-grid'));
  }

  unmount() {
    // Teardown
  }

  /**
   * Performs an in-place fast filter of matched games without full page re-creation
   */
  updateSearch(newQuery) {
    this.query = newQuery.toLowerCase();
    this.params.query = newQuery;
    const grid = document.querySelector('.game-grid');
    const titleSpan = document.querySelector('.section-title span:first-child');
    const matchesSpan = document.querySelector('.section-title span:last-child');
    
    // Perform filtering
    const matchedGames = GAMES_DATABASE.filter(game => {
      return this.isMatch(this.query, game.title) || 
             this.isMatch(this.query, (game.id || '').replace(/-/g, ' ')) ||
             (Array.isArray(game.slugAliases) && game.slugAliases.some(a => this.isMatch(this.query, a.replace(/-/g, ' ')))) ||
             this.isMatch(this.query, game.category) ||
             this.isMatch(this.query, game.creator) ||
             this.isMatch(this.query, game.description || '') ||
             (Array.isArray(game.tags) && game.tags.some(tag => this.isMatch(this.query, tag)));
    });

    if (titleSpan) titleSpan.textContent = `Search Results: "${newQuery}"`;
    if (matchesSpan) matchesSpan.textContent = `${matchedGames.length} games matching`;

    if (grid) {
      if (matchedGames.length > 0) {
        grid.innerHTML = matchedGames.map((game, i) => renderGameCard(game, { highlight: this.query, staggerIndex: i })).join('');
      } else {
        grid.innerHTML = `
          <div style="grid-column: 1 / -1; padding: 60px 20px; text-align: center; border-radius: var(--radius-md); width: 100%;" class="glass-panel">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="var(--text-dim)" style="margin-bottom: 16px; display: inline-block;">
              <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
            </svg>
            <h2 style="color: var(--accent-cyan); text-transform: uppercase; font-size: 1.25rem; font-weight: 700; margin-bottom: 8px;">No Games Found</h2>
            <p style="color: var(--text-medium); font-size: 0.9rem;">No games found matching "${this.escapeHtml(newQuery)}". Try searching by genre, title, or tags!</p>
          </div>
        `;
      }

      // Re-attach stagger + tilt animations for newly rendered cards
      initGameCards(grid);
    }
  }
}
