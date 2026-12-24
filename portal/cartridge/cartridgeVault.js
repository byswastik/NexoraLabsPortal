/**
 * NexoraPlay Personal AI Cartridge Vault (IndexedDB + Safari ITP Triple-Shield)
 *
 * - IndexedDB database `nexora_cartridge_vault` (object store `cartridges`, max 100 games)
 * - Automatic in-memory Map fallback when IndexedDB is unavailable or blocked
 * - Automatic `navigator.storage.persist()` Safari ITP persistence request
 * - 1-click `.nxvault` full-vault backup Export/Restore
 * - Portable `.nxcart` single-cartridge file Import/Export
 */

import { validateCartridgeHtml, sanitizeCartridgeTitle } from './cartridgeValidator.js';
import { i18n } from '../utils/i18n.js';

export const VAULT_DB_NAME = 'nexora_cartridge_vault';
export const VAULT_DB_VERSION = 1;
export const VAULT_STORE_NAME = 'cartridges';
export const MAX_VAULT_CARTRIDGES = 100;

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
        // Firefox asks the player and waits for as long as they do: nothing here waits with it
        const asked = navigator.storage.persist().catch(() => false);
        asked.then((yes) => { lastPersistStatus = { persisted: Boolean(yes), supported }; });
        persisted = await Promise.race([asked, new Promise((done) => setTimeout(done, 400, false))]);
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
      tx.objectStore(VAULT_STORE_NAME).put(record);
      // A full disk is told when the whole change is written down, not when it is taken in
      tx.oncomplete = () => resolve(true);
      tx.onabort = () => resolve(false);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

/** Writes a game down. What the browser has no room for lives in memory until the tab closes. */
async function keep(record) {
  const db = await openVaultDb();
  const kept = Boolean(db) && await idbPut(db, record);
  if (kept) memoryVault.delete(record.id);
  else memoryVault.set(record.id, record);
  return kept;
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

/** What stands in for a maker nobody named: the player's own drafts, and those that came by a link or a file. */
export const isOwnDraftName = (name) => !name || /^(?:me|(?:local|imported) creator)$/i.test(String(name).trim());
export const isNobody = (name) => isOwnDraftName(name) || /^(?:anonymous|shared|community) creator$/i.test(String(name).trim());

/**
 * Lists all saved cartridges ordered newest-updated first.
 */
export async function listCartridges() {
  const db = await openVaultDb();
  const written = db ? (await idbGetAll(db)).filter((c) => !memoryVault.has(c.id)) : [];
  return [...written, ...memoryVault.values()].sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
}

/**
 * Fetches a single saved cartridge by ID.
 */
export async function getCartridge(id) {
  if (!id || typeof id !== 'string') return null;
  if (memoryVault.has(id)) return memoryVault.get(id);
  const db = await openVaultDb();
  return db ? idbGet(db, id) : null;
}

/** A game the browser had no room for: it is gone when the tab is closed. */
export const goesWithTheTab = (id) => memoryVault.has(id);

/**
 * Which saved game makes room for a new one when the vault is full: the oldest one that is also
 * published, because its page keeps the game. A game that exists nowhere else is never thrown out.
 */
function makeRoom(all) {
  if (all.length < MAX_VAULT_CARTRIDGES) return '';
  const spare = all.filter((c) => c.publishedId).sort((a, b) => (a.updatedAt || a.createdAt || 0) - (b.updatedAt || b.createdAt || 0))[0];
  if (!spare) throw Object.assign(new Error(i18n.t('studio.full', { max: MAX_VAULT_CARTRIDGES })), { code: 'full' });
  return spare.id;
}

/**
 * Validates and saves a cartridge into IndexedDB (or in-memory fallback). The same file dropped
 * twice stays one saved game.
 */
export const saveCartridge = (input) => inTurn(() => putCartridge(input));
async function putCartridge(input) {
  const validation = validateCartridgeHtml(input?.html || '', { fallbackTitle: input?.title });
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid cartridge HTML');
  }

  requestPersistentStorage().catch(() => {});

  const now = Date.now();
  const title = sanitizeCartridgeTitle(input?.title || validation.title);
  const author = sanitizeCartridgeTitle(input?.author || 'Local Creator', 'Local Creator');
  const all = await listCartridges();
  const id = (input?.id && typeof input.id === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(input.id))
    ? input.id
    : (all.find((c) => c.title === title && c.html === validation.sanitizedHtml)?.id || generateCartridgeId(title));

  const existing = all.find((c) => c.id === id) || null;
  const spare = existing ? '' : makeRoom(all);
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
    tool: String(input?.tool || existing?.tool || '').slice(0, 20),
    publishedId: String(input?.publishedId || existing?.publishedId || ''),
    remixOf: input?.remixOf?.id ? { id: String(input.remixOf.id), title: String(input.remixOf.title || '').slice(0, 80), author: String(input.remixOf.author || '').slice(0, 40) } : (existing?.remixOf || null),
    // The player's own published game this is the next version of
    updates: /^[A-Za-z0-9_-]{10}$/.test(input?.updates || '') ? input.updates : (existing?.updates || ''),
    createdAt: existing?.createdAt || input?.createdAt || now,
    updatedAt: now
  };

  if (spare) {
    const db = await openVaultDb();
    if (db) await idbDelete(db, spare);
    memoryVault.delete(spare);
  }
  await keep(record);

  emitVaultUpdated({ action: 'save', id });
  return record;
}

