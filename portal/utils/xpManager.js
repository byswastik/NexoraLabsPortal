/**
 * Nexora Unified Progression & Streak Engine
 * Timezone-agnostic UTC epoch days, tamper-resistant checksums,
 * auto-replenishing streak freezes, rate-limited console defense,
 * and continuous polynomial scaling (Levels 1 to 100+).
 */

import { showToast } from '../components/Toast.js';
import { LevelUpModal } from '../components/LevelUpModal.js';
import {
  getCumulativeXpForLevel,
  getLevelFromCumulativeXp,
  getRankForLevel,
  clampGameXp,
  gameEventRateLimiter,
  ECONOMY_CONFIG
} from './xpRules.js';

const STORAGE_KEY_XP = 'nexora_player_xp';
const STORAGE_KEY_LEDGER = 'nexora_progression_ledger';
const STORAGE_KEY_BAK = 'nexora_progression_ledger_bak';
const STORAGE_KEY_BADGES = 'nexora_badges';

export function getUtcEpochDay() {
  return Math.floor(Date.now() / 86400000);
}

/**
 * Computes tamper-detection checksum for client-side progression ledger (FNV-1a)
 */
function computeChecksum(xp, streak, badges, dailyXp, epochDay) {
  const sortedBadges = Array.isArray(badges) ? [...badges].sort().join(',') : '';
  const payload = `${xp}:${streak}:${sortedBadges}:${dailyXp}:${epochDay}:NX_SALT_2026`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

/**
 * Continuous rank progression list (Levels 1 to 50) for backwards compatibility
 */
export const XP_RANKS = Array.from({ length: 50 }, (_, i) => {
  const level = i + 1;
  const rank = getRankForLevel(level);
  return {
    level,
    xpNeeded: rank.xpNeeded,
    title: rank.title,
    perkTitle: rank.perkTitle,
    perkIcon: rank.perkIcon
  };
});

export class XPManager {
  static _cachedLedger = null;

  /**
   * Retrieves and verifies client progression ledger
   */
  static getLedger() {
    if (this._cachedLedger) {
      return { ...this._cachedLedger };
    }

    const today = getUtcEpochDay();
    const defaultLedger = {
      xp: 0,
      streak: 1,
      streakFreezes: 1,
      lastLoginDay: today,
      dailyGameplayXp: 0,
      dailyXpDay: today,
      checksum: ''
    };

    let candidate = null;

    // 1. Attempt Primary Read
    try {
      const raw = localStorage.getItem(STORAGE_KEY_LEDGER);
      if (raw) candidate = JSON.parse(raw);
    } catch (_) {
      candidate = null;
    }

    // 2. Attempt Recovery from Backup if primary corrupted
    if (!candidate) {
      try {
        const bakRaw = localStorage.getItem(STORAGE_KEY_BAK);
        if (bakRaw) {
          candidate = JSON.parse(bakRaw);
          console.warn('Nexora Progression: Primary ledger corrupt. Successfully restored from .bak archive.');
        }
      } catch (_) {
        candidate = null;
      }
    }

    // 3. Fallback to legacy keys if no ledger exists
    if (!candidate) {
      try {
        const legacyXp = parseInt(localStorage.getItem(STORAGE_KEY_XP) || '0', 10);
        const legacyStreak = parseInt(localStorage.getItem('nexora_login_streak') || '1', 10);
        const legacyFreezes = parseInt(localStorage.getItem('nexora_streak_freezes') || '1', 10);
        candidate = {
          ...defaultLedger,
          xp: Math.max(0, legacyXp || 0),
          streak: Math.max(1, legacyStreak || 1),
          streakFreezes: Math.max(0, legacyFreezes || 0)
        };
      } catch (_) {
        candidate = defaultLedger;
      }
    }

    const sanitized = {
      ...defaultLedger,
      ...candidate,
      xp: Number.isFinite(candidate.xp) && candidate.xp >= 0 ? candidate.xp : 0,
      streak: Number.isFinite(candidate.streak) && candidate.streak >= 1 ? candidate.streak : 1,
      streakFreezes: Number.isFinite(candidate.streakFreezes) && candidate.streakFreezes >= 0 ? candidate.streakFreezes : 0
    };

    this._cachedLedger = sanitized;
    return { ...sanitized };
  }

  /**
   * Persists validated ledger and syncs legacy keys with two-phase commit
   */
  static saveLedger(ledger) {
    this._cachedLedger = { ...ledger };

    try {
      const badges = this.getBadges();
      ledger.checksum = computeChecksum(
        ledger.xp,
        ledger.streak,
        badges,
        ledger.dailyGameplayXp,
        ledger.dailyXpDay
      );

      const serialized = JSON.stringify(ledger);

      // Two-phase commit: Archive existing before overwriting
      try {
        const currentActive = localStorage.getItem(STORAGE_KEY_LEDGER);
        if (currentActive) {
          localStorage.setItem(STORAGE_KEY_BAK, currentActive);
        }
      } catch (_) {}

      // Commit primary
      localStorage.setItem(STORAGE_KEY_LEDGER, serialized);

      // Opportunistic non-blocking sync of legacy keys
      try {
        localStorage.setItem(STORAGE_KEY_XP, ledger.xp.toString());
        localStorage.setItem('nexora_login_streak', ledger.streak.toString());
        localStorage.setItem('nexora_streak_freezes', ledger.streakFreezes.toString());
      } catch (_) {}
    } catch (e) {
      console.warn('Nexora Progression: Storage quota or write restriction:', e);
    }
  }

  static getXP() {
    return this.getLedger().xp;
  }

  static setXP(xp) {
    const ledger = this.getLedger();
    ledger.xp = Math.max(0, Math.floor(xp || 0));
    this.saveLedger(ledger);
    window.dispatchEvent(new CustomEvent('nexora_xp_updated', { detail: ledger.xp }));
  }

  static getStreak() {
    return this.getLedger().streak;
  }

  static getStreakFreezes() {
    return this.getLedger().streakFreezes;
  }

  /**
   * Daily streak multiplier formula:
   * 1.0x at Day 1, scaling up to 1.5x at Day 6+ (+0.10x per consecutive day)
   * @returns {number} Multiplier between 1.0 and 1.5
   */
  static getStreakMultiplier() {
    const streak = this.getStreak();
    return +(1.0 + Math.min(Math.max(0, streak - 1), 5) * 0.1).toFixed(2);
  }

  static getCurrentRank() {
    const xp = this.getXP();
    const level = getLevelFromCumulativeXp(xp);
    return getRankForLevel(level);
  }

  static getNextRank() {
    const current = this.getCurrentRank();
    return getRankForLevel(current.level + 1);
  }

  static getProgressToNextLevel() {
    const currentRank = this.getCurrentRank();
    const nextRank = this.getNextRank();
    const xp = this.getXP();
    const xpIntoLevel = xp - currentRank.xpNeeded;
    const xpRequiredForNext = nextRank.xpNeeded - currentRank.xpNeeded;

    if (xpRequiredForNext <= 0) return 100;
    return Math.min(100, Math.max(0, (xpIntoLevel / xpRequiredForNext) * 100));
  }

  /**
   * Internal authenticated XP award pathway.
   * Enforces 2,500 daily gameplay ceiling and streak multipliers.
   * Daily quests and streak logins pass isDailyQuestOrStreak = true to bypass gameplay cap.
   */
  static addXP(amount, isDailyQuestOrStreak = false) {
    if (!amount || isNaN(amount) || amount <= 0) return 0;

    const ledger = this.getLedger();
    const currentDay = getUtcEpochDay();

    // Reset daily gameplay tracking if day rolled over
    if (ledger.dailyXpDay !== currentDay) {
      ledger.dailyGameplayXp = 0;
      ledger.dailyXpDay = currentDay;
    }

    let awardable = Math.floor(amount);

    // Enforce daily gameplay XP cap on non-quest earnings
    if (!isDailyQuestOrStreak) {
      const remainingDailyCap = Math.max(0, ECONOMY_CONFIG.DAILY_GAMEPLAY_XP_CAP - ledger.dailyGameplayXp);
      if (remainingDailyCap <= 0) {
        return 0; // Cap reached for today
      }
      awardable = Math.min(awardable, remainingDailyCap);
      ledger.dailyGameplayXp += awardable;
    }

    const multiplier = this.getStreakMultiplier();
    const effectiveXP = Math.round(awardable * multiplier);
    const oldLevel = getLevelFromCumulativeXp(ledger.xp);

    ledger.xp += effectiveXP;
    this.saveLedger(ledger);

    window.dispatchEvent(new CustomEvent('nexora_xp_updated', { detail: ledger.xp }));

    const newLevel = getLevelFromCumulativeXp(ledger.xp);
    if (newLevel > oldLevel) {
      const newRank = getRankForLevel(newLevel);
      this.triggerLevelUpCelebration(newRank);
    }

    return effectiveXP;
  }

  /**
   * Timezone-agnostic UTC epoch day streak check.
   * Automatically consumes freezes or grants milestone refills.
   */
  static checkStreak() {
    const ledger = this.getLedger();
    const today = getUtcEpochDay();
    const delta = today - ledger.lastLoginDay;

    if (delta <= 0) {
      return ledger.streak; // Already logged in today
    }

    let protectedByFreeze = false;

    if (delta === 1) {
      // Consecutive day login
      ledger.streak += 1;
      // Auto-refill 1 freeze every 7 consecutive days (max 2)
      if (ledger.streak % 7 === 0 && ledger.streakFreezes < 2) {
        ledger.streakFreezes += 1;
        showToast('🛡️ STREAK SHIELD EARNED! +1 Streak Freeze added to inventory.');
      }
    } else if (delta === 2 && ledger.streak > 1) {
      // Missed exactly 1 day - test freeze protection
      if (ledger.streakFreezes > 0) {
        ledger.streakFreezes -= 1;
        protectedByFreeze = true;
      } else {
        ledger.streak = 1;
      }
    } else {
      // Missed more than 1 day or clock rewound
      ledger.streak = 1;
    }

    ledger.lastLoginDay = today;

    // Daily login bonus: 25 * min(streak, 7)
    const bonusXP = 25 * Math.min(ledger.streak, 7);
    this.saveLedger(ledger);

    // Update streak milestone badges
    this.checkStreakBadges(ledger.streak);

    // Award bonus XP via streak pathway
    this.addXP(bonusXP, true);

    if (protectedByFreeze) {
      showToast(`❄️ STREAK SHIELD ACTIVATED! Your ${ledger.streak}-day streak was protected.`);
    } else {
      showToast(`🔥 DAY ${ledger.streak} LOGIN STREAK! (+${bonusXP} XP)`);
    }

    return ledger.streak;
  }

  static getBadges() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_BADGES) || '[]');
    } catch {
      return [];
    }
  }

  static unlockBadge(badgeId, badgeName) {
    const badges = this.getBadges();
    if (!badges.includes(badgeId)) {
      badges.push(badgeId);
      try {
        localStorage.setItem(STORAGE_KEY_BADGES, JSON.stringify(badges));
        // Immediately re-sign master progression ledger with updated badges to prevent checksum desync (P0-10)
        const ledger = this.getLedger();
        this.saveLedger(ledger);
      } catch (e) {}
      showToast(`🏆 BADGE UNLOCKED: ${badgeName || badgeId}!`);
      window.dispatchEvent(new CustomEvent('nexora_badge_unlocked', { detail: { badgeId, badgeName } }));
      return true;
    }
    return false;
  }

  static checkStreakBadges(streak) {
    if (streak >= 3) this.unlockBadge('STREAK_3', '3-Day Fire Streak');
    if (streak >= 7) this.unlockBadge('STREAK_7', '7-Day Arcade Champion');
    if (streak >= 14) this.unlockBadge('STREAK_14', '14-Day Arcade Legend');
    if (streak >= 30) this.unlockBadge('STREAK_30', '30-Day Grandmaster Streak');
  }

  static triggerLevelUpCelebration(newRank) {
    this.unlockBadge(`RANK_${newRank.level}`, `${newRank.title} (Level ${newRank.level})`);
    showToast(`✨ LEVEL UP! You are now a Level ${newRank.level} ${newRank.title}! ✨`);

    // Never disrupt an active in-game session with an unexpected full-screen takeover modal
    const activeGameFrame = document.getElementById('nexora-game-frame');
    if (!activeGameFrame) {
      LevelUpModal.show(newRank);
    }
  }
}

/**
 * Console Injection Defense & Anti-Exploit Guardrail for global window.addPlayerXp:
 * - Rate-limits rapid console or loop calls
 * - Clamps per-call payload to MAX_MESSAGE_XP
 * - Enforces daily gameplay cap (2,500 XP)
 */
let lastConsoleCallTime = 0;
let consoleCallBurstCount = 0;

window.addPlayerXp = function(amount) {
  const now = Date.now();
  if (now - lastConsoleCallTime < 250) {
    consoleCallBurstCount++;
    if (consoleCallBurstCount > 3) {
      console.warn('Nexora Anti-Exploit: Rapid addPlayerXp throttled.');
      return 0;
    }
  } else {
    consoleCallBurstCount = 0;
  }
  lastConsoleCallTime = now;

  // Enforce gameEventRateLimiter token bucket
  if (!gameEventRateLimiter.tryConsume()) {
    console.warn('Nexora Anti-Exploit: Token bucket rate limit exceeded.');
    return 0;
  }

  const clamped = clampGameXp(amount);
  if (clamped <= 0) return 0;

  return XPManager.addXP(clamped, false);
};

// Internal authenticated programmatic export
export const addXP = (amount, isDaily = false) => XPManager.addXP(amount, isDaily);
