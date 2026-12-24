/**
 * The Studio window: the games saved in this browser.
 *
 *  - Drop or choose an .html game, a one-game backup (.nxcart) or a full backup (.nxvault)
 *  - Play the built-in 3D demo, copy the starter prompt
 *  - Saved games with Play, Share, Backup and Remove, plus backup and restore of all of them
 *  - Optional supporter key (checked offline) and a short list of outside tools
 * All copy comes from the `studio` namespace so the window follows the visitor's language.
 */

import { friendlyError } from '../utils/friendlyErrors.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { sendForm } from '../utils/sendForm.js';
import { FocusTrap, announcer } from '../utils/a11y.js';
import { showToast } from './Toast.js';
import { i18n } from '../utils/i18n.js';
import { MONETIZATION_CONFIG } from '../config/monetization.config.js';
import { buildCartridgeShareLink, gameAsFile, saveFile } from '../cartridge/cartridgeValidator.js';
import { GAME_FILE_TYPES, droppedFiles } from '../creator/fileTypes.js';
import {
  listCartridges,
  saveCartridge,
  deleteCartridge,
  getVaultStats,
  exportCartridgeFile,
  parseCartridgeFile,
  exportVaultBackup,
  restoreVaultBackup,
  isOwnDraftName,
  isNobody
} from '../cartridge/cartridgeVault.js';
import { saveSlotFor } from '../cartridge/browserStandIns.js';
import { StorageVault } from '../utils/storageEngine.js';
import {
  ANTIGRAVITY_STARTER_PROMPT,
  DEMO_CARTRIDGE_ID,
  DEMO_THREEJS_CARTRIDGE
} from '../cartridge/antigravityPrompt.js';
import {
  activateSupporterKey,
  getSupporterStatus,
  clearSupporterKey
} from '../cartridge/supporterKey.js';
import { part } from '../utils/part.js';

/** Studio copy in the visitor's language. */
const st = (key, params) => i18n.t(`studio.${key}`, params);

/** Stored author names that only mean "made in this browser". */

/** A toolkit card's tag or description, translated when the link has an id we know. */
function toolkitText(tool, field) {
  const key = `studio.tk.${tool.id}.${field}`;
  const text = tool.id ? i18n.t(key) : key;
  return text === key ? String(tool[field] || '') : text;
}

const getToolkitLinks = () => Array.isArray(MONETIZATION_CONFIG.creatorToolkit)
  ? MONETIZATION_CONFIG.creatorToolkit
  : [];

function triggerFileDownload(filename, content, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 150);
}

async function copyTextSafe(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.className = 'share-clipboard-ta';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return Boolean(ok);
  } catch (_) {
    return false;
  }
}

