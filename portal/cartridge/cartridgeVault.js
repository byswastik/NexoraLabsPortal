/**
 * NexoraPlay Personal AI Cartridge Vault (IndexedDB + Safari ITP Triple-Shield)
 *
 * - IndexedDB database `nexora_cartridge_vault` (object store `cartridges`, max 50 games)
 * - Automatic in-memory Map fallback when IndexedDB is unavailable or blocked
 * - Automatic `navigator.storage.persist()` Safari ITP persistence request
 * - 1-click `.nxvault` full-vault backup Export/Restore
 * - Portable `.nxcart` single-cartridge file Import/Export
 */

import { validateCartridgeHtml, sanitizeCartridgeTitle } from './cartridgeValidator.js';

export const VAULT_DB_NAME = 'nexora_cartridge_vault';
export const VAULT_DB_VERSION = 1;
export const VAULT_STORE_NAME = 'cartridges';
export const MAX_VAULT_CARTRIDGES = 50;

const memoryVault = new Map();
let dbPromise = null;
let persistChecked = false;
let lastPersistStatus = { persisted: false, supported: false };

function emitVaultUpdated(detail = {}) {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('nexora:cartridges_updated', { detail }));
    } catch (_) {}
  }
}

/**
 * Requests persistent browser storage (`navigator.storage.persist()`) to protect
 * IndexedDB cartridges against Safari ITP 7-day eviction.
 */
export async function requestPersistentStorage() {
  if (persistChecked) return lastPersistStatus;
  persistChecked = true;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage) {
      const supported = typeof navigator.storage.persist === 'function';
      let persisted = false;
      if (typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
      if (!persisted && supported) {
        persisted = await navigator.storage.persist();
      }
      lastPersistStatus = { persisted: Boolean(persisted), supported };
      return lastPersistStatus;
    }
  } catch (_) {}
  lastPersistStatus = { persisted: false, supported: false };
  return lastPersistStatus;
}

function openVaultDb() {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(VAULT_STORE_NAME)) {
          const store = db.createObjectStore(VAULT_STORE_NAME, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
  return dbPromise;
}

function generateCartridgeId(title = 'cartridge') {
  const slug = sanitizeCartridgeTitle(title, 'cartridge')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24) || 'cartridge';
  const rand = Math.random().toString(36).slice(2, 8);
  return `cart-${slug}-${rand}`;
}

async function idbGetAll(db) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VAULT_STORE_NAME, 'readonly');
      const req = tx.objectStore(VAULT_STORE_NAME).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    } catch (_) {
      resolve([]);
    }
  });
}

async function idbGet(db, id) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VAULT_STORE_NAME, 'readonly');
      const req = tx.objectStore(VAULT_STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function idbPut(db, record) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
      const req = tx.objectStore(VAULT_STORE_NAME).put(record);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

async function idbDelete(db, id) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
      const req = tx.objectStore(VAULT_STORE_NAME).delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

async function idbClear(db) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
      const req = tx.objectStore(VAULT_STORE_NAME).clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

/**
 * Lists all saved cartridges ordered newest-updated first.
 */
export async function listCartridges() {
  const db = await openVaultDb();
  let items;
  if (db) {
    items = await idbGetAll(db);
  } else {
    items = Array.from(memoryVault.values());
  }
  return items.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
}

/**
 * Fetches a single saved cartridge by ID.
 */
export async function getCartridge(id) {
  if (!id || typeof id !== 'string') return null;
  const db = await openVaultDb();
  if (db) {
    return idbGet(db, id);
  }
  return memoryVault.get(id) || null;
}

/**
 * Validates and saves a cartridge into IndexedDB (or in-memory fallback),
 * automatically enforcing the 50-cartridge vault cap and requesting Safari persistent storage.
 */
export async function saveCartridge(input) {
  const validation = validateCartridgeHtml(input?.html || '', { fallbackTitle: input?.title });
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid cartridge HTML');
  }

  requestPersistentStorage().catch(() => {});

  const now = Date.now();
  const title = sanitizeCartridgeTitle(input?.title || validation.title);
  const author = sanitizeCartridgeTitle(input?.author || 'Local Creator', 'Local Creator');
  const id = (input?.id && typeof input.id === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(input.id))
    ? input.id
    : generateCartridgeId(title);

  const existing = await getCartridge(id);
  const record = {
    id,
    title,
    author,
    html: validation.sanitizedHtml,
    byteSize: validation.byteSize,
    thumbnail: (typeof input?.thumbnail === 'string' && input.thumbnail.startsWith('data:image/'))
      ? input.thumbnail
      : (existing?.thumbnail || ''),
    source: input?.source || existing?.source || 'local',
    createdAt: existing?.createdAt || input?.createdAt || now,
    updatedAt: now
  };

  const db = await openVaultDb();
  if (db) {
    const all = await idbGetAll(db);
    const hasExisting = all.some(item => item.id === id);
    if (!hasExisting && all.length >= MAX_VAULT_CARTRIDGES) {
      // Evict oldest updated cartridge to stay strictly within 50-game budget
      const oldest = all.sort((a, b) => (a.updatedAt || a.createdAt || 0) - (b.updatedAt || b.createdAt || 0))[0];
      if (oldest) await idbDelete(db, oldest.id);
    }
    const ok = await idbPut(db, record);
    if (!ok) {
      memoryVault.set(id, record);
    }
  } else {
    if (!memoryVault.has(id) && memoryVault.size >= MAX_VAULT_CARTRIDGES) {
      const oldest = Array.from(memoryVault.values())
        .sort((a, b) => (a.updatedAt || a.createdAt || 0) - (b.updatedAt || b.createdAt || 0))[0];
      if (oldest) memoryVault.delete(oldest.id);
    }
    memoryVault.set(id, record);
  }

  emitVaultUpdated({ action: 'save', id });
  return record;
}

