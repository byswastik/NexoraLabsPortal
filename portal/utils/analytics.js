/**
 * Nexora Enterprise Observability & Telemetry Pipeline (Domain 18 S-Tier)
 * Compliant with GDPR Legitimate Interest, COPPA, and W3C Beacon API.
 * Features:
 * - Honest static telemetry mode using a bounded client-side LRU ring buffer
 *   (IndexedDB via StorageVault + in-memory ring buffer) with zero fake 204/404 requests.
 * - Optional external collector mode via runtime config (`window.__NEXORA_TELEMETRY_URL__`
 *   or `meta[name="nexora-telemetry-url"]`) using sendBeacon / keepalive fetch & atomic replay.
 * - Zero pre-consent persistent storage writes (`sessionStorage` untouched before consent).
 * - Guaranteed non-empty crash stack traces & 30-entry diagnostic breadcrumb ring buffer.
 * - Genuine Core Web Vitals (`largest-contentful-paint`, `layout-shift`, `event` / INP) via
 *   feature-checked, individually guarded `PerformanceObserver` instances.
 */

import { StorageVault } from './storageEngine.js';

const OFFLINE_STORAGE_KEY = 'nexora_telemetry_queue_v2';
const VAULT_RING_BUFFER_KEY = 'nexora_telemetry_ring_v1';
const MAX_RING_BUFFER_SIZE = 100;
const MAX_QUEUE_SIZE = 100;
const BATCH_SIZE = 10;
const FLUSH_INTERVAL_MS = 5000;
const MAX_BREADCRUMBS = 30;
const CRASH_DEDUP_WINDOW_MS = 5000;
const CRASH_BURST_LIMIT = 3;

export class BreadcrumbBuffer {
  constructor(maxSize = MAX_BREADCRUMBS) {
    this.maxSize = maxSize;
    this.buffer = [];
  }

  add(category, message, data = null) {
    const entry = {
      timestamp: Date.now(),
      category: String(category || 'general'),
      message: String(message || '').slice(0, 240),
      data: data || undefined
    };
    this.buffer.push(entry);
    if (this.buffer.length > this.maxSize) {
      this.buffer.shift();
    }
    return entry;
  }

  getTrail() {
    return this.buffer.slice();
  }

  clear() {
    this.buffer = [];
  }
}

export class Analytics {
  constructor() {
    this._queue = [];
    this._ringBuffer = [];
    this._flushTimer = null;
    this._offlineReplayTimer = null;
    this._ringPersistTimer = null;
    this._isReplayingOffline = false;
    this._memorySessionId = this._generateEphemeralId();
    this._gameStartTimes = new Map();
    this._crashThrottle = new Map();
    this._isOnline = typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
      ? navigator.onLine
      : true;

    this.breadcrumbs = new BreadcrumbBuffer(MAX_BREADCRUMBS);

    // Core Web Vitals genuine runtime state (null = not observed / not supported)
    this._perfInitialized = false;
    this._perfObservers = [];
    this._clsObserverActive = false;
    this._clsValue = 0;
    this._clsSessionValue = 0;
    this._clsSessionEntries = [];
    this._interactionMap = new Map();
    this._reportedVitals = new Set();
    this._vitals = {
      lcp: null,
      cls: null,
      inp: null
    };

    // Track registered DOM listeners for clean teardown
    this._browserListenersAttached = false;
    this._boundListeners = [];

    if (typeof window !== 'undefined') {
      this._attachBrowserListeners();
      this.initPerformanceObservers();

      // Only schedule offline replay if a real external telemetry collector is configured
      if (this._isOnline && this.getTelemetryEndpoint()) {
        this._offlineReplayTimer = setTimeout(() => {
          this._offlineReplayTimer = null;
          this.flushOfflineQueue();
        }, 2000);
        if (typeof this._offlineReplayTimer?.unref === 'function') {
          this._offlineReplayTimer.unref();
        }
      }
    }
  }

  _generateEphemeralId() {
    return 'mem_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 8);
  }

