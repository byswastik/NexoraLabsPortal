/**
 * `/builds`: roads for Touge Legends, rooms for Trick Dungeon, traps for Draw & Smash, light puzzles for
 * Prism Logic and hidden words for Cipher Blocks that players built, open to everybody, and
 * the fastest lap in the world on each circuit of Sunset Micro-Drift.
 * Newest first or most liked first; the address keeps which of them is showing (?of=traps&by=likes).
 */
import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { listBuilds } from '../creator/builds.js';
import { KINDS, LAPS, ROADS, bt, buildCard, fillMine, galleryOf } from '../components/buildCards.js';

export class BuildsView {
  constructor() {
    const asked = new URLSearchParams(globalThis.location?.search || '');
    this.game = Object.keys(KINDS).find((g) => KINDS[g].of && KINDS[g].of === asked.get('of')) || ROADS;
    this.sort = asked.get('by') === 'likes' ? 'liked' : 'new';
    this.page = 0;
  }

  async render() {
    const waiting = Array.from({ length: 6 }, () => '<li class="build-card build-card--waiting" aria-hidden="true"></li>').join('');
    return `
      <div class="page-container builds-page" id="builds-page">
        <header class="builds-head">
          <h1>${escapeHtml(bt('title'))}</h1>
          <p>${escapeHtml(bt('sub'))}</p>
        </header>
        <section class="builds-mine" id="builds-mine" hidden></section>
        <div class="builds-bar">
          <div class="builds-kinds" role="group" aria-label="${escapeAttribute(bt('title'))}">
            ${Object.keys(KINDS).map((g) => this._button('kind', g, bt(KINDS[g].tab), this.game === g)).join('')}
          </div>
          <div class="builds-sorts" role="group" aria-label="${escapeAttribute(bt('order'))}"${this.game === LAPS ? ' hidden' : ''}>
            ${this._button('sort', 'new', bt('new'), this.sort === 'new')}${this._button('sort', 'liked', bt('liked'), this.sort === 'liked')}
          </div>
          <a class="btn-cyber builds-make" id="builds-make" data-link href="/game/${this.game}?build=1">${escapeHtml(bt(KINDS[this.game].make))}</a>
        </div>
        <p class="builds-even" id="builds-even">${escapeHtml(bt(KINDS[this.game].note))}</p>
        <ul class="builds-grid" id="builds-grid" aria-busy="true">${waiting}</ul>
        <div class="load-more-wrapper"><button type="button" class="btn-cyber-outline" id="builds-more" hidden>${escapeHtml(bt('more'))}</button></div>
      </div>`;
  }

  _button(what, value, words, on) {
    return `<button type="button" data-${what}="${value}" aria-pressed="${on}">${escapeHtml(words)}</button>`;
  }

  async init() {
    updatePageSEO(bt('seo_title'), bt('seo_desc'));
    this.el = document.getElementById('builds-page');
    this.el?.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'builds-more' || b.hasAttribute('data-again')) { this._load(b.id === 'builds-more'); return; }
      if (b.dataset.kind) this.game = b.dataset.kind;
      if (b.dataset.sort) this.sort = b.dataset.sort;
      this._switch();
    });
    fillMine(this.el.querySelector('#builds-mine'));
    await this._load();
  }

  _switch() {
    for (const b of this.el.querySelectorAll('[data-kind], [data-sort]')) b.setAttribute('aria-pressed', String(b.dataset.kind ? b.dataset.kind === this.game : b.dataset.sort === this.sort));
    const make = this.el.querySelector('#builds-make');
    make.setAttribute('href', `/game/${this.game}?build=1`);
    make.textContent = bt(KINDS[this.game].make);
    this.el.querySelector('.builds-sorts').hidden = this.game === LAPS; // twelve circuits, always in the same order
    this.el.querySelector('#builds-even').textContent = bt(KINDS[this.game].note);
    const q = new URLSearchParams(galleryOf(this.game).split('?')[1] || '');
    if (this.sort === 'liked' && this.game !== LAPS) q.set('by', 'likes');
    try { history.replaceState(history.state, '', `${location.pathname}${String(q) ? `?${q}` : ''}`); } catch (_) {}
    this._load();
  }

  async _load(more = false) {
    const turn = this._turn = (this._turn || 0) + 1;
    const grid = this.el.querySelector('#builds-grid'), next = this.el.querySelector('#builds-more');
    this.page = more ? this.page + 1 : 0;
    grid.setAttribute('aria-busy', 'true');
    next.disabled = true;
    const res = await listBuilds(this.game, this.game === LAPS ? 'new' : this.sort, this.page);
    if (turn !== this._turn || !grid.isConnected) return;
    grid.setAttribute('aria-busy', 'false');
    next.disabled = false;
    if (!res.ok) {
      if (more) this.page -= 1;
      else grid.innerHTML = `<li class="builds-none"><p>${escapeHtml(res.error)}</p><button type="button" class="btn-cyber-outline" data-again>${escapeHtml(bt('again'))}</button></li>`;
      next.hidden = !more;
      return;
    }
    // Someone may put a road up between two pages: the same one is not shown twice
    const there = new Set(more ? [...grid.querySelectorAll('a')].map((a) => a.getAttribute('href').split('b=')[1]) : []);
    const cards = res.builds.filter((b) => !there.has(b.id)).map(buildCard).join('');
    if (more) grid.insertAdjacentHTML('beforeend', cards);
    else grid.innerHTML = cards || `<li class="builds-none"><p>${escapeHtml(bt('none'))}</p></li>`;
    next.hidden = !res.more;
  }

  unmount() { this._turn = -1; }
}
