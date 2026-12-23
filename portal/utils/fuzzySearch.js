/**
 * Nexora Unified Fuzzy Search & Information Retrieval Engine (v2.0)
 * Solves: DEF-17-01, DEF-17-02, DEF-17-03, DEF-17-04, DEF-17-10
 * High-performance, memory-efficient string retrieval with exact-phrase priority,
 * edit distance, word-boundary protection, and the words people use for a game in eight languages
 * (metadata/search-words.js).
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { SEARCH_WORDS } from '../metadata/search-words.js';
import { escapeHtml } from './escapeHtml.js';

// Pre-computed lowercase normalization helper
function norm(str) {
  return (str || '').toLowerCase().trim();
}

/**
 * Calculates Damerau-Levenshtein distance with transposition support.
 * Uses two flat typed arrays instead of full matrix to achieve O(min(N,M)) space.
 * 
 * @param {string} a - Query string
 * @param {string} b - Target string
 * @param {number} maxDist - Early cutoff threshold
 * @returns {number} Edit distance
 */
export function fastLevenshtein(a, b, maxDist = 2) {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (la === 0) return lb;
  if (lb === 0) return la;

  let prev2 = new Int32Array(lb + 1);
  let prev = new Int32Array(lb + 1);
  let curr = new Int32Array(lb + 1);

  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    const charA = a.charCodeAt(i - 1);
    let minRow = curr[0];

    for (let j = 1; j <= lb; j++) {
      const charB = b.charCodeAt(j - 1);
      const cost = charA === charB ? 0 : 1;
      let val = Math.min(
        curr[j - 1] + 1,       // insertion
        prev[j] + 1,           // deletion
        prev[j - 1] + cost     // substitution
      );
      // Optimal string alignment (adjacent transposition = 1 edit)
      if (
        i > 1 &&
        j > 1 &&
        charA === b.charCodeAt(j - 2) &&
        a.charCodeAt(i - 2) === charB
      ) {
        val = Math.min(val, prev2[j - 2] + cost);
      }
      curr[j] = val;
      if (val < minRow) minRow = val;
    }

    if (minRow > maxDist) return maxDist + 1; // Early exit cutoff
    const tmp = prev2;
    prev2 = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[lb];
}

/**
 * Folds a word for comparing: lower case, no accents, one spelling for Arabic letters that are
 * typed in several ways, so "echecs", "Échecs" and "ÉCHECS" are the same word.
 */
export function fold(str) {
  return String(str || '').toLowerCase()
    .replace(/ı/g, 'i').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g, '').normalize('NFC')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim();
}

/** Kinds of games as people name them, and the category or tag that holds them. */
const KIND_WORDS = {
  puzzle: 'puzzle, puzzles, puzle, puzles, rompecabezas, acertijo, quebra-cabeca, quebra cabeca, enigma, ratsel, raetsel, enigme, enigmes, casse-tete, bulmaca, الغاز, لغز, パズル',
  action: 'action, accion, acao, aksiyon, اكشن, アクション',
  arcade: 'arcade, اركيد, アーケード',
  racing: 'race, racing',
  sports: 'sport, sports, deporte, deportes, esporte, esportes, spor, رياضه, スポーツ',
  strategy: 'strategy, estrategia, strategie, strateji, استراتيجيه, 戦略',
  casual: 'casual, easy, relaxing, chill, facil, faciles, casuel, leicht, einfach, facile, kolay, سهله, カジュアル, 簡単',
  physics: 'physics, fisica, physik, physique, fizik, فيزياء, 物理',
  '2-player': '2p, 2 player, 2 players, two player, two players, multiplayer, local multiplayer, co-op, coop, versus, vs, 1v1, multijugador, 2 jugadores, dos jugadores, jogadores, 2 jogadores, dois jogadores, multijogador, mehrspieler, 2 spieler, zwei spieler, multijoueur, 2 joueurs, deux joueurs, 2 kisilik, iki kisilik, cok oyunculu, ثنائي, لاعبين, لاعبان, 2人, 二人'
};

/** Words that say "a game" or "a good one" and nothing about which: left out of a longer search. */
const FILLER_WORDS = new Set(('game, games, play, online, free, best, top, good, fun, cool, new, popular, kid, kids, for, the, a, of, and, with, to, '
  + 'juego, juegos, jogo, jogos, gratis, jugar, jogar, de, del, da, do, para, con, com, mejores, melhores, spiel, spiele, spielen, kostenlos, '
  + 'jeu, jeux, jouer, gratuit, gratuits, des, du, la, le, les, oyun, oyunu, oyunlar, oyunlari, oyna, ucretsiz, bedava, en iyi, '
  + 'لعبه, العاب, لعب, مجانا, ゲーム, 無料, の').split(', '));

