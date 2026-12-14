/**
 * `/admin`: the review queue for gallery requests and reported games.
 * Needs the ADMIN_TOKEN set on the server; the token is kept only for this browser tab.
 * The page is noindex (public/_headers) and every action is checked again on the server.
 */

import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { showToast } from '../components/Toast.js';
import { adminList, adminAction, toolLabel } from '../creator/gamesApi.js';

const TOKEN_KEY = 'nexora_admin_token';

function getToken() {
  try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (_) { return ''; }
}
function setToken(t) {
  try {
    if (t) sessionStorage.setItem(TOKEN_KEY, t);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch (_) {}
}

const ACTIONS = {
  pending: [['approve', 'Approve'], ['reject', 'Reject'], ['remove', 'Remove']],
  reported: [['restore', 'Clear reports'], ['unlist', 'Unlist'], ['remove', 'Remove']]
};

export class AdminView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    this.state = 'pending';
  }

  async render() {
    return `
      <div class="page-container creator-page admin-page">
        <header class="creator-page-head">
          <h1>Review queue</h1>
          <p>Approve games for the public gallery and act on reports. Open a game to play it before you decide.</p>
        </header>
        <form class="glass-panel admin-token-form" id="admin-token-form">
          <label class="creator-field">
            <span class="creator-field-label">Admin token</span>
            <input type="password" name="token" autocomplete="off" value="${escapeAttribute(getToken())}">
          </label>
          <button type="submit" class="btn-cyber">Open queue</button>
        </form>
        <div class="creator-seg" role="radiogroup" aria-label="Queue">
          <button type="button" class="creator-seg-btn" role="radio" data-queue="pending" aria-checked="true">Gallery requests</button>
          <button type="button" class="creator-seg-btn" role="radio" data-queue="reported" aria-checked="false">Reported</button>
        </div>
        <div id="admin-results" aria-live="polite"></div>
      </div>
    `;
  }

  init() {
    updatePageSEO('Review queue | NexoraPlay', 'Moderation.');
    const root = document.querySelector('.admin-page');
    root?.querySelector('#admin-token-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const token = String(new FormData(e.target).get('token') || '').trim();
      setToken(token);
      this._load();
    });
    root?.addEventListener('click', async (e) => {
      const q = e.target.closest('[data-queue]');
      if (q) {
        this.state = q.dataset.queue;
        root.querySelectorAll('[data-queue]').forEach(b => b.setAttribute('aria-checked', String(b === q)));
        this._load();
        return;
      }
      const act = e.target.closest('[data-admin-action]');
      if (act) {
        act.disabled = true;
        const res = await adminAction(getToken(), act.dataset.id, act.dataset.adminAction);
        if (!res.ok) {
          act.disabled = false;
          showToast(res.error || 'That did not work.');
          return;
        }
        showToast(`Done: ${act.textContent.trim()}`);
        act.closest('.admin-row')?.remove();
      }
    });
    if (getToken()) this._load();
  }

  async _load() {
    const target = document.getElementById('admin-results');
    if (!target) return;
    const token = getToken();
    if (!token) {
      target.innerHTML = '';
      return;
    }
    target.innerHTML = '<p class="player-sheet-body">Loading…</p>';
    const res = await adminList(token, this.state);
    if (!res.ok) {
      if (res.status === 401) setToken('');
      target.innerHTML = `<p class="player-sheet-body">${escapeHtml(res.status === 401 ? 'That token is not right.' : res.error)}</p>`;
      return;
    }
    const games = res.games || [];
    if (games.length === 0) {
      target.innerHTML = `<p class="player-sheet-body">${this.state === 'pending' ? 'No gallery requests waiting.' : 'No reported games.'}</p>`;
      return;
    }
    target.innerHTML = `<ul class="admin-list">${games.map(g => `
      <li class="glass-panel admin-row">
        <div class="admin-row-main">
          <a href="/g/${encodeURIComponent(g.id)}" target="_blank" rel="noopener" class="admin-row-title">${escapeHtml(g.title)}</a>
          <span class="admin-row-meta">${escapeHtml(`${g.author} · ${toolLabel(g.tool)} · ${Math.max(1, Math.round(g.byteSize / 1024))} KB · ${g.plays} plays${g.reports ? ` · ${g.reports} reports` : ''}`)}</span>
          ${g.description ? `<p class="admin-row-desc">${escapeHtml(g.description)}</p>` : ''}
          ${Array.isArray(g.reasons) && g.reasons.length ? `<ul class="admin-reasons">${g.reasons.map(r => `<li>${escapeHtml(r || 'No reason given')}</li>`).join('')}</ul>` : ''}
        </div>
        <div class="admin-row-actions">
          ${ACTIONS[this.state].map(([a, label]) => `
            <button type="button" class="${a === 'remove' ? 'creator-danger-btn' : 'btn-cyber-outline'}" data-admin-action="${a}" data-id="${escapeAttribute(g.id)}">${escapeHtml(label)}</button>
          `).join('')}
        </div>
      </li>`).join('')}</ul>`;
  }
}
