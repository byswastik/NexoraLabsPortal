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

import { QuestManager, questText } from '../utils/questManager.js';
import { XPManager } from '../utils/xpManager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap, announcer, FOCUSABLE_SELECTOR } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { StarRoad } from '../utils/starRoad.js';
import { todaysGame } from '../utils/todayGame.js';

/** Where an open quest is done: the genre it asks for, or one game that fits this player today. */
export function questDoor(q, place = 0) {
  if (q.type === 'play_genre') {
    const genre = q.genres?.[0] || q.genre || 'puzzle';
    return { href: `/category/${genre}`, label: i18n.t(`common.categories.${genre}`) };
  }
  if (q.type === 'beat_build') {
    const of = ['rooms', 'words', 'puzzles', 'traps', 'laps', ''][Math.floor(Date.now() / 86400000) % 6]; // another kind each day
    return { href: `/builds${of ? `?of=${of}` : ''}`, label: i18n.t('builds.title') };
  }
  let recent = [];
  try { recent = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]'); } catch (_) { /* damaged or blocked storage */ }
  recent = (Array.isArray(recent) ? recent : []).map((id) => GAMES_DATABASE.find((g) => g.id === id)).filter(Boolean);
  const start = (Math.floor(Date.now() / 86400000) + place * 3) % GAMES_DATABASE.length; // a newcomer's quests open different games
  const today = [...GAMES_DATABASE.slice(start), ...GAMES_DATABASE.slice(0, start)];
  const starsLeft = (g) => { const r = StarRoad.forGame(g.id); return r.max === 0 || r.stars < r.max; };
  let game;
  if (q.type === 'play_games') {
    const fresh = today.filter((g) => !(q.history || []).includes(g.id));
    game = fresh.find((g) => !recent.includes(g)) || fresh[0]; // one they have not tried yet
  } else if (q.type === 'earn_star') {
    game = recent.find(starsLeft) || today.find(starsLeft);
  } else if (q.type === 'play_time') {
    game = todaysGame();
  } else {
    game = recent[0];
  }
  game = game || today[0];
  return { href: `/game/${game.id}`, label: game.title };
}

/** "5 hours", or minutes in the last hour before the new quests at midnight UTC. */
function timeToNewQuests() {
  const min = Math.max(1, Math.ceil((86400000 - (Date.now() % 86400000)) / 60000));
  const [n, unit] = min >= 60 ? [Math.round(min / 60), 'hour'] : [min, 'minute'];
  return i18n.formatNumber(n, { style: 'unit', unit, unitDisplay: 'long' });
}

const CHEVRON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const qm = (key, params) => i18n.t(`quests_modal.${key}`, params);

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

    const today = todaysGame();
    const door = (q, i) => {
      const { href, label } = questDoor(q, i);
      return `<a href="${escapeAttribute(href)}" data-link class="quest-go">${escapeHtml(label)}${CHEVRON}</a>`;
    };
    const questHtml = quests.map((q, i) => {
      const isComplete = q.progress >= q.target;
      const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
      const qTitle = questText(q);
      const reward = XPManager.withStreak(q.reward);

      return `
        <div class="quest-card quest-card--full ${q.claimed ? 'claimed' : ''} ${isComplete && !q.claimed ? 'completed' : ''}" role="listitem">
          <div class="quest-head">
            <h3 class="quest-title">${escapeHtml(qTitle)}</h3>
            <span class="quest-status-pill">${escapeHtml(q.claimed ? qm('claimed') : qm('reward', { reward }))}</span>
          </div>
          <p class="quest-desc">${escapeHtml(questText(q, 'desc'))}</p>
          <div class="quest-foot">
            <div class="quest-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeAttribute(qm('progress_aria', { title: qTitle }))}">
              <div class="progress-bar" data-pct="${pct}"></div>
            </div>
            <span class="quest-count-text">${q.progress} / ${q.target}</span>
            ${q.claimed ? '' : (isComplete
              ? `<button type="button" class="claim-btn" data-id="${escapeAttribute(String(q.id))}" aria-label="${escapeAttribute(qm('claim_aria', { reward, title: qTitle }))}">${escapeHtml(qm('claim_reward', { reward }))}</button>`
              : door(q, i))}
          </div>
        </div>
      `;
    }).join('');

    this.element.innerHTML = `
      <div class="quests-modal">
        <div class="quests-header">
          <h2 id="quests-modal-title">${escapeHtml(qm('title'))}</h2>
          <button type="button" class="close-btn" aria-label="${escapeAttribute(qm('close_aria'))}">&times;</button>
        </div>
        <a class="quest-today" href="/game/${escapeAttribute(today.id)}" data-link>
          <img src="${escapeAttribute(today.thumbnail)}" alt="" width="400" height="300" loading="lazy" decoding="async">
          <span class="quest-today-copy"><span class="quest-today-kicker">${escapeHtml(i18n.t('today.kicker'))}</span><span class="quest-today-title">${escapeHtml(today.title)}</span></span>
          ${CHEVRON}
        </a>
        <div class="quests-list" role="list">
          ${questHtml}
        </div>
        <p class="quests-reset">${escapeHtml(qm('reset_in', { time: timeToNewQuests() }))}</p>
        <div class="streak-panel">
          <div class="streak-panel-head">
            <h3>${escapeHtml(qm('active_streak', { count: currentStreak }))}</h3>
            <span class="streak-freeze-badge" title="${escapeAttribute(qm('shields_hint'))}">
              ${escapeHtml(qm('shields', { count: streakFreezes }))}
            </span>
          </div>
          <ol class="streak-days">
            ${[1, 2, 3, 4, 5, 6, 7].map(d => `
              <li class="streak-day ${d <= currentStreak ? 'active' : ''}" title="${escapeAttribute(qm('day', { day: d }))}"><span class="sr-only">${escapeHtml(qm('day', { day: d }))}</span><span aria-hidden="true">${d}</span></li>
            `).join('')}
          </ol>
          <p class="streak-note">${escapeHtml(qm('streak_bonus'))} ${escapeHtml(qm('shields_hint'))}.</p>
        </div>
      </div>
    `;

    this.element.querySelectorAll('.progress-bar[data-pct]').forEach(bar => {
      bar.style.setProperty('--quest-pct', `${bar.dataset.pct}%`);
    });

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
      if (e.target === this.element || e.target.closest('.close-btn') || e.target.closest('.quest-go, .quest-today')) {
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
      p.style.setProperty('--px', (rect.left - cRect.left + rect.width / 2) + 'px');
      p.style.setProperty('--py', (rect.top - cRect.top + rect.height / 2) + 'px');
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

    announcer.announce(qm('opened'), 'polite');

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
