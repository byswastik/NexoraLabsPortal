#!/usr/bin/env node
/**
 * NexoraPlay Offline Ed25519 Supporter Keygen CLI (Zero Dependencies)
 *
 * Generates an Ed25519 issuer keypair into `.secrets/` (gitignored) and mints/verifies
 * offline `NXGOLD-...` Gold Cabinet keys compatible with `portal/cartridge/supporterKey.js`.
 *
 * Usage:
 *   node scripts/supporter-keygen.mjs --init [--force]
 *   node scripts/supporter-keygen.mjs --mint 10 [--holder "Supporter"] [--out keys.txt]
 *   node scripts/supporter-keygen.mjs --verify <NXGOLD-key>
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const SECRETS_DIR = path.join(ROOT_DIR, '.secrets');
const PRIVATE_KEY_PATH = path.join(SECRETS_DIR, 'supporter-ed25519.pem');
const PUBLIC_KEY_PATH = path.join(SECRETS_DIR, 'supporter-ed25519.pub.b64');

function toBase64Url(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(b64url) {
  const norm = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = (4 - (norm.length % 4)) % 4;
  return Buffer.from(norm + '='.repeat(pad), 'base64');
}

function getArgValue(args, flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  const eq = args.find((a) => a.startsWith(`${flag}=`));
  return eq ? eq.slice(flag.length + 1) : fallback;
}

function cmdInit(force = false) {
  if (!force && (fs.existsSync(PRIVATE_KEY_PATH) || fs.existsSync(PUBLIC_KEY_PATH))) {
    console.error(`Refusing to overwrite existing keypair in ${SECRETS_DIR}. Pass --force to rotate.`);
    process.exit(1);
  }
  fs.mkdirSync(SECRETS_DIR, { recursive: true });
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const spkiB64 = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');

  fs.writeFileSync(PRIVATE_KEY_PATH, privatePem, { encoding: 'utf8', mode: 0o600 });
  fs.writeFileSync(PUBLIC_KEY_PATH, spkiB64 + '\n', { encoding: 'utf8', mode: 0o644 });

  console.log('Generated Ed25519 Supporter issuer keypair in .secrets/');
  console.log(`OFFICIAL_SUPPORTER_PUBLIC_KEY_SPKI_B64=${spkiB64}`);
}

function cmdMint(count, holder, outPath) {
  if (!fs.existsSync(PRIVATE_KEY_PATH)) {
    console.error('Missing .secrets/supporter-ed25519.pem. Run with --init first.');
    process.exit(1);
  }
  const n = Number.parseInt(count, 10);
  if (!Number.isFinite(n) || n < 1 || n > 10000) {
    console.error('--mint count must be between 1 and 10000');
    process.exit(1);
  }

  const privatePem = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
  const privateKey = crypto.createPrivateKey(privatePem);
  const issued = new Date().toISOString().slice(0, 10);
  const cleanHolder = String(holder || 'Founding Supporter').slice(0, 64);

  const keys = [];
  for (let i = 0; i < n; i++) {
    const payload = {
      tier: 'gold',
      holder: cleanHolder,
      issued,
      jti: crypto.randomBytes(6).toString('hex'),
      v: 1
    };
    const payloadB64Url = toBase64Url(Buffer.from(JSON.stringify(payload), 'utf8'));
    const sig = crypto.sign(null, Buffer.from(payloadB64Url, 'utf8'), privateKey);
    keys.push(`NXGOLD-${payloadB64Url}.${toBase64Url(sig)}`);
  }

  if (outPath) {
    const resolvedOut = path.resolve(process.cwd(), outPath);
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    fs.writeFileSync(resolvedOut, keys.join('\n') + '\n', 'utf8');
    console.log(`Minted ${keys.length} key(s) -> ${resolvedOut}`);
  } else {
    for (const k of keys) console.log(k);
  }
}

function cmdVerify(rawKey, spkiOverride) {
  let spkiB64 = spkiOverride;
  if (!spkiB64 && fs.existsSync(PUBLIC_KEY_PATH)) {
    spkiB64 = fs.readFileSync(PUBLIC_KEY_PATH, 'utf8').trim();
  }
  if (!spkiB64) {
    console.error('Missing public key (.secrets/supporter-ed25519.pub.b64 or --pub).');
    process.exit(1);
  }
  const trimmed = String(rawKey || '').trim();
  if (!trimmed.startsWith('NXGOLD-')) {
    console.error('INVALID: key must start with NXGOLD-');
    process.exit(1);
  }
  const parts = trimmed.slice(7).split('.');
  if (parts.length !== 2) {
    console.error('INVALID: malformed key body');
    process.exit(1);
  }
  const [payloadB64Url, sigB64Url] = parts;
  const pubKey = crypto.createPublicKey({
    key: Buffer.from(spkiB64, 'base64'),
    format: 'der',
    type: 'spki'
  });
  const ok = crypto.verify(
    null,
    Buffer.from(payloadB64Url, 'utf8'),
    pubKey,
    fromBase64Url(sigB64Url)
  );
  if (!ok) {
    console.error('INVALID: Ed25519 signature check failed');
    process.exit(1);
  }
  const parsed = JSON.parse(fromBase64Url(payloadB64Url).toString('utf8'));
  console.log(`VALID: tier=${parsed.tier} holder="${parsed.holder}" issued=${parsed.issued} jti=${parsed.jti || ''}`);
}

const args = process.argv.slice(2);
if (args.includes('--init')) {
  cmdInit(args.includes('--force'));
} else if (args.includes('--mint')) {
  const count = getArgValue(args, '--mint', '1');
  const holder = getArgValue(args, '--holder', 'Founding Supporter');
  const out = getArgValue(args, '--out', null);
  cmdMint(count, holder, out);
} else if (args.includes('--verify')) {
  const key = getArgValue(args, '--verify', '');
  const pub = getArgValue(args, '--pub', null);
  cmdVerify(key, pub);
} else {
  console.log('Usage:');
  console.log('  node scripts/supporter-keygen.mjs --init [--force]');
  console.log('  node scripts/supporter-keygen.mjs --mint <count> [--holder "Name"] [--out keys.txt]');
  console.log('  node scripts/supporter-keygen.mjs --verify <NXGOLD-...> [--pub <spki_b64>]');
  process.exit(0);
}
