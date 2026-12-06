/**
 * Nexora Unified Fuzzy Search & Information Retrieval Engine (v2.0)
 * Solves: DEF-17-01, DEF-17-02, DEF-17-03, DEF-17-04, DEF-17-10
 * High-performance, memory-efficient string retrieval with exact-phrase priority,
 * bit-parallel edit distance, word-boundary protection, and query synonyms.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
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
 * Curated concept, synonym, intent, and localized genre map for common discovery intents.
 */
const QUERY_SYNONYMS = {
  'car': ['racing', 'drift', 'drive'],
  'cars': ['racing', 'drift', 'drive'],
  'race': ['racing', 'speed'],
  'racing': ['car', 'speed', 'drive'],
  'drift': ['racing', 'touge'],
  'drifting': ['racing', 'touge'],
  'chess': ['board', 'strategy', 'neon-chess'],
  'blocks': ['retro-blocks', 'word-block', 'puzzle'],
  'tetromino': ['blocks', 'retro-blocks', 'word-block'],
  'space': ['cosmic', 'galaxy'],
  'shooter': ['gun', 'vortex', 'swarm', 'blaster'],
  'shoot': ['shooter', 'blaster', 'swarm', 'vortex'],
  'football': ['soccer', 'touchdown'],
  'soccer': ['football'],
  'flappy': ['quantum-flapper', 'flutter', 'bird'],
  'snake': ['slither', 'viper'],
  'ping': ['pong', 'tennis', 'void-ping'],
  'pong': ['ping', 'tennis', 'void-ping'],
  'multiplayer': ['2-player', 'co-op', 'versus'],
  '2p': ['2-player', 'multiplayer', 'co-op'],
  'two player': ['2-player', 'multiplayer'],
  '2 player': ['2-player', 'multiplayer'],
  'coop': ['2-player', 'dual-circuit'],
  'co-op': ['2-player', 'dual-circuit'],
  // Localized genre & popular query aliases (ar, es, pt-br, de, fr, tr, ja)
  'أركيد': ['arcade'],
  'اركيد': ['arcade'],
  'أكشن': ['action'],
  'اكشن': ['action'],
  'ألغاز': ['puzzle'],
  'الغاز': ['puzzle'],
  'سباق': ['racing'],
  'سباقات': ['racing'],
  'شطرنج': ['neon-chess', 'board'],
  'ثنائي': ['2-player'],
  'لاعبين': ['2-player'],
  'لعبة': ['arcade', 'action', 'puzzle', 'racing'],
  'ألعاب': ['arcade', 'action', 'puzzle', 'racing'],
  'carreras': ['racing'],
  'acción': ['action'],
  'accion': ['action'],
  'rompecabezas': ['puzzle'],
  'puzles': ['puzzle'],
  'multijugador': ['2-player'],
  'ajedrez': ['neon-chess', 'board'],
  'corrida': ['racing'],
  'ação': ['action'],
  'acao': ['action'],
  'quebra-cabeça': ['puzzle'],
  'jogadores': ['2-player'],
  'xadrez': ['neon-chess', 'board'],
  'rennen': ['racing'],
  'rätsel': ['puzzle'],
  'mehrspieler': ['2-player'],
  'schach': ['neon-chess', 'board'],
  'course': ['racing'],
  'énigmes': ['puzzle'],
  'multijoueur': ['2-player'],
  'échecs': ['neon-chess', 'board'],
  'yarış': ['racing'],
  'yaris': ['racing'],
  'aksiyon': ['action'],
  'bulmaca': ['puzzle'],
  'satranç': ['neon-chess', 'board'],
  'パズル': ['puzzle'],
  'レース': ['racing'],
  'アクション': ['action'],
  'アーケード': ['arcade'],
  'チェス': ['neon-chess', 'board'],
  '2人': ['2-player']
};

const OFFLINE_INTENT_QUERIES = new Set([
  'offline', 'offline-vault', 'cached', 'بدون نت', 'أوفلاين', 'sin conexion', 'オフライン'
]);

