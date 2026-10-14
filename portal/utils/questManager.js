/**
 * Nexora Unified Daily Quest Manager (P1-09)
 * Single source of truth for daily quest progression, claims, and daily UTC reset.
 * Replaces disparate nexora_quests and nexora_daily_quests storage silos.
 */

import { addXP } from './xpManager.js';
import { showToast } from '../components/Toast.js';

const STORAGE_KEY = 'nexora_daily_quests';

function getTodayString() {
  return new Date().toISOString().split('T')[0];
}

const DEFAULT_QUEST_TEMPLATES = [
  {
    id: 'play_3_games',
    title: 'Play 3 Different Games',
    desc: 'Launch and explore 3 distinct titles in the catalog',
    type: 'play_games',
    progress: 0,
    target: 3,
    reward: 150,
    claimed: false,
    history: []
  },
  {
    id: 'score_50',
    title: 'High Score Challenger',
    desc: 'Score 50+ points in any catalog game',
    type: 'score_points',
    progress: 0,
    target: 1,
    reward: 200,
    claimed: false
  },
  {
    id: 'play_5_mins',
    title: 'Engage Platform Runtime',
    desc: 'Accumulate 5 minutes of total playtime today',
    type: 'play_time',
    progress: 0,
    target: 5,
    reward: 250,
    claimed: false
  },
  {
    id: 'switch_theme',
    title: 'Calibrate Neon Theme',
    desc: 'Customize the portal interface with a cyber theme',
    type: 'switch_theme',
    progress: 0,
    target: 1,
    reward: 100,
    claimed: false
  }
];

export class QuestManager {
  /**
   * Retrieves today's active quests, performing a daily reset if the date has changed
   * @returns {Array<Object>} Active daily quests
   */
  static getQuests() {
    const today = getTodayString();
    const stored = localStorage.getItem(STORAGE_KEY);
    
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.date === today && Array.isArray(parsed.quests) && parsed.quests.length > 0) {
          return parsed.quests;
        }
      } catch (e) {}
    }

    // Initialize fresh quests for today
    const freshQuests = DEFAULT_QUEST_TEMPLATES.map(q => ({ ...q, history: [] }));
    this.saveQuests(freshQuests, today);
    return freshQuests;
  }

  /**
   * Persists quests array to localStorage
   */
  static saveQuests(quests, date = getTodayString()) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ date, quests }));
      // Also keep backwards compatible nexora_quests key synchronized
      localStorage.setItem('nexora_quests', JSON.stringify(quests.map(q => ({
        id: q.id,
        title: q.title,
        target: q.target,
        progress: q.progress,
        reward: q.reward,
        done: q.progress >= q.target
      }))));
    } catch (e) {}

    window.dispatchEvent(new CustomEvent('nexora_quests_updated', {
      detail: { quests }
    }));
  }

  /**
   * Records game play progress
   * @param {string} gameId
   */
  static recordGamePlay(gameId) {
    if (!gameId) return;
    const quests = this.getQuests();
    let changed = false;

    quests.forEach(q => {
      if (q.type === 'play_games' && !q.claimed) {
        if (!Array.isArray(q.history)) q.history = [];
        if (!q.history.includes(gameId)) {
          q.history.push(gameId);
          q.progress = Math.min(q.target, q.history.length);
          changed = true;
          if (q.progress === q.target) {
            showToast(`🎯 Quest Complete: ${q.title}!`);
          }
        }
      }
    });

    if (changed) this.saveQuests(quests);
  }

  /**
   * Records game score progress
   * @param {number} score
   */
  static recordScore(score) {
    if (typeof score !== 'number' || score < 50) return;
    const quests = this.getQuests();
    let changed = false;

    quests.forEach(q => {
      if (q.type === 'score_points' && !q.claimed) {
        if (q.progress < q.target) {
          q.progress = 1;
          changed = true;
          showToast(`🎯 Quest Complete: ${q.title}!`);
        }
      }
    });

    if (changed) this.saveQuests(quests);
  }

  /**
   * Records theme switch progress
   */
  static recordThemeSwitch() {
    const quests = this.getQuests();
    let changed = false;

    quests.forEach(q => {
      if (q.type === 'switch_theme' && !q.claimed) {
        if (q.progress < q.target) {
          q.progress = 1;
          changed = true;
          showToast(`🎯 Quest Complete: ${q.title}!`);
        }
      }
    });

    if (changed) this.saveQuests(quests);
  }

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
            showToast(`🎯 Quest Complete: ${q.title}!`);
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
      quest.claimed = true;
      this.saveQuests(quests);
      addXP(quest.reward);
      showToast(`✨ Claimed +${quest.reward} XP for ${quest.title}! ✨`);
      return true;
    }
    return false;
  }
}
