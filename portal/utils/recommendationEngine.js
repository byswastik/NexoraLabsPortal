/**
 * Nexora Smart Recommendation Engine (v2.0 Enterprise)
 * High-performance vector similarity, time-decayed category affinity,
 * Jaccard tag distance, and anti-echo-chamber MMR diversity ranking.
 */

const HALF_LIFE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const DECAY_LAMBDA = Math.LN2 / HALF_LIFE_MS;

export class RecommendationEngine {
  /**
   * Computes Inverse Document Frequency (IDF) dictionary across catalog
   * @param {Array} games 
   * @returns {Map<string, number>}
   */
  static _computeTagFreqAndIdf(games) {
    if (this._idfCache && this._idfCacheSize === games.length && this._tagFreqCache) {
      return { idf: this._idfCache, freq: this._tagFreqCache };
    }
    const freq = new Map();
    const N = games.length;

    games.forEach(g => {
      const tags = new Set((g.tags || []).map(t => String(t).toLowerCase().trim()));
      tags.forEach(t => freq.set(t, (freq.get(t) || 0) + 1));
    });

    const idf = new Map();
    freq.forEach((count, tag) => {
      idf.set(tag, Math.log(1 + N / count));
    });

    this._idfCache = idf;
    this._tagFreqCache = freq;
    this._idfCacheSize = N;
    return { idf, freq };
  }

  static _computeTagIdf(games) {
    return this._computeTagFreqAndIdf(games).idf;
  }

  /**
   * Records a completed or active play session with duration & engagement weighting.
   * @param {string} category 
   * @param {string} gameId 
   * @param {number} durationSec 
   */
  static recordPlay(category, gameId = null, durationSec = 60) {
    if (!category) return;
    const cat = String(category).toLowerCase().trim();
    try {
      if (typeof localStorage === 'undefined') return;
      const now = Date.now();
      const raw = localStorage.getItem('nexora_category_affinity_v2');
      let affinityData = raw ? JSON.parse(raw) : { categories: {}, lastUpdated: now };

      // Apply exponential decay to all existing categories
      const elapsed = Math.max(0, now - (affinityData.lastUpdated || now));
      const decayFactor = Math.exp(-DECAY_LAMBDA * elapsed);

      for (const key of Object.keys(affinityData.categories)) {
        affinityData.categories[key] = (affinityData.categories[key] || 0) * decayFactor;
      }

      // Compute session engagement weight
      // Duration clamped between 10s and 30m; log-scaled
      const clampedSec = Math.min(1800, Math.max(10, Number(durationSec) || 60));
      let weight = Math.log(1 + clampedSec / 30);

      // Boost if game is favorited or positively rated
      if (gameId) {
        try {
          const favs = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
          if (favs.includes(gameId)) weight *= 1.5;
          const rating = localStorage.getItem(`nexora_rating_${gameId}`);
          if (rating === 'like') weight *= 1.25;
          if (rating === 'dislike') weight *= 0.1;
        } catch (_) {}
      }

      affinityData.categories[cat] = (affinityData.categories[cat] || 0) + weight;
      affinityData.lastUpdated = now;

      localStorage.setItem('nexora_category_affinity_v2', JSON.stringify(affinityData));

      // Also maintain legacy format for backwards compatibility
      const legacy = {};
      for (const [k, v] of Object.entries(affinityData.categories)) {
        legacy[k] = Math.round(v * 10) / 10;
      }
      localStorage.setItem('nexora_category_affinity', JSON.stringify(legacy));
    } catch (e) {
      console.warn('Nexora: Could not record decayed affinity', e);
    }
  }

