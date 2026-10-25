/**
 * Predictive Pre-Fetcher
 * Uses IntersectionObserver to silently fetch game index.html files 
 * when their cards are visible in the viewport, leveraging the Service Worker cache 
 * to achieve zero-latency loads when the user clicks them.
 * Also provides automated 1-click & background synchronization for the full 50-game Offline Arcade Vault.
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';

export class Prefetcher {
  static init() {
    if (!('IntersectionObserver' in window)) return;

    this.prefetchedUrls = new Set();
    
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const anchor = entry.target.closest('a[data-link]');
          if (anchor) {
            const url = anchor.getAttribute('href');
            if (url && url.startsWith('/game/')) {
              const gameId = url.split('/').pop();
              this.prefetchGame(gameId);
              // Stop observing once prefetched
              this.observer.unobserve(entry.target);
            }
          }
        }
      });
    }, {
      rootMargin: '100px 0px', // Fetch slightly before they scroll into view
      threshold: 0.1
    });
  }

  static observe(elements) {
    if (!this.observer) this.init();
    if (!this.observer) return;

    elements.forEach(el => {
      this.observer.observe(el);
    });
  }

  static async prefetchGame(gameId) {
    const url = `/games/active/${gameId}/index.html`;
    
    if (this.prefetchedUrls.has(url)) return;
    this.prefetchedUrls.add(url);

    try {
      // Use low priority fetch to not disrupt main thread UI
      await fetch(url, { priority: 'low' });
      // The Service Worker (sw.js) intercepts this GET request and caches it.
      if (import.meta.env?.DEV) {
        console.log(`[ Prefetcher ] Successfully pre-cached: ${gameId}`);
      }
    } catch (e) {
      // Ignore errors (e.g. offline)
    }
  }

  /**
   * Dispatches bounded concurrency pre-caching message to Service Worker for all games in catalog
   */
  static syncAllGames(games = GAMES_DATABASE) {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (navigator.connection && navigator.connection.saveData) return;

    const urls = (games || []).map(g => g.src || `/games/active/${g.id}/index.html`);
    urls.push('/games/shared/vendor/matter.min.js');
    urls.push('/games/shared/nexora-sdk.js');
    urls.push('/games/shared/protocol.js');
    urls.push('/games/shared/nexora-audio.js');
    urls.push('/games/shared/nexora-juice.js');
    urls.push('/games/shared/nexora-touch.js');
    const uniqueUrls = Array.from(new Set(urls));

    const post = (sw) => {
      if (sw && typeof sw.postMessage === 'function') {
        sw.postMessage({
          type: 'PRECACHE_ALL_GAMES',
          urls: uniqueUrls
        });
      }
    };

    if (navigator.serviceWorker.controller) {
      post(navigator.serviceWorker.controller);
    } else {
      navigator.serviceWorker.ready.then(reg => {
        post(reg.active || navigator.serviceWorker.controller);
      });
    }
  }
}
