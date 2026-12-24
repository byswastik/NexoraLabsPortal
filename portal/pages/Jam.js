/**
 * `/jam` and `/jam/:week`: the weekly theme.
 *
 * One theme a week (shared/jams.js). Entries are real gallery games whose makers ticked
 * "Enter this week's theme", listed most liked first. Past weeks keep their entries as an
 * archive. There are no prizes and no invented entries: an empty week says so.
 */

import { emptyWall } from '../creator/emptyWall.js';
import { showFailed } from '../components/FailedPanel.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { showMoreButton } from '../creator/showMore.js';
import { renderStarters } from '../creator/starters.js';
import { offerTools } from '../creator/toolLinks.js';
import { i18n } from '../utils/i18n.js';
import { currentJam, jamById, JAM_THEME_WORDS_EN } from '../../shared/jams.js';
import { STARTER_PROMPT } from '../creator/starterPrompt.js';
import { copyText } from '../utils/clipboard.js';
import { showToast } from '../components/Toast.js';
import { listJamEntries } from '../creator/gamesApi.js';
import { renderCreatorGameCard } from '../creator/creatorCards.js';
import { jamArt } from '../creator/jamArt.js';
import { jt, themeTitle, themeBrief, weekDates } from '../creator/jamText.js';
import { renderMoreToPlay, initMoreToPlay } from '../components/MoreToPlay.js';
import { renderSponsorMarkup, trackSponsorElement } from '../components/SponsorSlot.js';
import { pickCampaign } from '../../shared/sponsor-campaigns.js';

/** The starter prompt (English, like the rules it carries) with this week's theme as the brief. */
export function themePrompt(themeId) {
  const words = JAM_THEME_WORDS_EN[themeId];
  if (!words) return STARTER_PROMPT;
  return `${STARTER_PROMPT}a game for NexoraPlay's weekly theme "${words.title}": ${words.brief} My idea: `;
}

