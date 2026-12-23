/**
 * Nexora Unified Storage Engine (v4.0 Enterprise)
 * High-performance, asynchronous IndexedDB primary store with strict
 * transaction completion durability (IDBTransaction.oncomplete), persistent storage
 * negotiation, dual-tier split-brain reconciliation, and quota sentinel.
 */

const DB_NAME = 'nexora_vault_v1';
const DB_VERSION = 1;
const MAX_MEM_FALLBACK_ENTRIES = 64;

function _isStorageEnvelope(obj) {
  return Boolean(
    obj &&
    typeof obj === 'object' &&
    !Array.isArray(obj) &&
    'state' in obj &&
    ('updatedAt' in obj || 'version' in obj)
  );
}

function _unwrapStorageEnvelope(obj) {
  return _isStorageEnvelope(obj) ? obj.state : obj;
}

class NexoraStorageVault {
  constructor() {
    this.db = null;
    this._initPromise = null;
    this.memFallback = new Map();
    this.isIdbSupported = typeof window !== 'undefined' && 'indexedDB' in window;
    this.isPersisted = false;
  }

  _memSet(fullKey, value) {
    if (this.memFallback.has(fullKey)) {
      this.memFallback.delete(fullKey);
    }
    while (this.memFallback.size >= MAX_MEM_FALLBACK_ENTRIES) {
      const oldestKey = this.memFallback.keys().next().value;
      if (oldestKey === undefined) break;
      this.memFallback.delete(oldestKey);
    }
    this.memFallback.set(fullKey, value);
  }

  _memGet(fullKey) {
    if (!this.memFallback.has(fullKey)) return null;
    const val = this.memFallback.get(fullKey);
    this.memFallback.delete(fullKey);
    this.memFallback.set(fullKey, val);
    return val ?? null;
  }

  async init() {
    if (this._initPromise) return this._initPromise;
    if (!this.isIdbSupported) {
      this._initPromise = Promise.resolve(null);
      return this._initPromise;
    }

    this._initPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);

