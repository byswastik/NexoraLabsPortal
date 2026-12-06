/**
 * NexoraPlay Standalone Syndication ZIP Exporter (Sprint 4)
 *
 * Packages curated games into self-contained, zero-external-dependency ZIP archives
 * under `dist-syndicate/<slug>-syndicate.zip` for third-party web portals (Poki, CrazyGames, itch.io).
 *
 * Uses pure Node.js built-ins only (node:fs, node:path, node:zlib, IEEE 802.3 CRC32).
 *
 * Usage:
 *   node scripts/export-syndicate.js          # Exports flagship games
 *   node scripts/export-syndicate.js --all    # Exports all curated catalog games
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

export const DEFAULT_FLAGSHIPS = [
  'neon-drift-3d',
  'neon-knight',
  'draw-to-smash',
  'neon-chess',
  'grid-overload'
];

// ── IEEE 802.3 CRC-32 Lookup Table ──────────────────────────────────────────
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC32_TABLE[i] = c >>> 0;
}

export function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc = CRC32_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Builds a standards-compliant PKZIP buffer using pure-Node DEFLATE (`zlib.deflateRawSync`).
 * @param {Array<{ name: string, data: Buffer }>} entries
 * @returns {Buffer}
 */
export function buildZipBuffer(entries) {
  const localChunks = [];
  const centralChunks = [];
  let localOffset = 0;

  // Deterministic DOS timestamp (2026-01-01 00:00:00)
  const dosTime = 0x0000;
  const dosDate = 0x5c21;

  for (const entry of entries) {
    const posixName = entry.name.replace(/\\/g, '/').replace(/^\/+/, '');
    const nameBuf = Buffer.from(posixName, 'utf8');
    const rawData = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
    const checksum = crc32(rawData);
    const compressed = zlib.deflateRawSync(rawData, { level: 6 });

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);      // PK\x03\x04
    localHeader.writeUInt16LE(20, 4);              // Version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6);          // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8);               // Compression method: DEFLATE
    localHeader.writeUInt16LE(dosTime, 10);        // Mod time
    localHeader.writeUInt16LE(dosDate, 12);        // Mod date
    localHeader.writeUInt32LE(checksum, 14);       // CRC-32
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);              // Extra field length

    localChunks.push(localHeader, nameBuf, compressed);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);    // PK\x01\x02
    centralHeader.writeUInt16LE(20, 4);            // Version made by
    centralHeader.writeUInt16LE(20, 6);            // Version needed
    centralHeader.writeUInt16LE(0x0800, 8);        // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10);            // Method: DEFLATE
    centralHeader.writeUInt16LE(dosTime, 12);      // Mod time
    centralHeader.writeUInt16LE(dosDate, 14);      // Mod date
    centralHeader.writeUInt32LE(checksum, 16);     // CRC-32
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);            // Extra length
    centralHeader.writeUInt16LE(0, 32);            // Comment length
    centralHeader.writeUInt16LE(0, 34);            // Disk number start
    centralHeader.writeUInt16LE(0, 36);            // Internal file attributes
    centralHeader.writeUInt32LE(0, 38);            // External file attributes
    centralHeader.writeUInt32LE(localOffset, 42);  // Offset of local header

    centralChunks.push(centralHeader, nameBuf);
    localOffset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirBuf = Buffer.concat(centralChunks);

  // End of Central Directory Record (22 bytes)
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);               // PK\x05\x06
  eocd.writeUInt16LE(0, 4);                        // Disk number
  eocd.writeUInt16LE(0, 6);                        // Disk with central dir
  eocd.writeUInt16LE(entries.length, 8);           // Entries on this disk
  eocd.writeUInt16LE(entries.length, 10);          // Total entries
  eocd.writeUInt32LE(centralDirBuf.length, 12);    // Size of central dir
  eocd.writeUInt32LE(localOffset, 16);             // Offset of central dir
  eocd.writeUInt16LE(0, 20);                       // Comment length

  return Buffer.concat([...localChunks, centralDirBuf, eocd]);
}

function collectFilesRecursive(dirPath, baseDir = dirPath) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(full, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      results.push({ full, rel });
    }
  }
  return results;
}

/**
 * Rewrites a game's HTML for standalone syndication delivery:
 *   - Injects `<script>window.NEXORA_BUILD_TARGET="syndicate";</script>` right before `nexora-sdk.js`
 *   - Rewrites `/games/shared/` -> `./shared/` and `/fonts/` -> `./fonts/`
 *   - Strips/neutralizes outgoing `http(s)://nexoraplay...` external anchor links
 *   - Ensures a zero-network `<link rel="icon" href="data:,">` prevents spurious `/favicon.ico` 404s
 */
