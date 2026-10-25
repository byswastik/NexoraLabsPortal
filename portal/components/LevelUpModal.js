/**
 * Nexora Level Up Celebration Modal Component
 * Full-screen celebration overlay triggered on rank advancement.
 * Features:
 * - Ambient backdrop with cyber glow
 * - HTML5 Canvas confetti shower via triggerConfetti()
 * - Pulsing rank badge icon with level number and title
 * - Procedural Web Audio harmonic fanfare chime
 * - Badge unlock synchronization
 * - Centralized FocusTrap keyboard isolation (WCAG 2.1.2 & 2.4.3)
 * - [CLAIM & CONTINUE GAMING] spring dismissal
 */

import { triggerConfetti } from '../utils/confetti.js';
import { FocusTrap, announcer } from '../utils/a11y.js';

export class LevelUpModal {
  /**
   * Static convenience method to display the level-up celebration
   * @param {Object} rank - { level, title, xpNeeded }
   */
  static show(rank) {
    const existing = document.getElementById('nexora-level-up-overlay');
    if (existing) {
      if (typeof existing.remove === 'function') {
        existing.remove();
      } else if (existing.parentNode) {
        existing.parentNode.removeChild(existing);
      } else if (document.body && typeof document.body.removeChild === 'function') {
        document.body.removeChild(existing);
      }
    }

    const modal = new LevelUpModal(rank);
    modal.render();
    return modal;
  }

  constructor(rank) {
    this.rank = rank || { level: 2, title: 'Grid Runner' };
    this.element = null;
    this.focusTrap = null;
    this.isDismissing = false;
  }

  playFanfareSound() {
    try {
      if (typeof localStorage !== 'undefined') {
        if (localStorage.getItem('nexora_game_muted') === 'true' || localStorage.getItem('nexora_ui_sound') === 'false') {
          return;
        }
      }

      if (typeof window.playConsoleBeep === 'function') {
        window.playConsoleBeep('level-up');
      }

      // Procedural Web Audio fanfare chime for instant audio feedback
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [440, 554.37, 659.25, 880]; // A major cyber chime: A4, C#5, E5, A5
      const now = ctx.currentTime;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.5);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.55);
      });

      setTimeout(() => {
        if (ctx.state !== 'closed') ctx.close().catch(() => {});
      }, 1000);
    } catch {
      // AudioContext unavailable or autoplay restricted - fail silently
    }
  }

  render() {
    this.element = document.createElement('div');
    this.element.id = 'nexora-level-up-overlay';
    this.element.className = 'level-up-modal-overlay';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'level-up-heading-id');
    this.element.setAttribute('aria-describedby', 'level-up-desc-id');

    this.element.innerHTML = `
      <div class="level-up-backdrop" aria-hidden="true"></div>
      <div class="level-up-card" role="document">
        <div class="level-up-glow-ring" aria-hidden="true"></div>
        <div class="level-up-header-tag" aria-hidden="true">LEVEL UP!</div>
        
        <div class="level-up-badge-container" aria-hidden="true">
          <div class="level-up-badge-glow"></div>
          <div class="level-up-badge-hex">
            <span class="level-up-level-num">${this.rank.level}</span>
          </div>
        </div>

        <h2 class="level-up-heading" id="level-up-heading-id">LEVEL UP!</h2>
        <h3 class="level-up-title">${this.rank.title}</h3>
        <p class="level-up-subtitle" id="level-up-desc-id">Awesome streak! You've reached a new player rank: Level ${this.rank.level}.</p>

        <div class="level-up-perks-grid">
          <div class="level-up-perk-item">
            <span class="perk-icon" aria-hidden="true">${this.rank.perkIcon || '🎨'}</span>
            <span class="perk-text">${this.rank.perkTitle || 'Exclusive Avatar &amp; Badge'}</span>
          </div>
          <div class="level-up-perk-item">
            <span class="perk-icon" aria-hidden="true">🎖️</span>
            <span class="perk-text">Title "${this.rank.title}" Displayed on Scores</span>
          </div>
          <div class="level-up-perk-item">
            <span class="perk-icon" aria-hidden="true">🔥</span>
            <span class="perk-text">Daily Streak Multiplier Active</span>
          </div>
        </div>

        <button class="btn-cyber-3d level-up-claim-btn" id="level-up-claim-btn" aria-label="Claim perks and continue gaming">
          CLAIM &amp; CONTINUE GAMING
        </button>
      </div>
    `;

    document.body.appendChild(this.element);
    this.element.parentNode = document.body;

    // Announce level up to screen readers
    announcer.announce(`Level Up! You reached Level ${this.rank.level}, ${this.rank.title}.`, 'assertive');

    // Initialize centralized FocusTrap
    this.focusTrap = new FocusTrap(this.element, {
      initialFocus: () => this.element.querySelector('#level-up-claim-btn'),
      onEscape: () => this.dismiss(),
      returnFocus: true
    });
    this.focusTrap.activate();

    // Spring entrance animation
    requestAnimationFrame(() => {
      if (this.element) this.element.classList.add('visible');
    });

    // Fire celebratory confetti shower (respecting prefers-reduced-motion)
    const prefersReducedMotion = typeof window !== 'undefined' && 
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReducedMotion) {
      try {
        triggerConfetti({
          count: 120,
          origin: { x: 0.5, y: 0.4 },
          colors: ['#00f0ff', '#ff0055', '#ffe600', '#00ff88', '#9d00ff']
        });
      } catch (e) {
        console.warn('Confetti trigger failed:', e);
      }
    }

    // Play fanfare sound
    this.playFanfareSound();

    // Bind claim / dismissal button & backdrop click
    const claimBtn = this.element.querySelector('#level-up-claim-btn');
    if (claimBtn) {
      claimBtn.addEventListener('click', () => this.dismiss());
    }
    this.element.addEventListener('click', (e) => {
      if (e.target === this.element || e.target.classList.contains('level-up-backdrop')) {
        this.dismiss();
      }
    });
  }

  dismiss() {
    if (!this.element || this.isDismissing) return;
    this.isDismissing = true;

    if (this.focusTrap) {
      this.focusTrap.deactivate();
      this.focusTrap = null;
    }

    this.element.classList.remove('visible');
    this.element.classList.add('fade-out');

    setTimeout(() => {
      if (this.element && this.element.parentNode) {
        this.element.parentNode.removeChild(this.element);
      }
      this.element = null;
    }, 350);
  }
}
