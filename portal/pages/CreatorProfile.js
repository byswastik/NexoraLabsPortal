/**
 * `/u/:creatorId`: a creator's public page with their gallery games and total plays.
 */

import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { getCreator } from '../creator/gamesApi.js';
import { renderCreatorGameCard } from '../creator/creatorCards.js';
import { formatCount } from '../creator/creatorGamePanel.js';
import { getCreatorId } from '../creator/creatorIdentity.js';

export class CreatorProfileView {
  constructor(params, router) {
    this.params = params || {};
    this.router = router;
    this.data = null;
    this.error = '';
  }

  async render() {
    const id = String(this.params.creatorId || '');
    if (!/^[A-Za-z0-9_-]{12}$/.test(id)) {
      this.error = 'This creator link is not valid.';
    } else {
      const res = await getCreator(id);
      if (res.ok) this.data = res;
      else this.error = res.status === 404 ? 'This creator has no games in the gallery yet.' : res.error;
    }

    if (!this.data) {
      return `
        <div class="page-container creator-page">
          <div class="glass-panel empty-state-panel">
            <h1 class="player-section-subhead">Creator not found</h1>
            <p class="player-sheet-body">${escapeHtml(this.error)}</p>
            <a href="/explore" data-link class="btn-cyber">Browse the gallery</a>
          </div>
        </div>`;
    }

    const d = this.data;
    const isMe = getCreatorId() === d.creatorId;
    return `
      <div class="page-container creator-page">
        <header class="creator-page-head creator-profile-head">
          <h1>${escapeHtml(d.name)}</h1>
          <p>${escapeHtml(`${d.games.length} ${d.games.length === 1 ? 'game' : 'games'} in the gallery · ${formatCount(d.totalPlays)} plays`)}</p>
          ${isMe ? '<a class="btn-cyber-outline" href="/me" data-link>Manage my games</a>' : ''}
        </header>
        <div class="ugc-grid">${d.games.map(g => renderCreatorGameCard(g)).join('')}</div>
      </div>
    `;
  }

  init() {
    if (this.data) {
      updatePageSEO(`${this.data.name}'s games | NexoraPlay`, `Play games ${this.data.name} made with AI tools. Free, in the browser.`);
    } else {
      updatePageSEO('Creator | NexoraPlay', 'Games made with AI tools on NexoraPlay.');
    }
  }
}