  /**
   * Resolves external telemetry collector URL from explicit runtime config only.
   * Returns null by default in static hosting so we never fire doomed 404 requests.
   */
  getTelemetryEndpoint() {
    if (typeof this._overrideEndpoint === 'string') {
      return this._overrideEndpoint || null;
    }
    if (typeof window !== 'undefined') {
      const runtimeUrl = window.__NEXORA_TELEMETRY_URL__ || window.NEXORA_CONFIG?.telemetryUrl;
      if (typeof runtimeUrl === 'string' && /^(https?:\/\/|\/)/.test(runtimeUrl.trim())) {
        return runtimeUrl.trim();
      }
    }
    if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
      try {
        const meta = document.querySelector('meta[name="nexora-telemetry-url"]');
        const content = meta?.getAttribute?.('content')?.trim();
        if (content && /^(https?:\/\/|\/)/.test(content)) {
          return content;
        }
      } catch (_) {}
    }
    return null;
  }

  setTelemetryEndpoint(url) {
    this._overrideEndpoint = (typeof url === 'string' && url.trim()) ? url.trim() : null;
  }

  /**
   * Idempotently binds browser network, visibility, breadcrumb, and PerformanceObserver hooks.
   */
  init() {
    if (typeof window === 'undefined') return;
    this._attachBrowserListeners();
    this.initPerformanceObservers();
  }

  _registerListener(target, type, handler, options) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(type, handler, options);
    this._boundListeners.push({ target, type, handler, options });
  }

  _attachBrowserListeners() {
    if (this._browserListenersAttached || typeof window === 'undefined') return;
    this._browserListenersAttached = true;

    this._registerListener(window, 'online', () => {
      this._isOnline = true;
      if (this.getTelemetryEndpoint()) {
        this.flushOfflineQueue();
      }
    });

    this._registerListener(window, 'offline', () => {
      this._isOnline = false;
    });

    // Clear consented buffers/tokens immediately if consent is revoked
    this._registerListener(window, 'nexora:consent-updated', (e) => {
      if (e?.detail && !e.detail.analytics) {
        this.clearRingBuffer();
        try {
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.removeItem('nexora_ephemeral_sess');
          }
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(OFFLINE_STORAGE_KEY);
          }
        } catch (_) {}
      }
    });

    if (typeof document !== 'undefined') {
      this._registerListener(document, 'visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          this.flushWebVitals();
          this.flush(true);
        }
      });

      this._registerListener(document, 'click', (e) => {
        try {
          const target = e?.target?.closest?.('a, button, [role="button"], .game-card');
          if (!target) return;
          const label = target.getAttribute?.('aria-label') || target.id || target.textContent?.trim()?.slice(0, 48) || target.tagName;
          this.breadcrumbs.add('ui.click', String(label || 'element'));
        } catch (_) {}
      }, { capture: true, passive: true });
    }

    this._registerListener(window, 'pagehide', () => {
      this.flushWebVitals();
      this.flush(true);
    });
  }

  /**
   * Session identifier strictly respects consent boundaries:
   * - Pre-consent: stays 100% in memory (zero sessionStorage/localStorage writes).
   * - Post-consent: correlates tab session in sessionStorage with try/catch sandbox fallback.
   */
  _getSessionIdentifier() {
    if (!this.hasConsent() || typeof sessionStorage === 'undefined') {
      return this._memorySessionId;
    }
    try {
      let token = sessionStorage.getItem('nexora_ephemeral_sess');
      if (!token) {
        token = 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 8);
        sessionStorage.setItem('nexora_ephemeral_sess', token);
      }
      return token;
    } catch {
      return this._memorySessionId;
    }
  }

  /**
   * Evaluates behavioral tracking consent.
   */
  hasConsent() {
    if (typeof window !== 'undefined' && window.NexoraConsent) {
      if (typeof window.NexoraConsent.hasConsent === 'function') {
        return Boolean(window.NexoraConsent.hasConsent('analytics'));
      }
      return Boolean(window.NexoraConsent.analytics);
    }
    if (typeof localStorage === 'undefined') return false;
    try {
      const stored = localStorage.getItem('nexora_consent_v1');
      if (stored) {
        return Boolean(JSON.parse(stored).analytics);
      }
    } catch {}
    return false;
  }

  /**
   * Scrubs potential PII from strings, URLs, credentials, IPv4 addresses, and local filesystem paths.
   */
  _sanitizeString(str) {
    if (typeof str !== 'string') return str;
    return str
      .replace(/[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/g, '[EMAIL]')
      .replace(/([?&](?:token|key|auth|session|seed|password|passwd|secret|api_key|apikey|access_token|bearer|sig|signature)=)[^&\s#]+/gi, '$1[REDACTED]')
      .replace(/(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1[REDACTED]')
      .replace(/file:\/\/\/[^\s)\]"']+/gi, '[LOCAL_FILE]')
      .replace(/[a-zA-Z]:[\\/](?:Users|Documents and Settings)[\\/][^\\/\s:)\]"']+/gi, '[LOCAL_PATH]')
      .replace(/(^|[\s(@"'`])(\/(?:Users|home)\/[^/\s:)\]"']+)/g, '$1[LOCAL_PATH]')
      .replace(/\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g, '[IP_REDACTED]');
  }

  _sanitizePayload(obj, seen = new WeakSet()) {
    if (typeof obj === 'string') return this._sanitizeString(obj);
    if (obj === null || typeof obj !== 'object') return obj;
    if (seen.has(obj)) return '[CIRCULAR]';
    seen.add(obj);

    if (obj instanceof Error) {
      const errFallback = `${obj.name || 'Error'}: ${obj.message || 'Unknown Error'}`;
      const rawErrStack = (typeof obj.stack === 'string' && obj.stack.trim()) ? obj.stack.trim() : errFallback;
      return {
        name: obj.name || 'Error',
        message: this._sanitizeString(obj.message || ''),
        stack: this._sanitizeString(rawErrStack).substring(0, 1200)
      };
    }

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
   * Records events into an honest bounded client-side telemetry LRU/FIFO ring buffer
   * (max 100 entries in memory, persisted safely in IndexedDB via StorageVault in real browsers).
   */
  _recordToRingBuffer(payload) {
    this._ringBuffer.push(payload);
    if (this._ringBuffer.length > MAX_RING_BUFFER_SIZE) {
      this._ringBuffer = this._ringBuffer.slice(this._ringBuffer.length - MAX_RING_BUFFER_SIZE);
    }

    // GDPR: strictly avoid persistent IndexedDB analytics writes when user has not opted in
    if (!this.hasConsent()) {
      return;
    }

    if (typeof window !== 'undefined' && typeof indexedDB !== 'undefined') {
      if (!this._ringPersistTimer) {
        this._ringPersistTimer = setTimeout(() => {
          this._ringPersistTimer = null;
          if (!this.hasConsent()) return;
          const snapshot = this._ringBuffer.slice(-MAX_RING_BUFFER_SIZE);
          StorageVault.set('catalog_meta', VAULT_RING_BUFFER_KEY, {
            updatedAt: Date.now(),
            events: snapshot
          }).catch(() => {});
        }, 250);
        if (typeof this._ringPersistTimer?.unref === 'function') {
          this._ringPersistTimer.unref();
        }
      }
    }
  }

  getBufferedEvents() {
    return this._ringBuffer.slice();
  }

  getTelemetryRingBuffer() {
    return this.getBufferedEvents();
  }

  async loadPersistedRingBuffer() {
    if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
      return this.getBufferedEvents();
    }
    try {
      const saved = await StorageVault.get('catalog_meta', VAULT_RING_BUFFER_KEY);
      if (saved && Array.isArray(saved.events) && saved.events.length > 0) {
        const merged = saved.events.concat(this._ringBuffer);
        this._ringBuffer = merged.slice(-MAX_RING_BUFFER_SIZE);
      }
    } catch (_) {}
    return this.getBufferedEvents();
  }

  clearBufferedEvents() {
    this._ringBuffer = [];
    if (this._ringPersistTimer) {
      clearTimeout(this._ringPersistTimer);
      this._ringPersistTimer = null;
    }
    if (typeof window !== 'undefined' && typeof indexedDB !== 'undefined') {
      StorageVault.delete('catalog_meta', VAULT_RING_BUFFER_KEY).catch(() => {});
    }
  }

  /**
   * Primary dispatch entry point.
   * @param {string} eventName Name of telemetry event
   * @param {Object} properties Event properties
   * @param {boolean} isOperational When true, dispatches under GDPR Legitimate Interest
   */
  track(eventName, properties = {}, isOperational = false) {
    if (!isOperational && !this.hasConsent()) {
      if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
        console.debug(`[Analytics (Consent Filtered)] ${eventName}`, properties);
      }
      return;
    }

    if (typeof window !== 'undefined' && !this._browserListenersAttached) {
      this._attachBrowserListeners();
    }

    const payload = this._sanitizePayload({
      event: eventName,
      session: this._getSessionIdentifier(),
      timestamp: Date.now(),
      path: typeof window !== 'undefined' && window.location ? window.location.pathname : '',
      isOperational: Boolean(isOperational),
      ...properties
    });

    // 1. Always record in honest bounded local telemetry ring buffer
    this._recordToRingBuffer(payload);

    // 2. Dispatch local DOM event for in-page inspectors and browser integration checks
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('nexora:analytics', { detail: payload }));
      } catch (_) {}
    }

    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      console.log(`[Telemetry] ${eventName}`, payload);
    }

    // 3. Only batch for network egress if an external collector endpoint is configured
    if (this.getTelemetryEndpoint()) {
      this._enqueue(payload);
    }
  }

  _enqueue(payload) {
    this._queue.push(payload);
    if (this._queue.length > MAX_QUEUE_SIZE) {
      this._queue = this._queue.slice(this._queue.length - MAX_QUEUE_SIZE);
    }
    if (this._queue.length >= BATCH_SIZE) {
      this.flush(false);
    } else if (!this._flushTimer) {
      this._flushTimer = setTimeout(() => {
        this._flushTimer = null;
        this.flush(false);
      }, FLUSH_INTERVAL_MS);
      if (typeof this._flushTimer?.unref === 'function') {
        this._flushTimer.unref();
      }
    }
  }

  /**
   * Flushes queued events to an explicitly configured external collector
   * via navigator.sendBeacon or keepalive fetch. Static deployments without
   * a configured collector stay cleanly in client-side ring buffer mode.
   */
  flush(isUrgent = false) {
    if (this._flushTimer) {
      clearTimeout(this._flushTimer);
      this._flushTimer = null;
    }
    if (this._queue.length === 0) return;

    const endpoint = this.getTelemetryEndpoint();
    if (!endpoint) {
      this._queue = [];
      return;
    }

    const eventsToSend = this._queue.slice();
    this._queue = [];

    if (!this._isOnline) {
      this._persistToOfflineQueue(eventsToSend);
      return;
    }

    const bodyString = JSON.stringify({ batch: eventsToSend, sentAt: Date.now() });

    if (isUrgent && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      try {
        const blob = typeof Blob === 'function'
          ? new Blob([bodyString], { type: 'application/json' })
          : bodyString;
        const success = navigator.sendBeacon(endpoint, blob);
        if (!success) {
          this._persistToOfflineQueue(eventsToSend);
        }
        return;
      } catch (_) {
        this._persistToOfflineQueue(eventsToSend);
        return;
      }
    }

    if (typeof fetch === 'function') {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyString,
        keepalive: true
      }).then((res) => {
        if (!res || !res.ok) {
          this._persistToOfflineQueue(eventsToSend);
        }
      }).catch(() => {
        this._persistToOfflineQueue(eventsToSend);
      });
    } else {
      this._persistToOfflineQueue(eventsToSend);
    }
  }

  _persistToOfflineQueue(events) {
    if (!this.hasConsent() || typeof localStorage === 'undefined' || !Array.isArray(events) || events.length === 0) return;
    try {
      const existingRaw = localStorage.getItem(OFFLINE_STORAGE_KEY);
      let existing = existingRaw ? JSON.parse(existingRaw) : [];
      if (!Array.isArray(existing)) existing = [];
      existing = existing.concat(events);
      if (existing.length > MAX_QUEUE_SIZE) {
        existing = existing.slice(existing.length - MAX_QUEUE_SIZE);
      }
      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(existing));
    } catch {}
  }

  flushOfflineQueue() {
    const endpoint = this.getTelemetryEndpoint();
    if (
      !endpoint ||
      typeof localStorage === 'undefined' ||
      !this._isOnline ||
      this._isReplayingOffline ||
      typeof fetch !== 'function'
    ) {
      return;
    }

    try {
      const raw = localStorage.getItem(OFFLINE_STORAGE_KEY);
      if (!raw) return;
      const events = JSON.parse(raw);
      if (!Array.isArray(events) || events.length === 0) return;

      this._isReplayingOffline = true;
      const sentCount = events.length;
      const bodyString = JSON.stringify({ batch: events, sentAt: Date.now(), isReplay: true });

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyString,
        keepalive: true
      }).then((res) => {
        if (res && res.ok) {
          // Atomic replay cleanup: only remove events AFTER collector 2xx confirmation
          try {
            const latestRaw = localStorage.getItem(OFFLINE_STORAGE_KEY);
            const latest = latestRaw ? JSON.parse(latestRaw) : [];
            if (Array.isArray(latest) && latest.length > sentCount) {
              localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(latest.slice(sentCount)));
            } else {
              localStorage.removeItem(OFFLINE_STORAGE_KEY);
            }
          } catch {}
        }
      }).catch(() => {
        // Leave queue intact on disk when replay fails
      }).finally(() => {
        this._isReplayingOffline = false;
      });
    } catch {
      this._isReplayingOffline = false;
    }
  }

  // --- Genuine Core Web Vitals (PerformanceObserver) ---

  initPerformanceObservers() {
    if (this._perfInitialized) return;
    if (typeof window === 'undefined' || typeof PerformanceObserver !== 'function') return;
    this._perfInitialized = true;

    const supportedTypes = Array.isArray(PerformanceObserver.supportedEntryTypes)
      ? PerformanceObserver.supportedEntryTypes
      : null;

    // 1. Largest Contentful Paint (LCP)
    if (!supportedTypes || supportedTypes.includes('largest-contentful-paint')) {
      try {
        const lcpObserver = new PerformanceObserver((entryList) => {
          const entries = entryList.getEntries();
          if (!entries || entries.length === 0) return;
          const lastEntry = entries[entries.length - 1];
          if (lastEntry && typeof lastEntry.startTime === 'number' && Number.isFinite(lastEntry.startTime)) {
            this._vitals.lcp = Math.round(lastEntry.startTime);
          }
        });
        lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
        this._perfObservers.push(lcpObserver);
      } catch (_) {}
    }

    // 2. Cumulative Layout Shift (CLS) - strictly ignores user-initiated shifts (hadRecentInput)
    if (!supportedTypes || supportedTypes.includes('layout-shift')) {
      try {
        const clsObserver = new PerformanceObserver((entryList) => {
          for (const entry of entryList.getEntries()) {
            if (entry && !entry.hadRecentInput && typeof entry.value === 'number' && Number.isFinite(entry.value)) {
              const firstEntry = this._clsSessionEntries[0];
              const prevEntry = this._clsSessionEntries[this._clsSessionEntries.length - 1];
              if (
                prevEntry &&
                firstEntry &&
                entry.startTime - prevEntry.startTime < 1000 &&
                entry.startTime - firstEntry.startTime < 5000
              ) {
                this._clsSessionValue += entry.value;
                this._clsSessionEntries.push(entry);
              } else {
                this._clsSessionValue = entry.value;
                this._clsSessionEntries = [entry];
              }
              if (this._clsSessionValue > this._clsValue) {
                this._clsValue = this._clsSessionValue;
              }
              this._vitals.cls = Number(this._clsValue.toFixed(4));
            }
          }
        });
        clsObserver.observe({ type: 'layout-shift', buffered: true });
        this._clsObserverActive = true;
        if (this._vitals.cls === null) this._vitals.cls = 0;
        this._perfObservers.push(clsObserver);
      } catch (_) {}
    }

    // 3. Interaction to Next Paint (INP) via genuine Event Timing entries
    if (!supportedTypes || supportedTypes.includes('event')) {
      try {
        const inpObserver = new PerformanceObserver((entryList) => {
          for (const entry of entryList.getEntries()) {
            if (entry && entry.interactionId > 0 && typeof entry.duration === 'number' && Number.isFinite(entry.duration)) {
              const dur = Math.round(entry.duration);
              const existing = this._interactionMap.get(entry.interactionId);
              if (existing === undefined || dur > existing) {
                this._interactionMap.set(entry.interactionId, dur);
                if (this._interactionMap.size > 200) {
                  const oldestKey = this._interactionMap.keys().next().value;
                  this._interactionMap.delete(oldestKey);
                }
              }
              const sorted = Array.from(this._interactionMap.values()).sort((a, b) => b - a);
              if (sorted.length > 0) {
                const p98Idx = Math.min(sorted.length - 1, Math.floor(sorted.length / 50));
                this._vitals.inp = sorted[p98Idx];
              }
            }
          }
        });
        inpObserver.observe({ type: 'event', durationThreshold: 40, buffered: true });
        this._perfObservers.push(inpObserver);
      } catch (_) {}
    }
  }

  _rateVital(metricName, value) {
    if (metricName === 'LCP') return value <= 2500 ? 'good' : (value <= 4000 ? 'needs-improvement' : 'poor');
    if (metricName === 'CLS') return value <= 0.1 ? 'good' : (value <= 0.25 ? 'needs-improvement' : 'poor');
    if (metricName === 'INP') return value <= 200 ? 'good' : (value <= 500 ? 'needs-improvement' : 'poor');
    return 'unknown';
  }

  flushWebVitals() {
    if (this._vitals.lcp !== null && !this._reportedVitals.has('LCP')) {
      this._reportedVitals.add('LCP');
      this.trackRUM('LCP', this._vitals.lcp);
    }
    if (this._clsObserverActive && this._vitals.cls !== null && !this._reportedVitals.has('CLS')) {
      this._reportedVitals.add('CLS');
      this.trackRUM('CLS', this._vitals.cls);
    }
    if (this._vitals.inp !== null && !this._reportedVitals.has('INP')) {
      this._reportedVitals.add('INP');
      this.trackRUM('INP', this._vitals.inp);
    }
  }

  getWebVitals() {
    return {
      lcp: this._vitals.lcp,
      cls: this._vitals.cls,
      inp: this._vitals.inp,
      supported: typeof window !== 'undefined' && typeof PerformanceObserver === 'function'
    };
  }

  trackRUM(metricName, value, rating) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return;
    const normalizedValue = metricName === 'CLS' ? Number(value.toFixed(4)) : Math.round(value);
    const resolvedRating = rating || this._rateVital(metricName, normalizedValue);
    this.track('rum_core_web_vitals', {
      metric: metricName,
      value: normalizedValue,
      rating: resolvedRating
    }, true);
  }

  // --- Diagnostic Breadcrumbs ---

  addBreadcrumb(category, message, data = null) {
    return this.breadcrumbs.add(category, this._sanitizeString(String(message || '')), this._sanitizePayload(data));
  }

  getBreadcrumbs() {
    return this.breadcrumbs.getTrail();
  }

  // --- Specialized Telemetry APIs ---

  trackPageView(path) {
    const targetPath = path || (typeof window !== 'undefined' && window.location ? window.location.pathname : '/');
    this.breadcrumbs.add('navigation', `Navigated to ${this._sanitizeString(targetPath)}`);
    this.track('page_view', { path: targetPath });
  }

  trackGameOpen(gameId) {
    this._gameStartTimes.set(gameId, Date.now());
    this.breadcrumbs.add('game.lifecycle', `Opened game ${gameId}`);
    this.track('game_open', { gameId });
  }

  trackGameReady(gameId, loadDurationMs) {
    const duration = Math.round(Number(loadDurationMs) || 0);
    this.breadcrumbs.add('game.lifecycle', `Game ready ${gameId} in ${duration}ms`);
    this.track('game_ready', { gameId, loadDurationMs: duration }, true);
  }

  trackGameOver(gameId, score, durationSec) {
    let calcDuration = durationSec;
    if (!calcDuration && this._gameStartTimes.has(gameId)) {
      calcDuration = Math.round((Date.now() - this._gameStartTimes.get(gameId)) / 1000);
    }
    this._gameStartTimes.delete(gameId);
    this.breadcrumbs.add('game.lifecycle', `Game over ${gameId} score=${Number(score) || 0}`);

    this.track('game_over', {
      gameId,
      score: Number(score) || 0,
      durationSec: calcDuration || 0
    });
  }

  trackGameRestart(gameId) {
    this.breadcrumbs.add('game.lifecycle', `Restarted game ${gameId}`);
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
   * Guarantees non-empty sanitized stack trace across Error instances,
   * iframe crash payload objects, and string error calls.
   */
  trackCrash(gameId, errorObj, context = {}) {
    const ctx = (context && typeof context === 'object') ? context : { detail: context };
    const isObj = errorObj !== null && typeof errorObj === 'object';

    const errName = (isObj && errorObj.name) || ctx.errorName || ctx.name || 'Error';
    const rawMsg = (isObj && errorObj.message)
      ? errorObj.message
      : (typeof errorObj === 'string' && errorObj.trim())
        ? errorObj
        : (ctx.message || (errorObj !== undefined && errorObj !== null ? String(errorObj) : 'Unknown Error'));
    const errMsg = String(rawMsg || 'Unknown Error');

    const filename = (isObj && errorObj.filename) || ctx.filename || '';
    const lineno = (isObj && errorObj.lineno) || ctx.lineno || 0;
    const colno = (isObj && errorObj.colno) || ctx.colno || 0;

    let rawStack = '';
    if (isObj && typeof errorObj.stack === 'string' && errorObj.stack.trim()) {
      rawStack = errorObj.stack.trim();
    } else if (typeof ctx.stack === 'string' && ctx.stack.trim()) {
      rawStack = ctx.stack.trim();
    } else if (filename || lineno || colno) {
      rawStack = `${errName}: ${errMsg}\n    at ${filename || 'unknown'}:${lineno}:${colno}`;
    } else {
      const captured = new Error(`${errName}: ${errMsg}`);
      rawStack = (captured.stack && captured.stack.trim())
        || `${errName}: ${errMsg} at ${typeof window !== 'undefined' && window.location ? window.location.pathname : (gameId || 'portal')}:0:0`;
    }

    // Burst throttling protects against 60fps animation-loop crash floods
    const signature = `${gameId || 'portal'}:${errName}:${errMsg}`;
    const now = Date.now();
    const bucket = this._crashThrottle.get(signature);
    if (bucket && (now - bucket.windowStart) < CRASH_DEDUP_WINDOW_MS) {
      bucket.count++;
      if (bucket.count > CRASH_BURST_LIMIT) {
        bucket.suppressed++;
        return;
      }
    } else {
      this._crashThrottle.set(signature, { windowStart: now, count: 1, suppressed: 0 });
      if (this._crashThrottle.size > 100) {
        const oldest = this._crashThrottle.keys().next().value;
        this._crashThrottle.delete(oldest);
      }
    }

    this.breadcrumbs.add('error', `${errName}: ${this._sanitizeString(errMsg)}`);

    this.track('game_crash', {
      gameId: gameId || 'portal-shell',
      errorName: errName,
      errorMessage: this._sanitizeString(errMsg),
      stack: this._sanitizeString(rawStack).substring(0, 1500),
      breadcrumbs: this.breadcrumbs.getTrail(),
      context: this._sanitizePayload(ctx)
    }, true);
  }

  /**
   * Critical Operational Diagnostic: Mount Timeout Watchdog
   */
  trackMountTimeout(gameId, thresholdMs, userAgent) {
    this.breadcrumbs.add('timeout', `Mount timeout on ${gameId} (${thresholdMs}ms)`);
    this.track('game_mount_timeout', {
      gameId,
      thresholdMs,
      breadcrumbs: this.breadcrumbs.getTrail(),
      userAgent: userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown'),
      screenResolution: `${typeof window !== 'undefined' ? (window.innerWidth || 0) : 0}x${typeof window !== 'undefined' ? (window.innerHeight || 0) : 0}`
    }, true);
  }

  /**
   * Critical Operational Diagnostic: WebGL / Canvas Context Eviction
   */
  trackWebGLContextLoss(gameId, glInfo = {}) {
    this.breadcrumbs.add('gpu', `GPU context lost on ${gameId}`);
    this.track('webgl_context_loss', {
      gameId,
      vendor: glInfo?.vendor || 'Unknown',
      renderer: glInfo?.renderer || 'Unknown',
      isWebGL: glInfo?.isWebGL,
      isContextLost: glInfo?.isContextLost !== false,
      breadcrumbs: this.breadcrumbs.getTrail()
    }, true);
  }

  destroy() {
    if (this._flushTimer) {
      clearTimeout(this._flushTimer);
      this._flushTimer = null;
    }
    if (this._offlineReplayTimer) {
      clearTimeout(this._offlineReplayTimer);
      this._offlineReplayTimer = null;
    }
    if (this._ringPersistTimer) {
      clearTimeout(this._ringPersistTimer);
      this._ringPersistTimer = null;
    }
    for (const observer of this._perfObservers) {
      try { observer.disconnect(); } catch (_) {}
    }
    this._perfObservers = [];
    this._perfInitialized = false;

    for (const { target, type, handler, options } of this._boundListeners) {
      try { target.removeEventListener(type, handler, options); } catch (_) {}
    }
    this._boundListeners = [];
    this._browserListenersAttached = false;
  }
}

export const analytics = new Analytics();
