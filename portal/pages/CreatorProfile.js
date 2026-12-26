/**
 * `/u/:creatorId`: a creator's public page with their gallery games and total plays.
 */

import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { getCreator } from '../creator/gamesApi.js';
import { renderCreatorGameCard } from '../creator/creatorCards.js';
import { formatCount } from '../creator/creatorGamePanel.js';
import { followButton } from '../creator/following.js';
import { getCreatorId } from '../creator/creatorIdentity.js';
import { i18n } from '../utils/i18n.js';
import { renderMoreToPlay, initMoreToPlay } from '../components/MoreToPlay.js';
import { jamById } from '../../shared/jams.js';
import { jt, themeTitle } from '../creator/jamText.js';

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
    const promptCount = d.games.filter(g => g.hasPrompt).length;
    const pickCount = d.games.filter(g => g.pickedAt).length;
    return `
      <div class="page-container creator-page">
        <header class="creator-page-head creator-profile-head">
          <h1><bdi>${escapeHtml(d.name)}</bdi></h1>
          <p>${escapeHtml([
            i18n.t('creator.creator_games', { count: d.games.length }),
            i18n.t('creator.plays', { count: Number(d.totalPlays) || 0, n: formatCount(d.totalPlays) }),
            ...(promptCount ? [i18n.t('creator.profile_prompts', { n: promptCount })] : []),
            ...(pickCount ? [i18n.t('creator.profile_picks', { n: pickCount })] : [])
          ].join(' · '))}</p>
          ${this._themesMarkup(d.games)}
          ${isMe ? `<a class="btn-cyber-outline" href="/me" data-link>${escapeHtml(i18n.t('creator.manage_games'))}</a>` : followButton(d.creatorId, d.name, 'btn-cyber')}
        </header>
        <div class="ugc-grid">${d.games.map(g => renderCreatorGameCard(g, { pickNote: true })).join('')}</div>
        ${renderMoreToPlay()}
      </div>
    `;
  }

  /** The weekly themes this maker entered, newest first, each linking to its week. */
  _themesMarkup(games) {
    const ids = [...new Set((games || []).map(g => g.jam).filter(Boolean))].sort().reverse();
    const weeks = ids.map(id => jamById(String(id))).filter(Boolean);
    if (!weeks.length) return '';
    return `
          <div class="creator-profile-themes">
            <span class="creator-profile-themes-label">${escapeHtml(jt('profile_label', undefined, 'Weekly themes entered'))}</span>
            ${weeks.map(w => `<a class="player-category-chip player-jam-chip" href="/jam/${escapeHtml(w.id)}" data-link>${escapeHtml(themeTitle(w.theme))}</a>`).join('')}
          </div>`;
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
