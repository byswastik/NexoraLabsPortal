/**
 * `/explore`: the public gallery of games people made with AI tools.
 * Only games a person approved appear here (see /admin). Sort by new or popular, filter by tool.
 * `/made-with/:tool` is the same view opened on one tool, with that tool's heading and words
 * (shared with the edge Function that prerenders the page for search engines).
 */

import { emptyWall } from '../creator/emptyWall.js';
import { showToast } from '../components/Toast.js';
import { showFailed } from '../components/FailedPanel.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderSponsorMarkup, trackSponsorElement } from '../components/SponsorSlot.js';
import { pickCampaign } from '../../shared/sponsor-campaigns.js';
import { liveNetworkUnit, renderNetworkBanner } from '../components/NetworkBanner.js';

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { GAME_TOOLS, listGames, listTools } from '../creator/gamesApi.js';
import { followed } from '../creator/following.js';
import { renderCreatorGameCard } from '../creator/creatorCards.js';
import { toolPage } from '../../shared/tool-pages.js';

/* The edge page for search engines keeps the English copy in shared/tool-pages.js;
   the app shows the same words in the player's language. */
function toolText(id, field) {
  const page = toolPage(id);
  if (!page) return '';
  if (field === 'intro') return i18n.t(`toolpage.intro.${id}`);
  const key = id === 'other' ? `toolpage.${field}_other` : `toolpage.${field}`;
  return i18n.t(key, { name: page.name });
}
import { renderStarters } from '../creator/starters.js';
import { i18n } from '../utils/i18n.js';
import { renderMoreToPlay, initMoreToPlay } from '../components/MoreToPlay.js';
import { currentJam } from '../../shared/jams.js';
import { jt, themeTitle } from '../creator/jamText.js';

const ct = (key, params) => i18n.t(`creator.${key}`, params);

const SPONSOR_TILE_AFTER = 6;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Local midnight on the Monday of the week that holds `ms`. */
function weekStart(ms) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** "Picked this week", "Picked last week" or "Picked the week of Dec 8". */
function weekLabel(start, now = Date.now()) {
  const weeksAgo = Math.round((weekStart(now) - start) / WEEK_MS);
  if (weeksAgo <= 0) return ct('picks_week_this');
  if (weeksAgo === 1) return ct('picks_week_last');
  const d = new Date(start);
  const opts = { month: 'short', day: 'numeric' };
  if (d.getFullYear() !== new Date(now).getFullYear()) opts.year = 'numeric';
  return ct('picks_week_of', { date: new Intl.DateTimeFormat(i18n.getLocale() || 'en', opts).format(d) });
}

