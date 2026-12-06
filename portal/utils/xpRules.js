/**
 * Nexora Unified XP Curve, Economy Rules & Anti-Exploit Guardrails
 * Production-ready continuous polynomial scaling, rate limiting, and daily caps.
 */

export const ECONOMY_CONFIG = {
  DAILY_GAMEPLAY_XP_CAP: 2500,     // Maximum base gameplay XP earnable per UTC day
  MAX_MESSAGE_XP: 50,              // Hard ceiling on any single game event
  MAX_GAME_XP_PER_ROUND: 50,       // Alias for single-round cap
  RATE_LIMIT_INTERVAL_MS: 1500,    // Minimum interval between XP events
  MAX_BURST_TOKENS: 3,             // Token bucket burst allowance
  HEARTBEAT_MINUTES_DAILY_CAP: 60  // Maximum counted playtime minutes per day
};

export const XP_AWARDS = {
  FIRST_PLAY_TODAY: 50,       // Once per game per day
  ROUND_COMPLETED: 20,        // Max 10 rounds/day/game counted
  NEW_PERSONAL_BEST: 50,      // When player beats highscore
  ACTIVE_PLAY_MINUTE: 10,     // Max 60 mins/day counted
  QUEST_DEFAULT: 50           // Daily quest reward
};

export const XP_LIMITS = {
  MAX_MESSAGE_XP: 50,         // Clamps any incoming NEXORA_GAME_XP to 50
  MAX_ROUNDS_PER_GAME_DAY: 10,
  MAX_DAILY_HEARTBEAT_MINS: 60
};

export const RANK_TIERS = [
  { minLevel: 1,   maxLevel: 4,   title: 'Arcade Novice',     perkTitle: 'Retro Pixel Avatar',      perkIcon: '👾' },
  { minLevel: 5,   maxLevel: 9,   title: 'Grid Runner',       perkTitle: 'Grid Runner Avatar',      perkIcon: '🏃' },
  { minLevel: 10,  maxLevel: 19,  title: 'Arcade Knight',     perkTitle: 'Arcade Knight Avatar',    perkIcon: '🛡️' },
  { minLevel: 20,  maxLevel: 34,  title: 'Score Master',      perkTitle: 'Score Master Crown',      perkIcon: '👑' },
  { minLevel: 35,  maxLevel: 49,  title: 'Arcade Champion',   perkTitle: 'Champion Emblem Badge',   perkIcon: '⚡' },
  { minLevel: 50,  maxLevel: 74,  title: 'Nexus Grandmaster', perkTitle: 'Grandmaster Crest Badge', perkIcon: '🔮' },
  { minLevel: 75,  maxLevel: 99,  title: 'Arcade Ascendant',  perkTitle: 'Ascendant Star Badge',    perkIcon: '🌟' },
  { minLevel: 100, maxLevel: 999, title: 'Nexora Legend',     perkTitle: 'Prestige Gold Crest',     perkIcon: '🏆' }
];

/**
 * Returns cumulative XP required to reach a specific level.
 * Formula: floor(150 * (L - 1)^1.6 + 250 * (L - 1))
 */
export function getCumulativeXpForLevel(level) {
  if (level <= 1) return 0;
  return Math.floor(150 * Math.pow(level - 1, 1.6) + 250 * (level - 1));
}

/**
 * Computes player level from cumulative XP via binary search over [1, 500].
 */
export function getLevelFromCumulativeXp(totalXp) {
  if (!totalXp || totalXp <= 0) return 1;
  let low = 1;
  let high = 500;
  let level = 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (getCumulativeXpForLevel(mid) <= totalXp) {
      level = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return level;
}

/**
 * Retrieves rank metadata for a given level.
 */
export function getRankForLevel(level) {
  const safeLevel = Math.max(1, Math.floor(level || 1));
  const tier = RANK_TIERS.find(t => safeLevel >= t.minLevel && safeLevel <= t.maxLevel) || RANK_TIERS[RANK_TIERS.length - 1];
  return {
    level: safeLevel,
    title: tier.title,
    perkTitle: tier.perkTitle,
    perkIcon: tier.perkIcon,
    xpNeeded: getCumulativeXpForLevel(safeLevel),
    nextXpNeeded: getCumulativeXpForLevel(safeLevel + 1)
  };
}

/**
 * Token Bucket Rate Limiter state for game event debouncing
 */
class RateLimiter {
  constructor() {
    this.tokens = ECONOMY_CONFIG.MAX_BURST_TOKENS;
    this.lastRefill = Date.now();
  }

  tryConsume() {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    const refillTokens = elapsed / ECONOMY_CONFIG.RATE_LIMIT_INTERVAL_MS;
    this.tokens = Math.min(ECONOMY_CONFIG.MAX_BURST_TOKENS, this.tokens + refillTokens);
    this.lastRefill = now;

    if (this.tokens >= 1) {
      this.tokens -= 1;
      return true;
    }
    return false;
  }
}

export const gameEventRateLimiter = new RateLimiter();

/**
 * Sanitizes and clamps SDK game XP
 */
export function clampGameXp(rawXp) {
  const val = Number(rawXp);
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.min(Math.floor(val), ECONOMY_CONFIG.MAX_MESSAGE_XP);
}

/**
 * Checks if first play of game today and awards XP (using UTC calendar day)
 */
export function awardFirstPlayToday(gameId, addXpFn) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const key = `nexora_played_first_${gameId}`;
    if (localStorage.getItem(key) !== today) {
      localStorage.setItem(key, today);
      if (typeof addXpFn === 'function') {
        addXpFn(XP_AWARDS.FIRST_PLAY_TODAY);
      }
      return true;
    }
  } catch (e) {}
  return false;
}

/**
 * Checks and awards round completion with daily cap per game (using UTC calendar day)
 */
export function awardRoundCompleted(gameId, addXpFn) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const dateKey = `nexora_rounds_date_${gameId}`;
    const countKey = `nexora_rounds_count_${gameId}`;
    
    if (localStorage.getItem(dateKey) !== today) {
      localStorage.setItem(dateKey, today);
      localStorage.setItem(countKey, '0');
    }
    
    const currentCount = parseInt(localStorage.getItem(countKey) || '0', 10);
    if (currentCount < XP_LIMITS.MAX_ROUNDS_PER_GAME_DAY) {
      localStorage.setItem(countKey, String(currentCount + 1));
      if (typeof addXpFn === 'function') {
        addXpFn(XP_AWARDS.ROUND_COMPLETED);
      }
      return true;
    }
  } catch (e) {}
  return false;
}
