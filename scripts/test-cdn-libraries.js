/**
 * Checks that the CDN links AI tools write for common game libraries are swapped for NexoraPlay's
 * own copies, in the browser validator, the compiled sandbox document and the edge validator,
 * and that the files they point at exist.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeCdnLibraries, VENDORED_CLASSIC_LIBRARIES } from '../shared/cdn-libraries.js';
import {
  validateCartridgeHtml,
  compileSandboxedCartridge,
  buildCartridgeImportMap,
  inlineClassicLibraries,
  resolveBlobImportMapHtml
} from '../portal/cartridge/cartridgeValidator.js';
import { validateEdgeCartridgeHtml } from '../functions/api/cart/[[id]].js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
function check(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✔ ${name}`);
  } catch (err) {
    console.error(`  ✘ ${name}`);
    throw err;
  }
}

const page = (head, body = '<canvas></canvas>') =>
  `<!DOCTYPE html><html><head><title>T</title>${head}</head><body>${body}</body></html>`;

console.log('CDN library swap');

const classicCases = [
  ['https://cdn.jsdelivr.net/npm/phaser@3.60.0/dist/phaser.min.js', '/vendor/classic/phaser.min.js'],
  ['https://cdn.jsdelivr.net/npm/phaser@3/dist/phaser.js', '/vendor/classic/phaser.min.js'],
  ['https://unpkg.com/phaser@3.80.1/dist/phaser-arcade-physics.min.js', '/vendor/classic/phaser.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/phaser/3.70.0/phaser.min.js', '/vendor/classic/phaser.min.js'],
  ['https://cdn.jsdelivr.net/npm/p5@1.9.0/lib/p5.min.js', '/vendor/classic/p5.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.4.0/p5.js', '/vendor/classic/p5.min.js'],
  ['https://cdn.jsdelivr.net/npm/matter-js@0.19.0/build/matter.min.js', '/vendor/classic/matter.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.18.0/matter.min.js', '/vendor/classic/matter.min.js'],
  ['https://cdn.jsdelivr.net/npm/howler@2.2.3/dist/howler.min.js', '/vendor/classic/howler.min.js'],
  ['//cdnjs.cloudflare.com/ajax/libs/howler/2.2.4/howler.core.min.js', '/vendor/classic/howler.min.js']
];

check('classic script links point at /vendor/classic/', () => {
  for (const [url, expected] of classicCases) {
    const { html, swapped } = normalizeCdnLibraries(page(`<script src="${url}"></script>`));
    assert.ok(html.includes(`src="${expected}"`), `${url} → ${expected}`);
    assert.ok(!html.includes(url), `${url} removed`);
    assert.equal(swapped.length, 1);
  }
});

check('other majors and unknown files are left alone', () => {
  const untouched = [
    'https://cdn.jsdelivr.net/npm/phaser@2.6.2/build/phaser.min.js',
    'https://cdn.jsdelivr.net/npm/p5@2.0.0/lib/p5.min.js',
    'https://cdn.jsdelivr.net/npm/p5@1.9.0/lib/addons/p5.sound.min.js',
    'https://example.com/phaser.min.js',
    'https://cdn.jsdelivr.net/npm/lodash@4/lodash.min.js'
  ];
  for (const url of untouched) {
    const input = page(`<script src="${url}"></script>`);
    const { html, swapped } = normalizeCdnLibraries(input);
    assert.equal(html, input, url);
    assert.deepEqual(swapped, []);
  }
});

check('three.js module URLs become the import map names', () => {
  const src = `<script type="module">
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from "https://unpkg.com/three@0.152.2/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as T2 from 'https://esm.sh/three@0.170.0';
</script>`;
  const { html, swapped } = normalizeCdnLibraries(page(src));
  assert.ok(html.includes(`from 'three';`));
  assert.ok(html.includes(`from "three/addons/controls/OrbitControls.js"`));
  assert.ok(html.includes(`from 'three/addons/loaders/GLTFLoader.js'`));
  assert.ok(html.includes(`T2 from 'three'`));
  assert.ok(!/jsdelivr|unpkg|esm\.sh/.test(html));
  assert.deepEqual(swapped.sort(), ['three.js', 'three.js GLTFLoader', 'three.js OrbitControls']);
});

check('a game with no CDN links comes back unchanged', () => {
  const input = page('<script>let x = 1;</script>');
  assert.equal(normalizeCdnLibraries(input).html, input);
});

check('browser validator swaps, notes it, and keeps no CDN link', () => {
  const v = validateCartridgeHtml(page('<script src="https://cdn.jsdelivr.net/npm/phaser@3.60.0/dist/phaser.min.js"></script>'));
  assert.equal(v.valid, true);
  assert.ok(v.sanitizedHtml.includes('/vendor/classic/phaser.min.js'));
  assert.deepEqual(v.librariesSwapped, ['Phaser 3']);
  assert.ok(v.warnings.some(w => w.includes('Phaser 3')));
  assert.ok(!v.warnings.some(w => w.includes('blocked by the air-gapped CSP')));
});

check('compiled sandbox document loads the copy from the portal origin, allowed by its CSP', () => {
  const c = compileSandboxedCartridge(
    page('<script src="https://cdn.jsdelivr.net/npm/p5@1.9.0/lib/p5.min.js"></script>'),
    { portalOrigin: 'https://nexoraplay.example' }
  );
  assert.ok(c.compiledHtml.includes('src="https://nexoraplay.example/vendor/classic/p5.min.js"'));
  assert.ok(c.csp.includes('https://nexoraplay.example/vendor/'));
});

check('import map serves OrbitControls next to GLTFLoader', () => {
  const map = buildCartridgeImportMap('https://nexoraplay.example');
  assert.equal(map.imports['three/addons/controls/OrbitControls.js'], 'https://nexoraplay.example/vendor/OrbitControls.js');
  assert.equal(map.imports['three/addons/loaders/GLTFLoader.js'], 'https://nexoraplay.example/vendor/GLTFLoader.js');
});

check('edge validator accepts a CDN game after the swap and stores the local path', () => {
  const raw = page('<script src="https://cdn.jsdelivr.net/npm/matter-js@0.19.0/build/matter.min.js"></script>');
  const res = validateEdgeCartridgeHtml(raw);
  assert.equal(res.valid, true, res.error);
  assert.ok(res.html.includes('src="/vendor/classic/matter.min.js"'));
  const blocked = validateEdgeCartridgeHtml(page('<script src="https://example.com/x.js"></script>'));
  assert.equal(blocked.valid, false);
});

check('every swapped file exists and carries a license notice', () => {
  const licenses = fs.readFileSync(path.join(rootDir, 'public/vendor/LICENSES.md'), 'utf8');
  for (const lib of VENDORED_CLASSIC_LIBRARIES) {
    const file = path.join(rootDir, 'public', lib.file);
    assert.ok(fs.statSync(file).size > 10_000, `${lib.file} present`);
    assert.ok(licenses.includes(path.basename(lib.file)), `${lib.file} listed in LICENSES.md`);
  }
  const orbit = fs.readFileSync(path.join(rootDir, 'public/vendor/OrbitControls.js'), 'utf8');
  assert.ok(/from 'three'/.test(orbit), 'OrbitControls imports the bare three specifier');
  assert.ok(licenses.includes('OrbitControls.js'));
});

check('starter prompt only promises libraries the sandbox serves', () => {
  const prompt = fs.readFileSync(path.join(rootDir, 'portal/creator/starterPrompt.js'), 'utf8');
  for (const name of ['Phaser 3', 'p5.js', 'Matter.js', 'Howler.js', 'OrbitControls', 'GLTFLoader']) {
    assert.ok(prompt.includes(name), `${name} in prompt`);
  }
});

// Safari lets no site file into a frame without an origin, so the libraries travel inside the document.
{
  const origin = 'https://nexoraplay.example';
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({ ok: url.endsWith('matter.min.js'), text: async () => 'var s = "$&</script>"; // three' });
  try {
    const compiled = compileSandboxedCartridge(page('<script src="https://cdn.jsdelivr.net/npm/matter-js@0.19.0/build/matter.min.js"></script><script src="https://cdn.jsdelivr.net/npm/p5@1.9.0/lib/p5.min.js"></script>'), { portalOrigin: origin }).compiledHtml;
    const { html } = await resolveBlobImportMapHtml(compiled, origin);
    check('classic libraries are written into the document, and one that will not load stays a link', () => {
      assert.ok(html.includes('<script>var s = "$&<\\/script>"; // three</script>'), 'the library is in the page, word for word');
      assert.ok(!html.includes(`src="${origin}/vendor/classic/matter.min.js"`));
      assert.ok(html.includes(`src="${origin}/vendor/classic/p5.min.js"`));
    });
    globalThis.fetch = async () => ({ ok: true, text: async () => 'let shared;' });
    const own = await inlineClassicLibraries('<script src="/games/shared/nexora-sdk.js"></script><script src="/games/other.js"></script>', origin);
    check('our own shared scripts too, and nothing else', () => {
      assert.equal(own, '<script>let shared;</script><script src="/games/other.js"></script>');
    });
    const host = fs.readFileSync(path.join(rootDir, 'games/shared/cartridge-host.html'), 'utf8');
    check('the host page needs no second file', () => assert.ok(!/<script[^>]+src=/.test(host) && host.includes('NEXORA_CARTRIDGE_HOST_READY')));
  } finally {
    globalThis.fetch = realFetch;
  }
}

console.log(`\n${passed} CDN library checks passed.`);
