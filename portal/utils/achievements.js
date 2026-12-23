/**
 * Nexora Unified Achievements & Badge Registry
 * Consolidates all achievements, rank unlocks, streaks, and game milestones
 * into a single source of truth persisted in localStorage['nexora_badges'].
 */

import { XPManager } from './xpManager.js';
import { getRankForLevel, RANK_TIERS } from './xpRules.js';
import { badgeText } from './badgeText.js';
import { showToast } from '../components/Toast.js';
import { i18n } from './i18n.js';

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
    id: 'RANK_10',
    title: 'Arcade Knight',
    desc: 'Reach Player Level 10 across any arcade titles',
    icon: 'M12 2L1 21h22L12 2zm0 3.5l7.5 13.5H4.5L12 5.5z'
  },
  {
    id: 'RANK_20',
    title: 'Score Master',
    desc: 'Reach Player Level 20 across any arcade titles',
    icon: 'M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .55-.45 1-1 1H6c-.55 0-1-.45-1-1v-1h14v1z'
  },
  {
    id: 'RANK_50',
    title: 'Nexus Grandmaster',
    desc: 'Attain Legendary Player Rank Level 50',
    icon: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'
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
    id: 'STREAK_14',
    title: '14-Day Arcade Legend',
    desc: 'Sustain an incredible 14-day consecutive login streak',
    icon: 'M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z'
  },
  {
    id: 'STREAK_30',
    title: '30-Day Grandmaster Streak',
    desc: 'Reach legendary 30-day unbroken daily gameplay commitment',
    icon: 'M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6.4-4.8-6.4 4.8 2.4-7.2-6-4.8h7.6z'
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
      try {
        localStorage.setItem('nexora_badges', JSON.stringify(unlocked));
        // Immediately sync with XPManager to re-sign progression ledger (DEF-SEC-04 / DEF-10-02)
        if (typeof XPManager !== 'undefined' && typeof XPManager.getLedger === 'function') {
          const ledger = XPManager.getLedger();
          XPManager.saveLedger(ledger);
        }
      } catch (e) {}

      const badgeDef = ACHIEVEMENTS_REGISTRY.find(b => b.id === badgeId);
      const title = badgeName || (badgeDef ? badgeDef.title : badgeId);
      showToast(i18n.t('notices.badge', { name: badgeText(badgeId, title).title }), { icon: 'medal' });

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
    if (currentRank) {
      if (currentRank.level >= 3) {
        this.unlock('LEVEL_OVERLORD', 'Level Overlord');
      }
      if (currentRank.level >= 5) {
        this.unlock('ARCADE_LEGEND', 'Arcade Legend');
      }
      if (currentRank.level >= 10) {
        this.unlock('RANK_10', 'Arcade Knight (Level 10)');
      }
      if (currentRank.level >= 20) {
        this.unlock('RANK_20', 'Score Master (Level 20)');
      }
      if (currentRank.level >= 50) {
        this.unlock('RANK_50', 'Nexus Grandmaster (Level 50)');
      }
    }

    // Check streak milestones
    const streak = XPManager.getStreak();
    if (streak >= 3) this.unlock('STREAK_3', '3-Day Fire Streak');
    if (streak >= 7) this.unlock('STREAK_7', '7-Day Arcade Champion');
    if (streak >= 14) this.unlock('STREAK_14', '14-Day Arcade Legend');
    if (streak >= 30) this.unlock('STREAK_30', '30-Day Grandmaster Streak');

    // Check if player has high scores (resilient check against first-time profile race condition)
    try {
      const profile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
      let hasScores = profile.highScores && Object.keys(profile.highScores).length > 0;
      if (!hasScores) {
        // Fallback: search localStorage for any nexora_highscore_* entries
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('nexora_highscore_')) {
            const scoreVal = parseInt(localStorage.getItem(key) || '0', 10);
            if (scoreVal > 0) {
              hasScores = true;
              break;
            }
          }
        }
      }
      if (hasScores) {
        this.unlock('HIGH_SCORER', 'High Scorer');
      }
    } catch {}
  }

  /**
   * Returns full achievements catalog merged with player unlock status,
   * dynamically mapping any rank unlocks to prevent ghost badges.
   * @returns {Array<{id: string, title: string, desc: string, icon: string, unlocked: boolean}>}
   */
  static getAchievementsList() {
    this.syncAutomaticAchievements();
    const unlocked = new Set(this.getUnlockedBadges());
    const registryMap = new Map();

    ACHIEVEMENTS_REGISTRY.forEach(badge => {
      registryMap.set(badge.id, {
        ...badge,
        ...badgeText(badge.id, badge.title),
        unlocked: unlocked.has(badge.id)
      });
    });

    // Dynamically include any unlocked RANK_* badge not in the static registry
    unlocked.forEach(id => {
      if (!registryMap.has(id)) {
        if (id.startsWith('RANK_')) {
          const lvl = parseInt(id.replace('RANK_', ''), 10) || 1;
          const rankInfo = getRankForLevel(lvl);
          // Older saves hold one badge per level; only the level a rank starts at counts.
          if (!RANK_TIERS.some(t => t.minLevel === lvl)) return;
          registryMap.set(id, {
            id,
            ...badgeText(id, rankInfo.title),
            icon: 'M12 2L2 22h20L12 2zm0 3.99L19.53 19H4.47L12 5.99z',
            unlocked: true
          });
        }
      }
    });

    return Array.from(registryMap.values());
  }
}
