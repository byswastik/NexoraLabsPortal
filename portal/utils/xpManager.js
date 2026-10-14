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
  { level: 5,  xpNeeded: 5000,  title: 'Cyber Knight' },
  { level: 6,  xpNeeded: 8000,  title: 'Data Phantom' },
  { level: 7,  xpNeeded: 12000, title: 'Matrix Overlord' },
  { level: 8,  xpNeeded: 18000, title: 'Nexus Prime' },
  { level: 9,  xpNeeded: 25000, title: 'Digital Deity' },
  { level: 10, xpNeeded: 50000, title: 'Nexora Core Legend' }
];

export class XPManager {
  static getXP() {
    return parseInt(localStorage.getItem('nexora_player_xp') || '0', 10);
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
    return parseInt(localStorage.getItem('nexora_login_streak') || '1', 10);
  }

  /**
   * Daily streak multiplier formula:
   * 1.0x at Day 1, scaling up to 2.5x at Day 7+ (+0.25x per consecutive day)
   * @returns {number} Float multiplier between 1.0 and 2.5
   */
  static getStreakMultiplier() {
    const streak = this.getStreak();
    return +(1.0 + Math.min(Math.max(0, streak - 1), 6) * 0.25).toFixed(2);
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
   * Evaluates and updates daily consecutive login streak.
   * Awards scaled daily streak bonus with streak multiplier and celebratory toasts.
   * @returns {number} Current consecutive streak count
   */
  static checkStreak() {
    const today = new Date().toDateString();
    let lastLogin = localStorage.getItem('nexora_last_login');
    let streak = parseInt(localStorage.getItem('nexora_login_streak') || '0', 10);
    
    if (lastLogin !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (lastLogin === yesterday.toDateString()) {
        streak += 1;
      } else {
        streak = 1;
      }
      
      localStorage.setItem('nexora_login_streak', streak.toString());
      localStorage.setItem('nexora_last_login', today);
      
      const multiplier = this.getStreakMultiplier();
      const baseBonus = 50 * Math.min(streak, 7);
      const bonusXP = Math.round(baseBonus * multiplier);
      
      // Update streak milestone badges
      this.checkStreakBadges(streak);
      
      const currentXP = this.getXP();
      const currentRank = this.getCurrentRank();
      this.setXP(currentXP + bonusXP);
      
      const newRank = this.getCurrentRank();
      if (newRank.level > currentRank.level) {
        this.triggerLevelUpCelebration(newRank);
      }

      showToast(`🔥 DAY ${streak} LOGIN STREAK! ${multiplier}x XP MULTIPLIER ACTIVATED (+${bonusXP} XP) 🔥`);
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
    if (streak >= 7) this.unlockBadge('STREAK_7', '7-Day Cyber Master Streak');
    if (streak >= 14) this.unlockBadge('STREAK_14', '14-Day Matrix Legend');
  }

  /**
   * Triggers the full-screen level-up celebration modal, sound feedback,
   * rank badge unlock, and celebration toast.
   * @param {Object} newRank
   */
  static triggerLevelUpCelebration(newRank) {
    this.unlockBadge(`RANK_${newRank.level}`, `${newRank.title} (Level ${newRank.level})`);
    showToast(`✨ LEVEL UP! You are now a Level ${newRank.level} ${newRank.title}! ✨`);
    LevelUpModal.show(newRank);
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
