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
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap, announcer, FOCUSABLE_SELECTOR } from '../utils/a11y.js';

export class DailyQuestsModal {
  constructor() {
    this.element = document.createElement('div');
    this.element.id = 'daily-quests-modal';
    this.element.className = 'quests-modal-overlay hidden';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'quests-modal-title');
    this.focusTrap = null;
    this.previousActiveElement = null;
    this._reRenderFocusRaf = null;
    this._onQuestsUpdated = null;
    this.init();
  }

  get quests() {
    return QuestManager.getQuests();
  }

  init() {
    this.render();
    document.body.appendChild(this.element);
    this.bindEvents();

    this._onQuestsUpdated = (e) => {
      if (this.isOpen()) {
        const claimedId = e?.detail?.questId || null;
        this.render(claimedId);
      }
    };
    window.addEventListener('nexora_quests_updated', this._onQuestsUpdated);
  }

  render(claimedQuestId = null) {
    const quests = this.quests;
    const currentStreak = XPManager.getStreak();
    const streakFreezes = XPManager.getStreakFreezes();

    // Check if an element inside the modal currently holds focus
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const hadModalFocus = activeEl && this.element.contains(activeEl);
    const targetClaimId = claimedQuestId || (activeEl?.dataset?.id) || null;

    this.element.style.backdropFilter = 'blur(8px)';
    this.element.style.webkitBackdropFilter = 'blur(8px)';
    const questHtml = quests.map(q => {
      const isComplete = q.progress >= q.target;
      const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
      const safeTitleAttr = escapeAttribute(q.title);

      return `
        <div class="quest-card ${q.claimed ? 'claimed' : ''} ${isComplete && !q.claimed ? 'completed' : ''}" role="listitem" style="gap: 12px; flex-wrap: wrap;">
          <div class="quest-info" style="flex: 1 1 180px; min-width: 0;">
            <h4 style="color: var(--text-high); font-size: 0.95rem; margin-bottom: 4px;">${escapeHtml(q.title)}</h4>
            <p style="font-size: 0.78rem; color: var(--text-dim); margin: 0 0 8px 0;">${escapeHtml(q.desc || '')}</p>
            <div class="quest-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${safeTitleAttr} progress">
              <div class="progress-bar" style="width: ${pct}%"></div>
            </div>
            <span style="font-size: 0.74rem; color: var(--text-medium); margin-top: 4px; display: inline-block;">
              ${q.progress} / ${q.target}
            </span>
          </div>
          <div class="quest-action" style="flex-shrink: 0;">
            ${q.claimed 
              ? '<span class="status" style="color: var(--accent-cyan); font-weight: 700;">Claimed ✓</span>' 
              : (isComplete 
                  ? `<button type="button" class="claim-btn" data-id="${escapeAttribute(String(q.id))}" aria-label="Claim +${q.reward} XP for ${safeTitleAttr}">Claim +${q.reward} XP</button>` 
                  : `<span class="status" style="color: var(--accent-cyan); font-weight: 700;">+${q.reward} XP</span>`)}
          </div>
        </div>
      `;
    }).join('');

    this.element.innerHTML = `
      <div class="quests-modal" style="width: min(94vw, 500px); box-sizing: border-box; padding: 20px; background: var(--surface-modal, rgba(13, 18, 30, 0.97)); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);">
        <div class="quests-header" style="margin-bottom: 14px;">
          <h2 id="quests-modal-title">Daily Quests</h2>
          <button type="button" class="close-btn" aria-label="Close quests dialog" style="min-width: 36px; min-height: 36px;">&times;</button>
        </div>
        <div class="quests-list" role="list" style="gap: 10px;">
          ${questHtml}
        </div>
        <div class="streak-panel" style="margin-top: 16px; padding-top: 14px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px;">
            <h3 style="margin: 0; font-size: 0.95rem; color: var(--text-high);">${currentStreak}-Day Active Login Streak</h3>
            <span class="streak-freeze-badge" title="Streak Shields protect your login streak from resetting if you miss a day" style="font-size: 0.75rem; color: var(--accent-cyan); font-weight: 700; background: rgba(0, 240, 255, 0.1); border: 1px solid rgba(0, 240, 255, 0.3); border-radius: 12px; padding: 2px 8px;">
              🛡️ ${streakFreezes} Shield${streakFreezes === 1 ? '' : 's'}
            </span>
          </div>
          <div class="streak-days" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(54px, 1fr)); gap: 6px;">
            ${[1, 2, 3, 4, 5, 6, 7].map(d => `
              <div class="streak-day ${d <= currentStreak ? 'active' : ''}" style="padding: 6px 4px; text-align: center; font-size: 0.74rem;">Day ${d}</div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    // A11Y-05: Preserve focus on re-render to prevent focus leaking to document.body
    if (this.isOpen()) {
      if (this._reRenderFocusRaf !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this._reRenderFocusRaf);
        this._reRenderFocusRaf = null;
      }
      const restoreClaimFocus = () => {
        this._reRenderFocusRaf = null;
        if (!this.isOpen()) return;
        let nextTarget = null;
        if (targetClaimId) {
          nextTarget = Array.from(this.element.querySelectorAll('.claim-btn'))
            .find(b => b.dataset.id !== String(targetClaimId)) || null;
        }
        if (!nextTarget) {
          nextTarget = this.element.querySelector('.claim-btn') || this.element.querySelector('.close-btn');
        }
        if (hadModalFocus || document.activeElement === document.body) {
          if (this.focusTrap) {
            this.focusTrap.maintainFocus(nextTarget);
          } else if (nextTarget && typeof nextTarget.focus === 'function') {
            try { nextTarget.focus({ preventScroll: true }); } catch (_) {}
          }
        }
      };
      if (typeof requestAnimationFrame === 'function') {
        this._reRenderFocusRaf = requestAnimationFrame(restoreClaimFocus);
      } else {
        setTimeout(restoreClaimFocus, 0);
      }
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
          // Synchronous claim emits 'nexora_quests_updated' and single crisp toast+ARIA announcement via QuestManager.claimReward
          QuestManager.claimReward(id);
        }
      }
    });

    // Keyboard arrow navigation between interactive modal controls
    this.element.addEventListener('keydown', (e) => {
      if (!this.isOpen()) return;
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      const interactive = Array.from(this.element.querySelectorAll(FOCUSABLE_SELECTOR))
        .filter(el => !el.disabled && el.getAttribute('tabindex') !== '-1');
      if (interactive.length === 0) return;

      e.preventDefault();
      const idx = interactive.indexOf(document.activeElement);
      let nextIdx = 0;
      if (e.key === 'ArrowDown') {
        nextIdx = idx === -1 ? 0 : (idx + 1) % interactive.length;
      } else if (e.key === 'ArrowUp') {
        nextIdx = idx <= 0 ? interactive.length - 1 : idx - 1;
      } else if (e.key === 'Home') {
        nextIdx = 0;
      } else if (e.key === 'End') {
        nextIdx = interactive.length - 1;
      }
      interactive[nextIdx]?.focus({ preventScroll: true });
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

  _syncTriggerExpanded(expanded) {
    if (typeof document === 'undefined') return;
    const triggers = document.querySelectorAll(
      '#header-quests-badge, #home-open-quests-btn, [aria-controls="daily-quests-modal"]'
    );
    triggers.forEach(btn => {
      if (typeof btn.setAttribute === 'function') {
        btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }
    });
  }

  open() {
    // Capture opener element BEFORE mutating DOM or rendering
    this.previousActiveElement = typeof document !== 'undefined' ? document.activeElement : null;

    this.render();
    this.element.classList.remove('hidden');
    this._syncTriggerExpanded(true);

    announcer.announce('Daily Quests modal opened.', 'polite');

    if (this.focusTrap) {
      this.focusTrap.deactivate({ restoreFocus: false });
      this.focusTrap = null;
    }
    this.focusTrap = new FocusTrap(this.element, {
      initialFocus: () => this.element.querySelector('.close-btn'),
      onEscape: () => this.close(),
      returnFocus: true,
      returnFocusElement: this.previousActiveElement
    });
    this.focusTrap.activate();
  }

  close() {
    if (!this.isOpen() && !this.focusTrap) return;

    if (this._reRenderFocusRaf !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._reRenderFocusRaf);
      this._reRenderFocusRaf = null;
    }

    const opener = this.previousActiveElement;
    this.previousActiveElement = null;

    if (this.focusTrap) {
      this.focusTrap.deactivate({ restoreFocus: false });
      this.focusTrap = null;
    }

    this.element.classList.add('hidden');
    this._syncTriggerExpanded(false);

    if (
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
    this.close();
    if (this._onQuestsUpdated) {
      window.removeEventListener('nexora_quests_updated', this._onQuestsUpdated);
      this._onQuestsUpdated = null;
    }
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}