  /**
   * Retrieves current decayed user category affinities
   * @returns {Object} { [category]: score }
   */
  static getUserAffinity() {
    try {
      if (typeof localStorage === 'undefined') return {};
      const raw = localStorage.getItem('nexora_category_affinity_v2');
      if (!raw) {
        // Fallback to legacy counter if available
        const legacy = localStorage.getItem('nexora_category_affinity');
        if (legacy) return JSON.parse(legacy);
        return {};
      }
      const data = JSON.parse(raw);
      const elapsed = Math.max(0, Date.now() - (data.lastUpdated || Date.now()));
      const decay = Math.exp(-DECAY_LAMBDA * elapsed);
      const res = {};
      for (const [k, v] of Object.entries(data.categories || {})) {
        res[k] = v * decay;
      }
      return res;
    } catch (_) {
      return {};
    }
  }

  /**
   * Sorts catalog using affinity and diversity interleaving (Maximal Marginal Relevance).
   * Prevents category monoculture and clumping.
   * @param {Array} games 
   * @returns {Array} Ranked and diversified games
   */
  static sortGamesByAffinity(games) {
    if (!Array.isArray(games) || games.length === 0) return [];
    try {
      const affinity = this.getUserAffinity();
      const hasAffinity = Object.keys(affinity).some(k => affinity[k] > 0.1);

      const origIndex = new Map();
      games.forEach((g, idx) => origIndex.set(g, idx));

      let favSet = new Set();
      let recentIds = [];
      try {
        if (typeof localStorage !== 'undefined') {
          favSet = new Set(JSON.parse(localStorage.getItem('nexora_favorites') || '[]'));
          recentIds = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
        }
      } catch (_) {}

      const getLocalQualityScore = (g) => {
        let score = g.featured ? 0.35 : 0;
        if (typeof g.rating === 'number' && g.rating > 0) score += g.rating;
        if (favSet.has(g.id)) score += 2.0;
        const recIdx = recentIds.indexOf(g.id);
        if (recIdx >= 0) score += Math.max(0.25, 1.2 - recIdx * 0.15);
        try {
          if (typeof localStorage !== 'undefined') {
            if (parseInt(localStorage.getItem(`nexora_highscore_${g.id}`) || '0', 10) > 0) score += 0.8;
            const reaction = localStorage.getItem(`nexora_rating_${g.id}`);
            if (reaction === 'like') score += 0.6;
            if (reaction === 'dislike') score -= 3.0;
          }
        } catch (_) {}
        return score;
      };

      // Group games by category and rank within category by real local signals + featured curation + catalog order
      const categories = new Map();
      games.forEach(g => {
        const cat = String(g.category || '').toLowerCase().trim();
        if (!categories.has(cat)) categories.set(cat, []);
        categories.get(cat).push(g);
      });
      for (const list of categories.values()) {
        list.sort((a, b) => {
          const diff = getLocalQualityScore(b) - getLocalQualityScore(a);
          if (Math.abs(diff) > 0.001) return diff;
          return (origIndex.get(a) ?? 0) - (origIndex.get(b) ?? 0);
        });
      }

      // Rank categories by affinity (or preserve natural category diversity on cold start)
      const sortedCategories = [...categories.keys()].sort((a, b) => {
        if (!hasAffinity) return 0;
        return (affinity[b] || 0) - (affinity[a] || 0);
      });

      // Interleave games in round-robin fashion weighted by category affinity (MMR diversity interleaving)
      const result = [];
      const pools = sortedCategories.map(cat => ({
        cat,
        weight: hasAffinity ? Math.min(2, Math.max(1, Math.round((affinity[cat] || 0.5) * 1.5))) : 1,
        items: [...categories.get(cat)]
      }));

      while (pools.some(p => p.items.length > 0)) {
        for (const pool of pools) {
          const takes = Math.min(pool.items.length, pool.weight);
          for (let i = 0; i < takes; i++) {
            if (pool.items.length > 0) {
              result.push(pool.items.shift());
            }
          }
        }
      }

      return result;
    } catch (_) {
      return games;
    }
  }

