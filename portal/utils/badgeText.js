/**
 * A badge's name and how to earn it, in the player's language.
 * Badges are stored by id only, so the words can change without touching anyone's saved progress.
 */

import { getRankForLevel } from './xpRules.js';
import { rankLabel } from './rankLabel.js';
import { i18n } from './i18n.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';

const WORDS = {
  FIRST_CONTACT: ['first'],
  HIGH_SCORER: ['board'],
  EXPLORER_5: ['explorer', 5],
  EXPLORER_ALL: ['tour', GAMES_DATABASE.length],
  MEDAL_BRONZE: ['medal'],
  MEDAL_GOLD: ['gold'],
  GOLD_5: ['golds', 5],
  STARS_25: ['stars', 25],
  STARS_100: ['stars', 100],
  DARE_WON: ['dare'],
  MAKER: ['maker'],
  BUILDER: ['builder'],
  RECORD: ['record']
};

export function badgeText(id, fallback = '') {
  const key = String(id || '');
  if (Object.prototype.hasOwnProperty.call(WORDS, key)) {
    const [word, count] = WORDS[key];
    return { title: i18n.t(`profile.${word}_title`, { count }), desc: i18n.t(`profile.${word}_desc`, { count }) };
  }
  const streak = /^STREAK_(\d{1,4})$/.exec(key);
  if (streak) {
    const count = Number(streak[1]);
    return { title: i18n.t('profile.streak_title', { count }), desc: i18n.t('profile.streak_desc', { count }) };
  }
  const rank = /^RANK_(\d{1,4})$/.exec(key);
  if (rank) {
    const level = Number(rank[1]);
    return { title: rankLabel(getRankForLevel(level).title), desc: i18n.t('profile.reach_level', { level }) };
  }
  return { title: String(fallback || key), desc: '' };
}