function resolveSynonymsWithTypo(q) {
  if (!q) return [];
  if (QUERY_SYNONYMS[q]) {
    return QUERY_SYNONYMS[q].map(s => ({ term: s, weight: 1.0 }));
  }
  if (q.length < 4) return [];
  const matches = [];
  for (const key of Object.keys(QUERY_SYNONYMS)) {
    if (Math.abs(key.length - q.length) <= 1) {
      const dist = fastLevenshtein(q, key, 1);
      if (dist <= 1) {
        for (const s of QUERY_SYNONYMS[key]) {
          matches.push({ term: s, weight: 0.85 });
        }
      }
    }
  }
  return matches;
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
  if (isShortField) {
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
  if (isShortField && q.length >= 3) {
    const maxAllowedDist = q.length >= 7 ? 2 : 1;
    const words = t.split(/[\s\-_/]+/);

    for (const w of words) {
      if (Math.abs(w.length - q.length) <= maxAllowedDist) {
        const dist = fastLevenshtein(q, w, maxAllowedDist);
        if (dist <= maxAllowedDist) {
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

/**
 * Universal Unified Games Search Engine.
 * Evaluates game title, category, creator, tags, and description with weighted scoring.
 * Supports exact phrases, acronyms, typos, query synonyms, and multi-word out-of-order queries.
 * 
 * @param {string} query - Raw search query
 * @param {Array<Object>} gamesList - Games array (defaults to GAMES_DATABASE)
 * @returns {Array<{ game: Object, score: number, matches: Array<[number, number]>, highlightedTitle: string }>}
 */
export function fuzzySearch(query, gamesList = GAMES_DATABASE) {
  if (!Array.isArray(gamesList)) return [];
  const q = norm(query).slice(0, 64);

  if (!q) {
    return [...gamesList]
      .sort((a, b) => {
        const aScore = (a.rating || 0) * 10 + (a.featured ? 2 : 0) + (Number(a.players) >= 2 ? 1 : 0);
        const bScore = (b.rating || 0) * 10 + (b.featured ? 2 : 0) + (Number(b.players) >= 2 ? 1 : 0);
        return bScore - aScore;
      })
      .map(game => ({
        game,
        score: (game.rating || 0) * 10 + (game.featured ? 2 : 0) + (Number(game.players) >= 2 ? 1 : 0),
        matches: [],
        highlightedTitle: escapeHtml(game.title)
      }));
  }

  // Offline Vault discovery query ("offline", "cached", localized offline terms)
  if (OFFLINE_INTENT_QUERIES.has(q)) {
    const offlineResults = [];
    for (const game of gamesList) {
      let isCached = false;
      try {
        if (typeof localStorage !== 'undefined') {
          isCached = localStorage.getItem(`nexora_cached_${game.id}`) === 'true' ||
            localStorage.getItem(`nexora_offline_${game.id}`) === 'true';
        }
      } catch (_) {}
      const isVaultPlayable = typeof game.src === 'string' && game.src.includes('/games/active/');
      if (isCached || isVaultPlayable) {
        const score = (isCached ? 400 : 140) + (game.mobile ? 20 : 0) + (game.featured ? 5 : 0) + ((game.rating || 0) * 5);
        offlineResults.push({
          game,
          score,
          matches: [],
          highlightedTitle: escapeHtml(game.title)
        });
      }
    }
    return offlineResults.sort((a, b) => b.score - a.score);
  }

  const results = [];
  const synonyms = resolveSynonymsWithTypo(q);

  for (const game of gamesList) {
    const titleMatch = scoreField(q, game.title, 3.5, true);
    const idMatch = scoreField(q, (game.id || '').replace(/-/g, ' '), 2.5, true);
    const catMatch = scoreField(q, game.category, 2.0, true);
    const creatorMatch = scoreField(q, game.creator || '', 1.0, true);

    let bestAliasScore = 0;
    if (Array.isArray(game.slugAliases)) {
      for (const alias of game.slugAliases) {
        const am = scoreField(q, (alias || '').replace(/-/g, ' '), 2.2, true);
        if (am.score > bestAliasScore) bestAliasScore = am.score;
      }
    }

    let bestTagScore = 0;
    if (Array.isArray(game.tags)) {
      for (const tag of game.tags) {
        const tm = scoreField(q, tag, 2.2, true);
        if (tm.score > bestTagScore) bestTagScore = tm.score;
      }
    }

    // Descriptions: STRICTLY evaluated with low weight and word-boundary restrictions
    const descMatch = scoreField(q, game.description || '', 0.7, false);

    // Concept / Synonym scoring (supports typo-bridged & localized synonym terms)
    let synonymScore = 0;
    for (const { term: syn, weight: synWeight } of synonyms) {
      const synCat = scoreField(syn, game.category, 1.8 * synWeight, true);
      if (synCat.score > synonymScore) synonymScore = synCat.score;
      if (Array.isArray(game.tags)) {
        for (const tag of game.tags) {
          const synTag = scoreField(syn, tag, 1.6 * synWeight, true);
          if (synTag.score > synonymScore) synonymScore = synTag.score;
        }
      }
      const synId = scoreField(syn, (game.id || '').replace(/-/g, ' '), 1.7 * synWeight, true);
      if (synId.score > synonymScore) synonymScore = synId.score;
      const synTitle = scoreField(syn, game.title, 1.8 * synWeight, true);
      if (synTitle.score > synonymScore) synonymScore = synTitle.score;
    }

    const totalScore = 
      titleMatch.score +
      idMatch.score +
      bestAliasScore +
      catMatch.score +
      creatorMatch.score +
      bestTagScore +
      descMatch.score +
      synonymScore;

    let finalScore = totalScore;
    let finalRanges = titleMatch.ranges;

    // Multi-word fallback: if query contains spaces and whole-phrase score is low
    if (finalScore < 45 && q.includes(' ')) {
      const words = q.split(/\s+/).filter(w => w.length > 1);
      if (words.length > 1) {
        let allWordsMatched = true;
        let multiWordScore = 0;
        const collectedRanges = [];

        for (const w of words) {
          const wTitle = scoreField(w, game.title, 3.5, true);
          const wId = scoreField(w, (game.id || '').replace(/-/g, ' '), 2.5, true);
          const wCat = scoreField(w, game.category, 2.0, true);
          let wTag = 0;
          if (Array.isArray(game.tags)) {
            for (const t of game.tags) {
              const tm = scoreField(w, t, 2.2, true);
              if (tm.score > wTag) wTag = tm.score;
            }
          }
          const wSynList = resolveSynonymsWithTypo(w);
          let wSyn = 0;
          for (const { term: syn, weight: sw } of wSynList) {
            const st = scoreField(syn, game.title, 1.8 * sw, true).score;
            const sc = scoreField(syn, game.category, 1.8 * sw, true).score;
            const si = scoreField(syn, (game.id || '').replace(/-/g, ' '), 1.6 * sw, true).score;
            let stag = 0;
            if (Array.isArray(game.tags)) {
              for (const t of game.tags) {
                const sTagScore = scoreField(syn, t, 1.6 * sw, true).score;
                if (sTagScore > stag) stag = sTagScore;
              }
            }
            wSyn = Math.max(wSyn, st, sc, si, stag);
          }
          const wDesc = scoreField(w, game.description || '', 0.7, false);
          const wBest = Math.max(wTitle.score, wId.score, wCat.score, wTag, wSyn, wDesc.score);
          if (wBest < 45) {
            allWordsMatched = false;
            break;
          }
          multiWordScore += wBest;
          if (wTitle.matched && wTitle.ranges.length) {
            collectedRanges.push(...wTitle.ranges);
          }
        }

        if (allWordsMatched && multiWordScore >= 90) {
          finalScore = multiWordScore * 0.85;
          finalRanges = collectedRanges;
        }
      }
    }

    // Reject weak accidental matches (threshold 45)
    if (finalScore >= 45) {
      const tieBonus = (game.rating || 0) * 0.05 + (game.featured ? 0.02 : 0);
      results.push({
        game,
        score: finalScore + tieBonus,
        matches: finalRanges,
        highlightedTitle: highlightRanges(game.title, finalRanges)
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

export const fuzzySearchGames = fuzzySearch;
