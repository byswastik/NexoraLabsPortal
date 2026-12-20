/**
 * `/u/:creatorId`: a creator's public page with their gallery games and total plays.
 */

import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { getCreator } from '../creator/gamesApi.js';
import { renderCreatorGameCard } from '../creator/creatorCards.js';
import { formatCount } from '../creator/creatorGamePanel.js';
import { getCreatorId } from '../creator/creatorIdentity.js';
import { i18n } from '../utils/i18n.js';
import { renderMoreToPlay, initMoreToPlay } from '../components/MoreToPlay.js';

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
      this.error = i18n.t('creator.creator_bad_link');
    } else {
      const res = await getCreator(id);
      if (res.ok) this.data = res;
      else this.error = res.status === 404 ? i18n.t('creator.creator_no_games') : res.error;
    }

    if (!this.data) {
      return `
        <div class="page-container creator-page">
          <div class="glass-panel empty-state-panel">
            <h1 class="player-section-subhead">${escapeHtml(i18n.t('creator.creator_not_found'))}</h1>
            <p class="player-sheet-body">${escapeHtml(this.error)}</p>
            <a href="/explore" data-link class="btn-cyber">${escapeHtml(i18n.t('creator.browse_gallery'))}</a>
          </div>
          ${renderMoreToPlay()}
        </div>`;
    }

    const d = this.data;
    const isMe = getCreatorId() === d.creatorId;
    return `
      <div class="page-container creator-page">
        <header class="creator-page-head creator-profile-head">
          <h1>${escapeHtml(d.name)}</h1>
          <p>${escapeHtml(`${i18n.t('creator.creator_games', { count: d.games.length })} · ${i18n.t('creator.plays', { count: Number(d.totalPlays) || 0, n: formatCount(d.totalPlays) })}`)}</p>
          ${isMe ? `<a class="btn-cyber-outline" href="/me" data-link>${escapeHtml(i18n.t('creator.manage_games'))}</a>` : ''}
        </header>
        <div class="ugc-grid">${d.games.map(g => renderCreatorGameCard(g)).join('')}</div>
        ${renderMoreToPlay()}
      </div>
    `;
  }

  init() {
    initMoreToPlay();
    if (this.data) {
      updatePageSEO(
        i18n.t('creator.profile_seo_title', { name: this.data.name }),
        i18n.t('creator.profile_seo_desc', { name: this.data.name })
      );
    } else {
      updatePageSEO('Creator | NexoraPlay', 'Games made with AI tools on NexoraPlay.');
    }
  }
}
