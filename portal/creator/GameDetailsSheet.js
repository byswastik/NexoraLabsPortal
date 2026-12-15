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

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap, announcer } from '../utils/a11y.js';
import { GAME_TOOLS, publishGame, updateGame, deleteGame, MAX_GAME_HTML_BYTES, canCompress } from './gamesApi.js';
import { getCreatorName, setCreatorName, buildKeyBackup, downloadText } from './creatorIdentity.js';
import { validateCartridgeHtml } from '../cartridge/cartridgeValidator.js';

const LAST_TOOL_STORAGE = 'nexora_creator_last_tool_v1';

/** Guesses whether a game reports scores, so the box starts ticked for those that do. */
export function detectScoreBridge(html) {
  return /NexoraCartridge\s*\.\s*reportScore\s*\(/.test(String(html || ''));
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

  open({ mode = 'publish', html = '', title = '', game = null, cover = '' } = {}) {
    this.mode = mode;
    this.html = html;
    this.game = game;
    // A frame captured from the running game, used as the gallery and link-preview picture.
    this.cover = typeof cover === 'string' && cover.startsWith('data:image/') ? cover : '';
    this.replacementHtml = null;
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
    const tool = g.tool || lastTool();
    const hasScores = isEdit ? Boolean(g.hasScores) : detectScoreBridge(this.html);
    const visibility = g.visibility || 'unlisted';
    const wantsListing = isEdit ? visibility === 'listed' || visibility === 'pending' : false;
    const listingNote = {
      listed: 'Listed in the public gallery.',
      pending: 'Waiting for review before it shows in the gallery.',
      rejected: 'Not accepted for the gallery. The link still works.',
      unlisted: 'Only people with the link can find it.'
    }[visibility] || '';

    const el = document.createElement('div');
    el.className = 'cartridge-modal-overlay creator-sheet-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'creator-sheet-title');
    el.innerHTML = `
      <form class="creator-sheet" id="creator-sheet-form" novalidate>
        <div class="creator-sheet-head">
          <h2 id="creator-sheet-title">${isEdit ? 'Edit your game' : 'Publish your game'}</h2>
          <button type="button" class="close-btn" data-sheet-close aria-label="Close">&times;</button>
        </div>
        ${isEdit ? '' : `
          <p class="creator-sheet-lede">You get a link anyone can open and play. Nothing to install, no account needed.</p>
        `}
        ${this._coverToSend() ? `
          <figure class="creator-sheet-cover">
            <img src="${escapeAttribute(this._coverToSend())}" alt="" width="160" height="90">
            <figcaption>Cover picture, taken from your game</figcaption>
          </figure>
        ` : ''}

        <label class="creator-field">
          <span class="creator-field-label">Game name</span>
          <input name="title" type="text" maxlength="80" required value="${escapeAttribute(this.defaultTitle)}" autocomplete="off">
        </label>

        <label class="creator-field">
          <span class="creator-field-label">Your name</span>
          <input name="author" type="text" maxlength="40" value="${escapeAttribute(g.author || getCreatorName())}" placeholder="Shown as the maker" autocomplete="nickname">
        </label>

        <fieldset class="creator-field creator-tool-field">
          <legend class="creator-field-label">Made with</legend>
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
          <span class="creator-field-label">How to play <span class="creator-field-hint">(optional)</span></span>
          <textarea name="description" rows="3" maxlength="280" placeholder="Arrow keys to move, space to jump.">${escapeHtml(g.description || '')}</textarea>
        </label>

        <label class="creator-check">
          <input type="checkbox" name="hasScores" ${hasScores ? 'checked' : ''}>
          <span>
            <strong>Daily score board</strong>
            <span class="creator-check-sub">For games that call <code>NexoraCartridge.reportScore(score)</code>. Scores come from the game itself, so treat them as bragging rights, not prizes.</span>
          </span>
        </label>

        <label class="creator-check">
          <input type="checkbox" name="requestListing" ${wantsListing ? 'checked' : ''}>
          <span>
            <strong>Show it in the public gallery</strong>
            <span class="creator-check-sub">Games that players report can be taken down. Your link works straight away either way.${isEdit && listingNote ? ` Right now: ${escapeHtml(listingNote)}` : ''}</span>
          </span>
        </label>

        ${isEdit ? `
          <div class="creator-sheet-row">
            <button type="button" class="btn-cyber-outline" data-sheet-replace>Replace game file</button>
            <span class="creator-replace-name" id="creator-replace-name" aria-live="polite"></span>
            <input type="file" class="sr-only" id="creator-replace-input" accept=".html,.htm,text/html">
          </div>
        ` : ''}

        <p class="creator-sheet-status" id="creator-sheet-status" role="status" aria-live="polite"></p>

        <div class="creator-sheet-actions">
          ${isEdit ? '<button type="button" class="creator-danger-btn" data-sheet-delete>Delete game</button>' : ''}
          <span class="creator-sheet-spacer"></span>
          <button type="button" class="btn-cyber-outline" data-sheet-close>Cancel</button>
          <button type="submit" class="btn-cyber" id="creator-sheet-submit">${isEdit ? 'Save changes' : 'Publish'}</button>
        </div>
        ${isEdit ? '' : `
          <p class="creator-sheet-fineprint">Publishing saves a private key in this browser that lets you edit or delete the game later. You can download a copy of it from My games.</p>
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
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const text = await file.text().catch(() => '');
      const check = validateCartridgeHtml(text, { fallbackTitle: this.game?.title || 'My game' });
      const nameEl = el.querySelector('#creator-replace-name');
      if (!check.valid) {
        this.replacementHtml = null;
        if (nameEl) nameEl.textContent = '';
        this._status(check.error || 'That file is not a playable HTML game.', 'error');
        return;
      }
      this.replacementHtml = check.sanitizedHtml;
      if (nameEl) nameEl.textContent = `${file.name} will replace the current version.`;
      this._status('');
    });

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
      hasScores: data.get('hasScores') === 'on',
      requestListing: data.get('requestListing') === 'on'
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
      this._status('Give your game a name.', 'error');
      this.element.querySelector('input[name="title"]')?.focus();
      return;
    }
    if (!canCompress()) {
      this._status('This browser is too old to publish games. Try a current Chrome, Edge, Firefox or Safari.', 'error');
      return;
    }
    const html = this.mode === 'edit' ? this.replacementHtml : this.html;
    if (html && new TextEncoder().encode(html).byteLength > MAX_GAME_HTML_BYTES) {
      this._status('This game is larger than 512 KB. Ask your AI to make it smaller, for example by drawing shapes instead of embedding images.', 'error');
      return;
    }
    setCreatorName(fields.author);
    rememberTool(fields.tool);

    if (this.mode === 'edit') {
      this._setBusy(true, 'Saving…');
      const cover = this._coverToSend();
      const res = await updateGame(this.game.id, { ...fields, ...(html ? { html } : {}), ...(cover ? { cover } : {}) });
      this._setBusy(false, 'Save changes');
      if (!res.ok) {
        this._status(res.error, 'error');
        return;
      }
      this.close({ action: 'saved', game: res.game });
      return;
    }

    this._setBusy(true, 'Publishing…');
    const res = await publishGame({ html, ...fields, cover: this._coverToSend() });
    this._setBusy(false, 'Publish');
    if (!res.ok) {
      this._status(res.error, 'error');
      return;
    }
    this.close({ action: 'published', game: res.game });
  }

  /** The captured cover, sent on publish, and on edit only when the game has none yet. */
  _coverToSend() {
    if (!this.cover) return '';
    if (this.mode === 'edit' && this.game?.cover) return '';
    return this.cover;
  }

  async _onDelete() {
    if (this._busy || !this.game) return;
    const ok = typeof window.confirm === 'function'
      ? window.confirm(`Delete "${this.game.title}"? Its link, plays, likes and scores go away for good.`)
      : false;
    if (!ok) return;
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
  return true;
}
