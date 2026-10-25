import { GAMES_DATABASE } from '../portal/metadata/games-db.js';
import { escapeHtml } from '../portal/utils/escapeHtml.js';

function norm(str) {
  return (str || '').toLowerCase().trim();
}

function fastLevenshtein(a, b, maxDist = 2) {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (la === 0) return lb;
  if (lb === 0) return la;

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
        curr[j - 1] + 1,
        prev[j] + 1,
        prev[j - 1] + cost
      );
      curr[j] = val;
      if (val < minRow) minRow = val;
    }

    if (minRow > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[lb];
}

const QUERY_SYNONYMS = {
  'car': ['racing', 'drift', 'drive'],
  'cars': ['racing', 'drift', 'drive'],
  'race': ['racing'],
  'racing': ['car', 'speed', 'drive'],
  'chess': ['board', 'strategy'],
  'tetris': ['blocks', 'retro-blocks'],
  'tetrs': ['blocks', 'retro-blocks'],
  'space': ['cosmic', 'galaxy'],
  'shooter': ['gun', 'vortex', 'swarm'],
  'football': ['soccer', 'touchdown'],
  'soccer': ['football']
};

export function scoreField(query, target, fieldWeight = 1.0, isShortField = true) {
  if (!query || !target) return { matched: false, score: 0, ranges: [] };

  const q = norm(query);
  const t = norm(target);

  if (q === t) {
    return { matched: true, score: 300 * fieldWeight, ranges: [[0, target.length]] };
  }

  if (t.startsWith(q)) {
    return { matched: true, score: (220 + q.length * 6) * fieldWeight, ranges: [[0, q.length]] };
  }

  const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Word-boundary check: for description and short queries (<=3 chars), require exact whole-word boundary
  const pattern = (!isShortField && q.length <= 3) ? `\\b${escapedQ}\\b` : `\\b${escapedQ}`;
  const wordBoundaryIdx = t.search(new RegExp(pattern));
  if (wordBoundaryIdx !== -1) {
    return {
      matched: true,
      score: (180 + q.length * 5) * fieldWeight,
      ranges: [[wordBoundaryIdx, wordBoundaryIdx + q.length]]
    };
  }

  // Substring Match Anywhere (restricted in descriptions)
  const subIdx = t.indexOf(q);
  if (subIdx !== -1) {
    if (isShortField || q.length > 3) {
      const score = (isShortField ? 140 : 70) * fieldWeight;
      return { matched: true, score, ranges: [[subIdx, subIdx + q.length]] };
    }
  }

  // Acronym match on short fields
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

  // Typo tolerance via word-level Levenshtein
  if (isShortField && q.length >= 3) {
    const maxAllowedDist = q.length > 4 ? 2 : 1;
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

export function fuzzySearch(query, gamesList = []) {
  if (!Array.isArray(gamesList)) return [];
  const q = norm(query);

  if (!q) {
    return gamesList.map(game => ({
      game,
      score: 0,
      matches: [],
      highlightedTitle: escapeHtml(game.title)
    }));
  }

  const results = [];
  const synonyms = QUERY_SYNONYMS[q] || [];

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

    // Synonym scoring
    let synonymScore = 0;
    for (const syn of synonyms) {
      const synCat = scoreField(syn, game.category, 1.8, true);
      if (synCat.score > synonymScore) synonymScore = synCat.score;
      if (Array.isArray(game.tags)) {
        for (const tag of game.tags) {
          const synTag = scoreField(syn, tag, 1.6, true);
          if (synTag.score > synonymScore) synonymScore = synTag.score;
        }
      }
      const synId = scoreField(syn, (game.id || '').replace(/-/g, ' '), 1.5, true);
      if (synId.score > synonymScore) synonymScore = synId.score;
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
          const wDesc = scoreField(w, game.description || '', 0.7, false);
          const wBest = Math.max(wTitle.score, wId.score, wCat.score, wTag, wDesc.score);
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
      results.push({
        game,
        score: finalScore + ((game.rating || 0) * 0.05),
        matches: finalRanges,
        highlightedTitle: highlightRanges(game.title, finalRanges)
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

// RUN TESTS
console.log('Testing "car":');
const carResults = fuzzySearch('car', GAMES_DATABASE);
console.log('  Count:', carResults.length);
console.log('  Top 5:', carResults.slice(0, 5).map(r => `${r.game.title} (${r.game.category}, score: ${r.score.toFixed(1)})`));

console.log('\nTesting "space shooter":');
const spaceResults = fuzzySearch('space shooter', GAMES_DATABASE);
console.log('  Count:', spaceResults.length);
console.log('  Top 3:', spaceResults.slice(0, 3).map(r => `${r.game.title} (score: ${r.score.toFixed(1)})`));

console.log('\nTesting 3-letter words false recall:');
['cat', 'run', 'box', 'red', 'zen'].forEach(word => {
  const res = fuzzySearch(word, GAMES_DATABASE);
  console.log(`  Query "${word}": ${res.length} matches (${(res.length / GAMES_DATABASE.length * 100).toFixed(0)}%)`);
});

console.log('\nTesting typos:');
['cybr', 'tetrs', 'drfit'].forEach(typo => {
  const res = fuzzySearch(typo, GAMES_DATABASE);
  console.log(`  Query "${typo}": ${res.length} matches. Top: ${res[0]?.game.title}`);
});
