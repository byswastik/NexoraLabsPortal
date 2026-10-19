/**
 * Nexora XP and Leveling System
 * Manages player experience points, ranks, daily login streak multipliers,
 * celebratory level-up modals, and persistent achievement badges.
 */

import { showToast } from '../components/Toast.js';
import { LevelUpModal } from '../components/LevelUpModal.js';

export const XP_RANKS = [
  { level: 1,  xpNeeded: 0,     title: 'Neon Novice' },
  { level: 2,  xpNeeded: 500,   title: 'Grid Runner' },
  { level: 3,  xpNeeded: 1200,  title: 'Arcade Adept' },
  { level: 4,  xpNeeded: 2500,  title: 'Synth Walker' },
  { level: 5,  xpNeeded: 5000,  title: 'Arcade Knight' },
  { level: 6,  xpNeeded: 8000,  title: 'Data Phantom' },
  { level: 7,  xpNeeded: 12000, title: 'Arcade Grandmaster' },
  { level: 8,  xpNeeded: 18000, title: 'Nexus Prime' },
  { level: 9,  xpNeeded: 25000, title: 'Digital Deity' },
  { level: 10, xpNeeded: 50000, title: 'Nexora Core Legend' }
];

export class XPManager {
  static getXP() {
    const raw = localStorage.getItem('nexora_player_xp');
    const val = parseInt(raw || '0', 10);
    return Number.isFinite(val) ? val : 0;
  }

  static setXP(xp) {
    localStorage.setItem('nexora_player_xp', xp.toString());
    // Dispatch event to update UI across active components
    window.dispatchEvent(new CustomEvent('nexora_xp_updated', { detail: xp }));
  }

  /**
   * Retrieves current login streak count.
   * @returns {number}
   */
  static getStreak() {
    const raw = localStorage.getItem('nexora_login_streak');
    const val = parseInt(raw || '1', 10);
    return Number.isFinite(val) && val > 0 ? val : 1;
  }

  /**
   * Daily streak multiplier formula (P1-24):
   * 1.0x at Day 1, gently scaling up to 1.5x at Day 6+ (+0.10x per consecutive day)
   * @returns {number} Float multiplier between 1.0 and 1.5
   */
  static getStreakMultiplier() {
    const streak = this.getStreak();
    return +(1.0 + Math.min(Math.max(0, streak - 1), 5) * 0.1).toFixed(2);
  }

  /**
   * Awards experience points to the player.
   * Multiplied by the active daily streak multiplier.
   * On rank level-up, triggers the full-screen celebratory modal and badge unlocks.
   * @param {number} amount - Base XP to add
   */
  static addXP(amount) {
    if (!amount || isNaN(amount) || amount <= 0) return;

    const multiplier = this.getStreakMultiplier();
    const effectiveXP = Math.round(amount * multiplier);
    const currentXP = this.getXP();
    const currentRank = this.getCurrentRank();
    
    const newXP = currentXP + effectiveXP;
    this.setXP(newXP);
    
    const newRank = this.getCurrentRank();
    if (newRank.level > currentRank.level) {
      // Level Up celebration
      this.triggerLevelUpCelebration(newRank);
    }
  }

  /**
   * Evaluates and updates daily consecutive login streak (P1-24, P1-25).
   * Includes streak freeze protection to prevent punishing missed days.
   * @returns {number} Current consecutive streak count
   */
  static checkStreak() {
    const today = new Date().toDateString();
    let lastLogin = localStorage.getItem('nexora_last_login');
    let streak = parseInt(localStorage.getItem('nexora_login_streak') || '0', 10);
    if (!Number.isFinite(streak)) streak = 0;
    
    if (lastLogin !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
      
      let protectedByFreeze = false;
      if (lastLogin === yesterday.toDateString()) {
        streak += 1;
      } else if (lastLogin === twoDaysAgo.toDateString() && streak > 1) {
        // Streak freeze protection (P1-25)
        const freezes = parseInt(localStorage.getItem('nexora_streak_freezes') ?? '1', 10);
        if (freezes > 0) {
          localStorage.setItem('nexora_streak_freezes', (freezes - 1).toString());
          protectedByFreeze = true;
        } else {
          streak = 1;
        }
      } else {
        streak = 1;
      }
      
      localStorage.setItem('nexora_login_streak', streak.toString());
      localStorage.setItem('nexora_last_login', today);
      
      // Daily login bonus: 25 * min(streak, 7) without compounding double multipliers (P1-24)
      const bonusXP = 25 * Math.min(streak, 7);
      
      // Update streak milestone badges
      this.checkStreakBadges(streak);
      
      const currentXP = this.getXP();
      const currentRank = this.getCurrentRank();
      this.setXP(currentXP + bonusXP);
      
      const newRank = this.getCurrentRank();
      if (newRank.level > currentRank.level) {
        this.triggerLevelUpCelebration(newRank);
      }

      if (protectedByFreeze) {
        showToast(`❄️ STREAK FREEZE ACTIVATED! Your ${streak}-day login streak was protected.`);
      } else {
        showToast(`🔥 DAY ${streak} LOGIN STREAK! (+${bonusXP} XP)`);
      }
    }
    return streak;
  }