/** Real words for things we do not have. They must not pass for a typo of something we do. */
const NOT_A_TYPO = new Set(['cards', 'card', 'cartas', 'karten', 'cartes', 'candy', 'snake', 'space', 'zombie', 'zombies', 'horror', 'cooking', 'parking', 'fishing', 'hockey', 'boxing', 'girls', 'pizza', 'train', 'trains', 'truck', 'trucks', 'tanks', 'poker', 'bingo', 'farming', 'golf']);

const OFFLINE_INTENT_QUERIES = new Set([
  'offline', 'offline-vault', 'cached', 'no wifi', 'no internet', 'without internet', 'without wifi',
  'sin conexion', 'sin internet', 'sem internet', 'sem conexao', 'ohne internet', 'sans internet', 'hors ligne', 'internetsiz', 'cevrimdisi',
  'بدون نت', 'بدون انترنت', 'اوفلاين', 'オフライン'
]);

const splitWords = (text) => text.split(',').map(fold).filter(Boolean);
const KINDS = new Map();
for (const [kind, text] of Object.entries(KIND_WORDS)) {
  for (const w of splitWords(text)) KINDS.set(w, [...(KINDS.get(w) || []), kind]);
}
const GAME_WORDS = new Map(Object.entries(SEARCH_WORDS).map(([id, text]) => [id, [...new Set(splitWords(text))]]));

const isLatin = (q) => /^[\u0000-\u024f]+$/.test(q);

/** How well a folded search fits what a game is known for (its words, its kind). 0 when it does not. */
function scoreMeaning(q, game) {
  let best = 0;
  for (const kind of KINDS.get(q) || []) {
    if (fold(game.category) === kind || (game.tags || []).includes(kind)) best = 520;
  }
  const words = GAME_WORDS.get(game.id);
  if (!words) return best;
  const enough = isLatin(q) ? q.length >= 3 : q.length >= 1;
  for (const w of words) {
    if (w === q) return q.includes(' ') ? 1400 : 620; // a whole phrase is no accident
    if (!enough || best >= 480) continue;
    if (w.startsWith(q)) best = 480;
    else if (w.includes(` ${q}`) || (!isLatin(q) && w.includes(q))) best = Math.max(best, 400);
    else if (best < 240 && q.length >= 5 && w.length >= 4 && w[0] === q[0] && !NOT_A_TYPO.has(q)) {
      const allowed = q.length >= 8 ? 2 : 1;
      if (fastLevenshtein(q, w, allowed) <= allowed) best = 240;
    }
  }
  return best;
}

/**
 * Evaluates match quality between a normalized query and a target string.
 * Returns { matched: boolean, score: number, ranges: [start, end][] }
 * 
 * @param {string} query - Search query
 * @param {string} target - Target field text
 * @param {number} fieldWeight - Multiplier weight for this field
 * @param {boolean} isShortField - True for title/id/category/tags, false for descriptions
 */
