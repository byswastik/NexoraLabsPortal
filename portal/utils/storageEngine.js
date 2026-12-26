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
          const db = this.db;
          const gone = () => {
            try { db.close(); } catch (_) {}
            if (this.db !== db) return; // another one is open already
            this.db = null;
            this._initPromise = null;
          };
          db.onversionchange = gone;
          db.onclose = gone;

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

  /**
   * One question to the database, answered when it is done: a change counts from `oncomplete`, when it
   * is on the disk (DEF-16-02 / DEF-16-03). iPhones take the connection away from a tab that slept for
   * a while, now and then without a word (`onclose`), so what fails is asked once more over a new one.
   * Throws when there is no database (`null`) or it says no twice.
   */
  async _ask(storeName, mode, what) {
    for (let again = false; ; again = true) {
      const db = await this.init();
      if (!db) throw null;
      try {
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, mode);
          const req = what(tx.objectStore(storeName));
          if (mode === 'readonly') req.onsuccess = () => resolve(req.result);
          else tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error || req.error);
          tx.onabort = () => reject(tx.error || req.error);
        });
      } catch (err) {
        if (again || err?.name === 'QuotaExceededError') throw err;
        if (this.db === db) {
          this.db = null;
          this._initPromise = null;
          try { db.close(); } catch (_) {}
        }
      }
    }
  }

  async get(storeName, key) {
    const memKey = `${storeName}:${key}`;
    // What could not be written is newer than what lies on the disk
    if (this.memFallback.has(memKey)) return this._memGet(memKey);
    const row = await this._ask(storeName, 'readonly', (store) => store.get(key)).catch(() => null);
    return row ? row.payload : null;
  }

  /** Says whether it is on the disk (or in memory, where there is no disk). Either way it can be read again until the tab closes. */
  async set(storeName, key, payload) {
    const memKey = `${storeName}:${key}`;
    try {
      await this._ask(storeName, 'readwrite', (store) => store.put({
        [store.keyPath]: key,
        payload,
        updatedAt: (payload && typeof payload === 'object' && payload.updatedAt) ? payload.updatedAt : Date.now()
      }));
      this.memFallback.delete(memKey);
      return true;
    } catch (err) {
      this._memSet(memKey, payload);
      if (err === null) return true;
      console.warn(`NexoraVault: could not write ${storeName}:${key}`, err);
      return false;
    }
  }

  async delete(storeName, key) {
    this.memFallback.delete(`${storeName}:${key}`);
    return this._ask(storeName, 'readwrite', (store) => store.delete(key)).catch((err) => err === null);
  }

  /** Every game's saved state, as stored: [{ gameId, payload }]. */
  async allGameSaves() {
    const rows = await this._ask('game_saves', 'readonly', (store) => store.getAll()).catch(() => []);
    return (rows || []).map((r) => ({ gameId: r.gameId, payload: r.payload }));
  }

  async clearGameSaves() {
    for (const key of [...this.memFallback.keys()]) if (key.startsWith('game_saves:')) this.memFallback.delete(key);
    return this._ask('game_saves', 'readwrite', (store) => store.clear()).catch((err) => err === null);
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
    // Written down only where there surely is none yet: likes, crews and board entries hang on the one
    // that a database out of reach may still hold
    const none = await this._ask('catalog_meta', 'readonly', (store) => store.get(SECRET_KEY)).then((row) => !row?.payload, (err) => err === null);
    if (none) await this.setSecureSecret(SECRET_KEY, fresh).catch(() => {});
    return fresh;
  }
}

export const StorageVault = new NexoraStorageVault();
