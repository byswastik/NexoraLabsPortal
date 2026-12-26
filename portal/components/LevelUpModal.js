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
import { icon } from '../utils/icons.js';
import { rankLabel } from '../utils/rankLabel.js';
import { SHARE_CARD_THEMES, RANK_TIERS } from '../utils/xpRules.js';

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
      if (/^(?:suspended|interrupted)$/.test(ctx.state)) {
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

    const rankName = rankLabel(this.rank.title || 'Grid Runner');
    const rankTitleSafe = escapeHtml(rankName);
    const safeLevel = Math.max(1, Math.floor(Number(this.rank.level) || 1));

    // Only what this level really brings: the new card or badge comes with a new rank, not every level.
    // A big win can jump over a rank's first level, so the caller says when the rank is new.
    const tier = RANK_TIERS.find(t => safeLevel >= t.minLevel && safeLevel <= t.maxLevel);
    const isNewRank = this.rank.newRank === true || tier?.minLevel === safeLevel;
    const nextTier = RANK_TIERS.find(t => t.minLevel > safeLevel);
    const newCard = tier && SHARE_CARD_THEMES.find(t => t.minLevel === tier.minLevel);
    const rows = [];
    if (isNewRank && newCard) rows.push(['frame', i18n.t('levelup.perk_unlock', { name: newCard.name })]);
    if (isNewRank) rows.push(['crest', i18n.t('levelup.perk_badge', { name: rankName })]);
    if (isNewRank) rows.push(['medal', i18n.t('levelup.perk_title', { rank: rankName })]);
    if (nextTier) rows.push(['target', i18n.t('levelup.next_rank', { rank: rankLabel(nextTier.title), level: nextTier.minLevel })]);

    this.element.innerHTML = `
      <div class="level-up-card" role="document">
        <div class="level-up-tag" id="level-up-heading-id" role="heading" aria-level="2">${escapeHtml(i18n.t('levelup.tag'))}</div>
        <div class="level-up-badge" aria-hidden="true"><span class="level-up-level-num">${safeLevel}</span></div>
        <h3 class="level-up-title">${rankTitleSafe}</h3>
        <p class="level-up-subtitle" id="level-up-desc-id">${escapeHtml(i18n.t('levelup.desc', { level: safeLevel }))}</p>

        <ul class="level-up-perks">
          ${rows.map(([ic, text]) => `<li class="level-up-perk">${icon(ic, 20)}<span>${escapeHtml(text)}</span></li>`).join('')}
        </ul>

        <button type="button" class="btn-cyber level-up-claim-btn" id="level-up-claim-btn">${escapeHtml(i18n.t('levelup.continue'))}</button>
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
          colors: ['#8b7bff', '#ffc53d', '#ff6b5e', '#34cfa3', '#f7f5ff']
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
      if (e.target === this.element) {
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