export class JamView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    const now = Date.now();
    this.current = currentJam(now);
    const wanted = params?.week ? jamById(String(params.week), now) : null;
    this.jam = params?.week ? wanted : this.current;
    this.isCurrent = Boolean(this.jam && this.current && this.jam.id === this.current.id);
  }

  async render() {
    if (!this.jam) {
      return `
        <div class="page-container creator-page jam-page">
          <div class="glass-panel empty-state-panel">
            <h1 class="player-section-subhead">${escapeHtml(jt('missing_title', undefined, 'No theme for that week'))}</h1>
            <p class="player-sheet-body">${escapeHtml(jt('missing_desc', undefined, 'That week has not started, or there was no theme then.'))}</p>
            <a class="btn-cyber" href="/jam" data-link>${escapeHtml(jt('this_week_link', undefined, "This week's theme"))}</a>
          </div>
        </div>`;
    }
    const { jam } = this;
    const title = themeTitle(jam.theme);
    return `
      <div class="page-container creator-page jam-page">
        <header class="creator-page-head jam-head">
          ${jamArt(jam.theme, 'jam-head-art')}
          <span class="profile-eyebrow">${escapeHtml(this.isCurrent ? jt('eyebrow_now', undefined, "This week's theme") : jt('eyebrow_past', undefined, 'Past theme'))}</span>
          <h1>${escapeHtml(title)}</h1>
          <p>${escapeHtml(themeBrief(jam.theme))}</p>
          <p class="jam-dates">${escapeHtml(weekDates(jam))}${this.isCurrent ? ` · ${escapeHtml(jt('ends_in', { count: this._daysLeft() }, `${this._daysLeft()} days left`))}` : ''}</p>
          ${this.isCurrent ? `
            <div class="jam-actions">
              <a class="btn-cyber" href="/create" data-link>${escapeHtml(jt('enter_cta', undefined, 'Make a game for it'))}</a>
              <a class="btn-cyber-outline" href="/me" data-link>${escapeHtml(jt('enter_existing', undefined, 'Enter a game you made'))}</a>
              <button type="button" class="btn-cyber-outline" id="jam-prompt-btn">${escapeHtml(jt('prompt_btn', undefined, 'Copy a prompt for this theme'))}</button>
            </div>
            <p class="creator-sheet-fineprint">${escapeHtml(jt('how_to_enter', undefined, "Publish to the gallery and tick Enter this week's theme. Entries are listed by likes from players."))}</p>
          ` : `
            <a class="btn-cyber-outline" href="/jam" data-link>${escapeHtml(jt('this_week_link', undefined, "This week's theme"))}</a>
          `}
        </header>

        ${this.isCurrent ? `<div class="jam-sponsor" id="jam-sponsor">${renderSponsorMarkup(pickCampaign('jam-page'), 'jam-page')}</div>` : ''}

        <section aria-labelledby="jam-entries-title">
          <div class="section-title">
            <h2 class="section-title-group" id="jam-entries-title">${escapeHtml(jt('entries_title', undefined, 'Entries'))}</h2>
            <span class="section-meta-count" id="jam-entries-count" hidden></span>
          </div>
          <div id="jam-entries" aria-live="polite">
            <div class="ugc-grid ugc-grid--loading" aria-hidden="true">
              ${Array.from({ length: 4 }, () => '<div class="ugc-card ugc-card--skeleton"></div>').join('')}
            </div>
          </div>
        </section>

        <div id="jam-archive"></div>

        <div id="jam-more-games"></div>
      </div>
    `;
  }

  /** Earlier weeks that have games in them; an empty week is not worth a visit. */
  _showArchive(ids) {
    const target = document.getElementById('jam-archive');
    const past = (Array.isArray(ids) ? ids : []).map((id) => jamById(id)).filter(Boolean);
    if (!target || !past.length) return;
    target.innerHTML = `
      <section class="jam-archive" aria-labelledby="jam-archive-title">
        <h2 class="section-title" id="jam-archive-title"><span>${escapeHtml(jt('archive_title', undefined, 'Earlier themes'))}</span></h2>
        <ul class="jam-archive-list">
          ${past.map(p => `
            <li><a class="jam-archive-item${p.id === this.jam.id ? ' is-current' : ''}" href="/jam/${escapeAttribute(p.id)}" data-link${p.id === this.jam.id ? ' aria-current="page"' : ''}>
              ${jamArt(p.theme, 'jam-archive-art')}
              <span class="jam-archive-name">${escapeHtml(themeTitle(p.theme))}</span>
              <span class="jam-archive-dates">${escapeHtml(weekDates(p))}</span>
            </a></li>
          `).join('')}
        </ul>
      </section>`;
  }

  _daysLeft() {
    return Math.max(1, Math.ceil((this.jam.endsAt - Date.now()) / 86400000));
  }

  async init() {
    if (!this.jam) {
      updatePageSEO(`${jt('missing_title', undefined, 'No theme for that week')} | NexoraPlay`, jt('missing_desc', undefined, ''));
      return;
    }
    const title = themeTitle(this.jam.theme);
    updatePageSEO(
      jt('seo_title', { theme: title }, `${title}: weekly AI game theme | NexoraPlay`),
      `${themeBrief(this.jam.theme)} ${jt('seo_desc', undefined, 'Games people made with AI for this week\u2019s theme, free to play in your browser.')}`
    );
    trackSponsorElement(document.querySelector('#jam-sponsor [data-sponsor-id]'));
    document.getElementById('jam-prompt-btn')?.addEventListener('click', async () => {
      const ok = await copyText(themePrompt(this.jam.theme));
      showToast(ok
        ? jt('prompt_copied', undefined, 'Copied. Add your idea at the end and paste it into any AI tool.')
        : i18n.t('cpub.prompt_copy_failed'));
      if (ok) offerTools(document.querySelector('.jam-actions'));
    });
    const token = (this._token = (this._token || 0) + 1);
    const res = await listJamEntries(this.jam.id);
    if (token !== this._token) return;
    const target = document.getElementById('jam-entries');
    if (!target) return;
    const count = document.getElementById('jam-entries-count');

    if (!res.ok) {
      document.getElementById('jam-more-games')?.replaceChildren();
      showFailed(target, jt('entries_failed', undefined, 'Entries could not load'), res.error);
      return;
    }
    this._showArchive(res.weeks);
    const games = Array.isArray(res.games) ? res.games : [];
    if (count) {
      count.textContent = i18n.t('pages.games_count', { count: Math.max(Number(res.total) || 0, games.length) });
      count.hidden = games.length === 0;
    }
    if (!games.length) {
      target.innerHTML = `
        <div class="glass-panel empty-state-panel jam-empty">
          ${emptyWall(escapeAttribute(i18n.t('creator.add_your_game')))}
          <h3 class="player-section-subhead">${escapeHtml(this.isCurrent ? jt('empty_now', undefined, 'No entries yet. Yours can be the first.') : jt('empty_past', undefined, 'Nobody entered a game that week.'))}</h3>
        </div>
        ${this.isCurrent ? renderStarters({ panel: true }) : ''}`;
      const more = document.getElementById('jam-more-games');
      if (more && !more.childElementCount) {
        more.innerHTML = renderMoreToPlay();
        initMoreToPlay(more);
      }
      return;
    }
    // A short list still leads somewhere to play.
    const moreGames = document.getElementById('jam-more-games');
    if (moreGames && games.length <= 6 && !moreGames.childElementCount) {
      moreGames.innerHTML = renderMoreToPlay();
      initMoreToPlay(moreGames);
    }
    // Once a week is over, say which entry players liked most. Only real likes count, so a week
    // where nobody liked anything names no game.
    const top = games[0];
    const topNote = !this.isCurrent && Number(top?.likes) > 0
      ? `<p class="jam-top-note">${escapeHtml(jt('top_past', { title: top.title }, `${top.title} got the most likes that week.`))}</p>`
      : '';
    const entry = (g, i) => `<li class="jam-entry" data-rank="${i + 1}">${renderCreatorGameCard(g)}</li>`;
    target.innerHTML = `${topNote}<ol class="ugc-grid jam-entries-grid">${games.map(entry).join('')}</ol>`;
    if (res.hasMore) showMoreButton(target.querySelector('.jam-entries-grid'), games, (page) => listJamEntries(this.jam.id, page), entry);
  }
}
