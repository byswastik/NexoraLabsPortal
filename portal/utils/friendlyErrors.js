/**
 * Turns the technical messages that the validators and the games API send back into
 * plain sentences in the player's language. A message that matches no rule is shown as it is.
 */
import { i18n } from './i18n.js';

const RULES = [
  [/offline|network unavailable|fetch api unavailable/i, 'offline'],
  [/<script src|unsupported <script/i, 'external_script'],
  [/external <link|<link rel=/i, 'external_link'],
  [/form ?action|formaction/i, 'external_form'],
  [/<base>|http-equiv/i, 'blocked_tag'],
  [/keep up to (\d+) games/i, 'limit_games', (m) => ({ max: m[1] })],
  [/up to (\d+) builds/i, 'build_limit', (m) => ({ max: m[1] })],
  [/build was taken down/i, 'build_down'],
  [/crew has room for (\d+)/i, 'crew_full', (m) => ({ max: m[1] })],
  [/quarantined/i, 'quarantined'],
  [/url|short-link|64 kb/i, 'share_too_big'],
  [/exceeds|larger than allowed|too large|512 kb/i, 'too_big'],
  [/\bempty\b/i, 'empty'],
  [/valid html5|must be a string|missing game file|invalid cartridge html/i, 'not_html'],
  [/not valid compressed|corrupted|decode shared|invalid cartridge payload/i, 'bad_data'],
  [/creator key|does not own/i, 'no_key'],
  [/not set up|not configured/i, 'db_missing'],
  [/server is full|capacity reached/i, 'server_full'],
  [/in an hour|rate limit exceeded/i, 'rate_hour'],
  [/too many/i, 'too_many'],
  [/closed publishing/i, 'maker_blocked'],
  [/took this game down/i, 'taken_down'],
  [/no score board/i, 'no_board'],
  [/whole number above zero/i, 'bad_score'],
  [/not found|no such build/i, 'not_found'],
  [/something went wrong on the server|unable to (read|save|delete|query)|could not do that/i, 'server']
];

export function friendlyError(message, fallbackKey = 'generic') {
  const text = String(message || '').trim();
  if (!text) return i18n.t(`errs.${fallbackKey}`);
  for (const [pattern, key, params] of RULES) {
    const match = text.match(pattern);
    if (match) return i18n.t(`errs.${key}`, params ? params(match) : undefined);
  }
  return text;
}

export function friendlyStatusError(status) {
  if (status === 404) return i18n.t('errs.not_found');
  if (status === 429) return i18n.t('errs.too_many');
  if (status === 413) return i18n.t('errs.too_big');
  if (status >= 500) return i18n.t('errs.server');
  return i18n.t('errs.generic');
}
