/**
 * Short lists of AI-made game cards kept only in this browser (played lately, saved). Only
 * public card fields are stored, never the game file or the prompt.
 */

const ID_RE = /^[A-Za-z0-9_-]{10}$/;
const text = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

export function toCard(game) {
  return {
    id: game.id,
    title: text(game.title, 80),
    author: text(game.author, 40),
    tool: text(game.tool, 20),
    cover: typeof game.cover === 'string' && game.cover.startsWith('/api/games/') ? game.cover : null,
    hasScores: Boolean(game.hasScores),
    live: Boolean(game.live),
    hasPrompt: Boolean(game.hasPrompt || game.prompt)
  };
}

export function createCardList(key, max) {
  const read = () => {
    try {
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(list) ? list.filter(g => g && typeof g.id === 'string' && ID_RE.test(g.id)) : [];
    } catch (_) {
      return [];
    }
  };
  const write = (list) => {
    try {
      localStorage.setItem(key, JSON.stringify(list.slice(0, max)));
    } catch (_) {}
  };
  return {
    read,
    has: (id) => read().some(g => g.id === id),
    add(game) {
      if (!game || !ID_RE.test(String(game.id || ''))) return;
      const card = toCard(game);
      write([card, ...read().filter(g => g.id !== card.id)]);
    },
    remove(id) {
      const list = read();
      const next = list.filter(g => g.id !== id);
      if (next.length !== list.length) write(next);
    },
    clear() {
      try {
        localStorage.removeItem(key);
      } catch (_) {}
    }
  };
}