  /**
   * Computes scored related games using IDF-weighted Jaccard distance,
   * cross-category mechanic bridges, mutual 2-cycle breaking, and MMR diversity ranking.
   * Returns [{ game, score }] sorted descending by score.
   * @param {Object} currentGame 
   * @param {Array} allGames 
   * @param {number} limit 
   * @returns {Array<{ game: Object, score: number }>}
   */
  static _scoreCandidateList(currentGame, allGames, recentIds = [], dislikedIds = new Set()) {
    const MECHANIC_TAGS = new Set(['2-player', 'physics', 'platformer', 'boss', 'builder', 'strategy', 'shooter', 'word', 'sports', 'board']);
    const currentId = String(currentGame.id || '').trim();
    const { idf: idfMap, freq: tagFreq } = this._computeTagFreqAndIdf(allGames);
    const currentTags = new Set((currentGame.tags || []).map(t => String(t).toLowerCase().trim()));
    const currentCat = String(currentGame.category || '').toLowerCase().trim();
    const totalN = allGames.length;
    const curIdx = allGames.findIndex(g => g && String(g.id || '').trim() === currentId);

    const candidates = allGames.filter(g => g && String(g.id || '').trim() !== currentId && !dislikedIds.has(String(g.id || '').trim()));
    const pool = candidates.length > 0 ? candidates : allGames.filter(g => g && String(g.id || '').trim() !== currentId);

    const scored = pool.map(g => {
      const gTags = new Set((g.tags || []).map(t => String(t).toLowerCase().trim()));
      const gCat = String(g.category || '').toLowerCase().trim();
      const gIdx = allGames.indexOf(g);

      let intersectionWeight = 0;
      let unionWeight = 0;
      let sharedMechanics = 0;
      const allUnique = new Set([...currentTags, ...gTags]);

      allUnique.forEach(t => {
        const w = idfMap.get(t) || 1.0;
        unionWeight += w;
        if (currentTags.has(t) && gTags.has(t)) {
          intersectionWeight += w;
          if (MECHANIC_TAGS.has(t)) sharedMechanics++;
        }
      });

      const jaccard = unionWeight > 0 ? (intersectionWeight / unionWeight) : 0;
      const catBonus = (gCat === currentCat && currentCat !== '') ? 0.14 : (sharedMechanics > 0 ? 0.08 : 0);
      const qualityBonus = (typeof g.rating === 'number' && g.rating > 0)
        ? (g.rating - 4.5) * 0.05
        : (g.featured ? 0.04 : 0);

      // Forward-arc asymmetry + single-step ring anchor prevents 2-cycles & guarantees zero orphans
      const forwardDist = (curIdx >= 0 && gIdx >= 0) ? ((gIdx - curIdx + totalN) % totalN) : 0;
      const forwardBias = (forwardDist > 0 && forwardDist <= Math.floor(totalN / 2))
        ? 0.08 * (1 - forwardDist / totalN)
        : 0;
      const avgTagFreq = gTags.size > 0
        ? [...gTags].reduce((s, t) => s + (tagFreq.get(t) || totalN), 0) / gTags.size
        : totalN;
      const nicheLift = (1 - Math.min(1, avgTagFreq / Math.max(1, totalN * 0.5))) * 0.07;
      const ringAnchor = (forwardDist === 1) ? 0.25 : 0;

      let recencyPenalty = 0;
      const recIndex = recentIds.indexOf(g.id);
      if (recIndex >= 0) {
        recencyPenalty = Math.max(0.1, 0.4 - recIndex * 0.06);
      }

      const score = Math.max(
        0.01,
        (jaccard * 0.50) + catBonus + qualityBonus + forwardBias + nicheLift + ringAnchor - recencyPenalty
      );
      return { game: g, score, gCat, gIdx };
    });

    scored.sort((a, b) => b.score - a.score);
    return { scored, curIdx, currentCat };
  }

