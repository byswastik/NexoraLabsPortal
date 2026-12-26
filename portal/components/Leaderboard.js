import { todaysGame } from '../utils/todayGame.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { StorageVault } from '../utils/storageEngine.js';
import { i18n } from '../utils/i18n.js';
import { icon } from '../utils/icons.js';
import { showToast } from './Toast.js';
import { medalTargets } from '../utils/medalTargets.js';
import { part } from '../utils/part.js';

export function getParTargetsForGame(gameId) {
  return medalTargets(gameId);
}

/** A tab's label in the player's language, with the English label kept for when a word is missing. */
function tabLabel(key, english) {
    const full = `leaderboard.${key}`;
    const val = i18n.t(full);
    return typeof val === 'string' && val !== full ? val : english;
}

/** A number with the thousands mark of the player's language. */
const num = (n) => i18n.formatNumber(n);

/** The crew this browser is in (portal/creator/crew.js keeps it): only its members fetch the crew's code. */
function ownCrew() {
    try {
        const crew = JSON.parse(localStorage.getItem('nexora_crew_v1') || 'null');
        return crew && typeof crew.code === 'string' ? crew : null;
    } catch (_) { return null; }
}

export class Leaderboard {
    constructor(gameId) {
        this.gameId = gameId;
        this.activeTab = 'record';
        // Today's game is a race for today: its board opens there.
        this.isToday = todaysGame().id === gameId;
        this.crew = this.isToday ? ownCrew() : null;
        this.globalScope = this.crew ? 'crew' : this.isToday ? 'daily' : 'all';
        if (this.crew) this.activeTab = 'global'; // friends first
        this.globalState = {
            status: 'idle',
            mode: 'd1',
            httpStatus: 200,
            entries: []
        };
        this.submitError = null;
        this._isDestroyed = false;
        this._fetchController = null;
        this.element = document.createElement('div');
        this.element.className = 'leaderboard-container';
        this._onHighscoreUpdated = this._onHighscoreUpdated.bind(this);
        this._onStorageChanged = this._onStorageChanged.bind(this);
        this._onClick = this._onClick.bind(this);
        this._onCrew = this._onCrew.bind(this);
        this._onKeyDown = this._onKeyDown.bind(this);
        this.init();
    }

    init() {
        this.render();
        this.bindEvents();
        this.fetchGlobalLeaderboard();
    }

    _getPlayerName() {
        let userProfile = {};
        try {
            userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
        } catch (e) {}
        const raw = userProfile && typeof userProfile.username === 'string'
            ? userProfile.username.trim()
            : '';
        return (raw || 'Player').slice(0, 24);
    }

    getMyScore() {
        // Storage can throw when a browser blocks it (cookies off, some private modes).
        let stored = null;
        try { stored = localStorage.getItem('nexora_highscore_' + this.gameId); } catch (e) { stored = null; }
        return (stored && parseInt(stored, 10)) || 0;
    }

    /**
     * The medal this player's best score has earned against this game's own score targets
     * (bronze, silver, gold), or '' when it has not reached bronze yet.
     */
    getMyRank() {
        const myScore = this.getMyScore();
        const pars = getParTargetsForGame(this.gameId);
        if (myScore >= pars.gold) return 'gold';
        if (myScore >= pars.silver) return 'silver';
        if (myScore >= pars.bronze) return 'bronze';
        return '';
    }

