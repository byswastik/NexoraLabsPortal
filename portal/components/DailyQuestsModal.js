import { showToast } from './Toast.js';
import { addXP } from '../utils/xpManager.js';

export class DailyQuestsModal {
    constructor() {
        this.element = document.createElement('div');
        this.element.id = 'daily-quests-modal';
        this.element.className = 'quests-modal-overlay hidden';
        this.quests = this.loadQuests();
        this.init();
    }

    loadQuests() {
        const stored = localStorage.getItem('nexora_daily_quests');
        const today = new Date().toDateString();
        if (stored) {
            try {
                const data = JSON.parse(stored);
                if (data.date === today && Array.isArray(data.quests)) {
                    return data.quests;
                }
            } catch(e) {}
        }
        
        // Generate new quests
        const newQuests = [
            { id: 1, title: 'Launch 2 Action Games', progress: 0, target: 2, xp: 50, claimed: false },
            { id: 2, title: 'Score 50+ in any game', progress: 0, target: 1, xp: 100, claimed: false },
            { id: 3, title: 'Switch Cyber Theme', progress: 0, target: 1, xp: 20, claimed: false },
            { id: 4, title: 'Play for 3 minutes', progress: 0, target: 3, xp: 75, claimed: false }
        ];
        this.saveQuests(newQuests);
        return newQuests;
    }

    saveQuests(quests = this.quests) {
        localStorage.setItem('nexora_daily_quests', JSON.stringify({
            date: new Date().toDateString(),
            quests
        }));
    }

    init() {
        this.render();
        document.body.appendChild(this.element);
        this.bindEvents();
    }

    render() {
        const questHtml = this.quests.map(q => `
            <div class="quest-card ${q.claimed ? 'claimed' : ''} ${q.progress >= q.target && !q.claimed ? 'completed' : ''}">
                <div class="quest-info">
                    <h4>${q.title}</h4>
                    <div class="quest-progress">
                        <div class="progress-bar" style="width: ${Math.min(100, (q.progress / q.target) * 100)}%"></div>
                    </div>
                    <span>${q.progress} / ${q.target}</span>
                </div>
                <div class="quest-action">
                    ${q.claimed ? '<span class="status">Claimed ✓</span>' : 
                      (q.progress >= q.target ? `<button class="claim-btn" data-id="${q.id}">Claim ${q.xp} XP</button>` : `<span class="status">${q.xp} XP</span>`)}
                </div>
            </div>
        `).join('');

        this.element.innerHTML = `
            <div class="quests-modal">
                <div class="quests-header">
                    <h2>Daily Cyber Quests</h2>
                    <button class="close-btn">&times;</button>
                </div>
                <div class="quests-list">
                    ${questHtml}
                </div>
                <div class="streak-panel">
                    <h3>7-Day Login Streak</h3>
                    <div class="streak-days">
                        ${[1,2,3,4,5,6,7].map(d => `<div class="streak-day ${d <= 3 ? 'active' : ''}">Day ${d}</div>`).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    bindEvents() {
        this.element.querySelector('.close-btn').addEventListener('click', () => this.close());
        this.element.addEventListener('click', (e) => {
            if (e.target === this.element) this.close();
            
            if (e.target.classList.contains('claim-btn')) {
                const id = parseInt(e.target.dataset.id);
                this.claimQuest(id);
            }
        });
    }

    claimQuest(id) {
        const quest = this.quests.find(q => q.id === id);
        if (quest && quest.progress >= quest.target && !quest.claimed) {
            quest.claimed = true;
            this.saveQuests();
            addXP(quest.xp);
            showToast(`Claimed +${quest.xp} XP!`);
            this.createParticles(this.element.querySelector(`button[data-id="${id}"]`));
            setTimeout(() => this.render(), 300);
        }
    }

    updateProgress(questId, amount = 1) {
        const quest = this.quests.find(q => q.id === questId);
        if (quest && !quest.claimed && quest.progress < quest.target) {
            quest.progress = Math.min(quest.progress + amount, quest.target);
            this.saveQuests();
            if (this.isOpen()) this.render();
            if (quest.progress === quest.target) {
                showToast(`Quest Completed: ${quest.title}`);
            }
        }
    }

    createParticles(target) {
        if (!target) return;
        const rect = target.getBoundingClientRect();
        for (let i = 0; i < 15; i++) {
            const p = document.createElement('div');
            p.className = 'xp-particle';
            p.style.left = rect.left + (Math.random() * rect.width) + 'px';
            p.style.top = rect.top + (Math.random() * rect.height) + 'px';
            p.style.setProperty('--tx', (Math.random() * 100 - 50) + 'px');
            p.style.setProperty('--ty', (Math.random() * -100 - 50) + 'px');
            document.body.appendChild(p);
            setTimeout(() => p.remove(), 1000);
        }
    }

    open() {
        this.render();
        this.element.classList.remove('hidden');
    }

    close() {
        this.element.classList.add('hidden');
    }

    isOpen() {
        return !this.element.classList.contains('hidden');
    }
}