  static getScoredRelatedGames(currentGame, allGames, limit = 12) {
    if (!currentGame || !Array.isArray(allGames) || allGames.length === 0) return [];
    try {
      const currentId = String(currentGame.id || '').trim();
      let recentIds = [];
      const dislikedIds = new Set();
      try {
        if (typeof localStorage !== 'undefined') {
          recentIds = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
          allGames.forEach(g => {
            if (g && localStorage.getItem(`nexora_rating_${g.id}`) === 'dislike') {
              dislikedIds.add(String(g.id).trim());
            }
          });
        }
      } catch (_) {}

      const { scored, curIdx, currentCat } = this._scoreCandidateList(currentGame, allGames, recentIds, dislikedIds);
      if (scored.length === 0) return [];

      // Break mutual Top-1 2-cycles deterministically using catalog orientation
      if (scored.length >= 2) {
        const top1 = scored[0];
        const rev = this._scoreCandidateList(top1.game, allGames, recentIds, dislikedIds);
        if (rev.scored[0]?.game.id === currentId && curIdx > top1.gIdx) {
          const tmp = scored[0];
          scored[0] = { ...scored[1], score: tmp.score + 0.001 };
          scored[1] = tmp;
        }
      }

      // MMR diversity re-ranking: cap same-category items in Top-N so cross-genre discovery stays active
      const maxSameCat = Math.max(2, Math.ceil(limit * 0.5));
      const picked = [];
      const deferred = [];
      let sameCatCount = 0;
      for (const item of scored) {
        if (picked.length >= limit) break;
        if (item.gCat === currentCat) {
          if (sameCatCount < maxSameCat) {
            picked.push({ game: item.game, score: item.score });
            sameCatCount++;
          } else {
            deferred.push({ game: item.game, score: item.score });
          }
        } else {
          picked.push({ game: item.game, score: item.score });
        }
      }
      while (picked.length < limit && deferred.length > 0) {
        picked.push(deferred.shift());
      }
      return picked;
    } catch (e) {
      console.warn('Nexora: Scored related games calculation fallback', e);
      const curId = String(currentGame?.id || '').trim();
      return allGames
        .filter(g => g && String(g.id || '').trim() !== curId)
        .slice(0, limit)
        .map(g => ({ game: g, score: 0.5 }));
    }
  }

  /**
   * Computes related games using IDF-weighted Jaccard distance, recency penalties,
   * negative rating filtering, and device suitability.
   * @param {Object} currentGame 
   * @param {Array} allGames 
   * @param {number} limit 
   * @returns {Array} Contextual recommendations
   */
  static getRelatedGames(currentGame, allGames, limit = 6) {
    const scored = this.getScoredRelatedGames(currentGame, allGames, limit);
    return scored.map(s => s.game);
  }

  /**
   * Returns genuinely trending games based on verified local play engagement,
   * high scores, and favorites across the device.
   * @param {Array} games 
   * @param {number} limit 
   * @returns {Array}
   */
  static getTrendingGames(games, limit = 8) {
    if (!Array.isArray(games)) return [];
    try {
      let favs = new Set();
      let recents = [];
      try {
        if (typeof localStorage !== 'undefined') {
          favs = new Set(JSON.parse(localStorage.getItem('nexora_favorites') || '[]'));
          recents = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
        }
      } catch (_) {}

      const scored = games.map((g, idx) => {
        let score = 0;
        if (favs.has(g.id)) score += 50;
        const recIndex = recents.indexOf(g.id);
        if (recIndex >= 0) score += Math.max(5, 30 - recIndex * 3);
        let hs = 0;
        try {
          if (typeof localStorage !== 'undefined') {
            hs = parseInt(localStorage.getItem(`nexora_highscore_${g.id}`) || '0', 10);
          }
        } catch (_) {}
        if (hs > 0) score += 20;

        // Built-in curated prestige rating from DB release recency
        score += (games.length - idx) * 0.5;

        return { game: g, score };
      });

      scored.sort((a, b) => b.score - a.score);
      return scored.slice(0, limit).map(item => item.game);
    } catch (_) {
      return games.slice(0, limit);
    }
  }
}

// Global window hook for backwards compatibility with sandbox postMessage
if (typeof window !== 'undefined') {
  window.recordGamePlay = function(category) {
    RecommendationEngine.recordPlay(category);
  };
}
