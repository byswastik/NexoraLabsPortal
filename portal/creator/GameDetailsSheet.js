/**
 * One sheet for publishing a game and for editing one you published.
 *
 *   const sheet = new GameDetailsSheet();
 *   const result = await sheet.open({ mode: 'publish', html, title });
 *   // result: { action: 'published', game } | { action: 'saved', game } | { action: 'deleted' } | null
 *
 * Copy is plain and honest: publishing makes a private link; the gallery listing is reviewed;
 * scores in user games are self-reported and only for fun.
 */

import { showToast } from '../components/Toast.js';
import { drawnCard } from './drawnCard.js';
import { newsFrom } from './makerNews.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap, announcer } from '../utils/a11y.js';
import { GAME_TOOLS, publishGame, updateGame, deleteGame, MAX_GAME_HTML_BYTES } from './gamesApi.js';
import { keepsBest } from './savedBest.js';
import { getCreatorName, setCreatorName, buildKeyBackup, markKeyKept } from './creatorIdentity.js';
import { downloadText } from '../utils/download.js';
import { GAME_FILE_TYPES } from './fileTypes.js';
import { i18n } from '../utils/i18n.js';
import { currentJam, jamById } from '../../shared/jams.js';
import { jt, themeTitle, themeBrief } from './jamText.js';
import { part } from '../utils/part.js';

const pt = (key, params) => i18n.t(`cpub.${key}`, params);

/* Send the prompt only when we know what it was, or the maker typed one. An edit opened from a
   list that never loaded the prompt must not wipe it by sending an empty box. */
function promptField(form, data) {
  const box = form.querySelector('textarea[name="prompt"]');
  if (!box) return {};
  const value = String(data.get('prompt') || '').trim();
  return box.dataset.known === '1' || value ? { prompt: value } : {};
}

const LAST_TOOL_STORAGE = 'nexora_creator_last_tool_v1';

