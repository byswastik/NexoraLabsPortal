/**
 * Nexora Instant Fuzzy Search Utility
 * Pure JavaScript, zero-dependency fuzzy subsequence matching and live query highlighting engine.
 * Provides sub-millisecond search across game titles, categories, creators, and tags.
 */

/**
 * Escapes special HTML characters to prevent XSS.
 * @param {string} str - Raw input text
 * @returns {string} Escaped HTML string
 */
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Computes a weighted fuzzy match score between a query and target string.
 * Supports exact substrings, acronyms, word boundary bonuses, and consecutive character streaks.
 * 
 * @param {string} query - The user search query
 * @param {string} text - The target text to match against (e.g. game title)
 * @returns {{ match: boolean, score: number, indices: number[] }}
 */
export function fuzzyScore(query, text) {
  if (!query || !query.trim()) {
    return { match: true, score: 0, indices: [] };
  }
  if (!text) {
    return { match: false, score: 0, indices: [] };
  }

  const q = query.trim().toLowerCase();
  const t = text.toLowerCase();

  // 1. Exact Substring Match Bonus (Priority 1)
  const exactIndex = t.indexOf(q);
  if (exactIndex !== -1) {
    const indices = [];
    for (let i = 0; i < q.length; i++) {
      indices.push(exactIndex + i);
    }
    // High score: +150 if matches at beginning of title, +100 elsewhere, plus length bonus
    const score = (exactIndex === 0 ? 180 : 120) + (q.length * 8);
    return { match: true, score, indices };
  }

  // 2. Subsequence Matching with Word-Start and Acronym Bonuses
  let qIdx = 0;
  let tIdx = 0;
  const indices = [];
  let score = 0;
  let prevMatchIdx = -2;

  while (qIdx < q.length && tIdx < t.length) {
    if (q[qIdx] === t[tIdx]) {
      indices.push(tIdx);
      score += 10; // Base match

      // Consecutive character bonus
      if (prevMatchIdx === tIdx - 1) {
        score += 18;
      }

      // Word boundary match bonus (start of string or preceded by space, hyphen, underscore, slash)
      if (tIdx === 0 || /[\s\-_/]/.test(t[tIdx - 1])) {
        score += 25;
      }

      prevMatchIdx = tIdx;
      qIdx++;
    }
    tIdx++;
  }

  const isCompleteMatch = qIdx === q.length;
  if (!isCompleteMatch) {
    return { match: false, score: 0, indices: [] };
  }

  // Penalty for spread-out matches
  if (indices.length > 1) {
    const spread = indices[indices.length - 1] - indices[0] + 1;
    const compactness = Math.max(0, 40 - (spread - indices.length) * 2);
    score += compactness;
  }

  return {
    match: true,
    score,
    indices
  };
}

/**
 * Highlights matching character indices using <mark class="fuzzy-match"> tags.
 * Groups contiguous matched characters into a single mark tag for clean DOM output.
 * 
 * @param {string} text - The original display string
 * @param {number[]} indices - Array of matched character indices
 * @returns {string} HTML string with cyan highlighted characters
 */
export function highlightFuzzy(text, indices) {
  if (!text) return '';
  if (!indices || indices.length === 0) {
    return escapeHtml(text);
  }

  const matchSet = new Set(indices);
  let html = '';
  let inMark = false;

  for (let i = 0; i < text.length; i++) {
    const isMatched = matchSet.has(i);
    if (isMatched && !inMark) {
      html += '<mark class="fuzzy-match">';
      inMark = true;
    } else if (!isMatched && inMark) {
      html += '</mark>';
      inMark = false;
    }
    html += escapeHtml(text[i]);
  }

  if (inMark) {
    html += '</mark>';
  }

  return html;
}

/**
 * Executes zero-latency fuzzy search across a games collection.
 * Evaluates game title, category, creator, and tags with weighted scoring.
 * 
 * @param {string} query - Raw search query
 * @param {Array<Object>} gamesList - Array of game objects from games-db
 * @returns {Array<{ game: Object, score: number, matches: number[], highlightedTitle: string }>}
 */
export function fuzzySearch(query, gamesList = []) {
  if (!Array.isArray(gamesList)) return [];

  const trimmed = (query || '').trim();
  if (!trimmed) {
    return gamesList.map(game => ({
      game,
      score: 0,
      matches: [],
      highlightedTitle: escapeHtml(game.title)
    }));
  }

  const results = [];

  for (const game of gamesList) {
    const titleScore = fuzzyScore(trimmed, game.title);
    const idScore = fuzzyScore(trimmed, (game.id || '').replace(/-/g, ' '));
    
    let bestAliasScore = { match: false, score: 0 };
    if (Array.isArray(game.slugAliases)) {
      for (const alias of game.slugAliases) {
        const as = fuzzyScore(trimmed, (alias || '').replace(/-/g, ' '));
        if (as.match && as.score > bestAliasScore.score) {
          bestAliasScore = as;
        }
      }
    }

    const catScore = fuzzyScore(trimmed, game.category);
    const creatorScore = fuzzyScore(trimmed, game.creator);
    const descScore = fuzzyScore(trimmed, game.description || '');

    let bestTagScore = 0;
    if (Array.isArray(game.tags)) {
      for (const tag of game.tags) {
        const ts = fuzzyScore(trimmed, tag);
        if (ts.match && ts.score > bestTagScore) {
          bestTagScore = ts.score;
        }
      }
    }

    const matched = titleScore.match || idScore.match || bestAliasScore.match || catScore.match || creatorScore.match || descScore.match || bestTagScore > 0;

    if (matched) {
      // Weighted composite score (title heavily prioritized, id/aliases close behind)
      const totalScore = 
        (titleScore.match ? titleScore.score * 3.0 : 0) +
        (idScore.match ? idScore.score * 2.5 : 0) +
        (bestAliasScore.match ? bestAliasScore.score * 2.2 : 0) +
        (catScore.match ? catScore.score * 1.8 : 0) +
        (descScore.match ? descScore.score * 1.2 : 0) +
        (creatorScore.match ? creatorScore.score * 1.0 : 0) +
        (bestTagScore > 0 ? bestTagScore * 2.0 : 0);

      const highlightedTitle = titleScore.match 
        ? highlightFuzzy(game.title, titleScore.indices)
        : escapeHtml(game.title);

      const tieBreaker = (game.rating || 0) * 0.01;

      results.push({
        game,
        score: totalScore + tieBreaker,
        matches: titleScore.indices || [],
        highlightedTitle
      });
    }
  }

  // Sort by highest score descending
  results.sort((a, b) => b.score - a.score);

  return results;
}

export const fuzzySearchGames = fuzzySearch;

