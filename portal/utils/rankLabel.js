/**
 * A player rank's name in the player's language. Rank data stays in English in xpRules
 * (it is saved and compared), and this only changes what is shown.
 */

import { RANK_TIERS } from './xpRules.js';
import { i18n } from './i18n.js';

export function rankLabel(title) {
  const tier = RANK_TIERS.find(t => t.title === title);
  if (!tier) return String(title || '');
  const key = `ranks.level_${tier.minLevel}`;
  const val = i18n.t(key);
  return typeof val === 'string' && val !== key ? val : tier.title;
}
