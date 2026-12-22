/**
 * Nexora Unified Daily Quest Manager
 * Deterministic UTC date-seeded quest generation, eliminating repetitive
 * static tasks, synchronizing with UTC midnight, and supporting adaptive scoring.
 */

import { addXP } from './xpManager.js';
import { showToast } from '../components/Toast.js';
import { i18n } from './i18n.js';

/** A quest's title or description in the player's language; falls back to the stored English text. */
export function questText(q, field = 'title') {
  const key = `quests.${field}.${q?.id}`;
  const val = i18n.t(key);
  return val && val !== key ? val : (q?.[field === 'title' ? 'title' : 'desc'] || '');
}

const STORAGE_KEY = 'nexora_daily_quests';

function getUtcDateString() {
  return new Date().toISOString().split('T')[0];
}

const GAME_MIN_SCORE_MAP = {
  'neon-chess': 1,
  'glitch-dungeon': 1,
  'water-sort': 1,
  'laser-path': 1,
  'draw-to-smash': 1,
  'stickman-rope': 1,
  'synthwave-tennis': 3,
  'cyber-rogue': 3,
  'pixel-gridiron': 7,
  'word-block': 10,
  'neon-knight': 15,
  'grid-overload': 15,
  'retro-blocks': 20,
  'cyber-drifter-2099': 25,
  'neon-drift-3d': 50,
  'quantum-pinball': 50
};

const QUEST_POOL = [
  { id: 'play_3_games',    title: 'Catalog Explorer',       desc: 'Actively play 3 distinct titles for 15s+ today',         type: 'play_games',      target: 3, reward: 150, pinned: true },
  { id: 'score_arcade',    title: 'High Score Challenger',  desc: 'Set a verified benchmark score (or win) in any game',   type: 'score_points',    target: 1, minScore: 25, reward: 200 },
  { id: 'play_5_mins',     title: 'Daily Playtime',         desc: 'Accumulate 5 minutes of active gameplay today',          type: 'play_time',       target: 5, reward: 250, pinned: true },
  { id: 'play_puzzle',     title: 'Mind Bender',            desc: 'Actively play any puzzle game for 15s+ today',           type: 'play_genre',      genres: ['puzzle'], target: 1, reward: 150 },
  { id: 'play_action',     title: 'Action Hero',            desc: 'Actively play any action or arcade game for 15s+ today', type: 'play_genre',      genres: ['action', 'arcade'], target: 1, reward: 150 },
  { id: 'beat_pb',         title: 'Record Breaker',         desc: 'Set a new personal high score in any game',              type: 'new_pb',          target: 1, reward: 300 },
  { id: 'daily_challenge', title: 'Daily Seed Challenger',  desc: 'Play a run on today\'s Daily Seeded Challenge',         type: 'daily_challenge', target: 1, reward: 200 }
];

