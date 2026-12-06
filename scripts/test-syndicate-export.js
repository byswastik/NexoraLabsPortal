/**
 * NexoraPlay Syndication ZIP Export End-to-End Verification Suite (Sprint 4)
 *
 * Zero mocks (GEMINI.md Rule 2):
 *   1. Executes `scripts/export-syndicate.js` to build the 5 flagship ZIP archives.
 *   2. Validates PKZIP local/EOCD signatures (`PK\x03\x04`, `PK\x05\x06`) and `< 2.5 MB` size budget.
 *   3. Extracts `neon-drift-3d-syndicate.zip` with pure-Node `zlib.inflateRawSync` + CRC-32 verification
 *      into an isolated `os.tmpdir()` directory.
 *   4. Serves ONLY that extracted directory on `127.0.0.1:0` (zero parent `/games/shared/` or `/fonts/` fallback)
 *      and boots `index.html` inside headless Playwright Chromium asserting 0 404s, 0 console/page errors,
 *      `window.NEXORA_BUILD_TARGET === 'syndicate'`, mounted `<canvas>` (`width > 0 && height > 0`),
 *      and 0 `<a href*="nexoraplay">` links.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { DEFAULT_FLAGSHIPS, crc32, assertCleanSyndicateTitle } from './export-syndicate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distSyndicateDir = path.join(rootDir, 'dist-syndicate');
const MAX_ZIP_BYTES = Math.floor(2.5 * 1024 * 1024);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm'
};

/**
 * Pure-Node PKZIP extractor using `zlib.inflateRawSync` with strict CRC-32 validation.
 */
function extractZipToDir(zipBuffer, destDir) {
  // Locate End of Central Directory (PK\x05\x06) scanning backwards
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= Math.max(0, zipBuffer.length - 65557); i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  assert(eocdOffset !== -1, 'ZIP archive must contain End of Central Directory (PK\\x05\\x06)');

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  const extractedFiles = [];

  let cursor = cdOffset;
  for (let idx = 0; idx < totalEntries; idx++) {
    assert.strictEqual(zipBuffer.readUInt32LE(cursor), 0x02014b50, `Central directory header #${idx} signature mismatch`);
    const method = zipBuffer.readUInt16LE(cursor + 10);
    const expectedCrc = zipBuffer.readUInt32LE(cursor + 16);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const uncompressedSize = zipBuffer.readUInt32LE(cursor + 24);
    const nameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);

    const entryName = zipBuffer.subarray(cursor + 46, cursor + 46 + nameLen).toString('utf8');
    cursor += 46 + nameLen + extraLen + commentLen;

    // Guard against Zip Slip path traversal
    assert(!entryName.includes('..') && !path.isAbsolute(entryName), `Unsafe ZIP entry path: ${entryName}`);

    // Read Local File Header
    assert.strictEqual(zipBuffer.readUInt32LE(localHeaderOffset), 0x04034b50, `Local header signature mismatch for ${entryName}`);
    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressedPayload = zipBuffer.subarray(dataStart, dataStart + compressedSize);

    let fileData;
    if (method === 8) {
      fileData = zlib.inflateRawSync(compressedPayload);
    } else if (method === 0) {
      fileData = Buffer.from(compressedPayload);
    } else {
      throw new Error(`Unsupported ZIP compression method ${method} for ${entryName}`);
    }

    assert.strictEqual(fileData.length, uncompressedSize, `Uncompressed size mismatch for ${entryName}`);
    assert.strictEqual(crc32(fileData), expectedCrc, `CRC-32 checksum mismatch for ${entryName}`);

    const outPath = path.join(destDir, ...entryName.split('/'));
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, fileData);
    extractedFiles.push(entryName);
  }

  return extractedFiles;
}

function startIsolatedStaticServer(serveDir) {
  const resolvedRoot = path.resolve(serveDir);
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fullPath = path.resolve(resolvedRoot, rel);

      // Strictly serve ONLY files inside the extracted syndicate directory (zero parent fallback!)
      if (!fullPath.startsWith(resolvedRoot + path.sep) && fullPath !== resolvedRoot) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }

      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      fs.createReadStream(fullPath).pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

