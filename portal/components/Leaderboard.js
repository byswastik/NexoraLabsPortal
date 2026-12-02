import { escapeHtml } from '../utils/escapeHtml.js';

export class Leaderboard {
    constructor(gameId) {
        this.gameId = gameId;
        this.element = document.createElement('div');
        this.element.className = 'leaderboard-container';
        this._onHighscoreUpdated = this._onHighscoreUpdated.bind(this);
        this._onStorageChanged = this._onStorageChanged.bind(this);
        this.init();
    }

    init() {
        this.render();
        this.bindEvents();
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

    registerNewScore(newScore) {
        const numScore = parseInt(newScore, 10) || 0;
        const currentBest = this.getMyScore();
        if (numScore > currentBest) {
            localStorage.setItem('nexora_highscore_' + this.gameId, numScore.toString());
            window.dispatchEvent(new CustomEvent('nexora_highscore_updated', {
                detail: { gameId: this.gameId, score: numScore }
            }));
            this.render();
            return true;
        }
        return false;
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

    render() {
        const myScore = this.getMyScore();
        let userProfile = {};
        try {
            userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
        } catch (e) {}
        const myName = userProfile.username || 'Player';
        const rankBadge = this.getMyRank();

        this.element.innerHTML = `
            <div class="leaderboard-card">
                <div class="lb-header">
                    <h3>Personal Record & Rank</h3>
                    <div class="lb-tabs">
                        <button class="lb-tab active" data-tab="record">Your Best</button>
                    </div>
                </div>
                <div class="lb-content">
                    ${myScore > 0 ? `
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
                    ` : `
                        <div class="lb-empty-state">
                            <div class="lb-empty-icon">🎮</div>
                            <div class="lb-empty-title">No Record Yet</div>
                            <div>Play a round and complete the game to record your personal best!</div>
                        </div>
                    `}
                </div>
            </div>
        `;
    }

    bindEvents() {
        window.addEventListener('nexora_highscore_updated', this._onHighscoreUpdated);
        window.addEventListener('storage', this._onStorageChanged);
    }

    destroy() {
        window.removeEventListener('nexora_highscore_updated', this._onHighscoreUpdated);
        window.removeEventListener('storage', this._onStorageChanged);
        if (this.element && this.element.parentNode) {
            this.element.remove();
        }
    }

    getElement() {
        return this.element;
    }
}
