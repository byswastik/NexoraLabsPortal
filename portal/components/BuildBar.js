/**
 * The bar under a game while somebody's road, trap or fastest lap is played: who built it, what is
 * to be beaten, and a like. It also carries the game's words to the server: a run that is over, or a road
 * the player puts up for everybody.
 */
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { QuestManager } from '../utils/questManager.js';
import { copyText } from '../utils/clipboard.js';
import { friendlyError } from '../utils/friendlyErrors.js';
import { showToast } from './Toast.js';
import { askFirst } from './AskSheet.js';
import { HEART, KINDS, WORDS, bestText, bt, buildCard, galleryOf, nameOf, resultText } from './buildCards.js';
import { beatenBuild, finished, flagBuild, flaggedBuild, getBuild, isBuildId, likeBuild, likedBuild, listBuilds, myBuild, nextBuild, putUp, takeDown } from '../creator/builds.js';

export class BuildBar {
  constructor(view, build) {
    this.view = view;
    this.build = build;
    this.game = view.game.id;
    this.line = '';
  }

  /** What the game frame is told: numbers from our own server, and two names it only ever writes as text. */
  get address() {
    const b = this.build;
    const words = { plan: b.plan, by: b.by, who: b.bestBy, best: b.best, ...(b.ghost ? { g: b.ghost } : {}), ...(beatenBuild(b.id) ? { out: 1 } : {}) };
    return Object.entries(words).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('');
  }

  show() {
    const bar = this.el = this.el || document.createElement('section');
    const b = this.build, mine = myBuild(b.id);
    bar.className = 'build-bar';
    bar.setAttribute('aria-label', nameOf(b));
    bar.innerHTML = `
      <div class="build-bar-copy">
        <b>${escapeHtml(nameOf(b))}</b>
        <span role="status">${escapeHtml(this.line || bestText(b))}</span>
      </div>
      <div class="build-bar-acts">
        <button type="button" class="build-like" data-build="like" aria-pressed="${likedBuild(b.id)}" aria-label="${escapeAttribute(bt('like'))}">${HEART}<span>${i18n.formatNumber(b.likes)}</span></button>
        <button type="button" class="is-next" data-build="next">${escapeHtml(bt(KINDS[this.game].next))}</button>
        <button type="button" data-build="copy">${escapeHtml(bt('copy'))}</button>
        <a href="${galleryOf(this.game)}" data-link>${escapeHtml(bt(KINDS[this.game].more))}</a>
        ${mine ? `<button type="button" class="is-quiet" data-build="remove">${escapeHtml(bt('remove'))}</button>`
          : `<button type="button" class="is-quiet" data-build="flag"${flaggedBuild(b.id) ? ' disabled' : ''}>${escapeHtml(bt('report'))}</button>`}
      </div>`;
    if (bar.isConnected) return;
    bar.addEventListener('click', (e) => { const what = e.target.closest('[data-build]')?.dataset.build; if (what) this[`_${what}`](); });
    document.querySelector('.player-stage-main .control-bar')?.before(bar);
  }

  async _like() {
    const on = !likedBuild(this.build.id), b = this.build;
    // The heart answers at once; the server's number follows
    const button = this.el.querySelector('[data-build="like"]');
    button.setAttribute('aria-pressed', String(on));
    button.disabled = true;
    const res = await likeBuild(b.id, on);
    if (res.ok) b.likes = res.likes; else showToast(res.error);
    this.show();
    this.el.querySelector('[data-build="like"]')?.focus();
  }

  /** Straight on to the next one, in the same frame: a game in full screen stays there. */
  async _next() {
    if (this._going) return true;
    this._going = true;
    try { return await this._go(); } finally { this._going = false; }
  }

  async _go() {
    // A list can be a minute old: one that was taken down since is passed over
    let next = this.build, res;
    for (let tries = 0; tries < 3 && next && !res?.ok; tries += 1) {
      next = await nextBuild(this.game, next.id);
      res = next && await getBuild(next.id);
      if (res && !res.ok && res.status !== 404) break;
    }
    if (!res?.ok) { showToast(res?.error || friendlyError('')); return false; }
    this.build = res.build;
    this.line = '';
    const to = new URLSearchParams(location.search);
    to.set('b', next.id);
    history.replaceState(history.state, '', `${location.pathname}?${to}`);
    this.show();
    setTimeout(() => this.view.reloadGame(), 0); // the game's question is answered first
    return true;
  }

