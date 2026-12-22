/**
 * A badge's name and how to earn it, in the player's language.
 * Badges are stored by id only, so the words can change without touching anyone's saved progress.
 */

import { getRankForLevel } from './xpRules.js';
import { rankLabel } from './rankLabel.js';
import { i18n } from './i18n.js';

const WORDS = {
  FIRST_CONTACT: 'first',
  MYSTERY_GAMBLER: 'lucky',
  HIGH_SCORER: 'board',
  THEATER_CRITIC: 'movie'
};
const LEVELS = { LEVEL_OVERLORD: ['warm', 3], ARCADE_LEGEND: ['roll', 5] };

export function badgeText(id, fallback = '') {
  const key = String(id || '');
  if (WORDS[key]) {
    return { title: i18n.t(`profile.${WORDS[key]}_title`), desc: i18n.t(`profile.${WORDS[key]}_desc`) };
  }
  if (LEVELS[key]) {
    const [word, level] = LEVELS[key];
    return { title: i18n.t(`profile.${word}_title`), desc: i18n.t('profile.reach_level', { level }) };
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