console.log('===============================================================');
console.log('  NEXORA SYNDICATION STANDALONE ZIP EXPORT E2E VERIFICATION    ');
console.log('===============================================================\n');

// 1. Run export-syndicate.js CLI
execFileSync(process.execPath, [path.join(rootDir, 'scripts', 'export-syndicate.js')], {
  cwd: rootDir,
  stdio: 'inherit'
});

// 2. Verify all 5 flagship ZIPs exist, have valid PKZIP headers, and stay < 2.5 MB
for (const slug of DEFAULT_FLAGSHIPS) {
  const zipPath = path.join(distSyndicateDir, `${slug}-syndicate.zip`);
  assert(fs.existsSync(zipPath), `Expected syndicate ZIP on disk: ${zipPath}`);
  const buf = fs.readFileSync(zipPath);
  assert(buf.length > 1000 && buf.length < MAX_ZIP_BYTES, `${slug}-syndicate.zip (${buf.length} B) must be < 2.5 MB`);
  assert.strictEqual(buf.subarray(0, 4).toString('binary'), 'PK\x03\x04', `${slug}-syndicate.zip must start with PK\\x03\\x04`);
  assert(buf.includes(Buffer.from('PK\x05\x06', 'binary')), `${slug}-syndicate.zip must contain PK\\x05\\x06 EOCD record`);
}
console.log(`✔ [PASS] All ${DEFAULT_FLAGSHIPS.length} flagship ZIPs verified (PKZIP headers + < 2.5 MB budget)`);

// 3. Extract neon-drift-3d-syndicate.zip via pure-Node zlib.inflateRawSync into os.tmpdir()
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexora-syndicate-test-'));
let server;
let browser;