  async _copy() {
    const lang = i18n.getLocale();
    const url = `${location.origin}/b/${this.build.id}${lang === 'en' ? '' : `?l=${lang}`}`; // a chat shows the maker and the result to beat
    showToast(await copyText(url) ? i18n.t('player.challenge_copied') : url);
  }

  async _flag() {
    const res = await flagBuild(this.build.id);
    showToast(res.ok ? bt('reported') : res.error);
    this.show();
  }

  async _remove() {
    if (!await askFirst({ title: bt('remove_sure'), text: bt('remove_text'), button: bt('remove') })) return;
    const res = await takeDown(this.build.id);
    if (!res.ok) { showToast(res.error); return; }
    showToast(bt('removed'));
    this.view.router?.navigateTo?.(this.view.router.localizePath?.(galleryOf(this.game)) || '/builds');
  }

  /** A run on this build is over: is it the best one, or the player's own best? */
  async ran({ result, ghost }) {
    const here = this.build, res = await finished(here.id, { result, ghost, keep: this.game !== WORDS });
    if (!res.ok || this.build !== here) return; // gone on to the next one meanwhile
    Object.assign(here, { best: res.best, bestBy: res.bestBy, finished: res.finished, ...(res.record && ghost ? { ghost } : {}) });
    if (!myBuild(here.id)) QuestManager.recordBuild();
    if (res.record && !myBuild(this.build.id)) window.dispatchEvent(new CustomEvent('nexora:feat', { detail: 'RECORD' }));
    this.line = res.record ? bt('record', { result: resultText(this.game, res.best) }) : [bestText(this.build), ...(res.yours ? [bt('yours', { result: resultText(this.game, res.yours) })] : [])].join(' · '); // whoever hid a word has no result on it
    this.show();
  }
}

/** The build an address asks for (/game/neon-drift-3d?b=abcdefgh), or null. */
export async function openBuild(view, id) {
  if (!isBuildId(id)) return null;
  const res = await getBuild(id);
  if (res.ok && res.build?.game === view.game.id) return new BuildBar(view, res.build);
  showToast(res.ok || res.status === 404 ? bt('gone') : res.error);
  return null;
}

/** On the two games' own pages: the newest builds, asked for once the player has scrolled near them. */
export async function fillBuildsRow(row, game) {
  const res = await listBuilds(game, 'new');
  if (!res.ok || !res.builds.length || !row.isConnected) return;
  row.innerHTML = `
    <h2 class="player-section-heading">${escapeHtml(bt('title'))}</h2>
    <ul class="builds-grid builds-grid--row">${res.builds.slice(0, 4).map(buildCard).join('')}</ul>
    <a class="home-build-all" href="${galleryOf(game)}" data-link>${escapeHtml(bt(KINDS[game].more))}</a>`;
  row.hidden = false;
}

/** NEXORA_BUILD from the game. Resolves with the answer it gets back. */
export async function buildFromGame(view, { do: what, plan, result, ghost }) {
  const run = { plan: String(plan || ''), result: Number(result), ghost: String(ghost || '') };
  if (what === 'done') {
    if (view._build?.build.plan === run.plan) await view._build.ran(run);
    return { ok: true };
  }
  if (what === 'next') return { ok: Boolean(await view._build?._next()) };
  if (what !== 'add') return { ok: false };
  const res = await putUp(view.game.id, run);
  if (!res.ok) return { ok: false, error: res.error || friendlyError('') };
  if (!res.twin) window.dispatchEvent(new CustomEvent('nexora:feat', { detail: 'BUILDER' }));
  // The bar comes up with the link to send; the game has its answer before that
  getBuild(res.id).then((there) => {
    if (!there.ok) return;
    view._build?.el?.remove();
    view._build = new BuildBar(view, there.build);
    view._build.show();
  }).catch(() => {});
  return { ok: true, id: res.id, twin: Boolean(res.twin) };
}
