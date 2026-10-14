/**
 * Predictive Pre-Fetcher
 * Uses IntersectionObserver to silently fetch game index.html files 
 * when their cards are visible in the viewport, leveraging the Service Worker cache 
 * to achieve zero-latency loads when the user clicks them.
 */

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
}
