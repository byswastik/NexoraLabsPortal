/**
 * Nexora Unified Progression & Streak Engine
 * Timezone-agnostic UTC epoch days, tamper-resistant checksums,
 * auto-replenishing streak freezes, rate-limited console defense,
 * and continuous polynomial scaling (Levels 1 to 100+).
 */

import { showToast } from '../components/Toast.js';
import { badgeText } from './badgeText.js';
import { rankLabel } from './rankLabel.js';
import { i18n } from './i18n.js';
import { LevelUpModal } from '../components/LevelUpModal.js';
import {
  getLevelFromCumulativeXp,
  getRankForLevel,
  RANK_TIERS,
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
  static _cachedRaw = null;
  static _pendingLevelUpRank = null;

  /**
   * Retrieves and verifies client progression ledger
   */
  static getLedger() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY_LEDGER);
    } catch (_) {
      raw = null;
    }

    if (this._cachedLedger && raw === this._cachedRaw && raw !== null) {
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
      lastUpdated: Date.now(),
      lastQuestClaim: 0,
      checksum: ''
    };

    let candidate = null;
    let isTampered = false;

    // 1. Attempt Primary Read
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const badges = this.getBadges();
        const expectedChecksum = computeChecksum(
          parsed.xp || 0,
          parsed.streak || 1,
          badges,
          parsed.dailyGameplayXp || 0,
          parsed.dailyXpDay || 0
        );
        if (parsed.checksum) {
          if (parsed.checksum === expectedChecksum) {
            candidate = parsed;
          } else {
            console.warn('Nexora Anti-Exploit: Progression ledger checksum mismatch. Rejecting tampered state.');
            isTampered = true;
          }
        } else {
          if (parsed.xp && parsed.xp > 0) {
            console.warn('Nexora Anti-Exploit: Progression ledger missing checksum on progress. Rejecting unauthenticated state.');
            isTampered = true;
          } else {
            candidate = parsed;
          }
        }
      } catch (_) {
        candidate = null;
      }
    }

    // 2. Attempt Recovery from Backup if primary corrupted or rejected due to tampering
    if (!candidate) {
      try {
        const bakRaw = localStorage.getItem(STORAGE_KEY_BAK);
        if (bakRaw) {
          const bakParsed = JSON.parse(bakRaw);
          const badges = this.getBadges();
          const bakExpectedChecksum = computeChecksum(
            bakParsed.xp || 0,
            bakParsed.streak || 1,
            badges,
            bakParsed.dailyGameplayXp || 0,
            bakParsed.dailyXpDay || 0
          );
          if (bakParsed.checksum && bakParsed.checksum === bakExpectedChecksum) {
            candidate = bakParsed;
            console.warn('Nexora Progression: Primary ledger corrupt or tampered. Successfully restored from verified .bak checkpoint.');
          } else {
            console.warn('Nexora Anti-Exploit: Backup ledger checksum mismatch as well. Discarding backup.');
          }
        }
      } catch (_) {
        candidate = null;
      }
    }

    // 3. Fallback to legacy keys if no ledger exists and no tampering detected
    if (!candidate) {
      if (isTampered) {
        console.warn('Nexora Anti-Exploit: Tampering detected and backup unavailable. Resetting ledger to default safe state.');
        candidate = { ...defaultLedger };
      } else {
        try {
          const legacyXp = parseInt(localStorage.getItem(STORAGE_KEY_XP) || '0', 10);
          const legacyStreak = parseInt(localStorage.getItem('nexora_login_streak') || '1', 10);
          const legacyFreezes = parseInt(localStorage.getItem('nexora_streak_freezes') || '1', 10);
          candidate = {
            ...defaultLedger,
            xp: Math.max(0, Number.isFinite(legacyXp) ? legacyXp : 0),
            streak: Math.max(1, Number.isFinite(legacyStreak) ? legacyStreak : 1),
            streakFreezes: Math.max(0, Number.isFinite(legacyFreezes) ? legacyFreezes : 0)
          };
        } catch (_) {
          candidate = { ...defaultLedger };
        }
      }
    }

    // DEF-10-03: Validate timestamps against monotonic progress (Date.now())
    const now = Date.now();
    if (candidate) {
      if (candidate.lastUpdated && candidate.lastUpdated > now + 60000) {
        console.warn(`[Nexora Anti-Exploit] Stored ledger timestamp is in the future (${candidate.lastUpdated} > ${now}). Handling clock tampering gracefully.`);
        candidate.lastUpdated = now;
      }
      if (candidate.lastQuestClaim && candidate.lastQuestClaim > now + 60000) {
        console.warn(`[Nexora Anti-Exploit] Stored quest completion timestamp is in the future (${candidate.lastQuestClaim} > ${now}). Handling clock tampering gracefully.`);
        candidate.lastQuestClaim = now;
      }
    }

    const sanitized = {
      ...defaultLedger,
      ...candidate,
      xp: Number.isFinite(candidate?.xp) && candidate.xp >= 0 ? candidate.xp : 0,
      streak: Number.isFinite(candidate?.streak) && candidate.streak >= 1 ? candidate.streak : 1,
      streakFreezes: Number.isFinite(candidate?.streakFreezes) && candidate.streakFreezes >= 0 ? candidate.streakFreezes : 0,
      lastUpdated: candidate?.lastUpdated || now,
      lastQuestClaim: candidate?.lastQuestClaim || 0
    };

    // If tampered state was detected and restored/reset, heal storage
    if (isTampered) {
      try {
        const badges = this.getBadges();
        sanitized.checksum = computeChecksum(
          sanitized.xp,
          sanitized.streak,
          badges,
          sanitized.dailyGameplayXp,
          sanitized.dailyXpDay
        );
        localStorage.setItem(STORAGE_KEY_LEDGER, JSON.stringify(sanitized));
        raw = JSON.stringify(sanitized);
      } catch (_) {}
    }

    this._cachedRaw = raw;
    this._cachedLedger = sanitized;
    return { ...sanitized };
  }

  /**
   * Persists validated ledger and syncs legacy keys with two-phase commit
   */
  static saveLedger(ledger) {
    try {
      const badges = this.getBadges();
      ledger.lastUpdated = Date.now();
      ledger.checksum = computeChecksum(
        ledger.xp,
        ledger.streak,
        badges,
        ledger.dailyGameplayXp,
        ledger.dailyXpDay
      );

      const serialized = JSON.stringify(ledger);
      this._cachedRaw = serialized;
      this._cachedLedger = { ...ledger };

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

  /** What an award really pays today, streak bonus included: the number to show the player. */
  static withStreak(amount) {
    return Math.round(Math.floor(amount) * this.getStreakMultiplier());
  }

  static getLevel() {
    const xp = this.getXP();
    return getLevelFromCumulativeXp(xp);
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
   * Validates quest completion timestamps against monotonic progress (Date.now()).
   * If a stored timestamp is in the future relative to Date.now(), handle clock tampering gracefully.
   * @param {number} timestamp - The quest completion timestamp to validate
   * @returns {{ valid: boolean, reason?: string }}
   */
  static validateQuestCompletionTimestamp(timestamp) {
    if (!Number.isFinite(timestamp)) {
      return { valid: false, reason: 'INVALID_TIMESTAMP' };
    }
    const now = Date.now();
    // Allow up to 60s of forward clock drift/jitter
    if (timestamp > now + 60000) {
      console.warn(`[Nexora Anti-Exploit] Clock tampering detected: quest completion timestamp ${timestamp} is in the future relative to Date.now() ${now}`);
      return { valid: false, reason: 'FUTURE_TIMESTAMP' };
    }
    return { valid: true };
  }

  /**
   * Internal authenticated XP award pathway.
   * Enforces 2,500 daily gameplay ceiling and streak multipliers.
   * Daily quests and streak logins pass isDailyQuestOrStreak = true to bypass gameplay cap.
   * @param {number} amount
   * @param {boolean} [isDailyQuestOrStreak=false]
   * @param {Object} [meta={}]
   */
  static addXP(amount, isDailyQuestOrStreak = false, meta = {}) {
    if (!amount || isNaN(amount) || amount <= 0) return 0;

    // DEF-10-03: Validate quest completion timestamp if provided
    if (isDailyQuestOrStreak && meta && meta.timestamp !== undefined) {
      const validation = this.validateQuestCompletionTimestamp(meta.timestamp);
      if (!validation.valid) {
        console.warn(`[Nexora Anti-Exploit] Quest XP award rejected: ${validation.reason}`);
        return 0;
      }
    }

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
    } else {
      ledger.lastQuestClaim = Date.now();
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
      this.triggerLevelUpCelebration(newRank, oldLevel);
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
    let shieldEarned = false;

    if (delta === 1) {
      // Consecutive day login
      ledger.streak += 1;
      // Auto-refill 1 freeze every 7 consecutive days (max 2)
      if (ledger.streak % 7 === 0 && ledger.streakFreezes < 2) {
        ledger.streakFreezes += 1;
        shieldEarned = true;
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
    const paid = this.addXP(bonusXP, true);

    if (protectedByFreeze) {
      showToast(i18n.t('notices.shield_used', { days: ledger.streak }), { icon: 'shield' });
    } else if (shieldEarned) {
      showToast(i18n.t('notices.shield_earned', { days: ledger.streak }), { icon: 'shield' });
    } else if (ledger.streak > 1) {
      // Day one is every first visit: nothing to celebrate yet, and a new player has enough to look at.
      showToast(i18n.t('notices.streak', { days: ledger.streak, xp: paid }), { icon: 'flame' });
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

  static unlockBadge(badgeId, badgeName, { quiet = false } = {}) {
    const badges = this.getBadges();
    if (!badges.includes(badgeId)) {
      badges.push(badgeId);
      try {
        localStorage.setItem(STORAGE_KEY_BADGES, JSON.stringify(badges));
        // Immediately re-sign master progression ledger with updated badges to prevent checksum desync (P0-10)
        const ledger = this.getLedger();
        this.saveLedger(ledger);
      } catch (e) {}
      if (!quiet) showToast(i18n.t('notices.badge', { name: badgeText(badgeId, badgeName).title }), { icon: 'medal' });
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

  static triggerLevelUpCelebration(newRank, oldLevel = newRank.level - 1) {
    // A new rank gets the full window. The levels between are a short note, so play is not interrupted.
    // One badge per rank, under the level it starts at: a badge for every level would fill the wall with copies.
    const reached = RANK_TIERS.filter(t => t.minLevel > oldLevel && t.minLevel <= newRank.level);
    const newTier = reached.length > 0;
    if (newTier) newRank = { ...newRank, newRank: true };
    reached.forEach(t => this.unlockBadge(`RANK_${t.minLevel}`, `${t.title} (Level ${t.minLevel})`, { quiet: true }));

    // Never disrupt an active in-game session with a modal takeover; queue it for GAME_OVER / exit
    const activeGameFrame = typeof document !== 'undefined'
      ? document.getElementById('nexora-game-frame') || document.getElementById('nexora-cartridge-frame') : null;
    if (newTier && !activeGameFrame) {
      this._pendingLevelUpRank = null;
      LevelUpModal.show(newRank);
    } else {
      if (newTier) this._pendingLevelUpRank = newRank;
      showToast(i18n.t('notices.level', { level: newRank.level, rank: rankLabel(newRank.title) }), { icon: 'star' });
    }
  }

  /**
   * Flushes any queued rank celebration modal cleanly once a round finishes or the player exits.
   */
  static flushPendingLevelUp() {
    if (!this._pendingLevelUpRank) return null;
    const pending = this._pendingLevelUpRank;
    this._pendingLevelUpRank = null;
    return LevelUpModal.show(pending);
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

if (typeof window !== 'undefined') {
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
}

// Internal authenticated programmatic export
export const addXP = (amount, isDaily = false, meta = {}) => XPManager.addXP(amount, isDaily, meta);
