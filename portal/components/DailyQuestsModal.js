/**
 * Nexora Daily Quests Modal Component
 * Interacts with centralized QuestManager for daily quest progression,
 * streak representation, streak freeze inventory, and XP claiming.
 * Features:
 * - Deterministic UTC-synchronized quests
 * - Single-render reactive event binding (zero double-reflows)
 * - Container-scoped particle animations
 * - A11y FocusTrap and keyboard containment (WCAG 2.1.2 & 2.4.3)
 * - Retains active focus on dynamic quest claim re-renders
 */

import { QuestManager } from '../utils/questManager.js';
import { XPManager } from '../utils/xpManager.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { FocusTrap, announcer } from '../utils/a11y.js';

export class DailyQuestsModal {
  constructor() {
    this.element = document.createElement('div');
    this.element.id = 'daily-quests-modal';
    this.element.className = 'quests-modal-overlay hidden';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'quests-modal-title');
    this.focusTrap = null;
    this.init();
  }

  get quests() {
    return QuestManager.getQuests();
  }

  init() {
    this.render();
    document.body.appendChild(this.element);
    this.bindEvents();

    window.addEventListener('nexora_quests_updated', (e) => {
      if (this.isOpen()) {
        const claimedId = e?.detail?.questId || null;
        this.render(claimedId);
      }
    });
  }

  render(claimedQuestId = null) {
    const quests = this.quests;
    const currentStreak = XPManager.getStreak();
    const streakFreezes = XPManager.getStreakFreezes();

    // Check if an element inside the modal currently holds focus
    const activeEl = document.activeElement;
    const hadModalFocus = activeEl && this.element.contains(activeEl);
    const targetClaimId = claimedQuestId || (activeEl?.dataset?.id) || null;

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
          <h2 id="quests-modal-title">Daily Quests</h2>
          <button class="close-btn" aria-label="Close quests dialog">&times;</button>
        </div>
        <div class="quests-list">
          ${questHtml}
        </div>
        <div class="streak-panel">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <h3 style="margin: 0; font-size: 1rem; color: var(--text-high);">${currentStreak}-Day Active Login Streak</h3>
            <span class="streak-freeze-badge" title="Streak Shields protect your login streak from resetting if you miss a day" style="font-size: 0.75rem; color: var(--accent-cyan); font-weight: 700; background: rgba(0, 240, 255, 0.1); border: 1px solid rgba(0, 240, 255, 0.3); border-radius: 12px; padding: 2px 8px;">
              🛡️ ${streakFreezes} Shield${streakFreezes === 1 ? '' : 's'}
            </span>
          </div>
          <div class="streak-days">
            ${[1, 2, 3, 4, 5, 6, 7].map(d => `
              <div class="streak-day ${d <= currentStreak ? 'active' : ''}">Day ${d}</div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    // A11Y-05: Preserve focus on re-render to prevent focus leaking to document.body
    if (this.isOpen()) {
      requestAnimationFrame(() => {
        if (!this.isOpen()) return;
        let nextTarget = null;
        if (targetClaimId) {
          nextTarget = this.element.querySelector(`.claim-btn:not([data-id="${targetClaimId}"])`);
        }
        if (!nextTarget) {
          nextTarget = this.element.querySelector('.claim-btn') || this.element.querySelector('.close-btn');
        }
        if (hadModalFocus || document.activeElement === document.body) {
          if (this.focusTrap) {
            this.focusTrap.maintainFocus(nextTarget);
          } else if (nextTarget && typeof nextTarget.focus === 'function') {
            try { nextTarget.focus(); } catch (_) {}
          }
        }
      });
    }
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
          this.createParticles(claimBtn);
          const quest = this.quests.find(q => String(q.id) === String(id));
          if (quest) {
            announcer.announce(`Quest claimed: ${quest.title}! +${quest.reward} XP awarded.`, 'polite');
          }
          // Synchronous claim emits 'nexora_quests_updated' which triggers render() with questId
          QuestManager.claimReward(id);
        }
      }
    });
  }

  createParticles(target) {
    if (!target) return;
    const container = this.element.querySelector('.quests-modal') || document.body;
    const rect = target.getBoundingClientRect();
    const cRect = container.getBoundingClientRect();

    for (let i = 0; i < 12; i++) {
      const p = document.createElement('div');
      p.className = 'xp-particle';
      p.style.position = 'absolute';
      p.style.left = (rect.left - cRect.left + rect.width / 2) + 'px';
      p.style.top = (rect.top - cRect.top + rect.height / 2) + 'px';
      p.style.setProperty('--tx', (Math.random() * 80 - 40) + 'px');
      p.style.setProperty('--ty', (Math.random() * -80 - 20) + 'px');
      container.appendChild(p);
      setTimeout(() => p.remove(), 800);
    }
  }

  open() {
    this.render();
    this.element.classList.remove('hidden');

    if (!this.focusTrap) {
      this.focusTrap = new FocusTrap(this.element, {
        initialFocus: () => this.element.querySelector('.close-btn'),
        onEscape: () => this.close(),
        returnFocus: true
      });
    }
    this.focusTrap.activate();
  }

  close() {
    if (this.focusTrap) {
      this.focusTrap.deactivate();
      this.focusTrap = null;
    }
    this.element.classList.add('hidden');
  }

  isOpen() {
    return !this.element.classList.contains('hidden');
  }
}
