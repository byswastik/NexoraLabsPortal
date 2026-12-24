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
  resolveCartridgeLibraries,
  gameAsFile
} from '../portal/cartridge/cartridgeValidator.js';
import { inlineFonts, inlineClassicLibraries } from '../portal/cartridge/libraryLoader.js';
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
  ['//cdnjs.cloudflare.com/ajax/libs/howler/2.2.4/howler.core.min.js', '/vendor/classic/howler.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', '/vendor/classic/three-r128.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/three.js/0.158.0/three.min.js', '/vendor/classic/three-r159.min.js'],
  ['https://unpkg.com/three@0.128.0/build/three.min.js', '/vendor/classic/three-r128.min.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.155/build/three.min.js', '/vendor/classic/three-r159.min.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js', '/vendor/classic/three-r128/controls/OrbitControls.js'],
  ['https://unpkg.com/three@0.128.0/examples/js/postprocessing/UnrealBloomPass.js', '/vendor/classic/three-r128/postprocessing/UnrealBloomPass.js'],
  ['https://unpkg.com/react@18/umd/react.production.min.js', '/vendor/classic/react.min.js'],
  ['https://unpkg.com/react-dom@18/umd/react-dom.development.js', '/vendor/classic/react-dom.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/react/18.2.0/umd/react.production.min.js', '/vendor/classic/react.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.2.0/umd/react-dom.production.min.js', '/vendor/classic/react-dom.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js', '/vendor/classic/tone.min.js'],
  ['https://unpkg.com/tone', '/vendor/classic/tone.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/pixi.js/7.2.4/pixi.min.js', '/vendor/classic/pixi7.min.js'],
  ['https://pixijs.download/release/pixi.js', '/vendor/classic/pixi8.min.js'],
  ['https://cdn.jsdelivr.net/npm/pixi.js@8/dist/pixi.min.js', '/vendor/classic/pixi8.min.js'],
  ['https://unpkg.com/kaboom@3000.0.1/dist/kaboom.js', '/vendor/classic/kaboom.min.js'],
  ['https://unpkg.com/kaplay@3001/dist/kaplay.js', '/vendor/classic/kaplay.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/cannon.js/0.6.2/cannon.min.js', '/vendor/classic/cannon.min.js'],
  ['https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js', '/vendor/classic/confetti.min.js'],
  ['https://code.jquery.com/jquery-3.6.0.min.js', '/vendor/classic/jquery.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/simplex-noise/2.4.0/simplex-noise.min.js', '/vendor/classic/simplex-noise.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.4/addons/p5.sound.min.js', '/vendor/classic/p5.sound.min.js'],
  ['https://cdn.jsdelivr.net/npm/nipplejs@0.10.1/dist/nipplejs.min.js', '/vendor/classic/nipplejs.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js', '/vendor/classic/chess.min.js'],
  ['https://aframe.io/releases/1.5.0/aframe.min.js', '/vendor/classic/aframe.min.js'],
  ['https://threejs.org/examples/fonts/helvetiker_bold.typeface.json', '/vendor/three-fonts/helvetiker_bold.typeface.json'],
  ['https://cdn.jsdelivr.net/npm/three@0.133.0/examples/js/loaders/FontLoader.js', '/vendor/own/nothing.js'],
  ['https://cdn.jsdelivr.net/npm/sweetalert2@11', '/vendor/classic/sweetalert2.min.js'],
  ['https://cdn.jsdelivr.net/npm/sortablejs@1.15.0/Sortable.min.js', '/vendor/classic/sortable.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.0/Sortable.min.js', '/vendor/classic/sortable.min.js'],
  ['https://cdn.jsdelivr.net/npm/interactjs/dist/interact.min.js', '/vendor/classic/interact.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/interact.js/1.10.11/interact.min.js', '/vendor/classic/interact.min.js'],
  ['https://cdn.jsdelivr.net/npm/lz-string@1.5.0/libs/lz-string.min.js', '/vendor/classic/lz-string.min.js'],
  ['https://cdn.jsdelivr.net/npm/localforage@1.10.0/dist/localforage.min.js', '/vendor/classic/localforage.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/localforage/1.10.0/localforage.min.js', '/vendor/classic/localforage.min.js'],
  ['https://unpkg.com/dexie/dist/dexie.js', '/vendor/classic/dexie.min.js'],
  ['https://unpkg.com/dexie@latest/dist/dexie.min.js', '/vendor/classic/dexie.min.js'],
  ['https://cdn.jsdelivr.net/npm/idb@8/build/umd.js', '/vendor/classic/idb.min.js'],
  ['https://cdn.jsdelivr.net/npm/idb-keyval@6/dist/umd.js', '/vendor/classic/idb-keyval.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/moment.js/2.29.4/moment.min.js', '/vendor/classic/moment.min.js'],
  ['https://cdn.jsdelivr.net/npm/dayjs@1/dayjs.min.js', '/vendor/classic/dayjs.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/two.js/0.8.10/two.min.js', '/vendor/classic/two.min.js'],
  ['https://unpkg.com/zdog@1/dist/zdog.dist.min.js', '/vendor/classic/zdog.min.js'],
  ['https://unpkg.com/kontra@9.0.0/kontra.min.js', '/vendor/classic/kontra.min.js'],
  ['https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js', '/vendor/classic/bootstrap.min.js'],
  ['https://unpkg.com/preact@10/hooks/dist/hooks.umd.js', '/vendor/classic/preact-hooks.min.js'],
  ['https://unpkg.com/preact@10/dist/preact.umd.js', '/vendor/classic/preact.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js', '/vendor/classic/gsap/ScrollTrigger.min.js'],
  ['https://cdn.babylonjs.com/gui/babylon.gui.min.js', '/vendor/classic/babylon-gui.min.js'],
  ['https://cdn.socket.io/4.7.2/socket.io.min.js', '/vendor/own/online-play.js'],
  ['https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js', '/vendor/own/online-play.js'],
  ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', '/vendor/own/supabase.js'],
  ['https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js', '/vendor/own/firebase-compat.js'],
  ['https://www.gstatic.com/firebasejs/7.24.0/firebase.js', '/vendor/own/firebase-compat.js'],
  ['https://cdn.jsdelivr.net/npm/phaser@4.0.0/dist/phaser.min.js', '/vendor/classic/phaser4.min.js'],
  ['https://cdn.jsdelivr.net/npm/p5@2.0.0/lib/p5.min.js', '/vendor/classic/p5v2.min.js'],
  ['https://cdn.jsdelivr.net/npm/animejs/dist/bundles/anime.umd.min.js', '/vendor/classic/anime4.min.js'],
  ['https://code.playcanvas.com/playcanvas-stable.min.js', '/vendor/classic/playcanvas.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/gl-matrix/2.8.1/gl-matrix-min.js', '/vendor/classic/gl-matrix.min.js'],
  ['https://cdn.jsdelivr.net/npm/poly-decomp@0.3.0/build/decomp.min.js', '/vendor/classic/decomp.min.js'],
  ['https://unpkg.com/roughjs@latest/bundled/rough.js', '/vendor/classic/rough.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/paper.js/0.12.17/paper-full.min.js', '/vendor/classic/paper.min.js']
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
    'https://cdn.jsdelivr.net/npm/phaser@1.1.6/build/phaser.min.js',
    'https://cdn.jsdelivr.net/npm/p5@3.0.0/lib/p5.min.js',
    'https://example.com/phaser.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/tensorflow/4.0.0/tf.min.js'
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