    async _submitScoreToEdge(numScore, opts = {}) {
        if (typeof fetch !== 'function' || this._isDestroyed) return;
        const safeScore = Math.floor(Number(numScore));
        if (!Number.isFinite(safeScore) || safeScore < 1 || safeScore > 99999999) return;
        const playerName = this._getPlayerName();
        const rawSeed = typeof opts?.seed === 'string' && opts.seed.trim()
            ? opts.seed.trim().slice(0, 64)
            : new Date().toISOString().slice(0, 10);
        const deviceId = (typeof opts?.deviceId === 'string' && opts.deviceId.trim())
            ? opts.deviceId.trim()
            : await StorageVault.getOrCreateDeviceId().catch(() => '');
        const payload = {
            gameId: this.gameId,
            playerName,
            score: safeScore,
            seed: rawSeed
        };
        if (deviceId) {
            payload.deviceId = deviceId;
        }
        if (Number.isFinite(Number(opts?.durationMs)) && Number(opts.durationMs) > 0) {
            payload.durationMs = Math.floor(Number(opts.durationMs));
        }
        if (typeof opts?.runToken === 'string' && opts.runToken.trim()) {
            payload.runToken = opts.runToken.trim().slice(0, 512);
        }
        try {
            const res = await fetch('/api/scores', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                keepalive: opts?.leaving === true, // the page may close before the answer comes
                body: JSON.stringify(payload)
            });
            if (this._isDestroyed) return;
            if (!res.ok) {
                // Only a board that is down is worth another try: a full hour or a refused score stays refused
                this.submitError = res.status >= 500 ? { status: res.status, score: safeScore, opts: { ...opts, deviceId } } : null;
                this.render();
                return;
            }
            const ct = res.headers.get('content-type') || '';
            if (!ct.includes('application/json')) return;
            const data = await res.json();
            this.submitError = null;
            if (data?.ok && data.saved === 'd1' && !this._isDestroyed) {
                this.fetchGlobalLeaderboard(true);
            } else {
                this.render();
            }
        } catch (_) {
            if (!this._isDestroyed) {
                this.submitError = { status: 503, score: safeScore, opts: { ...opts, deviceId } };
                this.render();
            }
        }
    }

    submitGlobalScore(newScore, opts = {}) {
        const safeScore = Math.floor(Number(newScore));
        if (!Number.isFinite(safeScore) || safeScore < 1) return false;
        this._submitScoreToEdge(safeScore, opts);
        return true;
    }

    registerNewScore(newScore, opts = {}) {
        const numScore = parseInt(newScore, 10) || 0;
        const currentBest = this.getMyScore();
        if (numScore > currentBest) {
            try { localStorage.setItem('nexora_highscore_' + this.gameId, numScore.toString()); } catch (e) { /* storage blocked: the score still goes to the board */ }
            this._submitScoreToEdge(numScore, opts);
            window.dispatchEvent(new CustomEvent('nexora_highscore_updated', {
                detail: { gameId: this.gameId, score: numScore }
            }));
            this.render();
            return true;
        }
        return false;
    }

    fetchGlobalLeaderboard(force = false) {
        if (typeof fetch !== 'function' || this._isDestroyed || !this.gameId) return;
        if (!force && this.globalState.status === 'loading') return;

        if (this._fetchController) {
            try { this._fetchController.abort(); } catch (_) {}
        }
        this._fetchController = typeof AbortController !== 'undefined' ? new AbortController() : null;

        this.globalState.status = 'loading';
        if (this.activeTab === 'global') {
            this.render();
        }

        if (this.globalScope === 'crew') {
            this._fetchCrew(this._fetchController);
            return;
        }

        const query = `/api/leaderboard?gameId=${encodeURIComponent(this.gameId)}&scope=${encodeURIComponent(this.globalScope)}&limit=10`;
        try {
            fetch(query, {
                method: 'GET',
                // A forced refresh (after a new score or a tab switch) must not reuse the browser's cached copy.
                cache: force ? 'no-cache' : 'default',
                signal: this._fetchController ? this._fetchController.signal : undefined
            })
                .then(async (res) => {
                    if (this._isDestroyed) return;
                    const ct = res.headers.get('content-type') || '';
                    if (!res.ok || !ct.includes('application/json')) {
                        this.globalState = {
                            status: 'error',
                            mode: 'error',
                            httpStatus: res.status || 503,
                            entries: []
                        };
                        if (this.activeTab === 'global') this.render();
                        return;
                    }
                    const payload = await res.json();
                    const entries = Array.isArray(payload?.entries) ? payload.entries : [];
                    this.globalState = {
                        status: 'loaded',
                        mode: payload?.mode === 'd1' ? 'd1' : 'error',
                        httpStatus: 200,
                        entries
                    };
                    if (this.activeTab === 'global') {
                        this.render();
                    }
                })
                .catch(() => {
                    if (this._isDestroyed) return;
                    this.globalState = { status: 'error', mode: 'error', httpStatus: 503, entries: [] };
                    if (this.activeTab === 'global') {
                        this.render();
                    }
                });
        } catch (_) {
            this.globalState = { status: 'loaded', mode: 'local-fallback', entries: [] };
        }
    }

    /** Today's places among friends, and how the player's week stands. */
    async _fetchCrew(mine) {
        const res = await import('../creator/crew.js').then((m) => m.readCrew({ fresh: true })).catch(() => ({ ok: false }));
        if (this._isDestroyed || this._fetchController !== mine) return;
        if (!res) { // the crew is gone
            this.crew = null;
            this.globalScope = 'daily';
            this.fetchGlobalLeaderboard(true);
            return;
        }
        const before = this._crewLeader;
        const at = res.ok ? res.week.places.findIndex((p) => p.you) : -1;
        this.globalState = {
            status: res.ok ? 'loaded' : 'error',
            mode: res.ok ? 'd1' : 'error',
            httpStatus: res.ok ? 200 : 503,
            entries: res.ok ? res.today.places.map((p) => ({ playerName: p.name, score: p.score, me: p.you === true })) : [],
            waiting: res.ok ? res.today.waiting.filter((p) => !p.you).map((p) => p.name) : [],
            standing: at >= 0 ? { place: at + 1, size: res.crew.size, points: res.week.places[at].points } : null
        };
        const lead = this.globalState.entries[0];
        // The moment a run takes the lead from a friend
        if (lead?.me && before && before !== 'me') showToast(i18n.t('crew.lead_you', { score: num(lead.score) }));
        if (lead) this._crewLeader = lead.me ? 'me' : 'friend';
        if (this.activeTab === 'global') this.render();
    }

    /** Under the crew's places: who has yet to play, and the week. */
    _crewNotes() {
        if (this.globalScope !== 'crew') return '';
        const { waiting = [], standing } = this.globalState;
        return [
            waiting.length ? i18n.t('crew.waiting', { names: waiting.map((n) => `\u2068${n}\u2069`).join(', ') }) : '',
            standing ? i18n.t('crew.standing', standing) : ''
        ].filter(Boolean).map((line) => `<p class="lb-gap">${escapeHtml(line)}</p>`).join('');
    }

    _setActiveTab(tab) {
        if (tab !== 'record' && tab !== 'global') return;
        if (this.activeTab === tab) return;
        this.activeTab = tab;
        this.render();
        if (tab === 'global' && this.globalState.status === 'idle') {
            this.fetchGlobalLeaderboard(true);
        }
    }

    /** Started, joined or left a crew in the window that the board opened. */
    _onCrew() {
        if (!this.isToday) return;
        const crew = ownCrew();
        if (crew?.code === this.crew?.code) return;
        this.crew = crew;
        this.globalScope = crew ? 'crew' : 'daily';
        this.activeTab = 'global';
        this.fetchGlobalLeaderboard(true);
    }

    _onClick(e) {
        if (e.target.closest('[data-crew-window]')) {
            part(() => import('./CrewSheet.js')).then(({ CrewSheet }) => new CrewSheet().open()).catch(() => showToast(i18n.t('errs.generic')));
            return;
        }
        const tabBtn = e.target.closest('.lb-tab[data-tab]');
        if (tabBtn && this.element.contains(tabBtn)) {
            this._setActiveTab(tabBtn.getAttribute('data-tab'));
            return;
        }
        const scopeBtn = e.target.closest('.lb-scope-btn[data-scope]');
        if (scopeBtn && this.element.contains(scopeBtn)) {
            const asked = scopeBtn.getAttribute('data-scope');
            const nextScope = asked === 'daily' || (asked === 'crew' && this.crew) ? asked : 'all';
            if (this.globalScope !== nextScope) {
                this.globalScope = nextScope;
                this.fetchGlobalLeaderboard(true);
            }
            return;
        }
        const retryBtn = e.target.closest('[data-action="retry-lb"]');
        if (retryBtn && this.element.contains(retryBtn)) {
            this.fetchGlobalLeaderboard(true);
            return;
        }
        const retrySubmitBtn = e.target.closest('[data-action="retry-submit"]');
        if (retrySubmitBtn && this.element.contains(retrySubmitBtn) && this.submitError) {
            const { score, opts } = this.submitError;
            this.submitError = null;
            this.render();
            this._submitScoreToEdge(score, opts);
        }
    }

    _onKeyDown(e) {
        const tabBtn = e.target.closest('.lb-tab[role="tab"]');
        if (!tabBtn || !this.element.contains(tabBtn)) return;
        const tabs = Array.from(this.element.querySelectorAll('.lb-tab[role="tab"]'));
        const idx = tabs.indexOf(tabBtn);
        if (idx === -1) return;

        let nextIdx = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;

        if (nextIdx !== -1) {
            e.preventDefault();
            const nextTab = tabs[nextIdx];
            this._setActiveTab(nextTab.getAttribute('data-tab'));
            const refocused = this.element.querySelector(`.lb-tab[data-tab="${nextTab.getAttribute('data-tab')}"]`);
            if (refocused) refocused.focus();
        }
    }

    _onHighscoreUpdated(e) {
        if (!e.detail || e.detail.gameId === this.gameId) {
            this.render();
        }
    }

    _onStorageChanged(e) {
        if (e.key === 'nexora_highscore_' + this.gameId) {
            this.render();
        }
    }

    /** The player's best score on the way to bronze, silver and gold. */
    _renderRecordPanel(myScore) {
        const pars = getParTargetsForGame(this.gameId);
        const stops = [['bronze', 0, pars.bronze], ['silver', pars.bronze, pars.silver], ['gold', pars.silver, pars.gold]];
        const next = stops.find(([, , target]) => myScore < target);
        const headline = myScore > 0
            ? `<strong class="lb-best-score">${num(myScore)}</strong>
               <span class="lb-best-next">${escapeHtml(next
                    ? i18n.t('leaderboard.to_medal', { medal: i18n.t(`leaderboard.${next[0]}`), gap: num(next[2] - myScore) })
                    : i18n.t('leaderboard.has_gold'))}</span>`
            : `<strong class="lb-empty-title">${escapeHtml(i18n.t('leaderboard.empty_title'))}</strong>
               <span class="lb-best-next">${escapeHtml(i18n.t('leaderboard.empty_desc'))}</span>`;
        const submitNotice = this.submitError ? `
            <div class="lb-error-banner" role="alert">
                <span>${escapeHtml(i18n.t('leaderboard.offline_503'))}</span>
                <button type="button" class="btn-cyber-outline lb-retry-btn" data-action="retry-submit">${escapeHtml(i18n.t('leaderboard.retry_btn'))}</button>
            </div>
        ` : '';

        return `
            ${submitNotice}
            <div class="lb-best">${headline}</div>
            <ol class="lb-road" aria-label="${escapeHtml(i18n.t('leaderboard.par_targets'))}">
                ${stops.map(([medal, from, to]) => {
                    const pct = Math.round(Math.min(1, Math.max(0, (myScore - from) / Math.max(1, to - from))) * 100);
                    return `
                        <li class="lb-stop lb-stop--${medal} ${myScore >= to ? 'achieved' : ''}">
                            <span class="lb-stop-track" aria-hidden="true"><span class="lb-stop-fill" data-pct="${pct}"></span></span>
                            <span class="lb-stop-label">${icon('medal', 18)}<span>${escapeHtml(i18n.t(`leaderboard.${medal}`))}</span><b>${num(to)}</b></span>
                        </li>`;
                }).join('')}
            </ol>
        `;
    }

    _renderGlobalPanel(myName) {
        const { status, entries } = this.globalState;
        const isAll = this.globalScope === 'all';
        const isCrew = this.globalScope === 'crew';
        const isDay = !isAll && !isCrew;
        const scopeBar = `
            <div class="lb-scope-bar">
                <div class="lb-scope-group" role="group" aria-label="${escapeHtml(i18n.t('leaderboard.scope_aria'))}">
                    ${this.crew ? `<button type="button" class="lb-scope-btn ${isCrew ? 'active' : ''}" data-scope="crew" aria-pressed="${isCrew ? 'true' : 'false'}">${escapeHtml(i18n.t('crew.of', { name: `\u2068${this.crew.name}\u2069` }))}</button>` : ''}
                    <button type="button" class="lb-scope-btn ${isAll ? 'active' : ''}" data-scope="all" aria-pressed="${isAll ? 'true' : 'false'}">${escapeHtml(i18n.t('leaderboard.all_time_tab'))}</button>
                    <button type="button" class="lb-scope-btn ${isDay ? 'active' : ''}" data-scope="daily" aria-pressed="${isDay ? 'true' : 'false'}">${escapeHtml(i18n.t('leaderboard.daily_tab'))}</button>
                </div>
            </div>
        `;

        if (status === 'loading') {
            return `
                ${scopeBar}
                <div class="lb-empty-state lb-loading" role="status">
                    <div>${escapeHtml(i18n.t('leaderboard.loading'))}</div>
                </div>
            `;
        }

        if (status === 'error') {
            return `
                ${scopeBar}
                <div class="lb-empty-state lb-error-state" role="alert">
                    <div class="lb-empty-title">${escapeHtml(i18n.t('leaderboard.offline_503'))}</div>
                    <button type="button" class="btn-cyber-outline lb-retry-btn" data-action="retry-lb">${escapeHtml(i18n.t('leaderboard.retry_btn'))}</button>
                </div>
            `;
        }

        if (entries.length === 0) {
            return `
                ${scopeBar}
                <div class="lb-empty-state">
                    <div class="lb-empty-icon" aria-hidden="true">${icon('trophy', 26)}</div>
                    <div class="lb-empty-title">${escapeHtml(i18n.t('leaderboard.empty_title'))}</div>
                    <div class="lb-fallback-note">${escapeHtml(i18n.t('leaderboard.empty_desc'))}</div>
                </div>
                ${this._crewNotes()}
            `;
        }

        return `
            ${scopeBar}
            <ol class="lb-list${entries.length > 10 ? ' lb-list--long' : ''}" aria-label="${escapeHtml(tabLabel('tab_top', 'Top 10'))}">
                ${entries.slice(0, isCrew ? 30 : 10).map((entry, idx) => {
                    const rankNum = Number(entry.rank) || (idx + 1);
                    const name = String(entry.playerName || 'Player');
                    const score = Number(entry.score) || 0;
                    const isMe = isCrew ? entry.me : name.toLowerCase() === myName.toLowerCase();
                    return `
                        <li class="lb-row ${isMe ? 'lb-row--me' : ''}">
                            <span class="lb-rank ${rankNum <= 3 ? `lb-rank--${rankNum}` : ''}">${rankNum}</span>
                            <span class="lb-player-name">${escapeHtml(name)}</span>
                            <span class="lb-score">${num(score)}</span>
                        </li>
                    `;
                }).join('')}
            </ol>
            ${this._gapToTop(entries, isAll)}${this._crewNotes()}
        `;
    }

    /** Not in the top 10 yet: how many points are missing. */
    _gapToTop(entries, isAll) {
        const best = this.getMyScore();
        const last = Number(entries[9]?.score) || 0;
        if (!isAll || best <= 0 || !last || best > last) return '';
        const gap = last - best + 1;
        return `<p class="lb-gap">${escapeHtml(i18n.t('leaderboard.to_top', { best: num(best), gap: num(gap) }))}</p>`;
    }

    render() {
        const myScore = this.getMyScore();
        const myName = this._getPlayerName();
        const safeId = escapeHtml(String(this.gameId || 'game').replace(/[^a-z0-9_-]/gi, ''));
        const isRecord = this.activeTab !== 'global';

        this.element.innerHTML = `
            <div class="leaderboard-card glass-panel">
                <div class="lb-header">
                    <h2 class="player-section-heading">${icon('trophy', 18)}<span>${escapeHtml(i18n.t('leaderboard.title'))}</span></h2>
                    <div class="lb-tabs" role="tablist" aria-label="${escapeHtml(i18n.t('leaderboard.tabs_aria'))}">
                        <button type="button" class="lb-tab ${isRecord ? 'active' : ''}" id="lb-tab-record-${safeId}" role="tab" aria-selected="${isRecord ? 'true' : 'false'}" aria-controls="lb-panel-${safeId}" tabindex="${isRecord ? '0' : '-1'}" data-tab="record">${escapeHtml(tabLabel('tab_best', 'Your Best'))}</button>
                        <button type="button" class="lb-tab ${!isRecord ? 'active' : ''}" id="lb-tab-global-${safeId}" role="tab" aria-selected="${!isRecord ? 'true' : 'false'}" aria-controls="lb-panel-${safeId}" tabindex="${!isRecord ? '0' : '-1'}" data-tab="global">${escapeHtml(tabLabel('tab_top', 'Global Top 10'))}</button>
                    </div>
                </div>
                <div class="lb-content" id="lb-panel-${safeId}" role="tabpanel" aria-labelledby="${isRecord ? `lb-tab-record-${safeId}` : `lb-tab-global-${safeId}`}">
                    ${isRecord
                        ? this._renderRecordPanel(myScore)
                        : this._renderGlobalPanel(myName)}
                </div>
                ${this.isToday ? `<div class="lb-crew">
                    ${this.crew ? '' : `<p>${escapeHtml(i18n.t('crew.lede'))}</p>`}
                    <button type="button" class="btn-cyber-outline" data-crew-window>${escapeHtml(this.crew ? i18n.t('crew.of', { name: `\u2068${this.crew.name}\u2069` }) : i18n.t('crew.open'))}</button>
                </div>` : ''}
            </div>
        `;
        this.element.querySelectorAll?.('.lb-stop-fill').forEach((bar) => {
            bar.style?.setProperty?.('--lb-pct', `${bar.dataset?.pct || 0}%`);
        });
    }

    bindEvents() {
        window.addEventListener('nexora_highscore_updated', this._onHighscoreUpdated);
        window.addEventListener('nexora:crew', this._onCrew);
        window.addEventListener('storage', this._onStorageChanged);
        this.element.addEventListener('click', this._onClick);
        this.element.addEventListener('keydown', this._onKeyDown);
    }

    destroy() {
        this._isDestroyed = true;
        if (this._fetchController) {
            try { this._fetchController.abort(); } catch (_) {}
            this._fetchController = null;
        }
        window.removeEventListener('nexora_highscore_updated', this._onHighscoreUpdated);
        window.removeEventListener('nexora:crew', this._onCrew);
        window.removeEventListener('storage', this._onStorageChanged);
        this.element.removeEventListener('click', this._onClick);
        this.element.removeEventListener('keydown', this._onKeyDown);
        if (this.element && this.element.parentNode) {
            this.element.remove();
        }
    }

    getElement() {
        return this.element;
    }
}