/**
 * Updates only the captured canvas cover thumbnail for an existing cartridge.
 */
export async function updateCartridgeThumbnail(id, dataUrl) {
  if (!id || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return false;
  if (dataUrl.length > 160 * 1024) return false;
  const existing = await getCartridge(id);
  if (!existing) return false;
  const updated = { ...existing, thumbnail: dataUrl, updatedAt: Date.now() };
  const db = await openVaultDb();
  if (db) {
    await idbPut(db, updated);
  } else {
    memoryVault.set(id, updated);
  }
  emitVaultUpdated({ action: 'thumbnail', id });
  return true;
}

/**
 * Removes a cartridge by ID from the local vault.
 */
export async function deleteCartridge(id) {
  if (!id) return false;
  const db = await openVaultDb();
  if (db) {
    await idbDelete(db, id);
  }
  memoryVault.delete(id);
  emitVaultUpdated({ action: 'delete', id });
  return true;
}

/**
 * Empties all locally saved cartridges from the vault.
 */
export async function clearVault() {
  const db = await openVaultDb();
  if (db) {
    await idbClear(db);
  }
  memoryVault.clear();
  emitVaultUpdated({ action: 'clear' });
  return true;
}

/**
 * Returns count, capacity, total byte size, and storage persistence state.
 */
export async function getVaultStats() {
  const items = await listCartridges();
  const persistence = await requestPersistentStorage();
  const totalBytes = items.reduce((sum, c) => sum + (Number(c.byteSize) || 0), 0);
  return {
    count: items.length,
    maxCount: MAX_VAULT_CARTRIDGES,
    totalBytes,
    persisted: persistence.persisted,
    persistSupported: persistence.supported
  };
}

/**
 * Serializes a single cartridge into a portable `.nxcart` JSON string.
 */
export function exportCartridgeFile(cartridge) {
  const validation = validateCartridgeHtml(cartridge?.html || '', { fallbackTitle: cartridge?.title });
  if (!validation.valid) {
    throw new Error(validation.error || 'Cannot export invalid cartridge.');
  }
  const payload = {
    format: 'nexora-cartridge-v1',
    version: 1,
    exportedAt: new Date().toISOString(),
    cartridge: {
      id: cartridge.id || generateCartridgeId(cartridge.title || validation.title),
      title: sanitizeCartridgeTitle(cartridge.title || validation.title),
      author: sanitizeCartridgeTitle(cartridge.author || 'Local Creator', 'Local Creator'),
      html: validation.sanitizedHtml,
      thumbnail: (typeof cartridge.thumbnail === 'string' && cartridge.thumbnail.startsWith('data:image/'))
        ? cartridge.thumbnail
        : ''
    }
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Parses and validates a `.nxcart` JSON file string.
 */
export function parseCartridgeFile(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { valid: false, error: 'Empty .nxcart file.' };
  }
  try {
    const parsed = JSON.parse(rawText);
    if (parsed?.format !== 'nexora-cartridge-v1' || !parsed?.cartridge?.html) {
      return { valid: false, error: 'Unrecognized .nxcart cartridge format.' };
    }
    const c = parsed.cartridge;
    const validation = validateCartridgeHtml(c.html, { fallbackTitle: c.title });
    if (!validation.valid) {
      return { valid: false, error: validation.error };
    }
    return {
      valid: true,
      cartridge: {
        id: c.id,
        title: sanitizeCartridgeTitle(c.title || validation.title),
        author: sanitizeCartridgeTitle(c.author || 'Imported Creator', 'Imported Creator'),
        html: validation.sanitizedHtml,
        thumbnail: (typeof c.thumbnail === 'string' && c.thumbnail.startsWith('data:image/')) ? c.thumbnail : ''
      }
    };
  } catch (err) {
    return { valid: false, error: `Invalid .nxcart JSON: ${err?.message || 'parse error'}` };
  }
}

/**
 * Exports the entire local cartridge vault into a portable `.nxvault` JSON backup string.
 */
export async function exportVaultBackup() {
  const cartridges = await listCartridges();
  const payload = {
    format: 'nexora-vault-v1',
    version: 1,
    exportedAt: new Date().toISOString(),
    count: cartridges.length,
    cartridges: cartridges.map(c => ({
      id: c.id,
      title: c.title,
      author: c.author,
      html: c.html,
      thumbnail: c.thumbnail || '',
      createdAt: c.createdAt || Date.now(),
      updatedAt: c.updatedAt || Date.now()
    }))
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Restores cartridges from a `.nxvault` backup string, strictly validating every HTML payload.
 */
export async function restoreVaultBackup(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Empty .nxvault backup file.');
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    throw new Error(`Invalid .nxvault JSON: ${err?.message || 'parse error'}`);
  }
  if (parsed?.format !== 'nexora-vault-v1' || !Array.isArray(parsed.cartridges)) {
    throw new Error('File is not a valid NexoraPlay .nxvault backup.');
  }

  let restoredCount = 0;
  let skippedCount = 0;
  const slice = parsed.cartridges.slice(0, MAX_VAULT_CARTRIDGES);
  for (const entry of slice) {
    try {
      await saveCartridge({
        id: entry.id,
        title: entry.title,
        author: entry.author,
        html: entry.html,
        thumbnail: entry.thumbnail,
        createdAt: entry.createdAt,
        source: 'vault-restore'
      });
      restoredCount++;
    } catch (_) {
      skippedCount++;
    }
  }

  const all = await listCartridges();
  return { restoredCount, skippedCount, total: all.length };
}