export function rewriteMjsSpecifiers(text) {
  return String(text).replace(/([A-Za-z0-9_./-]+)\.mjs(?=['"`?#)\s])/g, '$1.js');
}

export const VALID_TARGETS = ['syndicate', 'itch', 'poki', 'crazygames', 'gamepix'];

const TARGET_EXTERNAL_SDK_TAGS = {
  poki: '<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>',
  crazygames: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>',
  gamepix: '<script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script>'
};

export function transformSyndicateHtml(rawHtml, target = 'syndicate') {
  const cleanTarget = VALID_TARGETS.includes(String(target).toLowerCase())
    ? String(target).toLowerCase()
    : 'syndicate';
  let html = String(rawHtml);

  // Rewrite shared engine, vendor, & font paths to package-local relative paths
  html = html.replace(/\/games\/shared\//g, './shared/');
  html = html.replace(/\.\.\/\.\.\/shared\//g, './shared/');
  html = html.replace(/\/vendor\//g, './vendor/');
  html = html.replace(/\/fonts\//g, './fonts/');
  html = rewriteMjsSpecifiers(html);

  // Strip/neutralize any outgoing external http(s)://nexoraplay... anchor links
  html = html.replace(
    /<a\b[^>]*\bhref=(["'])https?:\/\/(?:www\.)?nexoraplay[^"']*\1[^>]*>([\s\S]*?)<\/a>/gi,
    '<span>$2</span>'
  );
  html = html.replace(
    /\bhref=(["'])https?:\/\/(?:www\.)?nexoraplay[^"']*\1/gi,
    'href="#"'
  );

  // Inject target external SDK (only into exported portal bundle) + syndicate target flag before nexora-sdk.js
  const sdkTag = TARGET_EXTERNAL_SDK_TAGS[cleanTarget] ? `${TARGET_EXTERNAL_SDK_TAGS[cleanTarget]}\n  ` : '';
  const flagScript = `${sdkTag}<script>window.NEXORA_BUILD_TARGET=${JSON.stringify(cleanTarget)};</script>`;
  const sdkTagRe = /(<script\b[^>]*\bsrc=["'][^"']*nexora-sdk\.js["'][^>]*>)/i;
  if (sdkTagRe.test(html)) {
    html = html.replace(sdkTagRe, `${flagScript}\n  $1`);
  } else if (/<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, `  ${flagScript}\n</head>`);
  } else {
    html = `${flagScript}\n${html}`;
  }

  // Prevent headless/browser automatic /favicon.ico 404s in standalone syndication packages
  if (!/<link\b[^>]*\brel=["'][^"']*icon[^"']*["']/i.test(html) && /<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, '  <link rel="icon" href="data:,">\n</head>');
  }

  return html;
}

const TRADEMARKED_TITLE_RE = /(tetris|outrun|retro\s*bowl|level\s*devil|hoplite)/i;

export function assertCleanSyndicateTitle(rawHtml, gameMeta) {
  const titleMatch = String(rawHtml).match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const htmlTitle = titleMatch ? titleMatch[1].trim() : '';
  if (TRADEMARKED_TITLE_RE.test(htmlTitle)) {
    throw new Error(`Syndicate export blocked for "${gameMeta.id}": trademarked HTML <title> "${htmlTitle}"`);
  }
  if (TRADEMARKED_TITLE_RE.test(String(gameMeta.title || ''))) {
    throw new Error(`Syndicate export blocked for "${gameMeta.id}": trademarked catalog title "${gameMeta.title}"`);
  }
}

export function exportSyndicate({ all = false, target = 'syndicate', outDir = path.join(rootDir, 'dist-syndicate'), slugs = null } = {}) {
  const cleanTarget = String(target || 'syndicate').toLowerCase();
  if (!VALID_TARGETS.includes(cleanTarget)) {
    throw new Error(`Invalid syndication target "${target}". Valid targets: ${VALID_TARGETS.join(', ')}`);
  }
  fs.mkdirSync(outDir, { recursive: true });

  const targetSlugs = Array.isArray(slugs) && slugs.length > 0
    ? slugs.slice()
    : all
      ? GAMES_DATABASE.map(g => g.id)
      : DEFAULT_FLAGSHIPS.slice();

  const sharedDir = path.join(rootDir, 'games', 'shared');
  const sharedByRel = new Map(
    collectFilesRecursive(sharedDir).map(({ full, rel }) => [rel, full])
  );
  const fontsDir = path.join(rootDir, 'public', 'fonts');
  const availableFonts = new Set(
    fs.existsSync(fontsDir)
      ? fs.readdirSync(fontsDir).filter(f => f.endsWith('.woff2')).sort()
      : []
  );

  const exported = [];

  for (const slug of targetSlugs) {
    const gameMeta = GAMES_DATABASE.find(g => g.id === slug);
    if (!gameMeta) {
      throw new Error(`Game slug "${slug}" not found in GAMES_DATABASE`);
    }

    const gameDir = path.join(rootDir, 'games', 'active', slug);
    const indexPath = path.join(gameDir, 'index.html');
    if (!fs.existsSync(indexPath)) {
      throw new Error(`Missing game entrypoint: ${indexPath}`);
    }

    const rawIndexHtml = fs.readFileSync(indexPath, 'utf8');
    assertCleanSyndicateTitle(rawIndexHtml, gameMeta);
    const transformedHtml = transformSyndicateHtml(rawIndexHtml, cleanTarget);
    const vendorDir = path.join(rootDir, 'public', 'vendor');
    const referencedVendors = new Set();
    const referencedShared = new Set();
    const referencedFonts = new Set();

    const collectVendorRefs = (text) => {
      const re = /(?:\.?\/)?vendor\/([A-Za-z0-9_.-]+\.(?:m?js|wasm))/g;
      let m;
      while ((m = re.exec(text)) !== null) {
        referencedVendors.add(m[1]);
      }
    };
    const collectSharedRefs = (text) => {
      const re = /(?:\/games\/shared\/|\.\.\/\.\.\/shared\/|\.\/shared\/)([A-Za-z0-9_./-]+\.(?:m?js|css))/g;
      let m;
      while ((m = re.exec(text)) !== null) {
        const cleanRel = m[1].replace(/^\/+/, '');
        if (sharedByRel.has(cleanRel)) referencedShared.add(cleanRel);
      }
    };
    const collectFontRefs = (text) => {
      const re = /(?:\/|\.\.?\/)?fonts\/([A-Za-z0-9_.-]+\.woff2)/g;
      let m;
      while ((m = re.exec(text)) !== null) {
        if (availableFonts.has(m[1])) referencedFonts.add(m[1]);
      }
    };

    collectVendorRefs(rawIndexHtml);
    collectSharedRefs(rawIndexHtml);
    collectFontRefs(rawIndexHtml);

    const extraLocalFiles = collectFilesRecursive(gameDir)
      .filter(({ rel }) => rel !== 'index.html')
      .map(({ full, rel }) => {
        let data = fs.readFileSync(full);
        if (/\.(?:m?js|html|css)$/i.test(rel)) {
          const depth = rel.split('/').length - 1;
          const prefix = depth > 0 ? '../'.repeat(depth) : './';
          let text = data.toString('utf8');
          collectVendorRefs(text);
          collectSharedRefs(text);
          collectFontRefs(text);
          text = text
            .replace(/\/vendor\//g, `${prefix}vendor/`)
            .replace(/\/games\/shared\//g, `${prefix}shared/`)
            .replace(/\/fonts\//g, `${prefix}fonts/`);
          text = rewriteMjsSpecifiers(text);
          data = Buffer.from(text, 'utf8');
        }
        const outName = rel.replace(/\.mjs$/i, '.js');
        return { name: outName, data };
      });

    // Resolve ONLY shared files explicitly referenced by this game (plus transitive refs)
    const sharedQueue = [...referencedShared].sort();
    const resolvedShared = new Set();
    const sharedFiles = [];
    while (sharedQueue.length > 0) {
      const rel = sharedQueue.shift();
      if (resolvedShared.has(rel)) continue;
      const fullPath = sharedByRel.get(rel);
      if (!fullPath) continue;
      resolvedShared.add(rel);
      let buf = fs.readFileSync(fullPath);
      if (/\.(?:m?js|css)$/i.test(rel)) {
        let text = buf.toString('utf8');
        collectFontRefs(text);
        collectSharedRefs(text);
        for (const nextRel of referencedShared) {
          if (!resolvedShared.has(nextRel)) sharedQueue.push(nextRel);
        }
        if (rel.endsWith('.css')) {
          text = text.replace(/\/fonts\//g, '../fonts/');
        }
        buf = Buffer.from(text, 'utf8');
      }
      sharedFiles.push({ name: `shared/${rel}`, data: buf });
    }

    const fontFiles = [...referencedFonts]
      .sort()
      .map(f => ({
        name: `fonts/${f}`,
        data: fs.readFileSync(path.join(fontsDir, f))
      }));

    // Resolve transitive relative imports among referenced vendor files (e.g., GLTFLoader -> ./three.module.min.js)
    const vendorQueue = [...referencedVendors];
    const resolvedVendors = new Set();
    const vendorFiles = [];
    while (vendorQueue.length > 0) {
      const fileName = vendorQueue.shift();
      if (resolvedVendors.has(fileName)) continue;
      let fullVendorPath = path.join(vendorDir, fileName);
      if ((!fs.existsSync(fullVendorPath) || !fs.statSync(fullVendorPath).isFile()) && fileName.endsWith('.js')) {
        const mjsAlt = path.join(vendorDir, fileName.replace(/\.js$/i, '.mjs'));
        if (fs.existsSync(mjsAlt) && fs.statSync(mjsAlt).isFile()) {
          fullVendorPath = mjsAlt;
        }
      }
      if (!fs.existsSync(fullVendorPath) || !fs.statSync(fullVendorPath).isFile()) continue;
      resolvedVendors.add(fileName);
      let buf = fs.readFileSync(fullVendorPath);
      if (/\.(?:m?js)$/i.test(fileName)) {
        const rawText = buf.toString('utf8');
        const relRe = /from\s*['"]\.\/([A-Za-z0-9_.-]+\.(?:m?js))['"]|import\s*\(\s*['"]\.\/([A-Za-z0-9_.-]+\.(?:m?js))['"]\s*\)/g;
        let rm;
        while ((rm = relRe.exec(rawText)) !== null) {
          const dep = rm[1] || rm[2];
          if (dep && !resolvedVendors.has(dep)) vendorQueue.push(dep);
        }
        const rewrittenVendor = rewriteMjsSpecifiers(rawText);
        if (rewrittenVendor !== rawText) {
          buf = Buffer.from(rewrittenVendor, 'utf8');
        }
      }
      const outVendorName = fileName.replace(/\.mjs$/i, '.js');
      vendorFiles.push({ name: `vendor/${outVendorName}`, data: buf });
    }

    const manifest = {
      slug: gameMeta.id,
      title: gameMeta.title,
      version: '2.0.0',
      target: cleanTarget,
      sdkReady: true,
      externalLinks: 0
    };

    const entries = [
      { name: 'index.html', data: Buffer.from(transformedHtml, 'utf8') },
      ...extraLocalFiles,
      ...vendorFiles,
      ...sharedFiles,
      ...fontFiles,
      { name: 'syndicate-manifest.json', data: Buffer.from(JSON.stringify(manifest, null, 2) + '\n', 'utf8') }
    ];

    const zipBuf = buildZipBuffer(entries);
    const maxZipBytes = Math.floor(2.5 * 1024 * 1024);
    if (zipBuf.length >= maxZipBytes) {
      throw new Error(`Syndicate ZIP for "${slug}" exceeds 2.5 MB (${zipBuf.length} bytes)`);
    }
    const zipPath = path.join(outDir, `${slug}-${cleanTarget}.zip`);
    fs.writeFileSync(zipPath, zipBuf);

    exported.push({
      slug,
      zipPath,
      sizeBytes: zipBuf.length,
      entryCount: entries.length
    });
  }

  return exported;
}

// Execute when invoked directly via CLI
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const allFlag = process.argv.includes('--all');
  const targetArg = process.argv.find((a) => a.startsWith('--target='));
  const targetIdx = process.argv.indexOf('--target');
  const targetVal = targetArg
    ? targetArg.slice('--target='.length)
    : (targetIdx !== -1 && process.argv[targetIdx + 1] ? process.argv[targetIdx + 1] : 'syndicate');
  const results = exportSyndicate({ all: allFlag, target: targetVal });
  console.log('====================================================');
  console.log(`  NEXORA SYNDICATION EXPORTER (${results.length} ARCHIVES)`);
  console.log('====================================================');
  for (const item of results) {
    console.log(`  ✔ ${path.basename(item.zipPath)} (${(item.sizeBytes / 1024).toFixed(1)} KB, ${item.entryCount} files)`);
  }
  console.log('====================================================');
}
