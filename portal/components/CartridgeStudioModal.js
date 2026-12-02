/**
 * NexoraPlay BYOG AI Cartridge Studio Modal
 *
 * Accessible WAI-ARIA dialog for importing/playing single-file AI HTML5 & Three.js games:
 *  - Drag-and-drop & file picker for `.html`, `.nxcart`, and `.nxvault`
 *  - 1-click "Copy Antigravity Prompt" & "Try 3D Demo Cartridge"
 *  - IndexedDB local shelf with Play, Share, Export `.nxcart`, and Delete
 *  - Safari ITP storage persistence badge & 1-click `.nxvault` Export / Restore
 *  - Offline Ed25519 Gold Cabinet Supporter Key verifier
 *  - Tasteful Creator Toolkit Affiliate shelf (`rel="noopener noreferrer"`)
 */

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap, announcer } from '../utils/a11y.js';
import { showToast } from './Toast.js';
import {
  buildCartridgeShareLink,
  validateCartridgeHtml
} from '../cartridge/cartridgeValidator.js';
import {
  listCartridges,
  saveCartridge,
  deleteCartridge,
  getVaultStats,
  exportCartridgeFile,
  parseCartridgeFile,
  exportVaultBackup,
  restoreVaultBackup
} from '../cartridge/cartridgeVault.js';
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