        // Handle blocked database upgrades (DEF-16-06)
        req.onblocked = () => {
          console.warn('NexoraVault: Open request blocked by existing connection.');
        };

        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('game_saves')) {
            db.createObjectStore('game_saves', { keyPath: 'gameId' });
          }
          if (!db.objectStoreNames.contains('progression')) {
            db.createObjectStore('progression', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('catalog_meta')) {
            db.createObjectStore('catalog_meta', { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains('reviews')) {
            db.createObjectStore('reviews', { keyPath: 'gameId' });
          }
        };

        req.onsuccess = (e) => {
          this.db = e.target.result;

          // Prevent multi-tab deadlocks and handle unexpected disconnections (DEF-16-06)
          this.db.onversionchange = () => {
            console.warn('NexoraVault: Database version changed in another tab. Closing.');
            try { this.db.close(); } catch (_) {}
            this.db = null;
            this._initPromise = null;
          };

          this.db.onclose = () => {
            console.warn('NexoraVault: Database connection unexpectedly closed.');
            this.db = null;
            this._initPromise = null;
          };

          this.db.onerror = (err) => {
            console.error('NexoraVault: Unhandled database error:', err);
          };

          // Negotiate persistent storage and check quota (DEF-16-04)
          this.requestPersistence();
          this._checkStorageQuota();

          resolve(this.db);
        };

        req.onerror = () => {
          console.warn('NexoraVault: IndexedDB open failed, falling back to memory/local.');
          this.db = null;
          this._initPromise = null;
          resolve(null);
        };
      } catch (err) {
        this.db = null;
        this._initPromise = null;
        resolve(null);
      }
    });

    return this._initPromise;
  }

  /**
   * DEF-16-04 Fix: Request persistent storage to protect against Safari 7-day eviction
   * and Chromium disk-pressure LRU purge.
   */
  async requestPersistence() {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
      try {
        const isPersisted = await navigator.storage.persisted?.();
        // Firefox puts this question to the visitor, in a window over the page. Nobody has to answer
        // that on a first visit; saving a game of one's own asks it, see cartridgeVault.js.
        if (!isPersisted && /Firefox\//.test(navigator.userAgent || '')) {
          this.isPersisted = false;
        } else if (!isPersisted) {
          this.isPersisted = await navigator.storage.persist();
        } else {
          this.isPersisted = true;
        }
      } catch (_) {
        this.isPersisted = false;
      }
    }
  }

  async _checkStorageQuota() {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
      try {
        const { quota, usage } = await navigator.storage.estimate();
        if (quota && usage && (usage / quota) > 0.80) {
          console.warn(`NexoraVault: Storage quota pressure (${Math.round((usage/quota)*100)}%). Triggering eviction.`);
          await this.pruneNonCriticalData();
        }
      } catch (_) {}
    }
  }

  // ── Generic Object Store Helpers ─────────────────────────────────────

  async get(storeName, key) {
    await this.init();
    const memKey = `${storeName}:${key}`;
    if (!this.db) {
      return this._memGet(memKey);
    }

    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result ? req.result.payload : null);
        tx.onerror = () => resolve(this._memGet(memKey));
        tx.onabort = () => resolve(this._memGet(memKey));
      } catch (_) {
        resolve(this._memGet(memKey));
      }
    });
  }

  /**
   * DEF-16-02 / DEF-16-03 Fix: Enforce commit durability by resolving on
   * IDBTransaction.oncomplete, NOT IDBRequest.onsuccess.
   * Only retains payloads in bounded memFallback when IndexedDB is unavailable.
   */
  async set(storeName, key, payload) {
    await this.init();
    const memKey = `${storeName}:${key}`;

    if (!this.db) {
      this._memSet(memKey, payload);
      return true;
    }

    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const record = {
          [store.keyPath]: key,
          payload,
          updatedAt: (payload && typeof payload === 'object' && payload.updatedAt) ? payload.updatedAt : Date.now()
        };

        store.put(record);

        // Strict commit guarantee: wait for transaction completion on disk
        tx.oncomplete = () => {
          this.memFallback.delete(memKey);
          resolve(true);
        };

        tx.onerror = () => {
          console.warn(`NexoraVault: Transaction error writing ${storeName}:${key}`, tx.error);
          resolve(false);
        };

        tx.onabort = () => {
          console.warn(`NexoraVault: Transaction aborted writing ${storeName}:${key}`, tx.error);
          resolve(false);
        };
      } catch (err) {
        console.warn(`NexoraVault: Failed to initialize transaction for ${storeName}`, err);
        resolve(false);
      }
    });
  }

  async delete(storeName, key) {
    await this.init();
    this.memFallback.delete(`${storeName}:${key}`);
    if (!this.db) return true;

    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        store.delete(key);

        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  /** Every game's saved state, as stored: [{ gameId, payload }]. */
  async allGameSaves() {
    await this.init();
    if (!this.db) return [];
    return new Promise((resolve) => {
      try {
        const req = this.db.transaction('game_saves', 'readonly').objectStore('game_saves').getAll();
        req.onsuccess = () => resolve((req.result || []).map((r) => ({ gameId: r.gameId, payload: r.payload })));
        req.onerror = () => resolve([]);
      } catch (_) { resolve([]); }
    });
  }

  async clearGameSaves() {
    await this.init();
    for (const key of [...this.memFallback.keys()]) if (key.startsWith('game_saves:')) this.memFallback.delete(key);
    if (!this.db) return true;
    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction('game_saves', 'readwrite');
        tx.objectStore('game_saves').clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch (_) { resolve(false); }
    });
  }

  // ── Specialized Domain Operations & Dual-Tier Reconciliation ──────────

  /**
   * Dual-tier save: commits to IndexedDB Vault, mirrors to localStorage if <= 100 KB,
   * and removes stale localStorage entry if payload exceeds 100 KB.
   */
  async saveGameState(gameId, state) {
    const envelope = _isStorageEnvelope(state) ? state : {
      state,
      updatedAt: Date.now(),
      version: (typeof state === 'object' && state && state._version) ? state._version : Date.now()
    };

    const success = await this.set('game_saves', gameId, envelope);

    if (typeof localStorage !== 'undefined') {
      try {
        const str = JSON.stringify(envelope);
        if (str.length <= 102400) {
          localStorage.setItem(`nexora_savestate_${gameId}`, str);
        } else {
          // DEF-16-02 Fix: Remove stale entries if state outgrew 100 KB
          localStorage.removeItem(`nexora_savestate_${gameId}`);
        }
      } catch (_) {}
    }

    return success;
  }

  /**
   * DEF-16-02 Fix: Dual-Tier Split-Brain Reconciliation
   * Checks both IndexedDB and localStorage; uses strict lexicographic ordering
   * (updatedAt -> version -> payload size tie-breaker) to prevent stale rollback.
   */
  async loadGameState(gameId) {
    let vaultEnvelope = null;
    try {
      vaultEnvelope = await this.get('game_saves', gameId);
    } catch (_) {}

    let lsEnvelope = null;
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(`nexora_savestate_${gameId}`);
        if (raw) lsEnvelope = JSON.parse(raw);
      } catch (_) {}
    }

    if (!vaultEnvelope && !lsEnvelope) return null;

    if (!vaultEnvelope) {
      // Reconcile IndexedDB from localStorage
      try {
        this.set('game_saves', gameId, lsEnvelope).catch(() => {});
      } catch (_) {}
      return _unwrapStorageEnvelope(lsEnvelope);
    }

    if (!lsEnvelope) {
      // Reconcile and hydrate localStorage from IndexedDB if within 100 KB
      if (typeof localStorage !== 'undefined' && vaultEnvelope) {
        try {
          const str = JSON.stringify(vaultEnvelope);
          if (str.length <= 102400) {
            localStorage.setItem(`nexora_savestate_${gameId}`, str);
          }
        } catch (_) {}
      }
      return _unwrapStorageEnvelope(vaultEnvelope);
    }

    // Dual-tier reconciliation: strict lexicographic precedence (updatedAt -> version -> size)
    const vaultTime = Number(vaultEnvelope?.updatedAt) || 0;
    const lsTime = Number(lsEnvelope?.updatedAt) || 0;
    const vaultVer = Number(vaultEnvelope?.version) || 0;
    const lsVer = Number(lsEnvelope?.version) || 0;

    let vaultSize = 0;
    let lsSize = 0;
    try { vaultSize = JSON.stringify(vaultEnvelope).length; } catch (_) {}
    try { lsSize = JSON.stringify(lsEnvelope).length; } catch (_) {}

    const vaultWins =
      vaultTime !== lsTime ? vaultTime > lsTime :
      vaultVer !== lsVer ? vaultVer > lsVer :
      vaultSize >= lsSize;

    if (vaultWins) {
      // IndexedDB is newer/better: reconcile and hydrate localStorage from IndexedDB
      if (typeof localStorage !== 'undefined') {
        try {
          const str = JSON.stringify(vaultEnvelope);
          if (str.length <= 102400) {
            localStorage.setItem(`nexora_savestate_${gameId}`, str);
          } else {
            // Remove stale entry if payload outgrew 100 KB
            localStorage.removeItem(`nexora_savestate_${gameId}`);
          }
        } catch (_) {}
      }
      return _unwrapStorageEnvelope(vaultEnvelope);
    } else {
      // localStorage is newer: reconcile IndexedDB from localStorage
      try {
        this.set('game_saves', gameId, lsEnvelope).catch(() => {});
      } catch (_) {}
      return _unwrapStorageEnvelope(lsEnvelope);
    }
  }

  async pruneNonCriticalData() {
    if (typeof caches !== 'undefined') {
      try {
        await caches.delete('nexora-thumbs-v1');
      } catch (_) {}
    }
  }

  /**
   * Stores a sensitive key/token in IndexedDB (`catalog_meta`) with in-memory fallback
   * and scrubs any legacy flat `localStorage` copy.
   * @param {string} secretKey
   * @param {string} value
   * @returns {Promise<boolean>}
   */
  async setSecureSecret(secretKey, value) {
    if (!secretKey) return false;
    const str = String(value || '').trim();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(secretKey);
      }
    } catch (_) {}
    if (!str) {
      return this.delete('catalog_meta', secretKey);
    }
    return this.set('catalog_meta', secretKey, str);
  }

  /**
   * Retrieves a sensitive key/token from IndexedDB (`catalog_meta`).
   * Transparently migrates and deletes any legacy `localStorage` entry on read.
   * @param {string} secretKey
   * @returns {Promise<string>}
   */
  async getSecureSecret(secretKey) {
    if (!secretKey) return '';
    let existing = await this.get('catalog_meta', secretKey);
    if (typeof existing === 'string' && existing) {
      try {
        if (typeof localStorage !== 'undefined' && localStorage.getItem(secretKey)) {
          localStorage.removeItem(secretKey);
        }
      } catch (_) {}
      return existing;
    }
    let legacy = '';
    try {
      if (typeof localStorage !== 'undefined') {
        legacy = (localStorage.getItem(secretKey) || '').trim();
        if (legacy) {
          localStorage.removeItem(secretKey);
        }
      }
    } catch (_) {}
    if (legacy) {
      await this.set('catalog_meta', secretKey, legacy).catch(() => {});
      return legacy;
    }
    return '';
  }

  /**
   * Removes a sensitive key/token from both IndexedDB and legacy `localStorage`.
   * @param {string} secretKey
   * @returns {Promise<boolean>}
   */
  async removeSecureSecret(secretKey) {
    if (!secretKey) return false;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(secretKey);
      }
    } catch (_) {}
    return this.delete('catalog_meta', secretKey);
  }

  /**
   * Returns a persistent pseudonymous device identifier (`dev_*`) stored in IndexedDB (`catalog_meta`),
   * matching `/api/run/start` and `/api/scores` `[a-zA-Z0-9_-]{8,64}` constraints without exposing flat `localStorage`.
   * @returns {Promise<string>}
   */
  getOrCreateDeviceId() {
    // One answer for everybody who asks while the first is still being worked out. Two callers on a
    // first visit used to get two different ids: a like given with one could not be taken back with
    // the other.
    this._deviceIdPromise ||= this._readOrMakeDeviceId().finally(() => { this._deviceIdPromise = null; });
    return this._deviceIdPromise;
  }

  async _readOrMakeDeviceId() {
    const SECRET_KEY = 'nexora_device_id';
    const VALID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
    if (this._cachedDeviceId && VALID_RE.test(this._cachedDeviceId)) {
      return this._cachedDeviceId;
    }
    const stored = await this.getSecureSecret(SECRET_KEY);
    if (stored && VALID_RE.test(stored)) {
      this._cachedDeviceId = stored;
      return stored;
    }
    let fresh = '';
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
        fresh = `dev_${b64}`;
      }
    } catch (_) {}
    if (!VALID_RE.test(fresh)) {
      fresh = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }
    this._cachedDeviceId = fresh;
    await this.setSecureSecret(SECRET_KEY, fresh).catch(() => {});
    return fresh;
  }
}

export const StorageVault = new NexoraStorageVault();
