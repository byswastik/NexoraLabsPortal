/**
 * Nexora XP Rules & Economy
 * Balanced XP awards, rate limits, and caps to prevent farming.
 */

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

/**
 * Checks if first play of game today and awards XP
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
 * Checks and awards round completion with daily cap per game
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

/**
 * Sanitizes and clamps SDK game XP
 */
export function clampGameXp(rawXp) {
  const val = Number(rawXp);
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.min(Math.floor(val), XP_LIMITS.MAX_MESSAGE_XP);
}
