/**
 * Nexora Daily Quests Modal Component (P1-09)
 * Interacts with centralized QuestManager for daily quest progression,
 * streak representation, and XP claiming.
 */

import { QuestManager } from '../utils/questManager.js';
import { XPManager } from '../utils/xpManager.js';
import { escapeHtml } from '../utils/escapeHtml.js';

export class DailyQuestsModal {
  constructor() {
    this.element = document.createElement('div');
    this.element.id = 'daily-quests-modal';
    this.element.className = 'quests-modal-overlay hidden';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'quests-modal-title');
    this.init();
  }

  get quests() {
    return QuestManager.getQuests();
  }

  init() {
    this.render();
    document.body.appendChild(this.element);
    this.bindEvents();

    window.addEventListener('nexora_quests_updated', () => {
      if (this.isOpen()) {
        this.render();
      }
    });
  }

  render() {
    const quests = this.quests;
    const currentStreak = XPManager.getStreak();

    const questHtml = quests.map(q => {
      const isComplete = q.progress >= q.target;
      const pct = Math.min(100, Math.round((q.progress / q.target) * 100));

      return `
        <div class="quest-card ${q.claimed ? 'claimed' : ''} ${isComplete && !q.claimed ? 'completed' : ''}">
          <div class="quest-info">
            <h4 style="color: var(--text-high); font-size: 0.95rem; margin-bottom: 4px;">${escapeHtml(q.title)}</h4>
            <p style="font-size: 0.75rem; color: var(--text-dim); margin: 0 0 8px 0;">${escapeHtml(q.desc || '')}</p>
            <div class="quest-progress">
              <div class="progress-bar" style="width: ${pct}%"></div>
            </div>
            <span style="font-size: 0.72rem; color: var(--text-medium); margin-top: 4px; display: inline-block;">
              ${q.progress} / ${q.target}
            </span>
          </div>
          <div class="quest-action">
            ${q.claimed 
              ? '<span class="status" style="color: var(--accent-cyan); font-weight: 700;">Claimed ✓</span>' 
              : (isComplete 
                  ? `<button class="claim-btn" data-id="${q.id}">Claim +${q.reward} XP</button>` 
                  : `<span class="status" style="color: var(--accent-cyan); font-weight: 700;">+${q.reward} XP</span>`)}
          </div>
        </div>
      `;
    }).join('');

    this.element.innerHTML = `
      <div class="quests-modal">
        <div class="quests-header">
          <h2 id="quests-modal-title">Daily Cyber Quests</h2>
          <button class="close-btn" aria-label="Close quests dialog">&times;</button>
        </div>
        <div class="quests-list">
          ${questHtml}
        </div>
        <div class="streak-panel">
          <h3>${currentStreak}-Day Active Login Streak</h3>
          <div class="streak-days">
            ${[1, 2, 3, 4, 5, 6, 7].map(d => `
              <div class="streak-day ${d <= currentStreak ? 'active' : ''}">Day ${d}</div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  bindEvents() {
    this.element.addEventListener('click', (e) => {
      if (e.target === this.element || e.target.closest('.close-btn')) {
        this.close();
        return;
      }

      const claimBtn = e.target.closest('.claim-btn');
      if (claimBtn) {
        const id = claimBtn.dataset.id;
        if (id) {
          const success = QuestManager.claimReward(id);
          if (success) {
            this.createParticles(claimBtn);
            setTimeout(() => this.render(), 200);
          }
        }
      }
    });

    // Escape key listener
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });
  }

  createParticles(target) {
    if (!target) return;
    const rect = target.getBoundingClientRect();
    for (let i = 0; i < 15; i++) {
      const p = document.createElement('div');
      p.className = 'xp-particle';
      p.style.left = (rect.left + Math.random() * rect.width) + 'px';
      p.style.top = (rect.top + Math.random() * rect.height) + 'px';
      p.style.setProperty('--tx', (Math.random() * 100 - 50) + 'px');
      p.style.setProperty('--ty', (Math.random() * -100 - 50) + 'px');
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1000);
    }
  }

  open() {
    this.previousActiveElement = document.activeElement;
    this.render();
    this.element.classList.remove('hidden');
    const closeBtn = this.element.querySelector('.close-btn');
    if (closeBtn) closeBtn.focus();

    this.trapFocusHandler = (e) => {
      if (!this.isOpen()) return;
      if (e.key === 'Tab') {
        const focusables = this.element.querySelectorAll('button:not([disabled]), [tabindex="0"]');
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', this.trapFocusHandler);
  }

  close() {
    if (this.trapFocusHandler) {
      document.removeEventListener('keydown', this.trapFocusHandler);
      this.trapFocusHandler = null;
    }
    this.element.classList.add('hidden');
    if (this.previousActiveElement && typeof this.previousActiveElement.focus === 'function') {
      try { this.previousActiveElement.focus(); } catch (_) {}
      this.previousActiveElement = null;
    }
  }

  isOpen() {
    return !this.element.classList.contains('hidden');
  }
}