const CREATOR_TOOLKIT_LINKS = [
  {
    name: 'Kenney CC0 Assets',
    tag: 'Free CC0',
    desc: 'Thousands of public-domain 3D models, UI packs, and arcade sprites.',
    href: 'https://kenney.nl/assets'
  },
  {
    name: 'Meshy 3D AI',
    tag: 'AI 3D Models',
    desc: 'Generate game-ready .glb meshes and PBR textures from text prompts.',
    href: 'https://www.meshy.ai/?ref=nexoraplay'
  },
  {
    name: 'ElevenLabs SFX',
    tag: 'AI Audio',
    desc: 'Synthesize crisp game sound effects and arcade voice cues in seconds.',
    href: 'https://elevenlabs.io/sound-effects?ref=nexoraplay'
  },
  {
    name: 'Antigravity & Cursor',
    tag: 'AI Builders',
    desc: 'Vibe-code single-file HTML5 & Three.js games using our starter prompt.',
    href: 'https://cursor.com/?ref=nexoraplay'
  }
];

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
    this._stats = { count: 0, maxCount: 50, totalBytes: 0, persisted: false, persistSupported: false };
    this._supporter = { active: false };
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
    this.render();
  }

  render() {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const hadModalFocus = Boolean(activeEl && this.element.contains(activeEl));
    const focusedId = activeEl?.id || '';

    const vaultListHtml = this._cartridges.length === 0
      ? `
        <div class="byog-empty-vault">
          <p>No custom AI cartridges saved yet. Drop any <code>.html</code> game above or launch the built-in 3D Three.js demo in 1 click.</p>
        </div>
      `
      : this._cartridges.map(cart => {
          const kb = Math.max(1, Math.round((cart.byteSize || cart.html?.length || 0) / 1024));
          const safeId = escapeAttribute(cart.id);
          const safeTitle = escapeHtml(cart.title);
          const safeAuthor = escapeHtml(cart.author || 'Local Creator');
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
                <button type="button" class="byog-mini-btn byog-mini-btn--primary" data-action="play" data-id="${safeId}">Play</button>
                <button type="button" class="byog-mini-btn" data-action="share" data-id="${safeId}">Share</button>
                <button type="button" class="byog-mini-btn" data-action="export" data-id="${safeId}" title="Export .nxcart">.nxcart</button>
                <button type="button" class="byog-mini-btn byog-mini-btn--danger" data-action="delete" data-id="${safeId}" aria-label="Delete ${escapeAttribute(cart.title)}">Remove</button>
              </div>
            </div>
          `;
        }).join('');

    const toolkitHtml = CREATOR_TOOLKIT_LINKS.map(tool => `
      <a href="${escapeAttribute(tool.href)}" target="_blank" rel="noopener noreferrer" class="byog-toolkit-card">
        <div class="byog-toolkit-head">
          <span class="byog-toolkit-name">${escapeHtml(tool.name)}</span>
          <span class="byog-toolkit-tag">${escapeHtml(tool.tag)}</span>
        </div>
        <p class="byog-toolkit-desc">${escapeHtml(tool.desc)}</p>
      </a>
    `).join('');

    const persistLabel = this._stats.persisted
      ? 'Persistent Storage Active'
      : 'Export .nxvault regularly on Safari';

    const supporterBadge = this._supporter.active
      ? `<span class="byog-gold-badge">Gold Cabinet Active — ${escapeHtml(this._supporter.holder || 'Supporter')}</span>`
      : `<span class="byog-subtle-badge">Offline Ed25519 Verification</span>`;

    this.element.innerHTML = `
      <div class="cartridge-studio-modal">
        <div class="byog-modal-header">
          <div class="byog-header-title-group">
            <span class="byog-eyebrow">Zero-Ops BYOG AI Cartridge Deck</span>
            <h2 id="cartridge-studio-title">Add &amp; Play AI HTML Games</h2>
          </div>
          <button type="button" class="close-btn" id="byog-close-btn" aria-label="Close AI Cartridge Studio">&times;</button>
        </div>

        <div class="byog-safety-strip">
          <span class="byog-safety-pill">Air-Gapped Sandbox — Offline Safe</span>
          <span class="byog-safety-copy">Runs in a zero-network <code>null</code>-origin sandbox with offline Three.js, PixiJS v8 &amp; Rapier pre-wired.</span>
        </div>

        ${this._statusMessage ? `
          <div class="byog-status-banner byog-status-banner--${escapeAttribute(this._statusKind)}" role="status">
            ${escapeHtml(this._statusMessage)}
          </div>
        ` : ''}

        <div class="byog-dropzone" id="byog-dropzone" tabindex="0" role="button" aria-label="Drop or choose an .html, .nxcart, or .nxvault file">
          <div class="byog-dropzone-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
          </div>
          <div class="byog-dropzone-title">Drop any <code>.html</code>, <code>.nxcart</code>, or <code>.nxvault</code> file here</div>
          <div class="byog-dropzone-sub">Up to 512 KB • Built in Antigravity, Claude, ChatGPT, or Cursor • Instant offline play</div>
          <input type="file" id="byog-file-input" class="sr-only" accept=".html,.htm,.nxcart,.nxvault,text/html,application/json">
        </div>

        <div class="byog-quick-actions">
          <button type="button" id="byog-try-demo-btn" class="btn-cyber">
            Play 3D Demo Cartridge
          </button>
          <button type="button" id="byog-copy-prompt-btn" class="btn-cyber-outline">
            Copy Antigravity Prompt
          </button>
          <button type="button" id="byog-browse-file-btn" class="btn-cyber-outline">
            Browse File
          </button>
        </div>

        <section class="byog-section">
          <div class="byog-section-head">
            <h3>Your Local Cartridge Vault (${this._stats.count} / ${this._stats.maxCount})</h3>
            <span class="byog-persist-chip">${escapeHtml(persistLabel)}</span>
          </div>
          <div class="byog-vault-list" id="byog-vault-list" role="list">
            ${vaultListHtml}
          </div>
          <div class="byog-vault-toolbar">
            <button type="button" id="byog-export-vault-btn" class="byog-mini-btn">Export Vault (.nxvault)</button>
            <button type="button" id="byog-restore-vault-btn" class="byog-mini-btn">Restore Vault (.nxvault)</button>
            <input type="file" id="byog-vault-file-input" class="sr-only" accept=".nxvault,.json,application/json">
          </div>
        </section>

        <section class="byog-section byog-supporter-section">
          <div class="byog-section-head">
            <h3>Gold Cabinet Supporter Key</h3>
            ${supporterBadge}
          </div>
          <div class="byog-gold-row">
            <input
              type="text"
              id="byog-gold-key-input"
              class="byog-text-input"
              placeholder="Paste NXGOLD-... supporter key"
              aria-label="Gold Cabinet Supporter Key"
              autocomplete="off"
              spellcheck="false"
            >
            <button type="button" id="byog-gold-key-btn" class="btn-cyber-outline">
              ${this._supporter.active ? 'Update Key' : 'Activate'}
            </button>
            ${this._supporter.active
              ? `<button type="button" id="byog-gold-clear-btn" class="byog-mini-btn">Reset</button>`
              : ''}
          </div>
          <div id="byog-gold-status" class="byog-gold-status" aria-live="polite"></div>
        </section>

        <section class="byog-section">
          <div class="byog-section-head">
            <h3>Creator Toolkit &amp; Resources</h3>
            <span class="byog-subtle-badge">Zero-Ad Partner Shelf</span>
          </div>
          <div class="byog-toolkit-grid">
            ${toolkitHtml}
          </div>
        </section>
      </div>
    `;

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

  async _handleIncomingFile(file) {
    if (!file) return;
    const name = String(file.name || '').toLowerCase();
    let text = '';
    try {
      text = await file.text();
    } catch (_) {
      this._setStatus('Unable to read the selected file.', 'error');
      return;
    }

    try {
      if (name.endsWith('.nxvault')) {
        const res = await restoreVaultBackup(text);
        await this.refreshData();
        this._setStatus(`Restored ${res.restoredCount} cartridge(s) into your local vault.`, 'success');
        showToast(`Vault restored (${res.restoredCount} games)`);
        return;
      }

      if (name.endsWith('.nxcart')) {
        const parsed = parseCartridgeFile(text);
        if (!parsed.valid) {
          this._setStatus(parsed.error || 'Invalid .nxcart file.', 'error');
          return;
        }
        const saved = await saveCartridge({ ...parsed.cartridge, source: 'nxcart-import' });
        await this.refreshData();
        showToast(`Imported "${saved.title}"`);
        this._launchCartridge(saved.id);
        return;
      }

      // Standard single-file HTML cartridge
      const fallbackTitle = file.name.replace(/\.(html?|txt)$/i, '').replace(/[-_]+/g, ' ').trim() || 'My AI Game';
      const check = validateCartridgeHtml(text, { fallbackTitle });
      if (!check.valid) {
        this._setStatus(check.error || 'HTML file failed cartridge validation.', 'error');
        return;
      }
      const saved = await saveCartridge({
        title: check.title,
        author: 'Local Creator',
        html: check.sanitizedHtml,
        source: 'html-drop'
      });
      await this.refreshData();
      showToast(`Loaded "${saved.title}" into Air-Gapped Deck`);
      this._launchCartridge(saved.id);
    } catch (err) {
      this._setStatus(err?.message || 'Failed to import cartridge.', 'error');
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
    this.element.addEventListener('click', async (e) => {
      if (e.target === this.element || e.target.closest('#byog-close-btn')) {
        this.close();
        return;
      }

      if (e.target.closest('#byog-browse-file-btn') || e.target.closest('#byog-dropzone')) {
        const fileInput = this.element.querySelector('#byog-file-input');
        if (fileInput) fileInput.click();
        return;
      }

      if (e.target.closest('#byog-try-demo-btn')) {
        try {
          await saveCartridge(DEMO_THREEJS_CARTRIDGE);
        } catch (_) {}
        showToast('Launching Skyline Cube Runner 3D');
        this._launchCartridge(DEMO_CARTRIDGE_ID);
        return;
      }

      if (e.target.closest('#byog-copy-prompt-btn')) {
        const ok = await copyTextSafe(ANTIGRAVITY_STARTER_PROMPT);
        if (ok) {
          this._setStatus('Copied Antigravity Starter Prompt! Paste it into Antigravity, Claude, or Cursor.', 'success');
          showToast('Antigravity Starter Prompt copied');
        } else {
          this._setStatus('Clipboard permission blocked. Try again from a user gesture.', 'error');
        }
        return;
      }

      if (e.target.closest('#byog-export-vault-btn')) {
        try {
          const json = await exportVaultBackup();
          const stamp = new Date().toISOString().slice(0, 10);
          triggerFileDownload(`nexoraplay-vault-${stamp}.nxvault`, json);
          this._setStatus('Exported full .nxvault backup file.', 'success');
          showToast('Vault backup downloaded (.nxvault)');
        } catch (err) {
          this._setStatus(err?.message || 'Failed to export vault.', 'error');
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
          this._setStatus(`Gold Cabinet unlocked for ${res.holder}!`, 'success');
          showToast('Gold Cabinet Supporter Frame unlocked');
        } else {
          if (statusEl) statusEl.textContent = res.error || 'Invalid Gold Supporter Key.';
          this._setStatus(res.error || 'Invalid Gold Supporter Key.', 'error');
        }
        return;
      }

      if (e.target.closest('#byog-gold-clear-btn')) {
        clearSupporterKey();
        this._supporter = { active: false };
        this._setStatus('Gold Cabinet Supporter Key cleared.', 'info');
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
          await deleteCartridge(id);
          await this.refreshData();
          this._setStatus(`Removed "${cart.title}" from your local vault.`, 'info');
        } else if (action === 'export') {
          const content = exportCartridgeFile(cart);
          const safeSlug = cart.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cartridge';
          triggerFileDownload(`${safeSlug}.nxcart`, content);
          showToast(`Exported ${safeSlug}.nxcart`);
        } else if (action === 'share') {
          const share = await buildCartridgeShareLink(cart, {
            portalOrigin: window.location.origin
          });
          if (share.ok && share.url) {
            await copyTextSafe(share.url);
            this._setStatus(`Share link copied (Tier ${share.tier})!`, 'success');
            showToast(`Cartridge share link copied (Tier ${share.tier})`);
          } else {
            const content = exportCartridgeFile(cart);
            const safeSlug = cart.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cartridge';
            triggerFileDownload(`${safeSlug}.nxcart`, content);
            this._setStatus(share.error || 'Exported portable .nxcart file for sharing.', 'info');
          }
        }
      }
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
        this._handleIncomingFile(target.files[0]);
        target.value = '';
      } else if (target && target.id === 'byog-vault-file-input' && target.files && target.files[0]) {
        this._handleIncomingFile(target.files[0]);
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
      const file = e.dataTransfer?.files?.[0];
      if (file) this._handleIncomingFile(file);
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

    announcer.announce('AI Cartridge Studio dialog opened.', 'polite');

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
