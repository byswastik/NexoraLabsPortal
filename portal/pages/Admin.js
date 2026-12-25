/**
 * `/admin`: the review queue for gallery requests and reported games.
 * Needs the ADMIN_TOKEN set on the server; the token is kept only for this browser tab.
 * The page is noindex (public/_headers) and every action is checked again on the server.
 */

import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { showToast } from '../components/Toast.js';
import { adminList, adminAction, adminBuildAction, adminBuilds, adminFind, adminMakers, adminRemoveScore, adminScores, toolLabel } from '../creator/gamesApi.js';
import { buildPicture } from '../components/buildPicture.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { JAM_THEME_WORDS_EN } from '../../shared/jams.js';

const plural = (n, one, many) => `${n} ${Number(n) === 1 ? one : many}`;

const mb = (bytes) => (bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0);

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
  changed: [['seen', 'Looks fine'], ['unlist', 'Unlist'], ['remove', 'Remove']],
  reported: [['restore', 'Clear reports'], ['unlist', 'Unlist'], ['remove', 'Remove']],
  listed: [['unlist', 'Unlist'], ['remove', 'Remove']]
};

/** What can be done with a game that was looked up by its link depends on where it stands. */
function actionsFor(g) {
  const maker = g.blocked ? ['unblock', 'Let this maker publish again'] : ['block', 'Block this maker'];
  if (g.removed) return [maker];
  const gallery = g.visibility === 'listed' ? [['unlist', 'Unlist']] : [['approve', 'Put in the gallery']];
  return [...gallery, ['remove', 'Remove'], maker, ...(g.otherGames?.length ? [['remove-others', `Remove this maker's ${plural(g.otherGames.length, 'other game', 'other games')}`]] : [])];
}

/** These cannot be taken back, so they ask for a second press. */
const FINAL = new Set(['remove', 'remove-others']);
const ARMED_MS = 5000;

