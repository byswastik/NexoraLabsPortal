/**
 * Player badges: what each one asks for, how far the player is, and when it is earned.
 * Everything is read from what the games already saved on this device, so no badge can be
 * listed that nothing hands out. Earned ids are kept in localStorage['nexora_badges'].
 */

import { XPManager } from './xpManager.js';
import { RANK_TIERS } from './xpRules.js';
import { badgeText } from './badgeText.js';
import { StarRoad } from './starRoad.js';
import { medalTargets } from './medalTargets.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { showToast } from '../components/Toast.js';
import { i18n } from './i18n.js';

const GAME_COUNT = GAMES_DATABASE.length;

/** `fact` names a number from playerFacts(); the badge is earned when it reaches `need`. */
export const ACHIEVEMENTS_REGISTRY = [
  { id: 'FIRST_CONTACT', icon: 'play', fact: 'played', need: 1 },
  { id: 'HIGH_SCORER', icon: 'trophy', fact: 'scored', need: 1 },
  { id: 'EXPLORER_5', icon: 'compass', fact: 'played', need: 5 },
  { id: 'EXPLORER_ALL', icon: 'compass', fact: 'played', need: GAME_COUNT },
  { id: 'MEDAL_BRONZE', icon: 'medal', fact: 'bronze', need: 1 },
  { id: 'MEDAL_GOLD', icon: 'medal', fact: 'gold', need: 1 },
  { id: 'GOLD_5', icon: 'medal', fact: 'gold', need: 5 },
  { id: 'STARS_25', icon: 'star', fact: 'stars', need: 25 },
  { id: 'STARS_100', icon: 'star', fact: 'stars', need: 100 },
  { id: 'STREAK_3', icon: 'flame', fact: 'streak', need: 3 },
  { id: 'STREAK_7', icon: 'flame', fact: 'streak', need: 7 },
  { id: 'STREAK_14', icon: 'flame', fact: 'streak', need: 14 },
  { id: 'STREAK_30', icon: 'flame', fact: 'streak', need: 30 },
  // Handed out by the moment itself, see `earn` below
  { id: 'DARE_WON', icon: 'target', fact: null, need: 1 },
  { id: 'MAKER', icon: 'pencil', fact: null, need: 1 },
  { id: 'BUILDER', icon: 'bricks', fact: null, need: 1 },
  { id: 'RECORD', icon: 'trophy', fact: null, need: 1 },
  ...RANK_TIERS.filter((t) => t.minLevel > 1).map((t) => ({ id: `RANK_${t.minLevel}`, icon: 'crest', fact: 'level', need: t.minLevel, far: t.minLevel > 50 }))
];

function stored(key) {
  try { return localStorage.getItem(key); } catch (_) { return null; }
}

/** The numbers behind every badge. */
export function playerFacts() {
  const best = (id) => parseInt(stored(`nexora_highscore_${id}`) || '0', 10) || 0;
  let recent = [];
  try { recent = JSON.parse(stored('nexora_recent_games') || '[]') || []; } catch (_) { recent = []; }
  const ids = GAMES_DATABASE.map((g) => g.id);
  let scored = ids.filter((id) => best(id) > 0).length;
  if (!scored) {
    // A score kept under a game that has since left the catalog still counts as a score
    try {
      for (let i = 0; i < localStorage.length && !scored; i += 1) {
        const key = localStorage.key(i);
        if (key && key.startsWith('nexora_highscore_') && parseInt(localStorage.getItem(key) || '0', 10) > 0) scored = 1;
      }
    } catch (_) { /* storage is closed: nothing to count */ }
  }
  return {
    played: ids.filter((id) => best(id) > 0 || stored(`nexora_played_first_${id}`) || recent.includes(id) || StarRoad.forGame(id).goals > 0).length,
    scored,
    bronze: ids.filter((id) => best(id) >= medalTargets(id).bronze).length,
    gold: ids.filter((id) => best(id) >= medalTargets(id).gold).length,
    stars: StarRoad.total(),
    streak: XPManager.getStreak(),
    level: XPManager.getCurrentRank()?.level || 1
  };
}

export class AchievementsManager {
  /** @returns {string[]} ids of the badges earned so far */
  static getUnlockedBadges() {
    return XPManager.getBadges();
  }

  /** Hands out one badge, for moments no stored number shows (a dare won, a game published). */
  static earn(badgeId) {
    if (!ACHIEVEMENTS_REGISTRY.some((b) => b.id === badgeId)) return false;
    return XPManager.unlockBadge(badgeId, badgeId);
  }

  /**
   * Hands out every badge the player's numbers have reached. Several at once share one note,
   * so a good run does not end in a pile of them.
   */
  static syncAutomaticAchievements({ quiet = false } = {}) {
    const facts = playerFacts();
    const held = new Set(this.getUnlockedBadges());
    const fresh = ACHIEVEMENTS_REGISTRY.filter((b) => b.fact && !held.has(b.id) && facts[b.fact] >= b.need);
    fresh.forEach((b) => XPManager.unlockBadge(b.id, b.id, { quiet: true }));
    if (fresh.length && !quiet) {
      showToast(i18n.t('notices.badge', { name: fresh.slice(-2).map((b) => badgeText(b.id).title).join(', ') }), { icon: 'medal' });
    }
    return fresh.map((b) => b.id);
  }

  /**
   * Every badge with its words, whether it is earned and how far along it is.
   * @returns {Array<{id: string, title: string, desc: string, icon: string, unlocked: boolean, have: number, need: number}>}
   */
  static getAchievementsList() {
    this.syncAutomaticAchievements({ quiet: true });
    const facts = playerFacts();
    const held = new Set(this.getUnlockedBadges());
    return ACHIEVEMENTS_REGISTRY
      .filter((b) => !b.far || held.has(b.id) || held.has('RANK_50'))
      .map((b) => ({
        id: b.id,
        ...badgeText(b.id),
        icon: b.icon,
        unlocked: held.has(b.id),
        have: Math.min(b.need, b.fact ? facts[b.fact] : 0),
        need: b.need
      }));
  }
}