check('the same libraries under other roofs: mirrors in China, Trickle, Yandex, Microsoft', () => {
  for (const [link, ours] of [
    ['https://cdn.staticfile.net/three.js/r128/three.min.js', 'three-r128.min.js'], ['https://lib.baomitu.com/howler/2.2.4/howler.min.js', 'howler.min.js'], ['https://cdn.bootcdn.net/ajax/libs/phaser/3.60.0/phaser.min.js', 'phaser.min.js'],
    ['https://lf3-cdn-tos.bytecdntp.com/cdn/expire-1-M/three.js/r128/three.min.js', 'three-r128.min.js'], ['https://s4.zstatic.net/ajax/libs/gsap/3.12.5/gsap.min.js', 'gsap.min.js'], ['https://registry.npmmirror.com/phaser/3.80.1/files/dist/phaser.min.js', 'phaser.min.js'],
    ['https://resource.trickle.so/vendor_lib/unpkg/react@18/umd/react.production.min.js', 'react.min.js'], ['https://yastatic.net/jquery/3.3.1/jquery.min.js', 'jquery.min.js'], ['https://ajax.aspnetcdn.com/ajax/jQuery/jquery-3.6.0.min.js', 'jquery.min.js'], ['https://gcore.jsdelivr.net/npm/vue@3/dist/vue.global.js', 'vue.min.js']
  ]) assert.ok(normalizeCdnLibraries(`<script src="${link}"></script>`).html.includes(`/vendor/classic/${ours}`), link);
  assert.match(normalizeCdnLibraries('<link href="https://fonts.loli.net/css2?family=Press+Start+2P" rel="stylesheet">').html, /press%20start%202p|Press\+Start\+2P|Press%20Start%202P/i);
  for (const [link, ours] of [
    ['https://code.jquery.com/ui/1.13.2/jquery-ui.min.js', 'jquery-ui.min.js'], ['https://ajax.googleapis.com/ajax/libs/jqueryui/1.12.1/jquery-ui.min.js', 'jquery-ui.min.js'], ['https://cdn.jsdelivr.net/npm/vue@2.7.14/dist/vue.js', 'vue2.min.js'],
    ['https://cdnjs.cloudflare.com/ajax/libs/jqueryui-touch-punch/0.2.3/jquery.ui.touch-punch.min.js', 'touch-punch.min.js'], ['https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', 'leaflet.min.js'], ['https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'leaflet.min.js'],
    ['https://cdnjs.cloudflare.com/ajax/libs/toastr.js/latest/toastr.min.js', 'toastr.min.js'], ['https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js', 'highlight.min.js'], ['https://unpkg.com/prop-types/prop-types.min.js', 'prop-types.min.js'], ['https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/PixiPlugin.min.js', 'gsap/PixiPlugin.min.js'],
    ['https://unpkg.com/excalibur@0.29.3/build/dist/excalibur.min.js', 'excalibur.min.js'], ['https://cdnjs.cloudflare.com/ajax/libs/playcanvas/1.62.2/playcanvas.min.js', 'playcanvas1.min.js'], ['https://cdn.jsdelivr.net/npm/playcanvas@2.4.0/build/playcanvas.min.js', 'playcanvas.min.js'],
    ['https://unpkg.com/crisp-game-lib@latest/docs/bundle.js', 'crisp-game-lib.js'], ['https://unpkg.com/sounds-some-sounds@3.1.1/build/index.js', 'sounds-some-sounds.js'], ['https://unpkg.com/algo-chip@1.0.1/packages/core/dist/algo-chip.umd.js', 'sounds-some-sounds.js'],
    ['https://unpkg.com/pixi-filters@3.1.1/dist/pixi-filters.js', 'pixi-filters5.min.js'], ['https://cdn.jsdelivr.net/npm/pixi-filters@latest/dist/browser/pixi-filters.min.js', 'pixi-filters5.min.js'],
    ['https://cdn.jsdelivr.net/npm/pixi-filters@6.0.4/dist/pixi-filters.min.js', 'pixi-filters6.min.js'], ['https://unpkg.com/lodash.clonedeep@4.5.0/index.js', 'clone-deep.js'], ['https://cdn.jsdelivr.net/npm/phaser-raycaster@0.10.4/dist/phaser-raycaster.min.js', 'phaser-raycaster.min.js'],
    ['https://cdn.babylonjs.com/havok/HavokPhysics_umd.js', 'havok.min.js'], ['https://cdnjs.cloudflare.com/ajax/libs/handlebars.js/4.7.7/handlebars.min.js', 'handlebars.min.js'],
    ['https://cdn.jsdelivr.net/npm/vue/dist/vue.js', 'vue2.min.js'], ['https://unpkg.com/vue@3', 'vue.min.js'], ['https://cdn.jsdelivr.net/gh/kripken/ammo.js@HEAD/builds/ammo.wasm.js', 'ammo.min.js'], ['https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/js/materialize.min.js', 'materialize.min.js']
  ]) assert.ok(normalizeCdnLibraries(`<script src="${link}"></script>`).html.includes(`/vendor/classic/${ours}`), link);
  assert.ok(normalizeCdnLibraries('<script src="https://unpkg.com/algo-chip@1.0.1/packages/util/dist/algo-chip-util.umd.js"></script>').html.includes('own/nothing.js'));
  assert.ok(normalizeCdnLibraries('<script src="https://polyfill.io/v3/polyfill.min.js?features=es6"></script>').html.includes('own/nothing.js'));
  for (const [link, ours] of [['https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css', 'leaflet'], ['https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css', 'highlight'], ['https://cdn.jsdelivr.net/npm/bulma@0.9.4/css/bulma.min.css', 'bulma'], ['https://unpkg.com/98.css', 'win98'], ['https://cdnjs.cloudflare.com/ajax/libs/normalize/8.0.1/normalize.min.css', 'normalize'], ['https://code.jquery.com/ui/1.13.2/themes/base/jquery-ui.css', 'jqueryui']])
    assert.ok(normalizeCdnLibraries(`<link rel="stylesheet" href="${link}">`).html.includes(`/vendor/sheets/${ours}.css`), link);
  assert.match(normalizeCdnLibraries('<link rel="stylesheet" href="https://fonts.cdnfonts.com/css/press-start-2p">').html, /family=press%20start%202p/);
  assert.match(normalizeCdnLibraries('<link rel="stylesheet" href="https://resource.trickle.so/vendor_lib/unpkg/lucide-static@0.516.0/font/lucide.css">').html, /vendor\/icons\/lucide\.css/);
  assert.match(normalizeCdnLibraries('<script type="module">import * as THREE from "https://registry.npmmirror.com/three/0.160.0/files/build/three.module.js";</script>').html, /from "three"/);
});

check('every swapped file exists and carries a license notice', () => {
  const licenses = fs.readFileSync(path.join(rootDir, 'public/vendor/LICENSES.md'), 'utf8');
  for (const lib of VENDORED_CLASSIC_LIBRARIES) {
    const file = path.join(rootDir, 'public', lib.file);
    if (lib.file.includes('$1')) continue;
    assert.ok(fs.statSync(file).size > (/decomp|filesaver|mousetrap|seedrandom|stats|zzfx|htm|hooks|idb|lz-string|dayjs|js-confetti|notyf|attractors|toastify|toastr|touch-punch|prop-types|keymaster|own\//.test(file) ? 40 : 9_000), `${lib.file} present`);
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
    const html = await resolveCartridgeLibraries(compiled, origin);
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
    globalThis.fetch = async (url) => ({ ok: true, text: async () => fs.readFileSync(path.join(rootDir, 'public', new URL(url).pathname), 'utf8') });
    const styled = validateCartridgeHtml(page(`<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet"><link rel="stylesheet" href="https://unpkg.com/nes.css@2.3.0/css/nes.min.css"><style>@import url('https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css');</style>`));
    const look = await resolveCartridgeLibraries(compileSandboxedCartridge(styled.sanitizedHtml, { portalOrigin: origin }).compiledHtml, origin);
    check('whole looks for a page (Bootstrap, NES.css, Animate.css) come along', () => {
      assert.ok(styled.valid && look.includes('--bs-body-color') && look.includes('.nes-btn') && look.includes('animate__bounce'));
      assert.ok(!/<link[^>]*sheets|@import/.test(look));
      assert.ok(validateEdgeCartridgeHtml(styled.sanitizedHtml).valid !== false);
    });
    globalThis.fetch = async (url) => {
      const bytes = fs.readFileSync(path.join(rootDir, 'public', new URL(url).pathname));
      return { ok: true, text: async () => bytes.toString(), arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) };
    };
    const shelf = Object.fromEntries(await Promise.all(['icon-shelf', 'chess-club', 'stick-walk'].map(async (name) => {
      const taken = validateCartridgeHtml(fs.readFileSync(path.join(rootDir, 'tests/fixtures/games', `${name}.html`), 'utf8'));
      return [name, [taken, await resolveCartridgeLibraries(compileSandboxedCartridge(taken.sanitizedHtml, { portalOrigin: origin }).compiledHtml, origin)]];
    })));
    const plates = await inlineFonts('<img src="https://placehold.co/64x32/ff0055/fff?text=Big+Boss"><div style="background:url(https://via.placeholder.com/150)"></div>', origin);
    check('icon fonts, letters asked for from code, chess men and Phaser plugins come along', () => {
      for (const [taken, ready] of Object.values(shelf)) {
        assert.ok(taken.valid && validateEdgeCartridgeHtml(taken.sanitizedHtml).valid !== false);
        assert.ok(!/<(?:script|link)\b[^>]*(?:src|href)=["'](?:https?:)?\/\/(?!x\.)/.test(taken.sanitizedHtml), 'no link leads out');
        assert.ok(!/<link[^>]*vendor\/icons/.test(ready));
      }
      const icons = shelf['icon-shelf'][1];
      for (const word of ['.bi-play-fill::before', '.ri-trophy-line::before', '.bxs-heart::before', '.ph-trophy::before', '.mdi-heart::before', 'font-family:"icons-ph-fill"', 'font-family:"Material Symbols Outlined"', 'font-family:"Pacifico"', '"heart-sharp":"<svg', 'YaGames', 'Telegram']) assert.ok(icons.includes(word), word);
      assert.ok(/<img id="next"[^>]*src="data:image\/svg/.test(shelf['chess-club'][1]));
      assert.ok(plates.includes('width%3D%2264%22%20height%3D%2232%22') && plates.includes('%23ff0055') && plates.includes('Big%20Boss') && !/placehold/.test(plates));
      assert.ok(/load\.plugin\('rexvirtualjoystickplugin', 'data:text\/javascript;base64,/.test(shelf['stick-walk'][1]));
    });
    globalThis.fetch = async (url) => {
      const file = path.join(rootDir, 'public', new URL(url, origin).pathname);
      return { ok: fs.existsSync(file), text: async () => fs.readFileSync(file, 'utf8') };
    };
    const kept = await gameAsFile({ title: 'Glücks Rad! 幸運', html: page('<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.160.0/build/three.module.js"}}</script><script src="https://cdn.jsdelivr.net/npm/matter-js@0.19.0/build/matter.min.js"></script><script type="module">import * as THREE from "three"; new THREE.Scene();</script>') }, origin);
    const plain = await gameAsFile({ title: '???', html: '<canvas id="c"></canvas><script>let a = 1;</script>' }, origin);
    check('a downloaded game is one file that needs nothing from anywhere', () => {
      assert.equal(kept.name, 'glücks-rad-幸運.html');
      assert.ok(/WebGLRenderer/.test(kept.html) && /Matter/.test(kept.html), 'its libraries are in it');
      assert.ok(!/<script[^>]+src=/.test(kept.html) && !kept.html.includes('type="importmap">{"imports"'), 'and no link is left');
      assert.ok(!/Content-Security-Policy|NEXORA_CARTRIDGE_BRIDGE/.test(kept.html), 'without the wrapping it gets on the site');
      assert.equal(plain.name, 'game.html');
      assert.ok(/^<!DOCTYPE html>/.test(plain.html) && /<canvas id="c">/.test(plain.html) && !/importmap/.test(plain.html));
    });
    const host = fs.readFileSync(path.join(rootDir, 'games/shared/cartridge-host.html'), 'utf8');
    check('the host page needs no second file', () => assert.ok(!/<script[^>]+src=/.test(host) && host.includes('NEXORA_CARTRIDGE_HOST_READY')));
  } finally {
    globalThis.fetch = realFetch;
  }
}

console.log(`\n${passed} CDN library checks passed.`);
