/**
 * Nexora Level Up Celebration Modal Component
 * Full-screen celebration overlay triggered on rank advancement.
 * Features:
 * - Ambient backdrop with cyber glow
 * - HTML5 Canvas confetti shower via triggerConfetti()
 * - Pulsing rank badge icon with level number and title
 * - Procedural Web Audio harmonic fanfare chime
 * - Badge unlock synchronization
 * - [CLAIM & CONTINUE GAMING] spring dismissal
 */

import { triggerConfetti } from '../utils/confetti.js';

export class LevelUpModal {
  /**
   * Static convenience method to display the level-up celebration
   * @param {Object} rank - { level, title, xpNeeded }
   */
  static show(rank) {
    const existing = document.getElementById('nexora-level-up-overlay');
    if (existing) {
      if (existing.parentNode) existing.parentNode.removeChild(existing);
    }

    const modal = new LevelUpModal(rank);
    modal.render();
    return modal;
  }

  constructor(rank) {
    this.rank = rank || { level: 2, title: 'Grid Runner' };
    this.element = null;
  }

  playFanfareSound() {
    try {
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
    this.element.setAttribute('aria-label', `Level Up: Level ${this.rank.level} ${this.rank.title}`);

    this.element.innerHTML = `
      <div class="level-up-backdrop"></div>
      <div class="level-up-card">
        <div class="level-up-glow-ring"></div>
        <div class="level-up-header-tag">SYSTEM PROMOTION DETECTED</div>
        
        <div class="level-up-badge-container">
          <div class="level-up-badge-glow"></div>
          <div class="level-up-badge-hex">
            <span class="level-up-level-num">${this.rank.level}</span>
          </div>
        </div>

        <h2 class="level-up-heading">LEVEL UP!</h2>
        <h3 class="level-up-title">${this.rank.title}</h3>
        <p class="level-up-subtitle">Your neural matrix connection has advanced to Level ${this.rank.level}.</p>

        <div class="level-up-perks-grid">
          <div class="level-up-perk-item">
            <span class="perk-icon">🎨</span>
            <span class="perk-text">Profile Frame &amp; Theme Perks</span>
          </div>
          <div class="level-up-perk-item">
            <span class="perk-icon">🔥</span>
            <span class="perk-text">Daily Streak Multiplier Active</span>
          </div>
          <div class="level-up-perk-item">
            <span class="perk-icon">🛡️</span>
            <span class="perk-text">Elite Cyber Badge Unlocked</span>
          </div>
        </div>

        <button class="btn-cyber-3d level-up-claim-btn" id="level-up-claim-btn">
          CLAIM &amp; CONTINUE GAMING
        </button>
      </div>
    `;

    document.body.appendChild(this.element);

    // Spring entrance animation
    requestAnimationFrame(() => {
      this.element.classList.add('visible');
    });

    // Fire celebratory confetti shower
    try {
      triggerConfetti({
        count: 120,
        origin: { x: 0.5, y: 0.4 },
        colors: ['#00f0ff', '#ff0055', '#ffe600', '#00ff88', '#9d00ff']
      });
    } catch (e) {
      console.warn('Confetti trigger failed:', e);
    }

    // Play fanfare sound
    this.playFanfareSound();

    // Bind claim / dismissal button
    const claimBtn = this.element.querySelector('#level-up-claim-btn');
    this.previousActiveElement = document.activeElement;
    if (claimBtn) {
      claimBtn.addEventListener('click', () => this.dismiss());
      claimBtn.focus();
    }

    // Dismiss on escape key
    this.keyHandler = (e) => {
      if (e.key === 'Escape') this.dismiss();
    };
    window.addEventListener('keydown', this.keyHandler);
  }

  dismiss() {
    if (!this.element) return;
    if (this.keyHandler) {
      window.removeEventListener('keydown', this.keyHandler);
    }

    this.element.classList.remove('visible');
    this.element.classList.add('fade-out');

    if (this.previousActiveElement && typeof this.previousActiveElement.focus === 'function') {
      try { this.previousActiveElement.focus(); } catch (_) {}
      this.previousActiveElement = null;
    }

    setTimeout(() => {
      if (this.element && this.element.parentNode) {
        this.element.parentNode.removeChild(this.element);
      }
      this.element = null;
    }, 350);
  }
}