  /**
   * Retrieves player unlocked badges from localStorage['nexora_badges']
   * @returns {string[]} Array of unlocked badge IDs
   */
  static getBadges() {
    try {
      return JSON.parse(localStorage.getItem('nexora_badges') || '[]');
    } catch {
      return [];
    }
  }

  /**
   * Unlocks a badge in persistent storage and notifies the user
   * @param {string} badgeId
   * @param {string} [badgeName]
   * @returns {boolean} Whether the badge was newly unlocked
   */
  static unlockBadge(badgeId, badgeName) {
    const badges = this.getBadges();
    if (!badges.includes(badgeId)) {
      badges.push(badgeId);
      localStorage.setItem('nexora_badges', JSON.stringify(badges));
      showToast(`🏆 BADGE UNLOCKED: ${badgeName || badgeId}!`);
      window.dispatchEvent(new CustomEvent('nexora_badge_unlocked', { detail: { badgeId, badgeName } }));
      return true;
    }
    return false;
  }

  /**
   * Evaluates streak milestone achievements
   * @param {number} streak
   */
  static checkStreakBadges(streak) {
    if (streak >= 3) this.unlockBadge('STREAK_3', '3-Day Fire Streak');
    if (streak >= 7) this.unlockBadge('STREAK_7', '7-Day Arcade Champion Streak');
    if (streak >= 14) this.unlockBadge('STREAK_14', '14-Day Arcade Legend');
  }

  /**
   * Triggers level-up celebration toast and modal (polite, non-intrusive) (P2-19)
   * @param {Object} newRank
   */
  static triggerLevelUpCelebration(newRank) {
    this.unlockBadge(`RANK_${newRank.level}`, `${newRank.title} (Level ${newRank.level})`);
    showToast(`✨ LEVEL UP! You are now a Level ${newRank.level} ${newRank.title}! ✨`);

    // Never disrupt an active in-game session with an unexpected full-screen takeover modal (P2-19)
    const activeGameFrame = document.getElementById('nexora-game-frame');
    if (!activeGameFrame) {
      LevelUpModal.show(newRank);
    }
  }

  static getCurrentRank() {
    const xp = this.getXP();
    let rank = XP_RANKS[0];
    for (let i = 0; i < XP_RANKS.length; i++) {
      if (xp >= XP_RANKS[i].xpNeeded) {
        rank = XP_RANKS[i];
      } else {
        break;
      }
    }
    return rank;
  }

  static getNextRank() {
    const current = this.getCurrentRank();
    const nextRank = XP_RANKS.find(r => r.level === current.level + 1);
    return nextRank || current; // If max level, return current
  }

  static getProgressToNextLevel() {
    const current = this.getCurrentRank();
    const next = this.getNextRank();
    if (current.level === next.level) return 100; // Max level
    
    const xp = this.getXP();
    const xpIntoLevel = xp - current.xpNeeded;
    const xpRequiredForNext = next.xpNeeded - current.xpNeeded;
    
    return Math.min(100, Math.max(0, (xpIntoLevel / xpRequiredForNext) * 100));
  }
}

// Attach to window globally for iframe postMessage access from GamePlayer
window.addPlayerXp = function(amount) {
  XPManager.addXP(amount);
};

export const addXP = (amount) => XPManager.addXP(amount);
