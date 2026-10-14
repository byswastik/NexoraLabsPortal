/**
 * Nexora Privacy-First Analytics Dispatcher (P1-40)
 * Cookieless, GDPR/CCPA compliant telemetry.
 * Only dispatches events when the user has granted analytics consent
 * (checked via window.NexoraConsent?.analytics or nexora_consent_v1).
 */

class Analytics {
  constructor() {
    this._sessionStartTime = Date.now();
    this._gameStartTimes = new Map();
  }

  hasConsent() {
    if (typeof window !== 'undefined' && window.NexoraConsent) {
      if (typeof window.NexoraConsent.hasConsent === 'function') {
        return window.NexoraConsent.hasConsent('analytics');
      }
      return Boolean(window.NexoraConsent.analytics);
    }
    try {
      const stored = localStorage.getItem('nexora_consent_v1');
      if (stored) {
        return Boolean(JSON.parse(stored).analytics);
      }
    } catch {
      // Default to false if consent unparsed or blocked
    }
    return false;
  }

  track(eventName, properties = {}) {
    if (!this.hasConsent()) {
      if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
        console.debug(`[Analytics (No Consent)] ${eventName}`, properties);
      }
      return;
    }

    const payload = {
      event: eventName,
      timestamp: Date.now(),
      path: typeof window !== 'undefined' ? window.location.pathname : '',
      ...properties
    };

    if (typeof window !== 'undefined') {
      // Dispatch DOM event for cookieless external telemetry tags (e.g. Cloudflare / Plausible)
      window.dispatchEvent(new CustomEvent('nexora:analytics', { detail: payload }));
    }

    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      console.log(`[Analytics] ${eventName}`, payload);
    }
  }

  trackPageView(path) {
    this.track('page_view', { path: path || (typeof window !== 'undefined' ? window.location.pathname : '/') });
  }

  trackGameOpen(gameId) {
    this._gameStartTimes.set(gameId, Date.now());
    this.track('game_open', { gameId });
  }

  trackGameReady(gameId, loadDurationMs) {
    this.track('game_ready', { gameId, loadDurationMs: Math.round(loadDurationMs) });
  }

  trackGameOver(gameId, score, durationSec) {
    this.track('game_over', { 
      gameId, 
      score: Number(score) || 0, 
      durationSec: Math.round(durationSec) || 0 
    });
  }

  trackGameRestart(gameId) {
    this.track('game_restart', { gameId });
  }

  trackFavorite(gameId, isFavorite) {
    this.track('game_favorite', { gameId, isFavorite });
  }

  trackShare(gameId, platform) {
    this.track('game_share', { gameId, platform });
  }

  trackAdEvent(type, slotId) {
    this.track('ad_' + type, { slotId });
  }
}

export const analytics = new Analytics();