export class CartridgeStudioModal {
  constructor(router) {
    this.router = router;
    this.element = document.createElement('div');
    this.element.id = 'cartridge-studio-modal';
    this.element.className = 'cartridge-modal-overlay hidden';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'cartridge-studio-title');
    this.focusTrap = null;
    this.previousActiveElement = null;
    this._cartridges = [];
    this._stats = { count: 0, maxCount: 0, totalBytes: 0, persisted: false, persistSupported: false };
    this._supporter = { active: false };
    this._pasting = false;
    this._pasted = '';
    this._statusMessage = '';
    this._statusKind = 'info';
    this._onVaultUpdated = null;
    this.init();
  }

  init() {
    this.render();
    document.body.appendChild(this.element);
    this.bindEvents();

    this._onVaultUpdated = () => {
      if (this.isOpen()) {
        this.refreshData();
      }
    };
    window.addEventListener('nexora:cartridges_updated', this._onVaultUpdated);
  }

  async refreshData() {
    try {
      const [items, stats, supporter] = await Promise.all([
        listCartridges(),
        getVaultStats(),
        getSupporterStatus()
      ]);
      this._cartridges = items;
      this._stats = stats;
      this._supporter = supporter;
    } catch (_) {}
    await this._press; // the list arrives while a finger is on a button: drawing now would lose the press
    this.render();
  }

  render() {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const hadModalFocus = Boolean(activeEl && this.element.contains(activeEl));
    const focusedId = activeEl?.id || '';

    const vaultListHtml = this._cartridges.length === 0
      ? `
        <div class="byog-empty-vault">
          <p>${escapeHtml(st('empty'))}</p>
        </div>
      `
      : this._cartridges.map(cart => {
          const kb = Math.max(1, Math.round((cart.byteSize || cart.html?.length || 0) / 1024));
          const safeId = escapeAttribute(cart.id);
          const safeTitle = escapeHtml(cart.title);
          const safeAuthor = escapeHtml(isOwnDraftName(cart.author) ? st('by_you') : isNobody(cart.author) ? st('by_link') : cart.author);
          return `
            <div class="byog-vault-item" role="listitem" data-cart-id="${safeId}">
              <div class="byog-vault-item-main">
                ${cart.thumbnail
                  ? `<img src="${escapeAttribute(cart.thumbnail)}" alt="" width="56" height="42" class="byog-vault-thumb">`
                  : `<div class="byog-vault-thumb-placeholder" aria-hidden="true">AI</div>`}
                <div class="byog-vault-meta">
                  <div class="byog-vault-title">${safeTitle}</div>
                  <div class="byog-vault-sub">${safeAuthor} • ${kb} KB</div>
                </div>
              </div>
              <div class="byog-vault-actions">
                <button type="button" class="byog-mini-btn byog-mini-btn--primary" data-action="play" data-id="${safeId}">${escapeHtml(st('play'))}</button>
                <button type="button" class="byog-mini-btn" data-action="share" data-id="${safeId}">${escapeHtml(st('share'))}</button>
                <button type="button" class="byog-mini-btn" data-action="export" data-id="${safeId}" title="${escapeAttribute(st('export_title'))}">${escapeHtml(st('export'))}</button>
                <button type="button" class="byog-mini-btn byog-mini-btn--danger" data-action="delete" data-id="${safeId}" aria-label="${escapeAttribute(st('remove_aria', { title: cart.title }))}">${escapeHtml(st('remove'))}</button>
              </div>
            </div>
          `;
        }).join('');

    const toolkitHtml = getToolkitLinks().map(tool => `
      <a href="${escapeAttribute(tool.href)}" target="_blank" rel="noopener noreferrer" class="byog-toolkit-card">
        <div class="byog-toolkit-head">
          <span class="byog-toolkit-name">${escapeHtml(tool.name)}</span>
          <span class="byog-toolkit-tag">${escapeHtml(toolkitText(tool, 'tag'))}</span>
        </div>
        <p class="byog-toolkit-desc">${escapeHtml(toolkitText(tool, 'desc'))}</p>
      </a>
    `).join('');

    const persistLabel = st(this._stats.persisted ? 'persist_on' : 'persist_off');

    const supporterCheckoutUrl = String(MONETIZATION_CONFIG.supporter?.checkoutUrl || '').trim();
    const hasCheckoutUrl = /^https:\/\//i.test(supporterCheckoutUrl);

    const supporterBadge = this._supporter.active
      ? `<span class="byog-gold-badge">${escapeHtml(st('supporter_active', { name: this._supporter.holder || '' }).trim())}</span>`
      : `<span class="byog-subtle-badge">${escapeHtml(st('supporter_optional'))}</span>`;

    this._pasted = this.element.querySelector('#byog-paste-text')?.value ?? this._pasted; // drawn anew, not thrown away
    this.element.innerHTML = `
      <div class="cartridge-studio-modal">
        <div class="byog-modal-header">
          <div class="byog-header-title-group">
            <span class="byog-eyebrow">${escapeHtml(st('eyebrow'))}</span>
            <h2 id="cartridge-studio-title">${escapeHtml(st('title'))}</h2>
          </div>
          <button type="button" class="close-btn" id="byog-close-btn" aria-label="${escapeAttribute(st('close'))}">&times;</button>
        </div>

        <div class="byog-safety-strip">
          <span class="byog-safety-pill">${escapeHtml(st('safety_pill'))}</span>
          <span class="byog-safety-copy">${escapeHtml(st('safety_copy'))}</span>
        </div>

        ${this._statusMessage ? `
          <div class="byog-status-banner byog-status-banner--${escapeAttribute(this._statusKind)}" role="status">
            ${escapeHtml(this._statusMessage)}
          </div>
        ` : ''}

        ${this._pasting ? `
        <form class="byog-hero-paste" id="byog-paste-form">
          <label for="byog-paste-text" class="creator-field-label">${escapeHtml(i18n.t('creator.paste_label'))}</label>
          <textarea id="byog-paste-text" rows="5" spellcheck="false" placeholder="<!DOCTYPE html>…"></textarea>
          <button type="submit" class="btn-cyber">${escapeHtml(i18n.t('creator.play_it'))}</button>
        </form>
        ` : `
        <div class="byog-dropzone" id="byog-dropzone" tabindex="0" role="button" aria-label="${escapeAttribute(st('drop_aria'))}">
          <div class="byog-dropzone-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
          </div>
          <div class="byog-dropzone-title">${escapeHtml(window.matchMedia?.('(pointer: coarse)').matches ? i18n.t('creator.choose_file') : st('drop_title'))}</div>
          <div class="byog-dropzone-sub">${escapeHtml(st('drop_sub'))}</div>
        </div>
        ${/Android/.test(navigator.userAgent) ? `<p class="creator-sheet-fineprint">${escapeHtml(st(window.matchMedia?.('(display-mode: standalone)').matches ? 'share_here' : 'share_once_installed'))}</p>` : ''}
        `}
        <input type="file" id="byog-file-input" class="sr-only" accept="${GAME_FILE_TYPES},.nxcart,.nxvault,application/json" multiple>

        <div class="byog-quick-actions">
          <button type="button" id="byog-paste-btn" class="${this._pasting ? 'btn-cyber-outline' : 'btn-cyber'}">
            ${escapeHtml(i18n.t(this._pasting ? 'creator.choose_file' : 'creator.paste_code'))}
          </button>
          <button type="button" id="byog-copy-prompt-btn" class="btn-cyber-outline">
            ${escapeHtml(st('copy_prompt'))}
          </button>
          <button type="button" id="byog-try-demo-btn" class="btn-cyber-outline">
            ${escapeHtml(st('play_demo'))}
          </button>
        </div>

        <section class="byog-section">
          <div class="byog-section-head">
            <h3>${escapeHtml(st('saved_title', { count: this._stats.count, max: this._stats.maxCount }))}</h3>
            <span class="byog-persist-chip">${escapeHtml(persistLabel)}</span>
          </div>
          <div class="byog-vault-list" id="byog-vault-list" role="list">
            ${vaultListHtml}
          </div>
          <div class="byog-vault-toolbar">
            <button type="button" id="byog-export-vault-btn" class="byog-mini-btn">${escapeHtml(st('backup_all'))}</button>
            <button type="button" id="byog-restore-vault-btn" class="byog-mini-btn">${escapeHtml(st('restore'))}</button>
            <input type="file" id="byog-vault-file-input" class="sr-only" accept=".nxvault,.json,application/json">
          </div>
        </section>

        ${hasCheckoutUrl || this._supporter.active ? `
        <section class="byog-section byog-supporter-section">
          <div class="byog-section-head">
            <h3>${escapeHtml(st('supporter_title'))}</h3>
            ${supporterBadge}
          </div>
          <div class="byog-gold-row">
            <input
              type="text"
              id="byog-gold-key-input"
              class="byog-text-input"
              placeholder="${escapeAttribute(st('supporter_ph'))}"
              aria-label="${escapeAttribute(st('supporter_title'))}"
              autocomplete="off"
              spellcheck="false"
            >
            <button type="button" id="byog-gold-key-btn" class="btn-cyber-outline">
              ${escapeHtml(st(this._supporter.active ? 'supporter_update' : 'supporter_activate'))}
            </button>
            ${this._supporter.active
              ? `<button type="button" id="byog-gold-clear-btn" class="byog-mini-btn">${escapeHtml(st('supporter_reset'))}</button>`
              : ''}
          </div>
          <div id="byog-gold-status" class="byog-gold-status" aria-live="polite">
            ${hasCheckoutUrl
              ? `<a href="${escapeAttribute(supporterCheckoutUrl)}" target="_blank" rel="noopener noreferrer" class="byog-mini-btn">${escapeHtml(st('supporter_get'))}</a>`
              : (!this._supporter.active ? escapeHtml(st('supporter_note')) : '')}
          </div>
        </section>` : ''}

        <section class="byog-section">
          <div class="byog-section-head">
            <h3>${escapeHtml(st('toolkit_title'))}</h3>
            <span class="byog-subtle-badge">${escapeHtml(st('toolkit_badge'))}</span>
          </div>
          <div class="byog-toolkit-grid">
            ${toolkitHtml}
          </div>
        </section>
      </div>
    `;

    if (this._pasting) this.element.querySelector('#byog-paste-text').value = this._pasted || '';

    if (this.isOpen() && hadModalFocus) {
      const target = (focusedId && this.element.querySelector(`#${CSS.escape(focusedId)}`))
        || this.element.querySelector('#byog-close-btn');
      if (this.focusTrap) {
        this.focusTrap.maintainFocus(target);
      } else if (target && typeof target.focus === 'function') {
        try { target.focus({ preventScroll: true }); } catch (_) {}
      }
    }
  }

  _setStatus(message, kind = 'info') {
    this._statusMessage = message;
    this._statusKind = kind;
    this.render();
    announcer.announce(message, 'polite');
  }

  /** One backup file, or everything that belongs to one game. */
  async _handleIncomingFiles(files, { backup = false } = {}) {
    const file = files?.[0];
    if (!file) return;
    const name = String(file.name || '').toLowerCase();
    let text = '';
    try {
      if (backup || /\.nx(?:vault|cart)$/.test(name)) text = await file.text();
    } catch (_) {
      this._setStatus(st('read_failed'), 'error');
      return;
    }

    try {
      if (backup || name.endsWith('.nxvault')) {
        const res = await restoreVaultBackup(text);
        await this.refreshData();
        const restoredMsg = [st('restored', { count: res.restoredCount }), res.full].filter(Boolean).join('. ');
        this._setStatus(restoredMsg, res.full ? 'error' : 'success');
        showToast(restoredMsg);
        return;
      }

      if (name.endsWith('.nxcart')) {
        const parsed = parseCartridgeFile(text);
        if (!parsed.valid) {
          this._setStatus(parsed.error ? friendlyError(parsed.error) : st('bad_file'), 'error');
          return;
        }
        const saved = await saveCartridge({ ...parsed.cartridge, source: 'nxcart-import' });
        await this.refreshData();
        showToast(st('added', { title: saved.title }));
        this._launchCartridge(saved.id);
        return;
      }

      await this.bring({ files });
    } catch (err) {
      this._setStatus(err?.message || st('add_failed'), 'error');
    }
  }

  /** Files or pasted code, the same way as on the home page. */
  async bring(input) {
    try {
      this._setStatus(i18n.t('creator.checking'));
      const { takeGame } = await part(() => import('../creator/takeGame.js'));
      const game = await takeGame(input, st('default_title'));
      if (!game.ok) {
        this._setStatus(game.message, 'error');
        return;
      }
      const saved = await saveCartridge({
        title: game.title,
        author: 'Local Creator',
        html: game.html,
        tool: game.tool,
        source: 'html-drop'
      });
      this._pasting = false;
      this.element.querySelector('#byog-paste-text')?.remove();
      this._pasted = '';
      await this.refreshData();
      showToast(game.note || st('added', { title: saved.title }));
      this._launchCartridge(saved.id);
    } catch (err) {
      this._setStatus(err?.message || st('add_failed'), 'error');
    }
  }

  _launchCartridge(id) {
    this.close({ restoreFocus: false });
    const targetPath = `/cartridge/${encodeURIComponent(id)}`;
    if (this.router && typeof this.router.navigateTo === 'function') {
      this.router.navigateTo(targetPath);
    } else {
      window.location.href = targetPath;
    }
  }

  bindEvents() {
    this.element.addEventListener('pointerdown', () => {
      this._press = new Promise((done) => {
        const over = () => setTimeout(done, 60);
        for (const end of ['pointerup', 'pointercancel']) window.addEventListener(end, over, { once: true, capture: true });
        setTimeout(done, 1500);
      });
    });
    this.element.addEventListener('click', async (e) => {
      if (e.target === this.element || e.target.closest('#byog-close-btn')) {
        this.close();
        return;
      }

      const pasteBtn = e.target.closest('#byog-paste-btn');
      if (pasteBtn) {
        this._pasting = !this._pasting;
        this._statusMessage = '';
        this.render();
        this.element.querySelector(this._pasting ? '#byog-paste-text' : '#byog-file-input')[this._pasting ? 'focus' : 'click']();
        return;
      }

      if (e.target.closest('#byog-dropzone')) {
        const fileInput = this.element.querySelector('#byog-file-input');
        if (fileInput) fileInput.click();
        return;
      }

      if (e.target.closest('#byog-try-demo-btn')) {
        try {
          await saveCartridge(DEMO_THREEJS_CARTRIDGE);
        } catch (_) {}
        showToast(st('demo_starting'));
        this._launchCartridge(DEMO_CARTRIDGE_ID);
        return;
      }

      if (e.target.closest('#byog-copy-prompt-btn')) {
        const ok = await copyTextSafe(ANTIGRAVITY_STARTER_PROMPT);
        if (ok) {
          this._setStatus(st('prompt_copied'), 'success');
          showToast(st('prompt_toast'));
        } else {
          this._setStatus(st('copy_blocked'), 'error');
        }
        return;
      }

      if (e.target.closest('#byog-export-vault-btn')) {
        try {
          const json = await exportVaultBackup();
          const stamp = new Date().toISOString().slice(0, 10);
          triggerFileDownload(`nexoraplay-vault-${stamp}.nxvault`, json);
          this._setStatus(st('backup_done'), 'success');
          showToast(st('backup_done'));
        } catch (err) {
          this._setStatus(err?.message || st('backup_failed'), 'error');
        }
        return;
      }

      if (e.target.closest('#byog-restore-vault-btn')) {
        const vaultInput = this.element.querySelector('#byog-vault-file-input');
        if (vaultInput) vaultInput.click();
        return;
      }

      if (e.target.closest('#byog-gold-key-btn')) {
        const input = this.element.querySelector('#byog-gold-key-input');
        const statusEl = this.element.querySelector('#byog-gold-status');
        const keyStr = input ? input.value.trim() : '';
        const res = await activateSupporterKey(keyStr);
        if (res.valid) {
          this._supporter = { active: true, ...res };
          const unlockedMsg = st('supporter_active', { name: res.holder || '' }).trim();
          this._setStatus(unlockedMsg, 'success');
          showToast(unlockedMsg);
        } else {
          if (statusEl) statusEl.textContent = st('supporter_bad');
          this._setStatus(st('supporter_bad'), 'error');
        }
        return;
      }

      if (e.target.closest('#byog-gold-clear-btn')) {
        clearSupporterKey();
        this._supporter = { active: false };
        this._setStatus(st('supporter_cleared'), 'info');
        return;
      }

      const actionBtn = e.target.closest('[data-action][data-id]');
      if (actionBtn) {
        const action = actionBtn.dataset.action;
        const id = actionBtn.dataset.id;
        const cart = this._cartridges.find(c => c.id === id);
        if (!cart) return;

        if (action === 'play') {
          this._launchCartridge(id);
        } else if (action === 'delete') {
          const { askFirst } = await part(() => import('./AskSheet.js'));
          if (!await askFirst({ title: i18n.t('ask.delete_title'), text: i18n.t('ask.draft_gone', { title: cart.title }), button: i18n.t('ask.delete'), danger: true })) return;
          await deleteCartridge(id);
          StorageVault.delete('game_saves', saveSlotFor(id)).catch(() => {});
          await this.refreshData();
          this._setStatus(st('removed', { title: cart.title }), 'info');
        } else if (action === 'export') {
          const content = exportCartridgeFile(cart);
          const safeSlug = cart.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cartridge';
          triggerFileDownload(`${safeSlug}.nxcart`, content);
          showToast(st('backup_done'));
        } else if (action === 'share') {
          const share = await buildCartridgeShareLink(cart, {
            portalOrigin: window.location.origin
          });
          if (share.ok && share.url) {
            await copyTextSafe(share.url);
            this._setStatus(st('link_copied'), 'success');
            showToast(st('link_copied'));
          } else {
            saveFile(await gameAsFile(cart, window.location.origin));
            this._setStatus(st('too_big_for_link'), 'info');
          }
        }
      }
    });

    this.element.addEventListener('submit', (e) => {
      if (e.target.id !== 'byog-paste-form') return;
      e.preventDefault();
      const text = e.target.querySelector('textarea').value;
      if (text.trim()) this.bring({ text });
      else this._setStatus(i18n.t('creator.paste_first'), 'error');
    });
    this.element.addEventListener('paste', (e) => {
      if (e.target.id !== 'byog-paste-text' || e.target.value.trim()) return;
      if ((e.clipboardData?.getData('text/plain') || '').length > 200) setTimeout(() => sendForm(e.target.form), 0);
    });

    this.element.addEventListener('keydown', (e) => {
      if (e.target && e.target.id === 'byog-dropzone' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const fileInput = this.element.querySelector('#byog-file-input');
        if (fileInput) fileInput.click();
      }
    });

    this.element.addEventListener('change', (e) => {
      const target = e.target;
      if (target && target.id === 'byog-file-input' && target.files && target.files[0]) {
        this._handleIncomingFiles(Array.from(target.files));
        target.value = '';
      } else if (target && target.id === 'byog-vault-file-input' && target.files && target.files[0]) {
        this._handleIncomingFiles([target.files[0]], { backup: true });
        target.value = '';
      }
    });

    this.element.addEventListener('dragover', (e) => {
      const zone = e.target.closest('#byog-dropzone');
      if (!zone) return;
      e.preventDefault();
      zone.classList.add('is-dragover');
    });

    this.element.addEventListener('dragleave', (e) => {
      const zone = e.target.closest('#byog-dropzone');
      if (!zone) return;
      zone.classList.remove('is-dragover');
    });

    this.element.addEventListener('drop', (e) => {
      const zone = e.target.closest('#byog-dropzone');
      if (!zone) return;
      e.preventDefault();
      zone.classList.remove('is-dragover');
      if (!e.dataTransfer?.files?.length) return;
      droppedFiles(e.dataTransfer).then((files) => this._handleIncomingFiles(files)).catch(() => this._setStatus(st('read_failed'), 'error'));
    });
  }

  _syncTriggerExpanded(expanded) {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('#header-byog-btn, #home-byog-open-btn, [aria-controls="cartridge-studio-modal"]').forEach(btn => {
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    });
  }

  open() {
    this.previousActiveElement = typeof document !== 'undefined' ? document.activeElement : null;
    this._statusMessage = '';
    this.render();
    this.element.classList.remove('hidden');
    this._syncTriggerExpanded(true);


    if (this.focusTrap) {
      this.focusTrap.deactivate({ restoreFocus: false });
      this.focusTrap = null;
    }
    this.focusTrap = new FocusTrap(this.element, {
      initialFocus: () => this.element.querySelector('#byog-close-btn'),
      onEscape: () => this.close(),
      returnFocus: true,
      returnFocusElement: this.previousActiveElement
    });
    this.focusTrap.activate();

    // Hydrate IndexedDB vault + supporter state asynchronously while preserving focus
    this.refreshData();
  }

  close({ restoreFocus = true } = {}) {
    if (!this.isOpen() && !this.focusTrap) return;
    const opener = this.previousActiveElement;
    this.previousActiveElement = null;

    if (this.focusTrap) {
      this.focusTrap.deactivate({ restoreFocus: false });
      this.focusTrap = null;
    }

    this.element.classList.add('hidden');
    this._syncTriggerExpanded(false);

    if (
      restoreFocus &&
      opener &&
      opener.isConnected !== false &&
      (!document.body || document.body.contains(opener)) &&
      !opener.disabled &&
      typeof opener.focus === 'function'
    ) {
      try {
        opener.focus({ preventScroll: true });
      } catch (_) {
        try { opener.focus(); } catch (_) {}
      }
    }
  }

  isOpen() {
    return !this.element.classList.contains('hidden');
  }

  destroy() {
    this.close({ restoreFocus: false });
    if (this._onVaultUpdated) {
      window.removeEventListener('nexora:cartridges_updated', this._onVaultUpdated);
      this._onVaultUpdated = null;
    }
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}
