/**
 * Nexora Smart Recommendation Engine
 * Tracks user category affinity to personalize game feeds.
 */

export class RecommendationEngine {
  /**
   * Records that a user played a game of a specific category.
   * @param {string} category 
   */
  static recordPlay(category) {
    if (!category) return;
    try {
      let affinityStr = localStorage.getItem('nexora_category_affinity');
      let affinity = affinityStr ? JSON.parse(affinityStr) : {};
      
      affinity[category] = (affinity[category] || 0) + 1;
      
      localStorage.setItem('nexora_category_affinity', JSON.stringify(affinity));
    } catch (e) {
      console.warn('Could not record category affinity', e);
    }
  }

  /**
   * Sorts an array of games based on the user's category affinity.
   * @param {Array} games 
   * @returns {Array} Sorted array
   */
  static sortGamesByAffinity(games) {
    try {
      let affinityStr = localStorage.getItem('nexora_category_affinity');
      if (!affinityStr) return games; // No data yet, return as is
      
      let affinity = JSON.parse(affinityStr);
      
      // Sort games: highest affinity category first
      return [...games].sort((a, b) => {
        const scoreA = affinity[a.category] || 0;
        const scoreB = affinity[b.category] || 0;
        return scoreB - scoreA; // Descending
      });
    } catch (e) {
      return games;
    }
  }

  /**
   * Returns a dynamic "Trending Now" list using a daily hash algorithm
   * to simulate global popularity shifts without a real backend.
   * @param {Array} games 
   * @returns {Array} Trending games
   */
  static getTrendingGames(games) {
    const today = new Date().toDateString();
    return [...games].map(game => {
      let hash = 0;
      const str = game.id + today;
      for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
      }
      // Add a slight boost if it's newly added (last 10 items in DB)
      const isNew = games.indexOf(game) > games.length - 10 ? 5000 : 0;
      return { game, score: (Math.abs(hash) % 10000) + isNew };
    }).sort((a, b) => b.score - a.score).map(item => item.game);
  }
}

// Global hook for iframe postMessage
window.recordGamePlay = function(category) {
  RecommendationEngine.recordPlay(category);
};