export class ExploreView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    const q = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
    // The gallery opens on Picks (games a person played and chose). With no picks yet, or when
    // the visitor asked for another order, it shows that order instead.
    const sort = q.get('sort');
    this.sortChosen = ['picks', 'new', 'popular'].includes(sort);
    this.sort = this.sortChosen ? sort : 'picks';
    const tool = String(params?.tool || q.get('tool') || '').toLowerCase();
    this.tool = GAME_TOOLS.some(t => t.id === tool) ? tool : '';
    this.prompts = q.get('prompts') === '1';
    this.remixable = q.get('remix') === '1';
    this.live = q.get('live') === '1';
    this.following = q.get('following') === '1' && followed().length > 0;
    this.page = 1;
    this.games = [];
    this.hasMore = false;
    this.error = '';
  }

  /** A quiet link to this week's theme, so gallery visitors find it. */
  _jamLink() {
    const jam = currentJam();
    if (!jam) return '';
    return `<a class="btn-cyber-outline" href="/jam" data-link>${escapeHtml(jt('home_link', { theme: themeTitle(jam.theme) }, `This week: ${themeTitle(jam.theme)}`))}</a>`;
  }

  async render() {
    return `
      <div class="page-container creator-page explore-page">
        <header class="creator-page-head">
          <h1 id="explore-heading">${escapeHtml(this._heading())}</h1>
          <p id="explore-intro">${escapeHtml(this._intro())}</p>
          <div class="jam-actions">
            <a class="btn-cyber" href="/" data-link>${escapeHtml(ct('add_your_game'))}</a>
            ${this._jamLink()}
            <a class="btn-cyber-outline explore-ranking-link" href="/best-ai-for-games" data-link>${escapeHtml(i18n.t('ranking.link'))}</a>
          </div>
        </header>

        <div class="creator-filter-bar" role="group" aria-label="${escapeAttribute(ct('sort_filter'))}">
          <div class="creator-filter-lead">
            <div class="creator-seg" role="radiogroup" aria-label="${escapeAttribute(ct('sort_aria'))}">
              ${['picks', 'new', 'popular'].map(s => `
                <button type="button" class="creator-seg-btn" role="radio" data-sort="${s}" aria-checked="${this.sort === s ? 'true' : 'false'}">${escapeHtml(ct({ picks: 'sort_picks', new: 'sort_new', popular: 'sort_popular' }[s]))}</button>
              `).join('')}
            </div>
            <button type="button" class="creator-filter-chip creator-prompt-filter" id="explore-prompts" aria-pressed="${this.prompts ? 'true' : 'false'}">${escapeHtml(ct('filter_prompts'))}</button>
            <button type="button" class="creator-filter-chip creator-prompt-filter" id="explore-remix" aria-pressed="${this.remixable ? 'true' : 'false'}">${escapeHtml(i18n.t('remix.filter'))}</button>
            <button type="button" class="creator-filter-chip creator-prompt-filter" id="explore-live" aria-pressed="${this.live ? 'true' : 'false'}">${escapeHtml(i18n.t('live.tag'))}</button>
            ${followed().length ? `<button type="button" class="creator-filter-chip creator-prompt-filter" id="explore-following" aria-pressed="${this.following}">${escapeHtml(ct('following'))}</button>` : ''}
          </div>
          <div class="creator-tool-filter" role="radiogroup" aria-label="${escapeAttribute(ct('made_with'))}">
            <button type="button" class="creator-filter-chip" role="radio" data-tool="" aria-checked="${this.tool ? 'false' : 'true'}">${escapeHtml(ct('all_tools'))}</button>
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
          <button type="button" class="btn-cyber-3d" id="explore-more-btn">${escapeHtml(ct('show_more'))}</button>
        </div>
        <div id="explore-more-games"></div>
      </div>
    `;
  }

  _heading() {
    if (this.tool) return toolText(this.tool, 'heading');
    return this.sort === 'picks' ? ct('picks_title') : ct('gallery_title');
  }

  _intro() {
    if (this.tool) return toolText(this.tool, 'intro');
    return this.sort === 'picks' ? ct('picks_intro') : ct('gallery_intro');
  }

  _syncHeading() {
    const heading = document.getElementById('explore-heading');
    const intro = document.getElementById('explore-intro');
    if (heading) heading.textContent = this._heading();
    if (intro) intro.textContent = this._intro();
  }

  _updateSeo() {
    if (this.tool) {
      updatePageSEO(`${toolText(this.tool, 'title')} | NexoraPlay`, toolText(this.tool, 'intro'));
    } else {
      updatePageSEO(`${ct('gallery_title')} | NexoraPlay`, ct('gallery_intro'));
    }
  }

  async init() {
    this._updateSeo();
    this._onClick = (e) => {
      const sortBtn = e.target.closest('[data-sort]');
      const toolBtn = e.target.closest('.creator-filter-chip[data-tool]');
      if (e.target.closest('#explore-prompts')) {
        this.prompts = !this.prompts;
        this._syncControls();
        this._reload();
      } else if (e.target.closest('#explore-remix')) {
        this.remixable = !this.remixable;
        this._syncControls();
        this._reload();
      } else if (e.target.closest('#explore-live')) {
        this.live = !this.live;
        this._syncControls();
        this._reload();
      } else if (e.target.closest('#explore-following')) {
        this.following = !this.following;
        // A maker's newest game is what one follows for, picked or not
        if (this.following && this.sort === 'picks') this.sort = 'new';
        this._syncHeading();
        this._syncControls();
        this._reload();
      } else if (sortBtn) {
        this.sort = sortBtn.dataset.sort;
        this.sortChosen = true;
        this._syncHeading();
        this._syncControls();
        this._reload();
      } else if (toolBtn) {
        this.tool = toolBtn.dataset.tool;
        this._syncControls();
        const heading = document.getElementById('explore-heading');
        const intro = document.getElementById('explore-intro');
        if (heading) heading.textContent = this._heading();
        if (intro) intro.textContent = this._intro();
        this._updateSeo();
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
    document.getElementById('explore-prompts')?.setAttribute('aria-pressed', String(this.prompts));
    document.getElementById('explore-remix')?.setAttribute('aria-pressed', String(this.remixable));
    document.getElementById('explore-live')?.setAttribute('aria-pressed', String(this.live));
    document.getElementById('explore-following')?.setAttribute('aria-pressed', String(this.following));
    const q = new URLSearchParams();
    if (this.sort !== 'picks') q.set('sort', this.sort);
    if (this.prompts) q.set('prompts', '1');
    if (this.remixable) q.set('remix', '1');
    if (this.live) q.set('live', '1');
    if (this.following) q.set('following', '1');
    const qs = q.toString();
    const path = this.tool ? `/made-with/${this.tool}` : '/explore';
    try {
      window.history.replaceState(window.history.state, '', `${path}${qs ? `?${qs}` : ''}`);
    } catch (_) {}
  }

  /**
   * Only the tools that have games get a button, so none of them opens an empty page. A tool whose
   * games are on screen counts too, as the list of tools can be a few minutes old.
   */
  _showTools() {
    if (!this._tools) return;
    this.games.forEach((g) => this._tools.add(g.tool));
    document.querySelectorAll('.creator-tool-filter [data-tool]').forEach((b) => {
      const id = b.dataset.tool;
      b.hidden = Boolean(id) && id !== 'other' && id !== this.tool && !this._tools.has(id);
    });
  }

  _makers() {
    return this.following ? followed().map((m) => m.id) : [];
  }

  _reload() {
    this.games = [];
    this._loadPage(1);
  }

  async _loadPage(page) {
    const token = (this._loadToken = (this._loadToken || 0) + 1);
    const btn = document.getElementById('explore-more-btn');
    if (btn) btn.disabled = true;
    // The buttons for the AI tools, ready with the first games when the answer comes in time, else a bit later
    const tools = this._tools || page > 1 ? null : listTools().then((r) => {
      if (!r.ok) return;
      this._tools = new Set((r.tools || []).map((t) => t.id));
      if (this.page) this._showTools();
    }).catch(() => {});
    let res = await listGames({ sort: this.sort === 'picks' ? 'new' : this.sort, tool: this.tool, page, prompts: this.prompts, remixable: this.remixable, live: this.live, picked: this.sort === 'picks', makers: this._makers() });
    if (token !== this._loadToken) return;
    if (this.sort === 'picks' && !this.sortChosen && page === 1 && res.ok && !(res.games || []).length) {
      // Nothing picked yet (here, or for this tool): show the newest games rather than an empty page.
      this.sort = 'new';
      this._syncControls();
      this._syncHeading();
      res = await listGames({ sort: 'new', tool: this.tool, page, prompts: this.prompts, remixable: this.remixable, live: this.live, makers: this._makers() });
    }
    if (tools) await Promise.race([tools, new Promise((go) => setTimeout(go, 300))]);
    if (token !== this._loadToken) return;
    if (btn) btn.disabled = false;
    const target = document.getElementById('explore-results');
    if (!target) return;

    if (!res.ok) {
      // The games already on screen stay, and so does the button to ask for more
      if (page > 1) return showToast(res.error);
      document.getElementById('explore-more-games')?.replaceChildren();
      showFailed(target, ct('gallery_failed'), res.error);
      document.getElementById('explore-more-wrap')?.classList.add('hidden');
      return;
    }
    this.page = page;
    // Games that came in since the first page push others down a place: none is shown twice
    const known = new Set(page === 1 ? [] : this.games.map((g) => g.id));
    const fresh = res.games.filter((g) => !known.has(g.id));
    this.games = page === 1 ? fresh : this.games.concat(fresh);
    this.hasMore = Boolean(res.hasMore);
    this._showTools();
    // With no game at all there is nothing to sort, filter or rank: only the way to make the first
    const bare = this.games.length === 0 && this.sort === 'new' && !this.tool && !this.prompts && !this.remixable && !this.live && !this.following;
    document.querySelector('.explore-page')?.classList.toggle('is-bare', bare);
    if (this.games.length === 0) {
      target.innerHTML = `
        <div class="glass-panel empty-state-panel">
          ${emptyWall(escapeAttribute(i18n.t('creator.add_your_game')))}
          <h2 class="player-section-subhead">${escapeHtml(this.following ? ct('following_empty') : this.live ? i18n.t('live.filter_empty') : this.remixable ? i18n.t('remix.filter_empty') : ct(this.sort === 'picks' ? 'picks_empty' : (this.prompts ? 'prompts_empty' : (this.tool ? 'tool_empty' : 'gallery_empty'))))}</h2>
          <p class="player-sheet-body">${escapeHtml(ct('gallery_empty_desc'))}</p>
          ${bare ? '' : `<a href="/" data-link class="btn-cyber">${escapeHtml(ct('add_your_game'))}</a>`}
        </div>
        ${renderStarters({ panel: true })}`;
    } else {
      const picks = this.sort === 'picks';
      // One labelled sponsor tile after the sixth game, only once the gallery has enough games
      // that it never crowds them out.
      let tile = '';
      if (this.games.length > SPONSOR_TILE_AFTER) {
        if (this._sponsor === undefined) this._sponsor = pickCampaign('gallery-tile');
        // The house "advertise here" tile stays off the gallery: only a booked sponsor shows.
        if (this._sponsor && this._sponsor.kind !== 'house') {
          tile = `<div class="ugc-card sponsor-tile-wrap">${renderSponsorMarkup(this._sponsor, 'gallery-tile', { variant: 'tile' })}</div>`;
        } else {
          // No booked sponsor: the ad network's square banner, once the player allows advertising.
          const unit = liveNetworkUnit('rectangle');
          tile = unit ? `<div class="ugc-card network-tile-wrap">${renderNetworkBanner(unit)}</div>` : '';
        }
      }
      // Picks come in weeks, newest first, each card with the line on why it was picked.
      const groups = [];
      fresh.forEach((g, i) => {
        const key = picks ? weekStart(Number(g.pickedAt) || 0) : 0;
        if (!groups.length || groups[groups.length - 1].key !== key) groups.push({ key, cards: [] });
        const cards = groups[groups.length - 1].cards;
        cards.push(renderCreatorGameCard(g, { pickNote: picks }));
        if (page === 1 && tile && i + 1 === SPONSOR_TILE_AFTER) cards.push(tile);
      });
      // More games join the ones on screen, so nothing moves and the keyboard stays where it is
      if (page === 1) target.innerHTML = '';
      const firstNew = target.querySelectorAll('.ugc-card').length;
      for (const gr of groups) {
        const cards = gr.cards.join('');
        const grid = target.querySelector(`.ugc-grid[data-week="${gr.key}"]`);
        if (grid) grid.insertAdjacentHTML('beforeend', cards);
        else target.insertAdjacentHTML('beforeend', picks ? `
          <section class="explore-week" aria-labelledby="explore-week-${gr.key}">
            <h2 class="explore-week-head" id="explore-week-${gr.key}">${escapeHtml(weekLabel(gr.key))}</h2>
            <div class="ugc-grid" data-week="${gr.key}">${cards}</div>
          </section>` : `<div class="ugc-grid" data-week="${gr.key}">${cards}</div>`);
      }
      if (page > 1) target.querySelectorAll('.ugc-card')[firstNew]?.querySelector('a')?.focus({ preventScroll: true });
      if (page === 1) trackSponsorElement(target.querySelector('[data-sponsor-id]'));
    }
    document.getElementById('explore-more-wrap')?.classList.toggle('hidden', !this.hasMore);
    // A thin gallery (or one filtered to a quiet tool) still leads somewhere to play.
    const more = document.getElementById('explore-more-games');
    if (more) {
      const thin = !this.hasMore && this.games.length < 4;
      if (thin && !more.childElementCount) {
        more.innerHTML = renderMoreToPlay();
        initMoreToPlay(more);
      } else if (!thin) {
        more.innerHTML = '';
      }
    }
  }

  unmount() {
    this._loadToken = (this._loadToken || 0) + 1;
    document.querySelector('.creator-page')?.removeEventListener('click', this._onClick);
  }
}
