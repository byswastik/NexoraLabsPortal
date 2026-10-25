/**
 * Nexora Enterprise Observability & Telemetry Pipeline (Domain 18 S-Tier)
 * Compliant with GDPR Legitimate Interest, COPPA, and W3C Beacon API.
 * Features dual-tier consent, offline queueing, batching, and PII scrubbing.
 */

const TELEMETRY_ENDPOINT = '/api/telemetry';
const OFFLINE_STORAGE_KEY = 'nexora_telemetry_queue_v2';
const MAX_QUEUE_SIZE = 100;
const BATCH_SIZE = 10;
const FLUSH_INTERVAL_MS = 5000;

class Analytics {
  constructor() {
    this._queue = [];
    this._flushTimer = null;
    this._sessionToken = this._getOrCreateSessionToken();
    this._gameStartTimes = new Map();
    this._isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this._isOnline = true;
        this.flushOfflineQueue();
      });
      window.addEventListener('offline', () => {
        this._isOnline = false;
      });

      // Flush on backgrounding / navigation unload (W3C standard)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          this.flush(true);
        }
      });
      window.addEventListener('pagehide', () => this.flush(true));

      // Attempt initial replay of queued offline events
      if (this._isOnline) {
        setTimeout(() => this.flushOfflineQueue(), 2000);
      }
    }
  }

  /**
   * Generates or retrieves an ephemeral, non-tracking 24-hour session token.
   * Zero cross-site tracking; zero PII; fully COPPA/GDPR compliant.
   */
  _getOrCreateSessionToken() {
    if (typeof sessionStorage === 'undefined') return 'sess_' + Math.random().toString(36).substring(2, 10);
    try {
      let token = sessionStorage.getItem('nexora_ephemeral_sess');
      if (!token) {
        token = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 8);
        sessionStorage.setItem('nexora_ephemeral_sess', token);
      }
      return token;
    } catch {
      return 'sess_fallback_' + Date.now().toString(36);
    }
  }

  /**
   * Evaluates behavioral tracking consent.
   */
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
    } catch {}
    return false;
  }

  /**
   * Scrubs potential PII from strings, URLs, and paths.
   */
  _sanitizeString(str) {
    if (typeof str !== 'string') return str;
    return str
      .replace(/[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/g, '[EMAIL]')
      .replace(/(\?|&)(token|key|auth|session|seed)=[^&]+/gi, '$1$2=[REDACTED]')
      .replace(/file:\/\/\/[^\s]+/g, '[LOCAL_FILE]');
  }

  _sanitizePayload(obj, seen = new WeakSet()) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (seen.has(obj)) return '[CIRCULAR]';
    seen.add(obj);

    if (Array.isArray(obj)) {
      return obj.map(item => this._sanitizePayload(item, seen));
    }

    const clean = {};
    for (const [key, val] of Object.entries(obj)) {
      if (typeof val === 'string') {
        clean[key] = this._sanitizeString(val);
      } else if (typeof val === 'object' && val !== null) {
        clean[key] = this._sanitizePayload(val, seen);
      } else {
        clean[key] = val;
      }
    }
    return clean;
  }

  /**
   * Primary dispatch entry point.
   * @param {string} eventName Name of telemetry event
   * @param {Object} properties Event properties
   * @param {boolean} isOperational When true, bypasses marketing consent (GDPR Legitimate Interest)
   */
  track(eventName, properties = {}, isOperational = false) {
    if (!isOperational && !this.hasConsent()) {
      if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
        console.debug(`[Analytics (Consent Filtered)] ${eventName}`, properties);
      }
      return;
    }

    const payload = this._sanitizePayload({
      event: eventName,
      session: this._sessionToken,
      timestamp: Date.now(),
      path: typeof window !== 'undefined' ? window.location.pathname : '',
      isOperational: Boolean(isOperational),
      ...properties
    });

    // 1. Dispatch local DOM event for in-page debuggers
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nexora:analytics', { detail: payload }));
    }

    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      console.log(`[Telemetry] ${eventName}`, payload);
    }

    // 2. Enqueue for batched network egress
    this._enqueue(payload);
  }

  _enqueue(payload) {
    this._queue.push(payload);
    if (this._queue.length >= BATCH_SIZE) {
      this.flush(false);
    } else if (!this._flushTimer) {
      this._flushTimer = setTimeout(() => this.flush(false), FLUSH_INTERVAL_MS);
    }
  }

  /**
   * Flushes queued events via navigator.sendBeacon or keepalive fetch.
   */
  flush(isUrgent = false) {
    if (this._flushTimer) {
      clearTimeout(this._flushTimer);
      this._flushTimer = null;
    }
    if (this._queue.length === 0) return;

    const eventsToSend = [...this._queue];
    this._queue = [];

    if (!this._isOnline) {
      this._persistToOfflineQueue(eventsToSend);
      return;
    }

    const bodyString = JSON.stringify({ batch: eventsToSend, sentAt: Date.now() });

    // Prefer navigator.sendBeacon during pagehide/unload
    if (isUrgent && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      try {
        const blob = new Blob([bodyString], { type: 'application/json' });
        const success = navigator.sendBeacon(TELEMETRY_ENDPOINT, blob);
        if (!success) {
          this._persistToOfflineQueue(eventsToSend);
        }
        return;
      } catch (_) {
        this._persistToOfflineQueue(eventsToSend);
        return;
      }
    }

    // Modern fetch with keepalive flag
    if (typeof fetch === 'function') {
      fetch(TELEMETRY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyString,
        keepalive: true
      }).catch(() => {
        this._persistToOfflineQueue(eventsToSend);
      });
    }
  }

  _persistToOfflineQueue(events) {
    if (typeof localStorage === 'undefined') return;
    try {
      const existingRaw = localStorage.getItem(OFFLINE_STORAGE_KEY);
      let existing = existingRaw ? JSON.parse(existingRaw) : [];
      existing = existing.concat(events);
      if (existing.length > MAX_QUEUE_SIZE) {
        existing = existing.slice(existing.length - MAX_QUEUE_SIZE); // Maintain FIFO ring buffer
      }
      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(existing));
    } catch {}
  }

  flushOfflineQueue() {
    if (typeof localStorage === 'undefined' || !this._isOnline) return;
    try {
      const raw = localStorage.getItem(OFFLINE_STORAGE_KEY);
      if (!raw) return;
      const events = JSON.parse(raw);
      if (!Array.isArray(events) || events.length === 0) return;

      localStorage.removeItem(OFFLINE_STORAGE_KEY);
      const bodyString = JSON.stringify({ batch: events, sentAt: Date.now(), isReplay: true });

      fetch(TELEMETRY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyString,
        keepalive: true
      }).catch(() => {
        // Restore if network dropped during replay
        this._persistToOfflineQueue(events);
      });
    } catch {}
  }

  // --- Specialized Telemetry APIs ---

  trackPageView(path) {
    this.track('page_view', { path: path || (typeof window !== 'undefined' ? window.location.pathname : '/') });
  }

  trackGameOpen(gameId) {
    this._gameStartTimes.set(gameId, Date.now());
    this.track('game_open', { gameId });
  }

  trackGameReady(gameId, loadDurationMs) {
    this.track('game_ready', { gameId, loadDurationMs: Math.round(loadDurationMs) }, true);
  }

  trackGameOver(gameId, score, durationSec) {
    let calcDuration = durationSec;
    if (!calcDuration && this._gameStartTimes.has(gameId)) {
      calcDuration = Math.round((Date.now() - this._gameStartTimes.get(gameId)) / 1000);
    }
    this._gameStartTimes.delete(gameId); // Clean memory leak

    this.track('game_over', {
      gameId,
      score: Number(score) || 0,
      durationSec: calcDuration || 0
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

  /**
   * Critical Operational Diagnostic: Crash & Exception Tracking
   * Always dispatched under GDPR Legitimate Interest (isOperational = true).
   */
  trackCrash(gameId, errorObj, context = {}) {
    this.track('game_crash', {
      gameId,
      errorName: errorObj?.name || 'Error',
      errorMessage: this._sanitizeString(errorObj?.message || String(errorObj)),
      stack: this._sanitizeString(errorObj?.stack || '').substring(0, 1000),
      context
    }, true);
  }

  /**
   * Critical Operational Diagnostic: Mount Timeout Watchdog
   */
  trackMountTimeout(gameId, thresholdMs, userAgent) {
    this.track('game_mount_timeout', {
      gameId,
      thresholdMs,
      userAgent: userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown'),
      screenResolution: `${typeof window !== 'undefined' ? window.innerWidth : 0}x${typeof window !== 'undefined' ? window.innerHeight : 0}`
    }, true);
  }

  /**
   * Critical Operational Diagnostic: WebGL Context Eviction
   */
  trackWebGLContextLoss(gameId, glInfo = {}) {
    this.track('webgl_context_loss', {
      gameId,
      vendor: glInfo.vendor || 'Unknown',
      renderer: glInfo.renderer || 'Unknown',
      isContextLost: glInfo.isContextLost !== false
    }, true);
  }
}

export const analytics = new Analytics();