export function scoreField(query, target, fieldWeight = 1.0, isShortField = true) {
  if (!query || !target) return { matched: false, score: 0, ranges: [] };

  // Strict sanitization: Clamp query to 64 chars to prevent ReDoS
  const q = norm(query).slice(0, 64);
  const t = norm(target);

  // 1. Exact Full Match
  if (q === t) {
    return { matched: true, score: 300 * fieldWeight, ranges: [[0, target.length]] };
  }

  // 2. Exact Prefix Match (e.g. "drift" in "drifter")
  if (t.startsWith(q)) {
    return { matched: true, score: (220 + q.length * 6) * fieldWeight, ranges: [[0, q.length]] };
  }

  // 3. Word-Boundary Match:
  // Optimized boundary matching via character code scanning (Zero dynamic RegExp)
  let wordBoundaryIdx = -1;
  let searchCursor = 0;
  while (searchCursor <= t.length - q.length) {
    const matchPos = t.indexOf(q, searchCursor);
    if (matchPos === -1) break;
    const isStartBoundary = (matchPos === 0) || !/[a-z0-9]/i.test(t[matchPos - 1]);
    const isEndBoundary = (!isShortField && q.length <= 3) 
      ? ((matchPos + q.length === t.length) || !/[a-z0-9]/i.test(t[matchPos + q.length]))
      : true;
    if (isStartBoundary && isEndBoundary) {
      wordBoundaryIdx = matchPos;
      break;
    }
    searchCursor = matchPos + 1;
  }
  if (wordBoundaryIdx !== -1) {
    return {
      matched: true,
      score: (180 + q.length * 5) * fieldWeight,
      ranges: [[wordBoundaryIdx, wordBoundaryIdx + q.length]]
    };
  }

  // 4. Substring Match Anywhere (short fields only; never mid-word in descriptions)
  if (isShortField && q.length >= 3) {
    const subIdx = t.indexOf(q);
    if (subIdx !== -1) {
      const score = 20 * fieldWeight;
      return { matched: true, score, ranges: [[subIdx, subIdx + q.length]] };
    }
  }

  // 5. Acronym Match on Short Fields (e.g. "csd" matches "Cosmic Swarm: Defender")
  if (isShortField && q.length >= 2 && q.length <= 4) {
    const words = t.split(/[\s\-_/]+/);
    const acronym = words.map(w => w[0]).join('');
    if (acronym.startsWith(q)) {
      const ranges = [];
      let cursor = 0;
      for (let i = 0; i < q.length; i++) {
        const word = words[i];
        const start = target.toLowerCase().indexOf(word, cursor);
        if (start !== -1) {
          ranges.push([start, start + 1]);
          cursor = start + word.length;
        }
      }
      return { matched: true, score: 160 * fieldWeight, ranges };
    }
  }

  // 6. Typo Tolerance via Word-Level Damerau-Levenshtein (Short fields only, queries >= 3 chars)
  if (isShortField && q.length >= 3 && !NOT_A_TYPO.has(q)) {
    const maxAllowedDist = q.length >= 7 ? 2 : 1;
    const words = t.split(/[\s\-_/]+/);

    for (const w of words) {
      if (Math.abs(w.length - q.length) <= maxAllowedDist) {
        const dist = fastLevenshtein(q, w, maxAllowedDist);
        if (dist <= maxAllowedDist && (dist < 2 || w[0] === q[0])) {
          const wIdx = target.toLowerCase().indexOf(w);
          const score = (120 - dist * 35) * fieldWeight;
          return {
            matched: true,
            score: Math.max(10, score),
            ranges: wIdx !== -1 ? [[wIdx, wIdx + w.length]] : []
          };
        }
      }
    }
  }

  return { matched: false, score: 0, ranges: [] };
}

/**
 * Safe Range-Based HTML Highlight Generator.
 * Eliminates surrogate-pair splitting and entity truncation bugs.
 * 
 * @param {string} text - Raw text to render
 * @param {Array<[number, number]>} ranges - Array of [start, end] tuples
 * @returns {string} Sanitized HTML with highlighted mark tags
 */
export function highlightRanges(text, ranges) {
  if (!text) return '';
  if (!ranges || ranges.length === 0) return escapeHtml(text);

  const sorted = [...ranges].filter(r => Array.isArray(r) && r.length === 2 && r[0] < r[1]).sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [start, end] of sorted) {
    if (merged.length === 0) {
      merged.push([start, end]);
    } else {
      const prev = merged[merged.length - 1];
      if (start <= prev[1]) {
        prev[1] = Math.max(prev[1], end);
      } else {
        merged.push([start, end]);
      }
    }
  }

  let html = '';
  let cursor = 0;
  for (const [start, end] of merged) {
    const safeStart = Math.max(0, Math.min(start, text.length));
    const safeEnd = Math.max(safeStart, Math.min(end, text.length));

    html += escapeHtml(text.slice(cursor, safeStart));
    html += `<mark class="fuzzy-match">${escapeHtml(text.slice(safeStart, safeEnd))}</mark>`;
    cursor = safeEnd;
  }
  html += escapeHtml(text.slice(cursor));
  return html;
}

/**
 * Backward-compatibility wrapper for character-index highlighting.
 * Converts indices to contiguous ranges and delegates to highlightRanges.
 * 
 * @param {string} text - Target text
 * @param {number[]} indices - Character indices
 * @returns {string} Safe HTML string
 */
