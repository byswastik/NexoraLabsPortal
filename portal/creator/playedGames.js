/**
 * AI-made games this player opened lately, kept only in this browser so the home page can offer
 * them again ("Played lately"). Only public card fields are stored, never the game file or the
 * prompt. The player can clear the list from the home page.
 */

const KEY = 'nexora_played_ugc';
const MAX = 12;
const ID_RE = /^[A-Za-z0-9_-]{10}$/;

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter(g => g && typeof g.id === 'string' && ID_RE.test(g.id)) : [];
  } catch (_) {
    return [];
  }
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch (_) {}
}

const text = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

export function readPlayedGames() {
  return read();
}

export function rememberPlayedGame(game) {
  if (!game || !ID_RE.test(String(game.id || ''))) return;
  const card = {
    id: game.id,
    title: text(game.title, 80),
    author: text(game.author, 40),
    tool: text(game.tool, 20),
    cover: typeof game.cover === 'string' && game.cover.startsWith('/api/games/') ? game.cover : null,
    hasScores: Boolean(game.hasScores),
    hasPrompt: Boolean(game.hasPrompt || game.prompt)
  };
  write([card, ...read().filter(g => g.id !== card.id)]);
}

export function forgetPlayedGame(id) {
  const list = read();
  const next = list.filter(g => g.id !== id);
  if (next.length !== list.length) write(next);
}

export function clearPlayedGames() {
  try {
    localStorage.removeItem(KEY);
  } catch (_) {}
}
