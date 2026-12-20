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
import { getPortalHostAudioContext, isUiSoundActive } from '../utils/audioSynth.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { rankLabel } from '../utils/rankLabel.js';
import { SHARE_CARD_THEMES } from '../utils/xpRules.js';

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
      if (!isUiSoundActive()) return;

      if (typeof window.playConsoleBeep === 'function') {
        window.playConsoleBeep('level-up');
        return;
      }

      // Procedural Web Audio fanfare chime multiplexed via shared host singleton (DEF-20-03, DEF-04-03)
      const ctx = getPortalHostAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const notes = [440, 554.37, 659.25, 880]; // A major cyber chime: A4, C#5, E5, A5
      const now = ctx.currentTime;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.5);
        gain.gain.linearRampToValueAtTime(0, now + idx * 0.08 + 0.55);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch (_) {}
        };

        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.55);
      });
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

    const matchedTheme = SHARE_CARD_THEMES.find(t => t.id === this.rank.shareThemeId);
    const rankName = rankLabel(this.rank.title || 'Grid Runner');
    const rankTitleSafe = escapeHtml(rankName);
    const perkTitleSafe = escapeHtml(this.rank.perkTitle || (matchedTheme ? matchedTheme.name : 'Cobalt Studio Share Frame'));
    const perkIconSafe = escapeHtml(this.rank.perkIcon || '🎨');
    const safeLevel = Math.max(1, Math.floor(Number(this.rank.level) || 1));

    this.element.innerHTML = `
      <div class="level-up-backdrop" aria-hidden="true"></div>
      <div class="level-up-card" role="document">
        <div class="level-up-glow-ring" aria-hidden="true"></div>
        <div class="level-up-header-tag" aria-hidden="true">${escapeHtml(i18n.t('levelup.tag'))}</div>
        
        <div class="level-up-badge-container" aria-hidden="true">
          <div class="level-up-badge-glow"></div>
          <div class="level-up-badge-hex">
            <span class="level-up-level-num">${safeLevel}</span>
          </div>
        </div>

        <h2 class="level-up-heading" id="level-up-heading-id">${escapeHtml(i18n.t('levelup.heading', { level: safeLevel }))}</h2>
        <h3 class="level-up-title">${rankTitleSafe}</h3>
        <p class="level-up-subtitle" id="level-up-desc-id">${escapeHtml(i18n.t('levelup.desc', { level: safeLevel }))}</p>

        <div class="level-up-perks-grid">
          <div class="level-up-perk-item">
            <span class="perk-icon" aria-hidden="true">${perkIconSafe}</span>
            <span class="perk-text">${perkTitleSafe}</span>
          </div>
          <div class="level-up-perk-item">
            <span class="perk-icon" aria-hidden="true">🎖️</span>
            <span class="perk-text">${escapeHtml(i18n.t('levelup.perk_title', { rank: rankName }))}</span>
          </div>
          <div class="level-up-perk-item">
            <span class="perk-icon" aria-hidden="true">🔥</span>
            <span class="perk-text">${escapeHtml(i18n.t('levelup.perk_streak'))}</span>
          </div>
        </div>

        <button type="button" class="btn-cyber-3d level-up-claim-btn" id="level-up-claim-btn">${escapeHtml(i18n.t('levelup.continue'))}</button>
      </div>
    `;

    document.body.appendChild(this.element);

    // Announce level up to screen readers
    announcer.announce(i18n.t('levelup.announce', { level: this.rank.level, rank: rankLabel(this.rank.title) }), 'assertive');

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
          colors: ['#2563eb', '#f43f5e', '#f59e0b', '#10b981', '#8b5cf6']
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