// Changes to a saved game wait for each other: a picture that came in while the game was being published
// used to write the older record back, and the game stood under "not published" again.
let lastChange = Promise.resolve();
function inTurn(change) {
  const mine = lastChange.then(change, change);
  lastChange = mine.catch(() => {});
  return mine;
}

/** Remembers that a saved game now has a public page, so My games lists it once. */
export const markCartridgePublished = (id, publishedId) => inTurn(() => markPublished(id, publishedId));
async function markPublished(id, publishedId) {
  const existing = await getCartridge(id);
  if (!existing || !publishedId) return false;
  await keep({ ...existing, publishedId: String(publishedId) });
  emitVaultUpdated({ action: 'published', id });
  return true;
}

/**
 * Updates only the captured canvas cover thumbnail for an existing cartridge.
 */
export const updateCartridgeThumbnail = (id, dataUrl) => inTurn(() => putThumbnail(id, dataUrl));
async function putThumbnail(id, dataUrl) {
  if (!id || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return false;
  if (dataUrl.length > 160 * 1024) return false;
  const existing = await getCartridge(id);
  if (!existing) return false;
  await keep({ ...existing, thumbnail: dataUrl, updatedAt: Date.now() });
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
  const persistence = items.length ? await requestPersistentStorage() : lastPersistStatus;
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
      tool: c.tool || '',
      publishedId: c.publishedId || '',
      remixOf: c.remixOf || null,
      updates: c.updates || '',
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
  let full = '';
  // The backup has the newest first; the one saved last is the newest here
  const slice = parsed.cartridges.slice(0, MAX_VAULT_CARTRIDGES).reverse();
  for (const entry of slice) {
    try {
      await saveCartridge({
        id: entry.id,
        title: entry.title,
        author: entry.author,
        html: entry.html,
        thumbnail: entry.thumbnail,
        createdAt: entry.createdAt,
        tool: entry.tool,
        remixOf: entry.remixOf,
        updates: entry.updates,
        publishedId: /^[A-Za-z0-9_-]{4,64}$/.test(String(entry.publishedId || '')) ? entry.publishedId : '',
        source: 'vault-restore'
      });
      restoredCount++;
    } catch (err) {
      if (err?.code === 'full') full = err.message;
      skippedCount++;
    }
  }

  const all = await listCartridges();
  return { restoredCount, skippedCount, full, total: all.length };
}
