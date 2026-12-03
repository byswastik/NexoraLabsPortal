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
    if (this._initialized) return;
    this._initialized = true;
    this.prefetchedUrls = new Set();
    this.concurrencyLimit = 2;
    this.activeFetches = 0;
    this.queue = [];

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
              this.enqueuePrefetch(gameId);
              // Stop observing once prefetched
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
    });
  }

  static prefetchGame(gameId) {
    this.enqueuePrefetch(gameId);
  }

  static enqueuePrefetch(gameId) {
    if (!gameId) return;
    const url = `/games/active/${gameId}/index.html`;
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
      
      fetch(url, { priority: 'low' })
        .then((res) => {
          if (res && res.ok) {
            const match = url.match(/\/games\/active\/([^/]+)\//);
            if (match && match[1]) {
              try {
                if (typeof localStorage !== 'undefined') {
                  localStorage.setItem(`nexora_cached_${match[1]}`, 'true');
                }
              } catch (_) {}
            }
          }
          if (import.meta.env?.DEV) {
            console.log(`[ Prefetcher ] Successfully pre-cached: ${url}`);
          }
        })
        .catch(() => {})
        .finally(() => {
          this.activeFetches = Math.max(0, (this.activeFetches || 1) - 1);
          this.processQueue();
        });
    }
  }

  /**
   * Dispatches bounded concurrency pre-caching message to Service Worker for all games in catalog
   */
  static syncAllGames(games = GAMES_DATABASE, { force = false } = {}) {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (navigator.connection && navigator.connection.saveData) return;
    if (this._vaultSyncStarted && !force) return;
    this._vaultSyncStarted = true;

    const urls = (games || []).map(g => g.src || `/games/active/${g.id}/index.html`);
    urls.push('/games/shared/vendor/matter.min.js');
    urls.push('/games/shared/nexora-sdk.js');
    urls.push('/games/shared/protocol.js');
    urls.push('/games/shared/nexora-audio.js');
    urls.push('/games/shared/nexora-juice.js');
    urls.push('/games/shared/nexora-touch.js');
    urls.push('/games/shared/nexora-engine.js');
    urls.push('/games/shared/nexora-game-ui.css');
    urls.push('/vendor/three.module.min.js');
    urls.push('/vendor/GLTFLoader.js');
    urls.push('/vendor/pixi.min.mjs');
    urls.push('/vendor/rapier2d-compat.mjs');
    urls.push('/vendor/rapier3d-compat.mjs');
    urls.push('/games/active/neon-drift-3d/touge-webgl.mjs');
    urls.push('/games/active/neon-drift-3d/assets/ae86-coupe.glb');
    urls.push('/games/active/neon-drift-3d/assets/gt-proto.glb');
    urls.push('/games/active/neon-drift-3d/assets/alpine-props.glb');
    urls.push('/games/active/neon-knight/aegis-pixi.mjs');
    urls.push('/games/active/draw-to-smash/smash-rapier2d.mjs');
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
