/**
 * Nexora Unified Achievements & Badge Registry (P1-05)
 * Consolidates all achievements, rank unlocks, streaks, and game milestones
 * into a single source of truth persisted in localStorage['nexora_badges'].
 */

import { XPManager } from './xpManager.js';
import { showToast } from '../components/Toast.js';

export const ACHIEVEMENTS_REGISTRY = [
  {
    id: 'FIRST_CONTACT',
    title: 'First Contact',
    desc: 'Launch your first game in the Nexora catalog',
    icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z'
  },
  {
    id: 'LEVEL_OVERLORD',
    title: 'Level Overlord',
    desc: 'Reach Player Rank Level 3 or higher',
    icon: 'M12 2L2 22h20L12 2zm0 3.99L19.53 19H4.47L12 5.99z'
  },
  {
    id: 'ARCADE_LEGEND',
    title: 'Arcade Legend',
    desc: 'Advance to elite Player Rank Level 5',
    icon: 'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z'
  },
  {
    id: 'STREAK_3',
    title: '3-Day Fire Streak',
    desc: 'Play games for 3 consecutive days',
    icon: 'M19.48 12.35c-1.57-4.08-7.16-4.3-5.81-10.23-.1.04-.21.09-.31.15-4.14 2.45-6.23 7.82-3.8 12.36 1.83 3.42 5.53 5.37 9.38 4.77 3.85-.6 6.84-3.59 7.44-7.44.13-.85-.05-1.72-.51-2.45-.61.9-1.46 1.63-2.39 2.84z'
  },
  {
    id: 'STREAK_7',
    title: '7-Day Arcade Champion',
    desc: 'Maintain a 7-day daily gameplay streak',
    icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm0-4h-2V7h2v8z'
  },
  {
    id: 'MYSTERY_GAMBLER',
    title: 'Mystery Gambler',
    desc: 'Spin the Mystery Shuffle roulette to launch a game',
    icon: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM7.5 18c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm0-9C6.67 9 6 8.33 6 7.5S6.67 6 7.5 6 9 6.67 9 7.5 8.33 9 7.5 9zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm0-9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z'
  },
  {
    id: 'HIGH_SCORER',
    title: 'High Scorer',
    desc: 'Log an authentic high score in any catalog game',
    icon: 'M12 2l3.09 6.3 6.91 1-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.17 2 9.3l6.91-1L12 2z'
  },
  {
    id: 'THEATER_CRITIC',
    title: 'Cinematic Player',
    desc: 'Engage Theater Mode or Cinema Lights-Out',
    icon: 'M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14z'
  }
];

export class AchievementsManager {
  /**
   * Retrieves unlocked badge IDs from localStorage['nexora_badges']
   * @returns {string[]}
   */
  static getUnlockedBadges() {
    try {
      return JSON.parse(localStorage.getItem('nexora_badges') || '[]');
    } catch {
      return [];
    }
  }

  /**
   * Unlocks a badge if not already achieved, persists to storage, and notifies user
   * @param {string} badgeId
   * @param {string} [badgeName]
   * @returns {boolean}
   */
  static unlock(badgeId, badgeName) {
    const unlocked = this.getUnlockedBadges();
    if (!unlocked.includes(badgeId)) {
      unlocked.push(badgeId);
      localStorage.setItem('nexora_badges', JSON.stringify(unlocked));
      
      const badgeDef = ACHIEVEMENTS_REGISTRY.find(b => b.id === badgeId);
      const title = badgeName || (badgeDef ? badgeDef.title : badgeId);
      showToast(`🏆 BADGE UNLOCKED: ${title}!`);
      
      window.dispatchEvent(new CustomEvent('nexora_badge_unlocked', {
        detail: { badgeId, badgeName: title }
      }));
      return true;
    }
    return false;
  }

  /**
   * Checks player stats and unlocks corresponding badges automatically
   */
  static syncAutomaticAchievements() {
    const currentRank = XPManager.getCurrentRank();
    if (currentRank && currentRank.level >= 3) {
      this.unlock('LEVEL_OVERLORD', 'Level Overlord');
    }
    if (currentRank && currentRank.level >= 5) {
      this.unlock('ARCADE_LEGEND', 'Arcade Legend');
    }

    // Check streak badges
    const streak = XPManager.getStreak();
    if (streak >= 3) this.unlock('STREAK_3', '3-Day Fire Streak');
    if (streak >= 7) this.unlock('STREAK_7', '7-Day Arcade Champion');

    // Check if player has high scores
    try {
      const profile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
      const hasScores = profile.highScores && Object.keys(profile.highScores).length > 0;
      if (hasScores) {
        this.unlock('HIGH_SCORER', 'High Scorer');
      }
    } catch {}
  }

  /**
   * Returns full achievements catalog merged with player unlock status
   * @returns {Array<{id: string, title: string, desc: string, icon: string, unlocked: boolean}>}
   */
  static getAchievementsList() {
    this.syncAutomaticAchievements();
    const unlocked = new Set(this.getUnlockedBadges());
    return ACHIEVEMENTS_REGISTRY.map(badge => ({
      ...badge,
      unlocked: unlocked.has(badge.id)
    }));
  }
}