export class QuestManager {
  /**
   * Retrieves today's active quests, performing a daily reset at UTC midnight
   * @returns {Array<Object>} Active daily quests
   */
  static getQuests() {
    const today = getUtcDateString();
    let stored = null;
    try { stored = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null; } catch (e) { stored = null; }

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        const now = Date.now();

        // DEF-10-03: Validate stored quest timestamps against monotonic progress
        if (parsed.lastUpdated && parsed.lastUpdated > now + 60000) {
          console.warn('[Nexora Anti-Exploit] Future timestamp in stored quests. Handling clock tampering gracefully.');
          parsed.lastUpdated = now;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          return parsed.quests;
        }

        // If stored date is in the future compared to today, system clock was rewound
        if (parsed.date > today) {
          console.warn(`[Nexora Anti-Exploit] System clock rewind detected: stored date (${parsed.date}) > today (${today}). Preserving claimed quests.`);
          return parsed.quests;
        }

        if (parsed.date === today && Array.isArray(parsed.quests) && parsed.quests.length > 0) {
          for (const q of parsed.quests) {
            if (q.claimedAt && q.claimedAt > now + 60000) {
              console.warn(`[Nexora Anti-Exploit] Future quest claimedAt timestamp detected (${q.claimedAt} > ${now}). Clamping to current time.`);
              q.claimedAt = now;
            }
          }
          return parsed.quests;
        }
      } catch (e) {}
    }

    // Always pin [play_3_games, play_5_mins], rotate 2 from remaining pool
    const seed = parseInt(today.replace(/-/g, ''), 10);
    const selected = [];
    const pinnedQuests = QUEST_POOL.filter(q => q.pinned);
    const rotatable = QUEST_POOL.filter(q => !q.pinned);

    for (const template of pinnedQuests) {
      selected.push({
        ...template,
        progress: 0,
        claimed: false,
        history: []
      });
    }

    for (let i = 0; i < 2 && rotatable.length > 0; i++) {
      const idx = (seed + i * 7) % rotatable.length;
      const template = rotatable.splice(idx, 1)[0];
      selected.push({
        ...template,
        progress: 0,
        claimed: false,
        history: []
      });
    }

    this.saveQuests(selected, today);
    return selected;
  }

  /**
   * Persists quests array to localStorage and syncs event
   */
  static saveQuests(quests, date = getUtcDateString()) {
    if (typeof localStorage === 'undefined') return;
    try {
      const now = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ date, quests, lastUpdated: now }));
      // Also keep backwards compatible nexora_quests key synchronized
      localStorage.setItem('nexora_quests', JSON.stringify(quests.map(q => ({
        id: q.id,
        title: q.title,
        target: q.target,
        progress: q.progress,
        reward: q.reward,
        done: q.progress >= q.target,
        claimed: !!q.claimed,
        claimedAt: q.claimedAt || null
      }))));
    } catch (e) {}

    window.dispatchEvent(new CustomEvent('nexora_quests_updated', {
      detail: { quests }
    }));
  }

  /**
   * Records game play progress
   * @param {string} gameId
   * @param {string} [category]
   */
  static recordGamePlay(gameId, category = '') {
    if (!gameId) return;
    const quests = this.getQuests();
    let changed = false;

    quests.forEach(q => {
      if (q.claimed) return;
      if (q.type === 'play_games') {
        if (!Array.isArray(q.history)) q.history = [];
        if (!q.history.includes(gameId)) {
          q.history.push(gameId);
          q.progress = Math.min(q.target, q.history.length);
          changed = true;
          if (q.progress === q.target) {
            showToast(i18n.t('quests.done', { title: questText(q) }));
          }
        }
      } else if (q.type === 'play_genre' && category) {
        const acceptedGenres = Array.isArray(q.genres)
          ? q.genres
          : (q.genre ? [q.genre] : []);
        const normalizedCat = category.toLowerCase();
        if (acceptedGenres.some(g => g.toLowerCase() === normalizedCat) && q.progress < q.target) {
          q.progress = 1;
          changed = true;
          showToast(i18n.t('quests.done', { title: questText(q) }));
        }
      }
    });

    if (changed) this.saveQuests(quests);
  }

  /**
   * Records game score progress with calibrated per-game threshold
   * @param {number} score
   * @param {string} [gameId]
   */
  static recordScore(score, gameId = '') {
    const val = Number(score);
    if (!Number.isFinite(val) || val <= 0) return;
    const quests = this.getQuests();
    let changed = false;

    quests.forEach(q => {
      if (q.type === 'score_points' && !q.claimed) {
        const perGameMin = gameId && Object.prototype.hasOwnProperty.call(GAME_MIN_SCORE_MAP, gameId)
          ? GAME_MIN_SCORE_MAP[gameId]
          : null;
        const threshold = perGameMin !== null ? perGameMin : (q.minScore || 25);
        if (val >= threshold && q.progress < q.target) {
          q.progress = 1;
          changed = true;
          showToast(i18n.t('quests.done', { title: questText(q) }));
        }
      }
    });

    if (changed) this.saveQuests(quests);
  }

  /**
   * Records personal high score record breaker
   */
  static recordPersonalBest() {
    const quests = this.getQuests();
    let changed = false;

    quests.forEach(q => {
      if (q.type === 'new_pb' && !q.claimed) {
        if (q.progress < q.target) {
          q.progress = 1;
          changed = true;
          showToast(i18n.t('quests.done', { title: questText(q) }));
        }
      }
    });

    if (changed) this.saveQuests(quests);
  }

  /**
   * Records completion of an active run on today's Daily Seeded Challenge.
   */
  static recordDailyChallengePlay() {
    const quests = this.getQuests();
    let changed = false;
    quests.forEach(q => {
      if (q.type === 'daily_challenge' && !q.claimed && q.progress < q.target) {
        q.progress = 1;
        changed = true;
        showToast(i18n.t('quests.done', { title: questText(q) }));
      }
    });
    if (changed) this.saveQuests(quests);
  }

  /**
   * Legacy no-op retained for backwards compatibility (switch_theme quest removed)
   */
  static recordThemeSwitch() {}

  /**
   * Records playtime progress in minutes
   * @param {number} minutes
   */
  static recordPlayTime(minutes = 1) {
    const quests = this.getQuests();
    let changed = false;

    quests.forEach(q => {
      if (q.type === 'play_time' && !q.claimed) {
        if (q.progress < q.target) {
          q.progress = Math.min(q.target, q.progress + minutes);
          changed = true;
          if (q.progress === q.target) {
            showToast(i18n.t('quests.done', { title: questText(q) }));
          }
        }
      }
    });

    if (changed) this.saveQuests(quests);
  }

  /**
   * Claims a completed quest reward
   * @param {string} questId
   * @returns {boolean} Whether claim was successful
   */
  static claimReward(questId) {
    const quests = this.getQuests();
    const quest = quests.find(q => q.id === questId);

    if (quest && quest.progress >= quest.target && !quest.claimed) {
      const now = Date.now();
      quest.claimed = true;
      quest.claimedAt = now;
      this.saveQuests(quests);
      // Pass isDailyQuestOrStreak = true and completion timestamp to bypass daily gameplay XP cap with monotonic validation (DEF-10-03)
      addXP(quest.reward, true, { questId, timestamp: now });
      showToast(i18n.t('quests_modal.quest_claimed_toast', { reward: quest.reward, title: questText(quest) }));
      return true;
    }
    return false;
  }
}