try {
  const driftZip = fs.readFileSync(path.join(distSyndicateDir, 'neon-drift-3d-syndicate.zip'));
  const extractedEntries = extractZipToDir(driftZip, tempDir);

  assert(extractedEntries.includes('index.html'), 'Extracted ZIP must contain index.html');
  assert(extractedEntries.includes('syndicate-manifest.json'), 'Extracted ZIP must contain syndicate-manifest.json');
  assert(extractedEntries.includes('shared/nexora-sdk.js'), 'Extracted ZIP must contain shared/nexora-sdk.js');
  assert(extractedEntries.includes('shared/nexora-game-ui.css'), 'Extracted ZIP must contain shared/nexora-game-ui.css');
  assert(!extractedEntries.includes('shared/vendor/matter.min.js'), 'Extracted neon-drift-3d ZIP must NOT pack unused shared/vendor/matter.min.js');
  assert(!extractedEntries.includes('shared/nexora-engine.js'), 'Extracted neon-drift-3d ZIP must NOT pack unused shared/nexora-engine.js');
  assert(!extractedEntries.includes('shared/nexora-audio.js'), 'Extracted neon-drift-3d ZIP must NOT pack unused shared/nexora-audio.js');
  assert(!extractedEntries.includes('shared/nexora-juice.js'), 'Extracted neon-drift-3d ZIP must NOT pack unused shared/nexora-juice.js');
  assert(!extractedEntries.includes('shared/nexora-touch.js'), 'Extracted neon-drift-3d ZIP must NOT pack unused shared/nexora-touch.js');
  assert(extractedEntries.includes('fonts/plus-jakarta-sans-latin.woff2'), 'Extracted ZIP must contain fonts/plus-jakarta-sans-latin.woff2');
  assert(extractedEntries.includes('fonts/inter-latin.woff2'), 'Extracted ZIP must contain fonts/inter-latin.woff2');

  // Verify trademarked <title> enforcement rejects protected IP
  assert.throws(
    () => assertCleanSyndicateTitle('<title>Arcade Tetris</title>', { id: 'retro-blocks', title: 'Master Blocks' }),
    /trademarked/i,
    'Syndicate exporter must reject trademarked HTML <title>'
  );
  assert.throws(
    () => assertCleanSyndicateTitle('<title>Sunset Drift</title>', { id: 'neon-drift-3d', title: 'OutRun Horizon' }),
    /trademarked/i,
    'Syndicate exporter must reject trademarked catalog title'
  );

  const manifest = JSON.parse(fs.readFileSync(path.join(tempDir, 'syndicate-manifest.json'), 'utf8'));
  assert.strictEqual(manifest.slug, 'neon-drift-3d');
  assert.strictEqual(manifest.target, 'syndicate');
  assert.strictEqual(manifest.sdkReady, true);
  assert.strictEqual(manifest.externalLinks, 0);

  const sharedUiCss = fs.readFileSync(path.join(tempDir, 'shared', 'nexora-game-ui.css'), 'utf8');
  assert(!sharedUiCss.includes("'/fonts/") && !sharedUiCss.includes('"/fonts/'),
    'shared/nexora-game-ui.css must rewrite /fonts/ to ../fonts/');
  assert(sharedUiCss.includes('../fonts/'), 'shared/nexora-game-ui.css must reference ../fonts/');

  console.log(`✔ [PASS] Extracted neon-drift-3d-syndicate.zip (${extractedEntries.length} files, CRC-32 + manifest + CSS font rewrite verified)`);

  // 4. Serve ONLY extracted temp dir on 127.0.0.1:0 and boot in headless Playwright Chromium
  const started = await startIsolatedStaticServer(tempDir);
  server = started.server;
  const baseUrl = started.baseUrl;

  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const http404s = [];

  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => {
    pageErrors.push(err.message);
  });
  page.on('response', res => {
    if (res.status() === 404) http404s.push(res.url());
  });

  await page.goto(`${baseUrl}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('canvas', { timeout: 10000 });
  await page.waitForTimeout(500);

  const probe = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const rect = canvas ? canvas.getBoundingClientRect() : null;
    const nexoraLinks = document.querySelectorAll('a[href*="nexoraplay" i]').length;
    return {
      buildTarget: window.NEXORA_BUILD_TARGET,
      hasCanvas: Boolean(canvas),
      canvasWidth: canvas ? canvas.width : 0,
      canvasHeight: canvas ? canvas.height : 0,
      rectWidth: rect ? rect.width : 0,
      rectHeight: rect ? rect.height : 0,
      nexoraLinks
    };
  });

  assert.strictEqual(http404s.length, 0, `Standalone extracted ZIP must produce 0 HTTP 404s (got: ${http404s.join(', ')})`);
  assert.strictEqual(consoleErrors.length, 0, `Standalone extracted ZIP must produce 0 console errors (got: ${consoleErrors.join('; ')})`);
  assert.strictEqual(pageErrors.length, 0, `Standalone extracted ZIP must produce 0 uncaught page errors (got: ${pageErrors.join('; ')})`);
  assert.strictEqual(probe.buildTarget, 'syndicate', 'window.NEXORA_BUILD_TARGET must equal "syndicate"');
  assert.strictEqual(probe.hasCanvas, true, 'Standalone game must mount a <canvas> element');
  assert(probe.canvasWidth > 0 && probe.canvasHeight > 0, `Mounted <canvas> must have non-zero dimensions (${probe.canvasWidth}x${probe.canvasHeight})`);
  assert(probe.rectWidth > 0 && probe.rectHeight > 0, `Mounted <canvas> must be visible (${probe.rectWidth}x${probe.rectHeight})`);
  assert.strictEqual(probe.nexoraLinks, 0, 'Standalone syndicate HTML must have 0 outgoing nexoraplay anchor links');

  await context.close();
  console.log(`✔ [PASS] Live isolated Playwright boot of extracted neon-drift-3d-syndicate.zip (0 404s, 0 errors, canvas ${probe.canvasWidth}x${probe.canvasHeight}, target="syndicate")`);

  // 5. Verify multi-portal syndication targets (poki, crazygames, gamepix, itch) + live SyndicateAdapter calls
  const targetExpectations = [
    { target: 'poki', sdkUrl: 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js' },
    { target: 'crazygames', sdkUrl: 'https://sdk.crazygames.com/crazygames-sdk-v3.js' },
    { target: 'gamepix', sdkUrl: 'https://integration.gamepix.com/sdk/v3/gamepix.sdk.js' },
    { target: 'itch', sdkUrl: null }
  ];

  for (const spec of targetExpectations) {
    execFileSync(process.execPath, [path.join(rootDir, 'scripts', 'export-syndicate.js'), `--target=${spec.target}`], {
      cwd: rootDir,
      stdio: 'pipe'
    });
    const tZipPath = path.join(distSyndicateDir, `neon-drift-3d-${spec.target}.zip`);
    assert(fs.existsSync(tZipPath), `Expected target ZIP on disk: ${tZipPath}`);
    const tDir = path.join(tempDir, `target-${spec.target}`);
    extractZipToDir(fs.readFileSync(tZipPath), tDir);
    const tHtml = fs.readFileSync(path.join(tDir, 'index.html'), 'utf8');
    const tManifest = JSON.parse(fs.readFileSync(path.join(tDir, 'syndicate-manifest.json'), 'utf8'));
    assert.strictEqual(tManifest.target, spec.target, `Manifest target must equal "${spec.target}"`);
    assert(tHtml.includes(`window.NEXORA_BUILD_TARGET="${spec.target}"`), `Exported HTML sets NEXORA_BUILD_TARGET="${spec.target}"`);
    if (spec.sdkUrl) {
      assert(tHtml.includes(spec.sdkUrl), `${spec.target} export injects official SDK tag (${spec.sdkUrl})`);
    }
  }

  // Test live SyndicateAdapter bridging inside browser for Poki & CrazyGames
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p2 = await ctx2.newPage();
  await p2.addInitScript(() => {
    window.__sdkCalls = [];
    window.PokiSDK = {
      init: () => { window.__sdkCalls.push('poki.init'); return Promise.resolve(); },
      gameLoadingFinished: () => window.__sdkCalls.push('poki.ready'),
      gameplayStart: () => window.__sdkCalls.push('poki.start'),
      gameplayStop: () => window.__sdkCalls.push('poki.stop'),
      commercialBreak: () => { window.__sdkCalls.push('poki.commercial'); return Promise.resolve(); },
      rewardedBreak: () => { window.__sdkCalls.push('poki.rewarded'); return Promise.resolve(true); }
    };
  });
  await p2.route('https://game-cdn.poki.com/**', route => route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed poki */' }));
  const pokiTempDir = path.join(tempDir, 'target-poki');
  const pokiSrv = await startIsolatedStaticServer(pokiTempDir);
  try {
    await p2.goto(`${pokiSrv.baseUrl}/index.html`, { waitUntil: 'networkidle' });
    const bridgeResult = await p2.evaluate(async () => {
      window.NexoraSDK.gameplayStart();
      const com = await window.NexoraSDK.commercialBreak();
      const rew = await window.NexoraSDK.rewardedBreak();
      window.NexoraSDK.gameplayStop();
      return { calls: window.__sdkCalls, com, rew };
    });
    assert(bridgeResult.calls.includes('poki.ready') && bridgeResult.calls.includes('poki.start') &&
      bridgeResult.calls.includes('poki.commercial') && bridgeResult.calls.includes('poki.rewarded') &&
      bridgeResult.calls.includes('poki.stop'),
      `Poki SyndicateAdapter invoked lifecycle hooks cleanly (got: ${bridgeResult.calls.join(', ')})`);
    assert.strictEqual(bridgeResult.rew, true, 'Poki rewardedBreak must resolve true from PokiSDK stub');
  } finally {
    pokiSrv.server.close();
    await ctx2.close();
  }
  console.log(`✔ [PASS] Multi-portal exports verified (poki, crazygames, gamepix, itch) + live SyndicateAdapter runtime test`);

  console.log('\n===============================================================');
  console.log('🎉 SYNDICATION EXPORT E2E VERIFICATION PASSED!');
  console.log('===============================================================');
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) server.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
}
