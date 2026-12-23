/**
 * Most games an AI tool writes keep a best score in localStorage and tell nobody. The page keeps that
 * storage for the game, so a best that rises is a score like any other: such a game gets its daily
 * board, dares and quests without a line changed.
 */

const BEST_NAME = /(?:high|hi|best|top|max|record)[\s_-]*(?:scores?|points?|pts|distance|dist|coins)$|(?:scores?|points?|distance)[\s_-]*(?:best|high|top|max|record)$|^(?:best|record|highest)$/i;
/** Less is better there, or it is no score at all. */
const OTHER_NAME = /time|seconds|moves|strokes|attempts|guesses|golf|name|date/i;

const isBest = (name) => BEST_NAME.test(name) && !OTHER_NAME.test(name);
/** `snake.highScore`, `nova-dash:best` and `mygame_best_score` all end in what they are. */
const lastWords = (key) => [key, String(key).split(/[.:/]/).pop(), String(key).replace(/^.*?[-_:.]/, '')];

function numberFrom(value) {
  const n = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** The highest number stored under a name that means "best score", or 0. */
export function bestIn(data) {
  let best = 0;
  const look = (name, value, depth) => {
    const named = lastWords(name).some(isBest);
    if (named && (typeof value === 'number' || typeof value === 'string')) best = Math.max(best, numberFrom(value));
    if (!value || typeof value !== 'object' || depth > 2) return;
    if (Array.isArray(value)) {
      // A list of the best runs: [120, 80] or [{ name, score }]
      if (!lastWords(name).some((n) => /scores?$|leaderboard$|records$/i.test(n))) return;
      for (const row of value.slice(0, 50)) best = Math.max(best, numberFrom(typeof row === 'object' && row ? row.score ?? row.points : row));
      return;
    }
    for (const [k, v] of Object.entries(value).slice(0, 80)) look(k, v, depth + 1);
  };
  for (const [key, raw] of Object.entries(data || {})) {
    let value = raw;
    if (typeof raw === 'string' && /^[[{]/.test(raw.trim())) {
      try { value = JSON.parse(raw); } catch (_) {}
    }
    look(key, value, 0);
  }
  return Math.floor(best);
}

/** Does the code of a game keep such a best? */
export function keepsBest(html) {
  const code = String(html || '');
  const cookies = /document\.cookie/.test(code);
  if (!cookies && !/localStorage|\bstorage\.set\(/.test(code)) return false;
  if (cookies) for (const m of code.matchAll(/["'`]([\w.-]{3,40})=/g)) if (lastWords(m[1]).some(isBest)) return true;
  for (const m of code.matchAll(/(?:setItem\(\s*|localStorage(?:\.(?!setItem|getItem|removeItem|clear)|\[\s*)|storage\.set\(\s*)["'`]?([\w.:/ -]{2,60})/g)) {
    if (lastWords(m[1].trim()).some(isBest)) return true;
  }
  // A key in a constant, or a whole save as one object
  return [...code.matchAll(/["'`]([\w.:/-]{4,60})["'`]|\b(\w{4,24})\s*:/g)].some((m) => lastWords(m[1] || m[2]).some((n) => isBest(n) && n.length > 4));
}
