/**
 * `/explore`: the public gallery of games people made with AI tools.
 * Only games a person approved appear here (see /admin). Sort by new or popular, filter by tool.
 */

import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { GAME_TOOLS, listGames } from '../creator/gamesApi.js';
import { renderCreatorGameCard } from '../creator/creatorCards.js';

export class ExploreView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    const q = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
    this.sort = q.get('sort') === 'popular' ? 'popular' : 'new';
    const tool = q.get('tool') || '';
    this.tool = GAME_TOOLS.some(t => t.id === tool) ? tool : '';
    this.page = 1;
    this.games = [];
    this.hasMore = false;
    this.error = '';
  }

  async render() {
    return `
      <div class="page-container creator-page">
        <header class="creator-page-head">
          <h1>Games people made with AI</h1>
          <p>Every game here was made by someone with Claude, ChatGPT, Gemini, Cursor or another AI tool. Players can report anything that breaks the rules.</p>
          <a class="btn-cyber" href="/" data-link>Add your game</a>
        </header>

        <div class="creator-filter-bar" role="group" aria-label="Sort and filter">
          <div class="creator-seg" role="radiogroup" aria-label="Sort">
            ${['new', 'popular'].map(s => `
              <button type="button" class="creator-seg-btn" role="radio" data-sort="${s}" aria-checked="${this.sort === s ? 'true' : 'false'}">${s === 'new' ? 'Newest' : 'Most played'}</button>
            `).join('')}
          </div>
          <div class="creator-tool-filter" role="radiogroup" aria-label="Made with">
            <button type="button" class="creator-filter-chip" role="radio" data-tool="" aria-checked="${this.tool ? 'false' : 'true'}">All tools</button>
            ${GAME_TOOLS.map(t => `
              <button type="button" class="creator-filter-chip" role="radio" data-tool="${escapeAttribute(t.id)}" aria-checked="${this.tool === t.id ? 'true' : 'false'}">${escapeHtml(t.label)}</button>
            `).join('')}
          </div>
        </div>

        <div id="explore-results" aria-live="polite">
          <div class="ugc-grid ugc-grid--loading" aria-hidden="true">
            ${Array.from({ length: 8 }, () => '<div class="ugc-card ugc-card--skeleton"></div>').join('')}
          </div>
        </div>
        <div class="load-more-wrapper hidden" id="explore-more-wrap">
          <button type="button" class="btn-cyber-3d" id="explore-more-btn">Show more</button>
        </div>
      </div>
    `;
  }

  async init() {
    updatePageSEO(
      'Games made with AI: play free browser games by creators | NexoraPlay',
      'Play free browser games people made with Claude, ChatGPT, Gemini, Cursor and other AI tools. No download, no account.'
    );
    this._onClick = (e) => {
      const sortBtn = e.target.closest('[data-sort]');
      const toolBtn = e.target.closest('.creator-filter-chip[data-tool]');
      if (sortBtn) {
        this.sort = sortBtn.dataset.sort;
        this._syncControls();
        this._reload();
      } else if (toolBtn) {
        this.tool = toolBtn.dataset.tool;
        this._syncControls();
        this._reload();
      } else if (e.target.closest('#explore-more-btn')) {
        this._loadPage(this.page + 1);
      }
    };
    document.querySelector('.creator-page')?.addEventListener('click', this._onClick);
    await this._loadPage(1);
  }

  _syncControls() {
    document.querySelectorAll('[data-sort]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.sort === this.sort)));
    document.querySelectorAll('.creator-filter-chip[data-tool]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.tool === this.tool)));
    const q = new URLSearchParams();
    if (this.sort !== 'new') q.set('sort', this.sort);
    if (this.tool) q.set('tool', this.tool);
    const qs = q.toString();
    try {
      window.history.replaceState(window.history.state, '', `/explore${qs ? `?${qs}` : ''}`);
    } catch (_) {}
  }

  _reload() {
    this.games = [];
    this._loadPage(1);
  }

  async _loadPage(page) {
    const token = (this._loadToken = (this._loadToken || 0) + 1);
    const btn = document.getElementById('explore-more-btn');
    if (btn) btn.disabled = true;
    const res = await listGames({ sort: this.sort, tool: this.tool, page });
    if (token !== this._loadToken) return;
    if (btn) btn.disabled = false;
    const target = document.getElementById('explore-results');
    if (!target) return;

    if (!res.ok) {
      target.innerHTML = `
        <div class="glass-panel empty-state-panel">
          <h2 class="player-section-subhead">The gallery could not load</h2>
          <p class="player-sheet-body">${escapeHtml(res.error)}</p>
        </div>`;
      document.getElementById('explore-more-wrap')?.classList.add('hidden');
      return;
    }
    this.page = page;
    this.games = page === 1 ? res.games : this.games.concat(res.games);
    this.hasMore = Boolean(res.hasMore);
    if (this.games.length === 0) {
      target.innerHTML = `
        <div class="glass-panel empty-state-panel">
          <h2 class="player-section-subhead">${this.tool ? 'No games from this tool yet' : 'The gallery is empty so far'}</h2>
          <p class="player-sheet-body">Made a game with AI? Add it and ask for a spot here.</p>
          <a href="/" data-link class="btn-cyber">Add your game</a>
        </div>`;
    } else {
      target.innerHTML = `<div class="ugc-grid">${this.games.map(g => renderCreatorGameCard(g)).join('')}</div>`;
    }
    document.getElementById('explore-more-wrap')?.classList.toggle('hidden', !this.hasMore);
  }

  unmount() {
    this._loadToken = (this._loadToken || 0) + 1;
    document.querySelector('.creator-page')?.removeEventListener('click', this._onClick);
  }
}