const lastPart = (link) => String(link || '').trim().replace(/[?#].*$/, '').split('/').filter(Boolean).pop() || '';

export class AdminView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    this.state = 'pending';
    this.board = { game: GAMES_DATABASE[0].id, scope: 'all' };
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
        <form class="glass-panel admin-token-form admin-find-form" id="admin-find-form">
          <label class="creator-field">
            <span class="creator-field-label">Look up any game by its link</span>
            <input type="text" name="link" autocomplete="off" inputmode="url" placeholder="/g/…">
          </label>
          <button type="submit" class="btn-cyber-outline">Look up</button>
        </form>
        <div class="creator-seg" role="radiogroup" aria-label="Queue">
          <button type="button" class="creator-seg-btn" role="radio" data-queue="pending" aria-checked="true">Gallery requests</button>
          <button type="button" class="creator-seg-btn" role="radio" data-queue="changed" aria-checked="false">New and changed</button>
          <button type="button" class="creator-seg-btn" role="radio" data-queue="reported" aria-checked="false">Reported</button>
          <button type="button" class="creator-seg-btn" role="radio" data-queue="listed" aria-checked="false">To pick</button>
          <button type="button" class="creator-seg-btn" role="radio" data-queue="builds" aria-checked="false">Roads and traps</button>
          <button type="button" class="creator-seg-btn" role="radio" data-queue="scores" aria-checked="false">Score boards</button>
          <button type="button" class="creator-seg-btn" role="radio" data-queue="makers" aria-checked="false">Do makers come back?</button>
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
    root?.querySelector('#admin-find-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = lastPart(new FormData(e.target).get('link'));
      if (id) this._find(id);
    });
    // Picks: play the game on a phone first, then say in one line why it is worth five minutes.
    root?.addEventListener('submit', async (e) => {
      const form = e.target.closest('.admin-pick-form');
      if (!form) return;
      e.preventDefault();
      const note = String(new FormData(form).get('note') || '').trim();
      if (!note) {
        showToast('Say in one line why it is worth playing.');
        return;
      }
      const btn = form.querySelector('button');
      if (btn) btn.disabled = true;
      const res = await adminAction(getToken(), form.dataset.id, 'pick', note);
      if (btn) btn.disabled = false;
      if (!res.ok) {
        showToast(res.error || 'That did not work.');
        return;
      }
      showToast('Picked.');
      this._load();
    });
    root?.addEventListener('submit', (e) => {
      const form = e.target.closest('.admin-board-form');
      if (!form) return;
      e.preventDefault();
      const data = new FormData(form);
      // A maker's game is named by its link: /g/abc123 or only the last part
      const typed = lastPart(data.get('link'));
      this.board = { game: typed || String(data.get('game')), link: typed, scope: String(data.get('scope')) };
      this._load();
    });
    root?.addEventListener('click', async (e) => {
      const score = e.target.closest('[data-remove-score]');
      if (score) {
        score.disabled = true;
        const res = await adminRemoveScore(getToken(), this.board.game, score.dataset.removeScore);
        showToast(res.ok ? 'Score removed.' : res.error || 'That did not work.');
        if (res.ok) this._load();
        else score.disabled = false;
        return;
      }
      const build = e.target.closest('[data-build-action]');
      if (build) {
        build.disabled = true;
        const res = await adminBuildAction(getToken(), build.dataset.id, build.dataset.buildAction);
        showToast(res.ok ? `Done: ${build.textContent.trim()}` : res.error || 'That did not work.');
        if (res.ok) this._load();
        else build.disabled = false;
        return;
      }
      const q = e.target.closest('[data-queue]');
      if (q) {
        this.state = q.dataset.queue;
        this.found = null;
        root.querySelectorAll('[data-queue]').forEach(b => b.setAttribute('aria-checked', String(b === q)));
        this._load();
        return;
      }
      const act = e.target.closest('[data-admin-action]');
      if (act) {
        const action = act.dataset.adminAction;
        if (FINAL.has(action) && !act.dataset.armed) {
          const words = act.textContent;
          act.dataset.armed = 'yes';
          act.textContent = 'Press again: gone for good';
          setTimeout(() => {
            if (!act.isConnected || act.disabled) return;
            delete act.dataset.armed;
            act.textContent = words;
          }, ARMED_MS);
          return;
        }
        act.disabled = true;
        const res = action === 'remove-others' ? await this._removeOthers() : await adminAction(getToken(), act.dataset.id, action);
        if (!res.ok) {
          act.disabled = false;
          showToast(res.error || 'That did not work.');
          return;
        }
        showToast(FINAL.has(action) ? 'Removed.' : `Done: ${act.textContent.trim()}`);
        if (this.found) this._find(this.found.id);
        else this._load();
      }
    });
    if (getToken()) this._load();
  }

  async _find(id) {
    const target = document.getElementById('admin-results');
    if (!target || !getToken()) return;
    const res = await adminFind(getToken(), id);
    if (!res.ok) {
      if (res.status === 401) setToken('');
      target.innerHTML = `<p class="player-sheet-body">${escapeHtml(res.status === 401 ? 'That token is not right.' : res.error)}</p>`;
      return;
    }
    this._showWaiting(res.waiting);
    this.found = res.games?.[0] || null;
    document.querySelectorAll('.admin-page [data-queue]').forEach(b => b.setAttribute('aria-checked', 'false'));
    target.innerHTML = this.found
      ? `<ul class="admin-list">${this._rowMarkup(this.found, actionsFor(this.found))}</ul>`
      : '<p class="player-sheet-body">There is no game with that link.</p>';
  }

  /** Everything else the looked-up game's maker has up, one by one. */
  async _removeOthers() {
    for (const id of this.found?.otherGames || []) {
      const res = await adminAction(getToken(), id, 'remove');
      if (!res.ok) return res;
    }
    return { ok: true };
  }

  _showWaiting(waiting) {
    document.querySelectorAll('.admin-page [data-queue]').forEach((b) => {
      const n = Number(waiting?.[b.dataset.queue]) || 0;
      let badge = b.querySelector('.admin-count');
      if (!n) { badge?.remove(); return; }
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'admin-count';
        b.append(' ', badge);
      }
      badge.textContent = String(n);
    });
  }

  _rowMarkup(g, actions) {
    const where = { listed: 'In the gallery', pending: 'Asked for the gallery', rejected: 'Turned down for the gallery', unlisted: 'Only by its link' }[g.visibility];
    const facts = [
      ...(this.found ? [g.removed ? 'Removed' : where, ...(g.blocked ? ['Maker blocked'] : [])] : []),
      toolLabel(g.tool),
      `${Math.max(1, Math.round(g.byteSize / 1024))} KB`,
      plural(g.plays, 'play', 'plays'),
      ...(g.reports ? [plural(g.reports, 'report', 'reports')] : [])
    ];
    return `
      <li class="glass-panel admin-row">
        ${g.cover && !g.removed ? `<img class="admin-row-cover" src="${escapeAttribute(g.cover)}" alt="" loading="lazy" width="120" height="90">` : ''}
        <div class="admin-row-main">
          ${g.removed ? `<span class="admin-row-title">${escapeHtml(g.title)}</span>` : `<a href="/g/${encodeURIComponent(g.id)}" target="_blank" rel="noopener" class="admin-row-title">${escapeHtml(g.title)}</a>`}
          <span class="admin-row-meta"><a href="/u/${encodeURIComponent(g.creatorId)}" target="_blank" rel="noopener">${escapeHtml(g.author)}</a> · ${escapeHtml(facts.join(' · '))}</span>
          ${g.description ? `<p class="admin-row-desc">${escapeHtml(g.description)}</p>` : ''}
          ${g.prompt ? `<details class="admin-row-prompt"><summary>Shared prompt (public on the game page)</summary><pre>${escapeHtml(g.prompt)}</pre></details>` : ''}
          ${Array.isArray(g.reasons) && g.reasons.length ? `<ul class="admin-reasons">${g.reasons.map(r => `<li>${escapeHtml(r || 'No reason given')}</li>`).join('')}</ul>` : ''}
        </div>
        ${!this.found && this.state === 'listed' ? this._pickMarkup(g) : ''}
        <div class="admin-row-actions">
          ${actions.map(([a, label]) => `
            <button type="button" class="${FINAL.has(a) || a === 'block' ? 'creator-danger-btn' : 'btn-cyber-outline'}" data-admin-action="${a}" data-id="${escapeAttribute(g.id)}">${escapeHtml(label)}</button>
          `).join('')}
        </div>
      </li>`;
  }

  async _load() {
    this.found = null;
    const target = document.getElementById('admin-results');
    if (!target) return;
    const token = getToken();
    if (!token) {
      target.innerHTML = '';
      return;
    }
    target.innerHTML = '<p class="player-sheet-body">Loading…</p>';
    if (this.state === 'makers') {
      this._renderMakers(target, await adminMakers(token));
      return;
    }
    if (this.state === 'builds') {
      this._renderBuilds(target, await adminBuilds(token));
      return;
    }
    if (this.state === 'scores') {
      this._renderBoard(target, await adminScores(token, this.board.game, this.board.scope));
      return;
    }
    const res = await adminList(token, this.state);
    if (!res.ok) {
      if (res.status === 401) setToken('');
      target.innerHTML = `<p class="player-sheet-body">${escapeHtml(res.status === 401 ? 'That token is not right.' : res.error)}</p>`;
      return;
    }
    this._showWaiting(res.waiting);
    const games = res.games || [];
    if (games.length === 0) {
      target.innerHTML = `<p class="player-sheet-body">${{ pending: 'No gallery requests waiting.', changed: 'You have seen every game in the gallery as it is now.', reported: 'No reported games.', listed: 'No games in the gallery yet.' }[this.state]}</p>`;
      return;
    }
    target.innerHTML = `<ul class="admin-list">${games.map(g => this._rowMarkup(g, ACTIONS[this.state])).join('')}</ul>`;
  }

  _pickMarkup(g) {
    if (g.pickedAt) {
      return `
        <div class="admin-pick">
          <p class="admin-pick-note"><strong>Picked:</strong> ${escapeHtml(g.pickNote)}</p>
          <button type="button" class="btn-cyber-outline" data-admin-action="unpick" data-id="${escapeAttribute(g.id)}">Unpick</button>
        </div>`;
    }
    return `
      <form class="admin-pick-form" data-id="${escapeAttribute(g.id)}">
        <label class="creator-field">
          <span class="creator-field-label">Why it is worth five minutes (after playing it on a phone)</span>
          <input type="text" name="note" maxlength="140" autocomplete="off">
        </label>
        <button type="submit" class="btn-cyber">Pick</button>
      </form>`;
  }

  /** A made-up score or a rude name: one press takes that player off the game's boards. */
  _renderBoard(target, res) {
    if (res.status === 401) {
      setToken('');
      target.innerHTML = '<p class="player-sheet-body">That token is not right.</p>';
      return;
    }
    const { game, link = '', scope } = this.board;
    const option = (value, label, on) => `<option value="${escapeAttribute(value)}"${on ? ' selected' : ''}>${escapeHtml(label)}</option>`;
    const rows = res.rows || [];
    target.innerHTML = `
      <form class="glass-panel admin-row admin-board-form">
        <label class="creator-field">
          <span class="creator-field-label">Game</span>
          <select name="game">${GAMES_DATABASE.map(g => option(g.id, g.title, g.id === game)).join('')}</select>
        </label>
        <label class="creator-field">
          <span class="creator-field-label">Board</span>
          <select name="scope">${option('all', 'Best ever', scope === 'all')}${option('daily', 'Today', scope === 'daily')}</select>
        </label>
        <label class="creator-field">
          <span class="creator-field-label">Or the link of a game people made</span>
          <input type="text" name="link" autocomplete="off" placeholder="/g/…" value="${escapeAttribute(link)}">
        </label>
        <button type="submit" class="btn-cyber">Show</button>
      </form>
      ${!res.ok ? `<p class="player-sheet-body">${escapeHtml(res.error)}</p>` : rows.length === 0 ? '<p class="player-sheet-body">No scores on this board.</p>' : `
      <ul class="admin-list">${rows.map(r => `
        <li class="glass-panel admin-row">
          <div class="admin-row-main">
            <span class="admin-row-title">${r.rank}. ${escapeHtml(r.name)}</span>
            <span class="admin-row-meta">${escapeHtml(`${r.score.toLocaleString('en')} · ${new Date(r.at).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}`)}</span>
          </div>
          <div class="admin-row-actions">
            <button type="button" class="creator-danger-btn" data-remove-score="${escapeAttribute(r.device)}" aria-label="${escapeAttribute(`Remove ${r.name}`)}">Remove</button>
          </div>
        </li>`).join('')}</ul>`}`;
  }

  /** Roads and traps with a report: three different people hide one from the lists until it is looked at here. */
  _renderBuilds(target, res) {
    if (!res.ok) {
      if (res.status === 401) setToken('');
      target.innerHTML = `<p class="player-sheet-body">${escapeHtml(res.status === 401 ? 'That token is not right.' : res.error)}</p>`;
      return;
    }
    this._showWaiting(res.waiting);
    const rows = res.builds || [];
    const act = (b, action, label, danger = false) => `<button type="button" class="${danger ? 'creator-danger-btn' : 'btn-cyber-outline'}" data-build-action="${action}" data-id="${escapeAttribute(b.id)}">${label}</button>`;
    target.innerHTML = rows.length === 0 ? '<p class="player-sheet-body">No reported roads or traps.</p>' : `
      <ul class="admin-list">${rows.map(b => `
        <li class="glass-panel admin-row">
          <span class="admin-row-cover">${buildPicture(b.game, b.plan)}</span>
          <div class="admin-row-main">
            <a href="/game/${escapeAttribute(b.game)}?b=${escapeAttribute(b.id)}" target="_blank" rel="noopener" class="admin-row-title">By ${escapeHtml(b.by)}, best by ${escapeHtml(b.bestBy)}</a>
            <span class="admin-row-meta">${escapeHtml([plural(b.flags, 'report', 'reports'), b.state === 1 ? 'Hidden from the lists' : 'Still in the lists', plural(b.likes, 'like', 'likes'), plural(b.finished, 'finish', 'finishes')].join(' · '))}</span>
          </div>
          <div class="admin-row-actions">${act(b, 'keep', 'Looks fine')}${act(b, 'names', 'Hide the names')}${act(b, 'undo', 'Clear the record')}${act(b, 'down', 'Take down', true)}</div>
        </li>`).join('')}</ul>`;
  }

  /** The numbers that say whether Nexora is working: makers who come back, not visits. */
  _renderMakers(target, res) {
    if (!res.ok) {
      if (res.status === 401) setToken('');
      target.innerHTML = `<p class="player-sheet-body">${escapeHtml(res.status === 401 ? 'That token is not right.' : res.error)}</p>`;
      return;
    }
    const stat = (label, value) => `<div class="admin-stat"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(String(value))}</dd></div>`;
    const themes = Array.isArray(res.themes) ? res.themes : [];
    target.innerHTML = `
      <dl class="admin-stats">
        ${stat('Makers who published a game', res.makers)}
        ${stat('Made two or more games', res.made_two_or_more)}
        ${stat('Published again 7+ days later', res.back_after_7_days)}
        ${stat('Published again 30+ days later', res.back_after_30_days)}
        ${stat('Likes in the last 30 days on games 30+ days old', res.old_game_likes_30d)}
      </dl>
      <h2 class="section-title"><span>Giving back</span></h2>
      <dl class="admin-stats">
        ${stat('Games that share their prompt', res.shared_prompts ?? 0)}
        ${stat('Makers who shared a prompt', res.makers_sharing_prompts ?? 0)}
      </dl>
      ${res.storage?.used ? `
        <h2 class="section-title"><span>Room for games</span></h2>
        <dl class="admin-stats">${stat('Used of the free plan’s 500 MB', `${mb(res.storage.used)} MB`)}</dl>` : ''}
      ${themes.length ? `
        <h2 class="section-title"><span>Weekly themes</span></h2>
        <ul class="admin-list">${themes.map(t => `
          <li class="glass-panel admin-row">
            <div class="admin-row-main">
              <a class="admin-row-title" href="/jam/${escapeAttribute(t.id)}" data-link>${escapeHtml(JAM_THEME_WORDS_EN[t.theme]?.title || t.theme)} · week of ${escapeHtml(t.id)}</a>
              <span class="admin-row-meta">${escapeHtml(`${plural(t.entries, 'entry', 'entries')} from ${plural(t.makers, 'maker', 'makers')}`)}</span>
            </div>
          </li>`).join('')}</ul>` : ''}
      <p class="admin-stats-note">Counted from games and likes already stored. Nothing here tracks visitors. A maker counts as back when they publish another game later; that is the number to watch, more than plays.</p>`;
  }
}
