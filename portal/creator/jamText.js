/**
 * Words for the weekly themes, in the visitor's language, with English as the fallback.
 * The schedule itself is in shared/jams.js.
 */

import { i18n } from '../utils/i18n.js';
import { JAM_THEME_WORDS_EN } from '../../shared/jams.js';

function t(key, params, fallback) {
  const v = i18n.t(key, params);
  return typeof v === 'string' && v !== key ? v : fallback;
}

/** "jams.<key>" with an English fallback. */
export function jt(key, params, fallback = '') {
  return t(`jams.${key}`, params, fallback);
}

export function themeTitle(themeId) {
  return t(`jams.themes.${themeId}.title`, undefined, JAM_THEME_WORDS_EN[themeId]?.title || themeId);
}

export function themeBrief(themeId) {
  return t(`jams.themes.${themeId}.brief`, undefined, JAM_THEME_WORDS_EN[themeId]?.brief || '');
}

/** A week's dates as "Dec 21 to Dec 27" in the visitor's language. The last day shown is Sunday. */
export function weekDates(jam) {
  const fmt = (ms) => {
    try {
      return new Intl.DateTimeFormat(i18n.getLocale() || 'en', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(ms));
    } catch (_) {
      return new Date(ms).toISOString().slice(5, 10);
    }
  };
  return jt('dates', { start: fmt(jam.startsAt), end: fmt(jam.endsAt - 1) }, `${fmt(jam.startsAt)} to ${fmt(jam.endsAt - 1)}`);
}
