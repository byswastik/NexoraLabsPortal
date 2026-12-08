/**
 * NexoraPlay Offline Ed25519 Supporter Key Verifier (Gold Cabinet Theme)
 *
 * Key Format: `NXGOLD-<base64url(payloadJson)>.<base64url(ed25519Signature64B)>`
 * Verified 100% client-side using WebCrypto SubtleCrypto Ed25519 — zero backend needed.
 */

import { StorageVault } from '../utils/storageEngine.js';

const STORAGE_KEY = 'nexora_gold_supporter_key';

// Official NexoraPlay Ed25519 public key (SPKI DER base64) — public key only; private key never shipped.
export const OFFICIAL_SUPPORTER_PUBLIC_KEY_SPKI_B64 =
  'MCowBQYDK2VwAyEAtT1jOxQ4J0TpxKv1eBhaxmqksNSG3KzXOULZDw8kxt0=';

function base64ToBytes(b64) {
  const clean = String(b64 || '').trim();
  if (typeof atob === 'function') {
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(clean, 'base64'));
}

function base64UrlToBytes(b64url) {
  const norm = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = (4 - (norm.length % 4)) % 4;
  return base64ToBytes(norm + '='.repeat(pad));
}

function getSubtleCrypto() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) {
    return globalThis.crypto.subtle;
  }
  return null;
}

/**
 * Verifies an offline `NXGOLD-...` Ed25519 supporter key.
 * @param {string} rawKey
 * @param {{ publicKeySpkiB64?: string }} [options]
 * @returns {Promise<{ valid: boolean, tier?: string, holder?: string, issued?: string, error?: string }>}
 */
export async function verifySupporterKey(rawKey, options = {}) {
  if (typeof rawKey !== 'string') {
    return { valid: false, error: 'Supporter key must be a string.' };
  }

  const trimmed = rawKey.trim();
  if (!trimmed.startsWith('NXGOLD-')) {
    return { valid: false, error: 'Supporter keys must start with "NXGOLD-".' };
  }

  const body = trimmed.slice(7);
  const parts = body.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, error: 'Malformed Gold Supporter Key format.' };
  }

  const [payloadB64Url, sigB64Url] = parts;
  if (!/^[A-Za-z0-9_-]+$/.test(payloadB64Url) || !/^[A-Za-z0-9_-]+$/.test(sigB64Url)) {
    return { valid: false, error: 'Invalid characters in Gold Supporter Key.' };
  }

  const subtle = getSubtleCrypto();
  if (!subtle) {
    return { valid: false, error: 'WebCrypto SubtleCrypto is unavailable in this environment.' };
  }

  let signatureBytes;
  let payloadBytes;
  try {
    signatureBytes = base64UrlToBytes(sigB64Url);
    payloadBytes = base64UrlToBytes(payloadB64Url);
  } catch (_) {
    return { valid: false, error: 'Failed to decode supporter key bytes.' };
  }

  if (signatureBytes.byteLength !== 64) {
    return { valid: false, error: 'Invalid Ed25519 signature length.' };
  }

  let parsedPayload;
  try {
    parsedPayload = JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch (_) {
    return { valid: false, error: 'Supporter key payload is not valid JSON.' };
  }

  if (!parsedPayload || parsedPayload.tier !== 'gold') {
    return { valid: false, error: 'Supporter key does not grant Gold Cabinet tier.' };
  }

  try {
    const spkiBytes = base64ToBytes(options.publicKeySpkiB64 || OFFICIAL_SUPPORTER_PUBLIC_KEY_SPKI_B64);
    const cryptoKey = await subtle.importKey(
      'spki',
      spkiBytes,
      { name: 'Ed25519' },
      false,
      ['verify']
    );
    const dataBytes = new TextEncoder().encode(payloadB64Url);
    const verified = await subtle.verify('Ed25519', cryptoKey, signatureBytes, dataBytes);
    if (!verified) {
      return { valid: false, error: 'Cryptographic Ed25519 signature verification failed.' };
    }
    return {
      valid: true,
      tier: 'gold',
      holder: typeof parsedPayload.holder === 'string' ? parsedPayload.holder.slice(0, 64) : 'Gold Supporter',
      issued: typeof parsedPayload.issued === 'string' ? parsedPayload.issued.slice(0, 32) : ''
    };
  } catch (err) {
    return {
      valid: false,
      error: `Ed25519 verification error: ${err?.message || 'unsupported key'}`
    };
  }
}

/**
 * Verifies and persists a Gold Cabinet Supporter Key in localStorage, activating the Gold frame class.
 */
export async function activateSupporterKey(rawKey) {
  const result = await verifySupporterKey(rawKey);
  if (!result.valid) {
    return result;
  }
  await StorageVault.setSecureSecret(STORAGE_KEY, rawKey.trim()).catch(() => {});
  applySupporterCabinetState(true);
  return result;
}

/**
 * Reads & re-verifies any stored Gold Supporter Key offline from IndexedDB (`StorageVault`),
 * transparently migrating and removing any legacy flat `localStorage` key.
 */
export async function getSupporterStatus() {
  let saved = '';
  try {
    saved = await StorageVault.getSecureSecret(STORAGE_KEY);
  } catch (_) {}
  if (!saved) {
    applySupporterCabinetState(false);
    return { active: false, valid: false };
  }
  const verified = await verifySupporterKey(saved);
  applySupporterCabinetState(verified.valid);
  return {
    active: verified.valid,
    ...verified
  };
}

/**
 * Clears any saved Gold Supporter Key from IndexedDB and legacy `localStorage`.
 */
export function clearSupporterKey() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch (_) {}
  StorageVault.removeSecureSecret(STORAGE_KEY).catch(() => {});
  applySupporterCabinetState(false);
}

function applySupporterCabinetState(active) {
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.toggle('gold-cabinet-unlocked', Boolean(active));
  }
}
