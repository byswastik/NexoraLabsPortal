/**
 * The crew window: start one, answer an invite, or see today's places and the week's table.
 */

import { crewLink, joinCrew, leaveCrew, lookAtCrew, makeCrew, myCrew, readCrew } from '../creator/crew.js';
import { lastWeekLine } from './TodayGame.js';
import { getPlayerName, setPlayerName } from '../creator/creatorIdentity.js';
import { todaysGame } from '../utils/todayGame.js';
import { copyText } from '../utils/clipboard.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap, announcer } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';
import { showToast } from './Toast.js';

const wt = (key, params) => i18n.t(`crew.${key}`, params);
const crewName = (name) => wt('of', { name: `\u2068${name}\u2069` });

const row = (p, i, value) => `
  <li class="crew-row${p.you ? ' is-you' : ''}">
    <span class="today-rank" data-rank="${i + 1}">${i + 1}</span>
    <span class="today-name"><bdi>${escapeHtml(p.name)}</bdi>${p.you ? ` <small>${escapeHtml(wt('you'))}</small>` : ''}</span>
    <span class="today-score">${escapeHtml(i18n.formatNumber(value))}</span>
  </li>`;

export class CrewSheet {
  /** @param {string} [invited] the code of an invite link */
  async open(invited = '') {
    if (this.element) return;
    const el = document.createElement('div');
    el.className = 'cartridge-modal-overlay creator-sheet-overlay';
    el.id = 'crew-sheet';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'crew-title');
    el.innerHTML = `
      <div class="creator-sheet crew-sheet">
        <div class="creator-sheet-head">
          <h2 id="crew-title">${escapeHtml(wt('title'))}</h2>
          <button type="button" class="close-btn" data-crew-close aria-label="${escapeAttribute(i18n.t('common.close'))}">&times;</button>
        </div>
        <div id="crew-body"></div>
        <p class="creator-sheet-status" id="crew-status" role="status" aria-live="polite"></p>
      </div>`;
    document.body.appendChild(el);
    this.element = el;
    el.addEventListener('click', (e) => this._press(e));
    el.addEventListener('submit', (e) => { e.preventDefault(); this._enter(); });
    this._trap = new FocusTrap(el, { initialFocus: () => el.querySelector('[data-crew-close]'), onEscape: () => this.close(), returnFocus: true });
    this._trap.activate();
    const mine = myCrew();
    if (invited && invited !== mine?.code) await this._showInvite(invited, mine);
    else if (mine) await this._showCrew(readCrew({ fresh: true }));
    else this._showForm({ lede: wt('lede'), button: wt('start') });
  }

  close() {
    this._trap?.deactivate();
    this._trap = null;
    this.element?.remove();
    this.element = null;
  }

  _title(text) {
    const t = this.element?.querySelector('#crew-title');
    if (t) t.textContent = text;
  }

  _status(text, kind = 'info') {
    const s = this.element?.querySelector('#crew-status');
    if (!s) return;
    s.textContent = text;
    s.dataset.kind = kind;
    if (text) announcer.announce(text, kind === 'error' ? 'assertive' : 'polite');
  }

  _showForm({ lede, button, code = '' }) {
    this._code = code;
    const body = this.element?.querySelector('#crew-body');
    if (!body) return;
    body.innerHTML = `
      <form class="crew-form">
        <p class="creator-sheet-lede">${escapeHtml(lede)}</p>
        <label class="creator-field">
          <span class="creator-field-label">${escapeHtml(wt('name'))}</span>
          <input type="text" id="crew-name" maxlength="24" required dir="auto" autocomplete="nickname" value="${escapeAttribute(getPlayerName())}">
        </label>
        <button type="submit" class="btn-cyber">${escapeHtml(button)}</button>
      </form>`;
  }

  async _showInvite(code, mine) {
    this._wait();
    const res = await lookAtCrew(code);
    if (!this.element) return;
    if (!res.ok) {
      this.element.querySelector('#crew-body').innerHTML = '';
      if (res.status === 404) this._showForm({ lede: `${wt('gone')} ${wt('lede')}`, button: wt('start') });
      else this._status(res.error, 'error');
      return;
    }
    if (res.member) { await this._enter(code); return; } // an old member on this device
    this._title(wt('join_title', { name: `\u2068${res.crew.name}\u2069` }));
    this._showForm({ lede: `${wt('join_lede', { n: res.crew.size })}${mine ? ` ${wt('swap', { name: mine.name })}` : ''}`, button: wt('join'), code });
  }

  _wait() {
    const body = this.element?.querySelector('#crew-body');
    if (body) body.innerHTML = `<div class="crew-wait" aria-hidden="true"></div>`;
  }

  async _enter(code = this._code) {
    const box = this.element?.querySelector('#crew-name');
    if (box && box.value.trim()) setPlayerName(box.value);
    const button = this.element?.querySelector('.crew-form button');
    if (button) button.disabled = true;
    this._status('');
    const res = await (code ? joinCrew(code) : makeCrew());
    if (button) button.disabled = false;
    if (!this.element) return;
    if (!res.ok) { this._status(res.error, 'error'); return; }
    await this._showCrew(Promise.resolve(res));
  }

  async _showCrew(reading) {
    this._wait();
    const res = await reading;
    if (!this.element) return;
    if (!res) { this._showForm({ lede: `${wt('gone')} ${wt('lede')}`, button: wt('start') }); return; }
    const body = this.element.querySelector('#crew-body');
    if (!res.ok) { body.innerHTML = ''; this._status(res.error, 'error'); return; }
    this._title(crewName(res.crew.name));
    const game = todaysGame();
    const waiting = res.today.waiting.map((m) => (m.you ? wt('you') : `\u2068${m.name}\u2069`));
    body.innerHTML = `
      <section class="crew-table" aria-labelledby="crew-today">
        <h3 id="crew-today">${escapeHtml(wt('today', { game: game.title }))}</h3>
        ${res.today.places.length ? `<ol>${res.today.places.map((p, i) => row(p, i, p.score)).join('')}</ol>` : `<p class="creator-sheet-lede">${escapeHtml(wt('nobody'))}</p>`}
        ${res.today.places.length && waiting.length ? `<p class="crew-waiting">${escapeHtml(wt('waiting', { names: waiting.join(', ') }))}</p>` : ''}
        <a class="btn-cyber" href="/game/${escapeAttribute(game.id)}" data-link data-crew-close>${escapeHtml(i18n.t('today.play'))}</a>
      </section>
      <section class="crew-table" aria-labelledby="crew-week">
        <h3 id="crew-week">${escapeHtml(wt('week'))}</h3>
        ${res.week.last ? `<p class="crew-last">${escapeHtml(lastWeekLine(res.week.last))}</p>` : ''}
        <ol>${res.week.places.map((p, i) => row(p, i, p.points)).join('')}</ol>
        <p class="crew-waiting">${escapeHtml(wt('rule'))}</p>
      </section>
      <div class="creator-sheet-actions">
        <button type="button" class="btn-cyber" data-crew-invite>${escapeHtml(wt('invite'))}</button>
        <span class="creator-sheet-spacer"></span>
        <button type="button" class="btn-cyber-outline" data-crew-leave>${escapeHtml(wt('leave'))}</button>
      </div>`;
  }

  async _press(e) {
    if (e.target === this.element || e.target.closest('[data-crew-close]')) { this.close(); return; }
    if (e.target.closest('[data-crew-invite]')) {
      const url = crewLink(myCrew()?.code || '');
      if (navigator.share && window.matchMedia?.('(pointer: coarse)').matches) {
        await navigator.share({ title: 'NexoraPlay', text: wt('invite_text'), url }).catch(() => {});
        return;
      }
      showToast(await copyText(`${wt('invite_text')} ${url}`) ? wt('copied') : url);
    } else if (e.target.closest('[data-crew-leave]')) {
      const res = await leaveCrew();
      if (!res.ok) { this._status(res.error, 'error'); return; }
      this.close();
      showToast(wt('left'));
    }
  }
}