export function highlightFuzzy(text, indices) {
  if (!text) return '';
  if (!indices || indices.length === 0) return escapeHtml(text);

  const sorted = [...new Set(indices)].sort((a, b) => a - b);
  const ranges = [];
  let rangeStart = null;
  let prev = null;
  for (const idx of sorted) {
    if (rangeStart === null) {
      rangeStart = idx;
      prev = idx;
    } else if (idx === prev + 1) {
      prev = idx;
    } else {
      ranges.push([rangeStart, prev + 1]);
      rangeStart = idx;
      prev = idx;
    }
  }
  if (rangeStart !== null) {
    ranges.push([rangeStart, prev + 1]);
  }
  return highlightRanges(text, ranges);
}

/**
 * Backward-compatibility wrapper for fuzzyScore.
 * 
 * @param {string} query - Query string
 * @param {string} text - Target text
 * @returns {{ match: boolean, score: number, indices: number[] }}
 */
export function fuzzyScore(query, text) {
  const res = scoreField(query, text, 1.0, true);
  const indices = [];
  for (const [start, end] of res.ranges) {
    for (let i = start; i < end; i++) indices.push(i);
  }
  return {
    match: res.matched,
    score: res.score,
    indices
  };
}

const popularity = (game) => (game.rating || 0) * 10 + (game.featured ? 2 : 0) + (Number(game.players) >= 2 ? 1 : 0);

/** The whole list, best known first: for an empty search and for one that only says "games". */
function everyGame(gamesList) {
  return gamesList
    .map(game => ({ game, score: popularity(game), matches: [], highlightedTitle: escapeHtml(game.title) }))
    .sort((a, b) => b.score - a.score);
}

/** One search term against one game: its name and labels, its description, and what it is known for. */
function scoreTerm(q, game) {
  const title = scoreField(q, game.title, 3.5, true);
  const bestOf = (list, weight) => Math.max(0, ...(list || []).map(v => scoreField(q, String(v || '').replace(/-/g, ' '), weight, true).score));
  const score = title.score
    + bestOf([game.id], 0.6)
    + bestOf(game.slugAliases, 0.6)
    + bestOf([game.category], 2.0)
    + bestOf(game.tags, 2.2)
    + scoreField(q, game.creator || '', 1.0, true).score
    + scoreField(q, game.description || '', 0.7, false).score
    + scoreMeaning(q, game);
  return { score, ranges: title.ranges };
}

/**
 * Finds our own games by name, by kind, or by what is in them, in any of the site's languages.
 * Forgives typos and accents, takes the words of a longer search in any order, and ignores words
 * like "game" or "free". A weak echo of a much better match is left out.
 *
 * @param {string} query - Raw search query
 * @param {Array<Object>} gamesList - Games array (defaults to GAMES_DATABASE)
 * @returns {Array<{ game: Object, score: number, matches: Array<[number, number]>, highlightedTitle: string }>}
 */
export function fuzzySearch(query, gamesList = GAMES_DATABASE) {
  if (!Array.isArray(gamesList)) return [];
  const full = fold(String(query || '').slice(0, 64));
  if (!full) return everyGame(gamesList);

  if (OFFLINE_INTENT_QUERIES.has(full)) {
    return everyGame(gamesList).filter(({ game }) => typeof game.src === 'string' && game.src.includes('/games/active/'));
  }

  // Japanese writes "car game" as one word: 車のゲーム
  const terms = full.replace(/の?(無料)?の?ゲーム/g, ' ').split(' ').filter(w => w && !FILLER_WORDS.has(w));
  if (terms.length === 0) return everyGame(gamesList);
  const phrase = terms.join(' ');

  const results = [];
  for (const game of gamesList) {
    let { score, ranges } = scoreTerm(phrase, game);
    if (phrase !== full) {
      const whole = scoreTerm(full, game);
      if (whole.score > score) ({ score, ranges } = whole);
    }
    if (terms.length > 1 && score < 260) {
      const each = terms.map(w => scoreTerm(w, game));
      if (each.every(t => t.score >= 45)) {
        const mean = each.reduce((n, t) => n + t.score, 0) / each.length;
        if (mean > score) {
          score = mean;
          ranges = each.flatMap(t => t.ranges);
        }
      }
    }
    // Below 45 a match is an accident of letters.
    if (score >= 45) {
      results.push({
        game,
        score: score + popularity(game) * 0.005,
        matches: ranges,
        highlightedTitle: highlightRanges(game.title, ranges)
      });
    }
  }
  results.sort((a, b) => b.score - a.score);
  const floor = results.length ? results[0].score * 0.4 : 0;
  return results.filter(r => r.score >= floor);
}

export const fuzzySearchGames = fuzzySearch;
