import { escapeHtml } from '../utils/escapeHtml.js';

export class Leaderboard {
    constructor(gameId) {
        this.gameId = gameId;
        this.activeTab = 'record';
        this.globalScope = 'all';
        this.globalState = {
            status: 'idle',
            mode: 'local-fallback',
            entries: []
        };
        this._isDestroyed = false;
        this._fetchController = null;
        this.element = document.createElement('div');
        this.element.className = 'leaderboard-container';
        this._onHighscoreUpdated = this._onHighscoreUpdated.bind(this);
        this._onStorageChanged = this._onStorageChanged.bind(this);
        this._onClick = this._onClick.bind(this);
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
        const stored = localStorage.getItem('nexora_highscore_' + this.gameId);
        return stored ? parseInt(stored, 10) : 0;
    }

    getMyRank() {
        const myScore = this.getMyScore();
        if (myScore >= 10000) return 'Grandmaster';
        if (myScore >= 5000) return 'Master';
        if (myScore >= 2000) return 'Diamond';
        if (myScore >= 1000) return 'Platinum';
        if (myScore >= 500) return 'Gold';
        if (myScore > 0) return 'Silver';
        return 'Operative';
    }

    _submitScoreToEdge(numScore, opts = {}) {
        if (typeof fetch !== 'function' || this._isDestroyed) return;
        const safeScore = Math.floor(Number(numScore));
        if (!Number.isFinite(safeScore) || safeScore < 1 || safeScore > 99999999) return;
        const playerName = this._getPlayerName();
        const rawSeed = typeof opts?.seed === 'string' && opts.seed.trim()
            ? opts.seed.trim().slice(0, 64)
            : new Date().toISOString().slice(0, 10);
        const payload = {
            gameId: this.gameId,
            playerName,
            score: safeScore,
            seed: rawSeed
        };
        if (Number.isFinite(Number(opts?.durationMs)) && Number(opts.durationMs) > 0) {
            payload.durationMs = Math.floor(Number(opts.durationMs));
        }
        if (typeof opts?.runToken === 'string' && opts.runToken.trim()) {
            payload.runToken = opts.runToken.trim().slice(0, 512);
        }
        try {
            fetch('/api/scores', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
                .then(async (res) => {
                    if (!res.ok) return;
                    const ct = res.headers.get('content-type') || '';
                    if (!ct.includes('application/json')) return;
                    const data = await res.json();
                    if (data?.ok && data.saved === 'd1' && !this._isDestroyed) {
                        this.fetchGlobalLeaderboard(true);
                    }
                })
                .catch(() => {});
        } catch (_) {}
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
            localStorage.setItem('nexora_highscore_' + this.gameId, numScore.toString());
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

        const query = `/api/leaderboard?gameId=${encodeURIComponent(this.gameId)}&scope=${encodeURIComponent(this.globalScope)}&limit=10`;
        try {
            fetch(query, {
                method: 'GET',
                signal: this._fetchController ? this._fetchController.signal : undefined
            })
                .then(async (res) => {
                    if (this._isDestroyed) return;
                    const ct = res.headers.get('content-type') || '';
                    if (!res.ok || !ct.includes('application/json')) {
                        this.globalState = { status: 'loaded', mode: 'local-fallback', entries: [] };
                        if (this.activeTab === 'global') this.render();
                        return;
                    }
                    const payload = await res.json();
                    const entries = Array.isArray(payload?.entries) ? payload.entries : [];
                    this.globalState = {
                        status: 'loaded',
                        mode: payload?.mode === 'd1' ? 'd1' : 'local-fallback',
                        entries
                    };
                    if (this.activeTab === 'global') {
                        this.render();
                    }
                })
                .catch(() => {
                    if (this._isDestroyed) return;
                    this.globalState = { status: 'loaded', mode: 'local-fallback', entries: [] };
                    if (this.activeTab === 'global') {
                        this.render();
                    }
                });
        } catch (_) {
            this.globalState = { status: 'loaded', mode: 'local-fallback', entries: [] };
        }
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

    _onClick(e) {
        const tabBtn = e.target.closest('.lb-tab[data-tab]');
        if (tabBtn && this.element.contains(tabBtn)) {
            this._setActiveTab(tabBtn.getAttribute('data-tab'));
            return;
        }
        const scopeBtn = e.target.closest('.lb-scope-btn[data-scope]');
        if (scopeBtn && this.element.contains(scopeBtn)) {
            const nextScope = scopeBtn.getAttribute('data-scope') === 'daily' ? 'daily' : 'all';
            if (this.globalScope !== nextScope) {
                this.globalScope = nextScope;
                this.fetchGlobalLeaderboard(true);
            }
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

    _renderRecordPanel(myScore, myName, rankBadge) {
        if (myScore > 0) {
            return `
                <table class="lb-table">
                    <thead>
                        <tr>
                            <th>Player</th>
                            <th>Personal Best</th>
                            <th>Rank Tier</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr class="lb-me">
                            <td>
                                <div class="lb-user">
                                    <div class="lb-avatar">${escapeHtml(myName.substring(0, 2).toUpperCase())}</div>
                                    <span class="lb-me-name">${escapeHtml(myName)}</span>
                                </div>
                            </td>
                            <td class="lb-score">${myScore.toLocaleString()}</td>
                            <td><span class="lb-badge ${rankBadge.toLowerCase()}">${escapeHtml(rankBadge)}</span></td>
                            <td class="lb-status">Verified Local</td>
                        </tr>
                    </tbody>
                </table>
            `;
        }
        return `
            <div class="lb-empty-state">
                <div class="lb-empty-icon" aria-hidden="true">🎮</div>
                <div class="lb-empty-title">No Record Yet</div>
                <div>Play a round and complete the game to record your personal best!</div>
            </div>
        `;
    }

    _renderGlobalPanel(myName) {
        const { status, mode, entries } = this.globalState;
        const isAll = this.globalScope !== 'daily';
        const scopeBar = `
            <div class="lb-scope-bar">
                <div class="lb-scope-group" role="group" aria-label="Leaderboard timeframe">
                    <button type="button" class="lb-scope-btn ${isAll ? 'active' : ''}" data-scope="all" aria-pressed="${isAll ? 'true' : 'false'}">All-Time</button>
                    <button type="button" class="lb-scope-btn ${!isAll ? 'active' : ''}" data-scope="daily" aria-pressed="${!isAll ? 'true' : 'false'}">Today (UTC)</button>
                </div>
                <span class="lb-mode-pill">${mode === 'd1' ? 'Global Edge D1' : 'Local Mode'}</span>
            </div>
        `;

        if (status === 'loading') {
            return `
                ${scopeBar}
                <div class="lb-empty-state lb-loading" role="status">
                    <div>Loading global standings...</div>
                </div>
            `;
        }

        if (entries.length === 0) {
            const title = mode === 'd1' ? 'No Global Records Yet' : 'Local Leaderboard Active';
            const message = mode === 'd1'
                ? 'Be the first player to finish a round and claim #1 on the global board!'
                : 'Global rankings activate automatically when connected to Cloudflare D1. Your personal bests are safely stored locally.';
            return `
                ${scopeBar}
                <div class="lb-empty-state">
                    <div class="lb-empty-icon" aria-hidden="true">🏆</div>
                    <div class="lb-empty-title">${escapeHtml(title)}</div>
                    <div class="lb-fallback-note">${escapeHtml(message)}</div>
                </div>
            `;
        }

        return `
            ${scopeBar}
            <table class="lb-table">
                <thead>
                    <tr>
                        <th>Rank</th>
                        <th>Player</th>
                        <th>Score</th>
                    </tr>
                </thead>
                <tbody>
                    ${entries.map((entry, idx) => {
                        const rankNum = Number(entry.rank) || (idx + 1);
                        const name = String(entry.playerName || 'Player');
                        const score = Number(entry.score) || 0;
                        const isMe = name.toLowerCase() === myName.toLowerCase();
                        return `
                            <tr class="${isMe ? 'lb-me' : ''}">
                                <td class="lb-rank-cell ${rankNum <= 3 ? 'lb-rank-top' : ''}">#${rankNum}</td>
                                <td>
                                    <div class="lb-user">
                                        <div class="lb-avatar">${escapeHtml(name.substring(0, 2).toUpperCase())}</div>
                                        <span class="${isMe ? 'lb-me-name' : 'lb-player-name'}">${escapeHtml(name)}</span>
                                    </div>
                                </td>
                                <td class="lb-score">${score.toLocaleString()}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;
    }

    render() {
        const myScore = this.getMyScore();
        const myName = this._getPlayerName();
        const rankBadge = this.getMyRank();
        const safeId = escapeHtml(String(this.gameId || 'game').replace(/[^a-z0-9_-]/gi, ''));
        const isRecord = this.activeTab !== 'global';

        this.element.innerHTML = `
            <div class="leaderboard-card">
                <div class="lb-header">
                    <h3>Leaderboard &amp; Rank</h3>
                    <div class="lb-tabs" role="tablist" aria-label="Leaderboard views">
                        <button type="button" class="lb-tab ${isRecord ? 'active' : ''}" id="lb-tab-record-${safeId}" role="tab" aria-selected="${isRecord ? 'true' : 'false'}" aria-controls="lb-panel-${safeId}" tabindex="${isRecord ? '0' : '-1'}" data-tab="record">Your Best</button>
                        <button type="button" class="lb-tab ${!isRecord ? 'active' : ''}" id="lb-tab-global-${safeId}" role="tab" aria-selected="${!isRecord ? 'true' : 'false'}" aria-controls="lb-panel-${safeId}" tabindex="${!isRecord ? '0' : '-1'}" data-tab="global">Global Top 10</button>
                    </div>
                </div>
                <div class="lb-content" id="lb-panel-${safeId}" role="tabpanel" aria-labelledby="${isRecord ? `lb-tab-record-${safeId}` : `lb-tab-global-${safeId}`}">
                    ${isRecord
                        ? this._renderRecordPanel(myScore, myName, rankBadge)
                        : this._renderGlobalPanel(myName)}
                </div>
            </div>
        `;
    }

    bindEvents() {
        window.addEventListener('nexora_highscore_updated', this._onHighscoreUpdated);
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
