/**
 * Fetches a game's page a moment before it is wanted, so it opens at once: the first few cards in
 * view, and any card the pointer reaches. Not every card on the page: that would be most of a
 * megabyte for someone who only came to look. Nothing is fetched ahead on data saver or slow lines.
 */

const LOOK_AHEAD = { fine: 6, coarse: 3 };
const PATIENCE_MS = 12000;

export class Prefetcher {
  static init() {
    if (this._initialized) return;
    this._initialized = true;
    this.prefetchedUrls = new Set();
    this.concurrencyLimit = 2;
    this.activeFetches = 0;
    this.queue = [];
    const coarse = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    this.lookAhead = coarse ? LOOK_AHEAD.coarse : LOOK_AHEAD.fine;

    // Respect user data preferences & slow connections (DEF-BOOT-08)
    if (typeof navigator !== 'undefined') {
      if (navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType || ''))) {
        return; // Abort automatic speculative prefetching on cellular/metered connections
      }
    }

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const anchor = entry.target.closest('a[data-link]') || entry.target.querySelector?.('a[data-link]');
          if (anchor) {
            const url = anchor.getAttribute('href');
            if (url && url.startsWith('/game/')) {
              const gameId = url.split('/').filter(Boolean).pop();
              if (this.lookAhead > 0) {
                this.lookAhead -= 1;
                this.enqueuePrefetch(gameId);
              }
              this.observer.unobserve(entry.target);
            }
          }
        }
      });
    }, {
      rootMargin: '40px 0px', // Tighter bound avoids premature network firing
      threshold: 0.2
    });
  }

  static observe(elements) {
    if (!this._initialized) this.init();
    if (!this.observer) return;

    elements.forEach(el => {
      this.observer.observe(el);
      const link = el.matches?.('a[href^="/game/"]') ? el : el.querySelector?.('a[href^="/game/"]');
      const id = link?.getAttribute('href').split(/[/?#]/).filter(Boolean).pop();
      if (!id) return;
      const wanted = () => this.enqueuePrefetch(id);
      el.addEventListener('pointerenter', wanted, { once: true, passive: true });
      el.addEventListener('focusin', wanted, { once: true, passive: true });
    });
  }

  static prefetchGame(gameId) {
    this.enqueuePrefetch(gameId);
  }

  static enqueuePrefetch(gameId) {
    if (gameId) this.enqueueUrl(`/games/active/${gameId}/index.html`);
  }

  static enqueueUrl(url) {
    if (!this.prefetchedUrls) this.prefetchedUrls = new Set();
    if (this.prefetchedUrls.has(url)) return;
    this.prefetchedUrls.add(url);
    if (!this.queue) this.queue = [];
    this.queue.push(url);
    this.processQueue();
  }

  static processQueue() {
    if (!this.queue) this.queue = [];
    const limit = this.concurrencyLimit || 2;
    while ((this.activeFetches || 0) < limit && this.queue.length > 0) {
      const url = this.queue.shift();
      this.activeFetches = (this.activeFetches || 0) + 1;
      
      // Read to the end: a browser may stop a download nobody reads, and keep its line busy.
      // One that gets nowhere is given up, or it would hold that line when the player opens the game.
      const stop = typeof AbortController === 'function' ? new AbortController() : null;
      const patience = stop ? setTimeout(() => stop.abort(), PATIENCE_MS) : 0;
      fetch(url, { priority: 'low', ...(stop ? { signal: stop.signal } : {}) })
        .then((res) => res?.arrayBuffer?.())
        .catch(() => {})
        .finally(() => {
          clearTimeout(patience);
          this.activeFetches = Math.max(0, (this.activeFetches || 1) - 1);
          this.processQueue();
        });
    }
  }
}