/** Guesses whether a game reports scores, so the box starts ticked for those that do. */
export function detectScoreBridge(html) {
  return /NexoraCartridge\s*(?:\?\.|\.)\s*reportScore\s*(?:\?\.)?\(/.test(String(html || '')) || keepsBest(html);
}

function lastTool() {
  try {
    const t = localStorage.getItem(LAST_TOOL_STORAGE);
    return GAME_TOOLS.some(x => x.id === t) ? t : '';
  } catch (_) {
    return '';
  }
}

function rememberTool(tool) {
  try { localStorage.setItem(LAST_TOOL_STORAGE, tool); } catch (_) {}
}

export class GameDetailsSheet {
  constructor() {
    this.element = null;
    this.focusTrap = null;
    this._resolve = null;
    this._busy = false;
  }

  open({ mode = 'publish', html = '', title = '', tool = '', game = null, cover = '', remixOf = null } = {}) {
    this.mode = mode;
    this.html = html;
    this.game = game;
    this.remixOf = remixOf;
    this.madeWith = GAME_TOOLS.some((t) => t.id === tool) ? tool : '';
    // A frame captured from the running game, used as the gallery and link-preview picture.
    this.cover = typeof cover === 'string' && cover.startsWith('data:image/') ? cover : '';
    // Opened with the next version already in hand: its picture takes the place of the old one
    this.replacementHtml = mode === 'edit' && html ? html : null;
    this.newLook = Boolean(this.replacementHtml);
    this.defaultTitle = title || game?.title || '';
    this._render();
    return new Promise((resolve) => {
      this._resolve = resolve;
    });
  }

  _render() {
    this.close(null, { silent: true });
    const isEdit = this.mode === 'edit';
    const g = this.game || {};
    const tool = g.tool || this.madeWith || lastTool();
    const hasScores = isEdit ? Boolean(g.hasScores) : detectScoreBridge(this.html);
    const visibility = g.visibility || 'unlisted';
    const wantsListing = isEdit ? visibility === 'listed' || visibility === 'pending' : false;
    const listingNote = {
      listed: pt('note_listed'),
      pending: pt('note_pending'),
      rejected: pt('note_rejected'),
      unlisted: pt('note_unlisted')
    }[visibility] || '';

    const el = document.createElement('div');
    el.className = 'cartridge-modal-overlay creator-sheet-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'creator-sheet-title');
    el.innerHTML = `
      <form class="creator-sheet" id="creator-sheet-form" novalidate>
        <div class="creator-sheet-head">
          <h2 id="creator-sheet-title">${escapeHtml(pt(isEdit ? 'sheet_edit' : 'sheet_publish'))}</h2>
          <button type="button" class="close-btn" data-sheet-close aria-label="${escapeAttribute(pt('close'))}">&times;</button>
        </div>
        ${isEdit ? '' : `
          <p class="creator-sheet-lede">${escapeHtml(pt('lede'))}</p>
          ${this.remixOf ? `<p class="creator-sheet-fineprint">${escapeHtml(i18n.t('remix.of', { title: this.remixOf.title, name: this.remixOf.author }))}</p>` : ''}
        `}
        ${this._coverToSend() ? `
          <figure class="creator-sheet-cover">
            <img src="${escapeAttribute(this._coverToSend())}" alt="" width="160" height="90">
            <figcaption>${escapeHtml(pt('cover_caption'))}</figcaption>
          </figure>
        ` : ''}

        <label class="creator-field">
          <span class="creator-field-label">${escapeHtml(pt('field_name'))}</span>
          <input name="title" type="text" maxlength="80" required value="${escapeAttribute(this.defaultTitle)}" autocomplete="off">
        </label>

        <label class="creator-field">
          <span class="creator-field-label">${escapeHtml(pt('field_author'))}</span>
          <input name="author" type="text" maxlength="40" value="${escapeAttribute(g.author || getCreatorName())}" placeholder="${escapeAttribute(pt('author_ph'))}" autocomplete="nickname">
        </label>

        <fieldset class="creator-field creator-tool-field">
          <legend class="creator-field-label">${escapeHtml(pt('field_tool'))}</legend>
          <div class="creator-tool-chips">
            ${GAME_TOOLS.map(t => `
              <label class="creator-tool-chip">
                <input type="radio" name="tool" value="${escapeAttribute(t.id)}" ${t.id === tool ? 'checked' : ''}>
                <span>${escapeHtml(t.label)}</span>
              </label>
            `).join('')}
          </div>
        </fieldset>

        <label class="creator-field">
          <span class="creator-field-label">${escapeHtml(pt('field_howto'))} <span class="creator-field-hint">${escapeHtml(pt('optional'))}</span></span>
          <textarea name="description" rows="3" maxlength="280" placeholder="${escapeAttribute(pt('howto_ph'))}">${escapeHtml(g.description || '')}</textarea>
        </label>

        <label class="creator-field">
          <span class="creator-field-label">${escapeHtml(pt('field_prompt'))} <span class="creator-field-hint">${escapeHtml(pt('optional'))}</span></span>
          <textarea name="prompt" rows="4" maxlength="4000" class="creator-prompt-input" data-known="${g.prompt !== undefined ? '1' : '0'}" placeholder="${escapeAttribute(pt('prompt_ph'))}">${escapeHtml(g.prompt || '')}</textarea>
          <span class="creator-field-sub">${escapeHtml(pt('prompt_sub'))}</span>
        </label>

        <label class="creator-check">
          <input type="checkbox" name="hasScores" ${hasScores ? 'checked' : ''}>
          <span>
            <strong>${escapeHtml(pt('scores_title'))}</strong>
            <span class="creator-check-sub">${escapeHtml(pt('scores_sub')).replace('{code}', '<code>NexoraCartridge.reportScore(score)</code>')}</span>
          </span>
        </label>

        <label class="creator-check">
          <input type="checkbox" name="requestListing" ${wantsListing ? 'checked' : ''}>
          <span>
            <strong>${escapeHtml(pt('listing_title'))}</strong>
            <span class="creator-check-sub">${escapeHtml(pt('listing_sub'))}${isEdit && listingNote ? ` ${escapeHtml(pt('right_now', { note: listingNote }))}` : ''}</span>
          </span>
        </label>

        <label class="creator-check">
          <input type="checkbox" name="remixable" ${(isEdit ? g.remixable : this.remixOf) ? 'checked' : ''}>
          <span>
            <strong>${escapeHtml(i18n.t('remix.allow_title'))}</strong>
            <span class="creator-check-sub">${escapeHtml(i18n.t('remix.allow_sub'))}</span>
          </span>
        </label>

        ${this._jamMarkup(isEdit, g)}

        ${isEdit ? `
          <div class="creator-sheet-row">
            <button type="button" class="btn-cyber-outline" data-sheet-replace>${escapeHtml(pt('replace_file'))}</button>
            <span class="creator-replace-name" id="creator-replace-name" aria-live="polite">${this.replacementHtml ? escapeHtml(pt('will_replace', { name: this.defaultTitle })) : ''}</span>
            <input type="file" class="sr-only" id="creator-replace-input" accept="${GAME_FILE_TYPES}" multiple>
          </div>
        ` : ''}

        <p class="creator-sheet-status" id="creator-sheet-status" role="status" aria-live="polite"></p>

        <div class="creator-sheet-actions">
          ${isEdit ? `<button type="button" class="creator-danger-btn" data-sheet-delete>${escapeHtml(pt('delete_game'))}</button>` : ''}
          <span class="creator-sheet-spacer"></span>
          <button type="button" class="btn-cyber-outline" data-sheet-close>${escapeHtml(pt('cancel'))}</button>
          <button type="submit" class="btn-cyber" id="creator-sheet-submit">${escapeHtml(pt(isEdit ? 'save_changes' : 'publish'))}</button>
        </div>
        ${isEdit ? '' : `
          <p class="creator-sheet-fineprint">${escapeHtml(pt('fineprint'))}</p>
        `}
      </form>
    `;
    document.body.appendChild(el);
    this.element = el;
    this._bind();
    this.focusTrap = new FocusTrap(el, {
      initialFocus: () => el.querySelector('input[name="title"]'),
      onEscape: () => this.close(null),
      returnFocus: true
    });
    this.focusTrap.activate();
  }

  /** The week's theme: a tick box while a week runs, or a note when the game entered an earlier week. */
  _jamMarkup(isEdit, g) {
    const week = currentJam(Date.now());
    if (!week) return '';
    if (isEdit && g.jam && g.jam !== week.id) {
      const past = jamById(g.jam);
      return past ? `<p class="creator-sheet-fineprint creator-jam-note">${escapeHtml(jt('entered_past', { theme: themeTitle(past.theme) }, `Entered in the ${themeTitle(past.theme)} theme.`))}</p>` : '';
    }
    const checked = isEdit ? g.jam === week.id : false;
    return `
        <label class="creator-check creator-jam-check">
          <input type="checkbox" name="enterJam" ${checked ? 'checked' : ''}>
          <span>
            <strong>${escapeHtml(jt('enter_label', { theme: themeTitle(week.theme) }, `Enter this week's theme: ${themeTitle(week.theme)}`))}</strong>
            <span class="creator-check-sub">${escapeHtml(themeBrief(week.theme))} ${escapeHtml(jt('enter_sub', undefined, 'Entries need the gallery box ticked. The theme page lists them by likes.'))}</span>
          </span>
        </label>`;
  }

  _status(text, kind = 'info') {
    const s = this.element?.querySelector('#creator-sheet-status');
    if (!s) return;
    s.textContent = text;
    s.dataset.kind = kind;
    if (text) announcer.announce(text, kind === 'error' ? 'assertive' : 'polite');
  }

  _bind() {
    const el = this.element;
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-sheet-close]')) {
        if (!this._busy) this.close(null);
        return;
      }
      if (e.target.closest('[data-sheet-replace]')) {
        el.querySelector('#creator-replace-input')?.click();
        return;
      }
      if (e.target.closest('[data-sheet-delete]')) {
        this._onDelete();
      }
    });

    el.querySelector('#creator-replace-input')?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      const { takeGame } = await part(() => import('./takeGame.js'));
      const made = await takeGame({ files }, this.game?.title || pt('my_game'));
      const nameEl = el.querySelector('#creator-replace-name');
      if (!made.ok) {
        this.replacementHtml = null;
        if (nameEl) nameEl.textContent = '';
        this._status(made.message, 'error');
        return;
      }
      this.replacementHtml = made.html;
      this.newLook = false;
      if (nameEl) nameEl.textContent = pt('will_replace', { name: files[0].name });
      this._status('');
    });

    // Only gallery games can enter the weekly theme, so the theme box follows the gallery box.
    const listing = el.querySelector('input[name="requestListing"]');
    const jamBox = el.querySelector('input[name="enterJam"]');
    if (listing && jamBox) {
      const sync = () => {
        jamBox.disabled = !listing.checked;
        jamBox.closest('.creator-check')?.classList.toggle('is-disabled', !listing.checked);
      };
      listing.addEventListener('change', sync);
      sync();
    }

    el.querySelector('#creator-sheet-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this._onSubmit();
    });
  }

  _readForm() {
    const form = this.element.querySelector('#creator-sheet-form');
    const data = new FormData(form);
    return {
      title: String(data.get('title') || '').trim(),
      author: String(data.get('author') || '').trim(),
      tool: String(data.get('tool') || 'other'),
      description: String(data.get('description') || '').trim(),
      ...promptField(form, data),
      hasScores: data.get('hasScores') === 'on',
      requestListing: data.get('requestListing') === 'on',
      remixable: data.get('remixable') === 'on',
      ...(form.querySelector('input[name="enterJam"]') ? { enterJam: data.get('enterJam') === 'on' } : {})
    };
  }

  _setBusy(busy, label) {
    this._busy = busy;
    const btn = this.element?.querySelector('#creator-sheet-submit');
    if (btn) {
      btn.disabled = busy;
      if (label) btn.textContent = label;
    }
    this.element?.querySelectorAll('button, input, textarea').forEach(x => {
      if (x !== btn) x.disabled = busy;
    });
  }

  async _onSubmit() {
    if (this._busy) return;
    const fields = this._readForm();
    if (!fields.title) {
      this._status(pt('need_name'), 'error');
      this.element.querySelector('input[name="title"]')?.focus();
      return;
    }
    const html = this.mode === 'edit' ? this.replacementHtml : this.html;
    if (html && new TextEncoder().encode(html).byteLength > MAX_GAME_HTML_BYTES) {
      this._status(pt('too_big'), 'error');
      return;
    }
    setCreatorName(fields.author);
    rememberTool(fields.tool);

    if (this.mode === 'edit') {
      this._setBusy(true, pt('saving'));
      const cover = this._coverToSend();
      const renamed = ['title', 'author', 'tool'].some((k) => fields[k] !== this.game[k]);
      const card = renamed && !cover && !this.game.cover ? await this._card(fields) : '';
      const res = await updateGame(this.game.id, { ...fields, ...(html ? { html } : {}), ...(cover ? { cover } : {}), ...(card ? { card } : {}) });
      this._setBusy(false, pt('save_changes'));
      if (!res.ok) {
        this._status(res.error, 'error');
        return;
      }
      if (res.twin) showToast(pt('twin', { title: res.twin }));
      this.close({ action: 'saved', game: res.game });
      return;
    }

    this._setBusy(true, pt('publishing'));
    const cover = this._coverToSend();
    const res = await publishGame({ html, ...fields, remixOf: this.remixOf?.id, cover, card: cover ? '' : await this._card(fields) });
    this._setBusy(false, pt('publish'));
    if (!res.ok) {
      this._status(res.error, 'error');
      return;
    }
    newsFrom(res.game);
    if (res.twin) showToast(pt('twin', { title: res.twin }));
    window.dispatchEvent(new CustomEvent('nexora:feat', { detail: 'MAKER' }));
    this.close({ action: 'published', game: res.game });
  }

  /** A game without a telling picture still gets one for its link in a chat: its name, drawn large. */
  _card({ title, author, tool }) {
    const label = GAME_TOOLS.find((t) => t.id === tool && t.id !== 'other')?.label;
    return drawnCard({ title, author, madeWith: label || '', seed: this.game?.id || title });
  }

  /** The captured cover, sent on publish, and on edit only when the game has none yet. */
  _coverToSend() {
    if (!this.cover) return '';
    if (this.mode === 'edit' && this.game?.cover && !this.newLook) return '';
    return this.cover;
  }

  async _onDelete() {
    if (this._busy || !this.game) return;
    const { askFirst } = await part(() => import('../components/AskSheet.js'));
    if (!await askFirst({ title: i18n.t('ask.delete_title'), text: pt('delete_confirm', { title: this.game.title }), button: i18n.t('ask.delete'), danger: true })) return;
    this._setBusy(true);
    const res = await deleteGame(this.game.id);
    this._setBusy(false);
    if (!res.ok) {
      this._status(res.error, 'error');
      return;
    }
    this.close({ action: 'deleted', id: this.game.id });
  }

  close(result = null, { silent = false } = {}) {
    if (this.focusTrap) {
      this.focusTrap.deactivate({ restoreFocus: !silent });
      this.focusTrap = null;
    }
    if (this.element) {
      this.element.remove();
      this.element = null;
    }
    if (!silent && this._resolve) {
      const r = this._resolve;
      this._resolve = null;
      r(result);
    }
  }
}

/** Offers the key backup file. Used right after a first publish and on My games. */
export function saveKeyBackupFile() {
  const text = buildKeyBackup();
  if (!text) return false;
  downloadText('nexoraplay-creator-key.json', text);
  markKeyKept();
  return true;
}
