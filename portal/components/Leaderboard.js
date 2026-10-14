export class Leaderboard {
    constructor(gameId) {
        this.gameId = gameId;
        this.element = document.createElement('div');
        this.element.className = 'leaderboard-container';
        this.activeTab = 'all-time';
        this.init();
    }

    init() {
        this.generateMockData();
        this.render();
        this.bindEvents();
    }

    generateMockData() {
        // Base seed from gameId string length
        const base = (this.gameId.length * 450) + 1200;
        this.mockData = [
            { rank: 1, name: 'GhostRunner_99', score: base * 4 + 750, badge: 'Grandmaster' },
            { rank: 2, name: 'NeonValkyrie', score: base * 3 + 850, badge: 'Master' },
            { rank: 3, name: 'QuantumGlitch', score: base * 3 + 120, badge: 'Elite' },
            { rank: 4, name: 'CipherZero', score: base * 2 + 680, badge: 'Diamond' },
            { rank: 5, name: 'HyperNova', score: base * 2 + 350, badge: 'Diamond' },
            { rank: 6, name: 'SynthRider', score: base * 2 + 100, badge: 'Platinum' },
            { rank: 7, name: 'ChromeHeart', score: base + 890, badge: 'Platinum' },
            { rank: 8, name: 'VoidWalker', score: base + 540, badge: 'Gold' },
            { rank: 9, name: 'DataStream', score: base + 210, badge: 'Gold' },
            { rank: 10, name: 'PixelSamurai', score: base + 50, badge: 'Silver' }
        ];
    }

    getMyScore() {
        const stored = localStorage.getItem('nexora_highscore_' + this.gameId);
        return stored ? parseInt(stored, 10) : 0;
    }

    getMyRank() {
        const myScore = this.getMyScore();
        if (myScore === 0) return 'Operative';
        
        let rank = 1;
        for (const entry of this.mockData) {
            if (myScore >= entry.score) break;
            rank++;
        }
        return rank <= 1 ? 'Grandmaster' : rank <= 3 ? 'Master' : rank <= 7 ? 'Diamond' : 'Gold';
    }

    render() {
        const myScore = this.getMyScore();
        const userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
        const myName = userProfile.username || localStorage.getItem('nexora_username') || 'You (Operative)';

        let displayData = [...this.mockData];
        if (this.activeTab === 'today') {
            displayData = displayData.map(d => ({
                ...d,
                score: Math.floor(d.score * 0.85)
            }));
        }

        if (myScore > 0) {
            displayData.push({ rank: 0, name: myName, score: myScore, badge: 'Current', isMe: true });
            displayData.sort((a, b) => b.score - a.score);
            displayData.forEach((d, i) => d.rank = i + 1);
        }

        if (this.activeTab === 'me') {
            displayData = displayData.filter(d => d.isMe);
            if (displayData.length === 0) {
                displayData.push({ rank: '-', name: myName, score: 0, badge: 'Operative', isMe: true });
            }
        } else {
            displayData = displayData.slice(0, 10);
        }

        this.element.innerHTML = `
            <div class="leaderboard-card">
                <div class="lb-header">
                    <h3>Matrix High Score Leaderboard</h3>
                    <div class="lb-tabs">
                        <button class="lb-tab ${this.activeTab === 'all-time' ? 'active' : ''}" data-tab="all-time">All-Time</button>
                        <button class="lb-tab ${this.activeTab === 'today' ? 'active' : ''}" data-tab="today">Today</button>
                        <button class="lb-tab ${this.activeTab === 'me' ? 'active' : ''}" data-tab="me">My Record</button>
                    </div>
                </div>
                <div class="lb-content">
                    <table class="lb-table">
                        <thead>
                            <tr>
                                <th>Rank</th>
                                <th>Operative</th>
                                <th>Score</th>
                                <th>Badge</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${displayData.map(d => `
                                <tr class="${d.isMe ? 'lb-me' : ''}">
                                    <td>#${d.rank}</td>
                                    <td>
                                        <div class="lb-user">
                                            <div class="lb-avatar">${d.name.substring(0, 2).toUpperCase()}</div>
                                            <span style="font-weight: ${d.isMe ? '800' : '500'}; color: ${d.isMe ? 'var(--accent-cyan)' : 'var(--text-high)'};">${d.name}</span>
                                        </div>
                                    </td>
                                    <td class="lb-score" style="font-family: monospace; font-weight: bold; color: var(--accent-cyan);">${d.score.toLocaleString()}</td>
                                    <td><span class="lb-badge ${d.badge.toLowerCase()}">${d.badge}</span></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    bindEvents() {
        this.element.addEventListener('click', (e) => {
            const tabBtn = e.target.closest('.lb-tab');
            if (tabBtn) {
                this.activeTab = tabBtn.dataset.tab;
                this.render();
            }
        });
    }

    getElement() {
        return this.element;
    }
}
