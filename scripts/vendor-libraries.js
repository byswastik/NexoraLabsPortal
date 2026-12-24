/**
 * Lays out the game libraries NexoraPlay serves itself (public/vendor/), from the official npm
 * packages. Run it by hand when a version changes; the results are committed.
 *
 *   npm pack three@0.128.0 react@18.3.1 …   (each unpacked to <dir>/x-<name>-<version>/package)
 *   node scripts/vendor-libraries.js <dir>
 *
 * It also writes shared/umd-exports.js: the names each older-style (UMD) library offers, so a game
 * that says `import { useState } from 'react'` finds them, see portal/cartridge/libraryLoader.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import { CHESS_PIECES, chessPiece } from './vendor-src/chess-pieces.mjs';
import vm from 'node:vm';
import { daisyRules } from './vendor-src/daisy.mjs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.resolve(process.argv[2] || '.');
const vendor = path.join(root, 'public/vendor');
const pkg = (name, file) => path.join(from, `x-${name}`, 'package', file);

/** Fonts AI tools like to give a game, Latin letters only. `wght` files hold every weight. */
const FONTS = {
  'Press Start 2P': [400], VT323: [400], Bangers: [400], 'Luckiest Guy': [400], Rajdhani: [500, 700], Audiowide: [400], 'Russo One': [400],
  Bungee: [400], Poppins: [400, 600, 800], 'Share Tech Mono': [400], Silkscreen: [400, 700], Creepster: [400], 'Permanent Marker': [400],
  Righteous: [400], 'Lilita One': [400], Orbitron: 'wght', Fredoka: 'wght', 'Exo 2': 'wght', Inter: 'wght', Roboto: 'wght', Montserrat: 'wght',
  Nunito: 'wght', 'Space Grotesk': 'wght', 'Pixelify Sans': 'wght', Cinzel: 'wght', 'Baloo 2': 'wght', 'JetBrains Mono': 'wght',
  Oswald: 'wght', Outfit: 'wght', Quicksand: 'wght',
  ...Object.fromEntries(('Rubik,Lora,Playfair Display,Open Sans,Raleway,DM Sans,Work Sans,Manrope,Plus Jakarta Sans,Sora,Oxanium,Syne,Unbounded,Bricolage Grotesque,Geist,Geist Mono,'
    + 'Fira Code,Comfortaa,Caveat,Dancing Script,Merriweather,Saira,Teko,Handjet,Cormorant Garamond').split(',').map((n) => [n, 'wght'])),
  ...Object.fromEntries(('Bebas Neue,Anton,Archivo Black,Black Ops One,Pacifico,Lobster,Michroma,Electrolize,Aldrich,Monoton,Racing Sans One,Faster One,Chewy,Boogaloo,Titan One,Patrick Hand,'
    + 'Indie Flower,MedievalSharp,Uncial Antiqua,Pirata One,Metal Mania,Nosifer,Special Elite,IM Fell English,DotGothic16,Jersey 10,Jersey 15,Micro 5,Sixtyfour,Tiny5,Rubik Mono One,'
    + 'Dela Gothic One,Fugaz One,Bungee Shade,DM Serif Display,Abril Fatface,Major Mono Display,Nova Square,Gochi Hand,Shadows Into Light,Carter One,Paytone One,Alfa Slab One,Sigmar One,'
    + 'Changa One,Ultra,Bowlby One,Modak,Staatliches,Eater,Barriecito,New Rocker').split(',').map((n) => [n, [400]])),
  'Chakra Petch': [400, 700], 'Space Mono': [400, 700], 'IBM Plex Mono': [400, 700], 'IBM Plex Sans': [400, 700], Lato: [400, 700, 900], 'DM Mono': [400, 500], 'Crimson Text': [400, 700],
  Quantico: [400, 700], 'Cinzel Decorative': [400, 700, 900], Almendra: [400, 700], Kanit: [400, 700, 900], 'Courier Prime': [400, 700], 'Passion One': [400, 700], 'Londrina Solid': [400, 900],
  UnifrakturCook: [700]
};
const slug = (name) => name.toLowerCase().replace(/ /g, '-');

const FILES = {
  // The next majors, for games that ask for them by number
  'classic/phaser4.min.js': pkg('phaser-4.3.0', 'dist/phaser.min.js'),
  'classic/p5v2.min.js': pkg('p5-2.4.0', 'lib/p5.min.js'),
  'classic/anime4.min.js': pkg('animejs-4.5.0', 'dist/bundles/anime.umd.min.js'),
  'classic/playcanvas1.min.js': pkg('playcanvas1', 'build/playcanvas.min.js'),
  'classic/excalibur.min.js': pkg('excalibur30', 'build/dist/excalibur.min.js'),
  'classic/playcanvas.min.js': pkg('playcanvas', 'build/playcanvas.min.js'),
  'classic/decomp.min.js': pkg('poly-decomp', 'build/decomp.min.js'),
  'classic/rough.min.js': pkg('roughjs', 'bundled/rough.js'),
  'classic/paper.min.js': pkg('paper', 'dist/paper-full.min.js'),
  'classic/marked.min.js': pkg('marked', 'lib/marked.umd.js'),
  'classic/jszip.min.js': pkg('jszip', 'dist/jszip.min.js'),
  'classic/filesaver.min.js': pkg('file-saver', 'dist/FileSaver.min.js'),
  'classic/html2canvas.min.js': pkg('html2canvas', 'dist/html2canvas.min.js'),
  'classic/mousetrap.min.js': pkg('mousetrap', 'mousetrap.min.js'),
  'classic/hotkeys.min.js': pkg('hotkeys-js', 'dist/hotkeys-js.min.js'),
  'classic/regl.min.js': pkg('regl', 'dist/regl.min.js'),
  'classic/p2.min.js': pkg('p2', 'build/p2.min.js'),
  'classic/three-r128.min.js': pkg('three-0.128.0', 'build/three.min.js'),
  'classic/three-r159.min.js': pkg('three-0.159.0', 'build/three.min.js'),
  // With what React 19 added behind it, see scripts/vendor-src/react-newer.js
  'classic/react.min.js': [pkg('react-18.3.1', 'umd/react.production.min.js'), path.join(root, 'scripts/vendor-src/react-newer.js')],
  'classic/react-dom.min.js': [pkg('react-dom-18.3.1', 'umd/react-dom.production.min.js'), path.join(root, 'scripts/vendor-src/react-dom-newer.js')],
  'classic/tone.min.js': pkg('tone-14.8.49', 'build/Tone.js'),
  'classic/pixi7.min.js': pkg('pixi.js-7.4.2', 'dist/pixi.min.js'),
  'classic/pixi8.min.js': pkg('pixi.js-8.24.0', 'dist/pixi.min.js'),
  'classic/kaboom.min.js': pkg('kaboom-3000.1.17', 'dist/kaboom.js'),
  'classic/kaplay.min.js': pkg('kaplay-3001.0.19', 'dist/kaplay.js'),
  'classic/cannon.min.js': pkg('cannon-0.6.2', 'build/cannon.min.js'),
  'classic/confetti.min.js': pkg('canvas-confetti-1.9.4', 'dist/confetti.browser.js'),
  'classic/jquery.min.js': pkg('jquery-3.7.1', 'dist/jquery.min.js'),
  'classic/simplex-noise.js': pkg('simplex-noise-2.4.0', 'simplex-noise.js'),
  'classic/framer-motion.min.js': pkg('framer-motion-11.18.2', 'dist/framer-motion.js'),
  // With what versions 7 and 8 added, see scripts/vendor-src/babylon-newer.js
  'classic/babylon.min.js': [pkg('babylonjs-6.49.0', 'babylon.js'), path.join(root, 'scripts/vendor-src/babylon-newer.js')],
  'classic/tween.min.js': pkg('_tweenjs_tween.js', 'dist/tween.umd.js'),
  'classic/stats.min.js': pkg('stats.js', 'build/stats.min.js'),
  'classic/dat.gui.min.js': pkg('dat.gui', 'build/dat.gui.min.js'),
  'classic/lil-gui.min.js': pkg('lil-gui', 'dist/lil-gui.umd.min.js'),
  'classic/vue.min.js': pkg('vue', 'dist/vue.global.prod.js'),
  'classic/lodash.min.js': pkg('lodash', 'lodash.min.js'),
  'classic/gsap.min.js': pkg('gsap-3.15.1', 'dist/gsap.min.js'),
  'classic/anime.min.js': pkg('animejs-3.2.2', 'lib/anime.min.js'),
  'classic/seedrandom.min.js': pkg('seedrandom', 'seedrandom.min.js'),
  'classic/p5.sound.min.js': pkg('p5-1.11.13', 'lib/addons/p5.sound.min.js'),
  'classic/nipplejs.min.js': pkg('nipplejs', 'dist/nipplejs.js'),
  'classic/zzfx.min.js': pkg('zzfx', 'ZzFXMicro.js'),
  'classic/jsfxr.min.js': [pkg('jsfxr', 'riffwave.js'), pkg('jsfxr', 'sfxr.js')],
  'classic/planck.min.js': pkg('planck', 'dist/planck.min.js'),
  'classic/box2d.min.js': pkg('box2dweb', 'box2d.js'),
  'classic/chess.min.js': pkg('chess.js-0', 'chess.js'),
  'esm/chess.mjs': pkg('chess.js-1', 'dist/esm/chess.js'),
  'esm/zzfx.mjs': pkg('zzfx', 'ZzFX.js'),
  'classic/sweetalert2.min.js': pkg('sweetalert2', 'dist/sweetalert2.all.min.js'),
  'classic/aframe.min.js': pkg('aframe', 'dist/aframe-v1.7.1.min.js'),
  'classic/createjs.min.js': pkg('createjs', 'builds/1.0.0/createjs.min.js'),
  'classic/konva.min.js': pkg('konva', 'konva.min.js'),
  'classic/fabric.min.js': pkg('fabric', 'dist/fabric.min.js'),
  'classic/pathfinding.min.js': pkg('pathfinding', 'visual/lib/pathfinding-browser.min.js'),
  'classic/easystar.min.js': pkg('easystarjs', 'bin/easystar-0.4.4.min.js'),
  'classic/rot.min.js': pkg('rot-js', 'dist/rot.min.js'),
  'classic/littlejs.min.js': pkg('littlejsengine', 'dist/littlejs.min.js'),
  'classic/hammer.min.js': pkg('hammerjs', 'hammer.min.js'),
  'classic/typed.min.js': pkg('typed.js', 'dist/typed.umd.js'),
  'classic/d3.min.js': pkg('d3', 'dist/d3.min.js'),
  'classic/chart.min.js': pkg('chart.js', 'dist/chart.umd.js'),
  'classic/alpine.min.js': pkg('alpinejs', 'dist/cdn.min.js'),
  'classic/preact.min.js': pkg('preact', 'dist/preact.min.umd.js'),
  'classic/preact-hooks.min.js': pkg('preact', 'hooks/dist/hooks.umd.js'),
  'classic/htm.min.js': pkg('htm', 'dist/htm.umd.js'),
  'classic/babylon-loaders.min.js': pkg('babylonjs-loaders', 'babylonjs.loaders.min.js'),
  'classic/babylon-gui.min.js': pkg('babylonjs-gui', 'babylon.gui.min.js'),
  'classic/particles.min.js': pkg('particles.js', 'particles.js'),
  'classic/sortable.min.js': pkg('sortablejs', 'Sortable.min.js'),
  'classic/interact.min.js': pkg('interactjs', 'dist/interact.min.js'),
  'classic/lz-string.min.js': pkg('lz-string', 'libs/lz-string.min.js'),
  'classic/localforage.min.js': pkg('localforage', 'dist/localforage.min.js'),
  'classic/dexie.min.js': pkg('dexie', 'dist/dexie.min.js'),
  'classic/idb.min.js': pkg('idb', 'build/umd.js'),
  'classic/idb-keyval.min.js': pkg('idb-keyval', 'dist/umd.js'),
  'esm/idb.mjs': pkg('idb', 'build/index.js'),
  'esm/idb-keyval.mjs': pkg('idb-keyval', 'dist/index.js'),
  'classic/dayjs.min.js': pkg('dayjs', 'dayjs.min.js'),
  'classic/moment.min.js': pkg('moment', 'min/moment.min.js'),
  'classic/two.min.js': pkg('two.js', 'build/two.min.js'),
  'classic/zdog.min.js': pkg('zdog', 'dist/zdog.dist.min.js'),
  'classic/kontra.min.js': pkg('kontra', 'kontra.min.js'),
  'classic/bootstrap.min.js': pkg('bootstrap', 'dist/js/bootstrap.bundle.min.js'),
  'esm/two.mjs': pkg('two.js', 'build/two.module.js'),
  'esm/kontra.mjs': pkg('kontra', 'kontra.min.mjs'),
  'esm/yuka.mjs': pkg('yuka', 'build/yuka.module.js'),
  'esm/three-mesh-bvh.mjs': pkg('three-mesh-bvh', 'build/index.module.js'),
  'classic/lucide.min.js': pkg('lucide-1.96.0', 'dist/umd/lucide.min.js'),
  'classic/feather.min.js': pkg('feather-icons', 'dist/feather.min.js'),
  'classic/qrcodejs.min.js': pkg('qrcodejs2', 'qrcode.min.js'),
  'classic/qrcode-generator.js': pkg('qrcode-generator', 'dist/qrcode.js'),
  'classic/party.min.js': pkg('party-js', 'bundle/party.min.js'),
  'classic/js-confetti.min.js': pkg('js-confetti', 'dist/js-confetti.browser.js'),
  'classic/touch-punch.min.js': pkg('jquery-ui-touch-punch', 'jquery.ui.touch-punch.min.js'),
  'classic/prop-types.min.js': pkg('prop-types', 'prop-types.min.js'),
  'classic/mustache.min.js': pkg('mustache', 'mustache.min.js'),
  'classic/handlebars.min.js': pkg('handlebars', 'dist/handlebars.min.js'),
  'classic/mithril.min.js': pkg('mithril', 'mithril.min.js'),
  'classic/zepto.min.js': pkg('zepto', 'dist/zepto.min.js'),
  'classic/toastr.min.js': pkg('toastr', 'build/toastr.min.js'),
  'classic/keymaster.js': pkg('keymaster', 'keymaster.js'),
  'classic/highlight.min.js': pkg('_highlightjs_cdn-assets', 'highlight.min.js'),
  'sheets/toastr.css': pkg('toastr', 'build/toastr.min.css'),
  'sheets/leaflet.css': pkg('leaflet', 'dist/leaflet.css'),
  'sheets/highlight.css': pkg('_highlightjs_cdn-assets', 'styles/atom-one-dark.min.css'),
  'classic/swiper.min.js': pkg('swiper', 'swiper-bundle.min.js'),
  'classic/aos.min.js': pkg('aos', 'dist/aos.js'),
  'classic/math.min.js': pkg('mathjs', 'lib/browser/math.js'),
  'classic/sweetalert.min.js': pkg('sweetalert', 'dist/sweetalert.min.js'),
  'classic/toastify.min.js': pkg('toastify-js', 'src/toastify.js'),
  'classic/notyf.min.js': pkg('notyf', 'notyf.min.js'),
  'classic/fireworks.min.js': pkg('fireworks-js', 'dist/index.umd.js'),
  'classic/underscore.min.js': pkg('underscore', 'underscore-umd-min.js'),
  'classic/velocity.min.js': pkg('velocity-animate', 'velocity.min.js'),
  'classic/mo.min.js': pkg('_mojs_core', 'dist/mo.umd.js'),
  'classic/snap.svg.min.js': pkg('snapsvg', 'dist/snap.svg-min.js'),
  'classic/svg.min.js': pkg('_svgdotjs_svg.js', 'dist/svg.min.js'),
  'classic/raphael.min.js': pkg('raphael', 'raphael.min.js'),
  'classic/pizzicato.min.js': pkg('pizzicato', 'distr/Pizzicato.min.js'),
  'classic/crafty.min.js': pkg('craftyjs', 'dist/crafty-min.js'),
  'classic/phaser2.min.js': pkg('phaser-ce', 'build/phaser.min.js'),
  'classic/oimo.min.js': pkg('oimo', 'build/oimo.min.js'),
  'classic/axios.min.js': pkg('axios', 'dist/axios.min.js'),
  'classic/popmotion.min.js': pkg('popmotion', 'dist/popmotion.min.js'),
  'classic/proton.min.js': pkg('proton-engine', 'build/proton.min.js'),
  'classic/cash.min.js': pkg('cash-dom', 'dist/cash.min.js'),
  'classic/crisp-game-lib.js': pkg('crisp-game-lib', 'docs/bundle.js'),
  'classic/ink-full.min.js': pkg('inkjs', 'dist/ink-full.js'),
  'classic/sounds-some-sounds.js': pkg('sounds-some-sounds', 'build/index.js'),
  'classic/gif-capture-canvas.js': pkg('gif-capture-canvas', 'build/index.js'),
  'classic/clone-deep.js': pkg('lodash.clonedeep', 'index.js'),
  'classic/pixi-filters5.min.js': pkg('pixi-filters5', 'dist/browser/pixi-filters.js'),
  'classic/pixi-filters6.min.js': pkg('pixi-filters6', 'dist/pixi-filters.js'),
  'classic/phaser-raycaster.min.js': pkg('phaser-raycaster', 'dist/phaser-raycaster.min.js'),
  'classic/matter-attractors.min.js': pkg('matter-attractors', 'build/matter-attractors.min.js'),
  'classic/pts.min.js': pkg('pts', 'dist/pts.min.js'),
  'classic/abcjs.min.js': pkg('abcjs', 'dist/abcjs-basic-min.js'),
  'classic/qrcode.min.js': pkg('qrcode', 'build/qrcode.min.js'),
  'classic/pixi-sound.min.js': pkg('pixisound5', 'dist/pixi-sound.js'),
  'classic/tsparticles.min.js': pkg('tsparticles-2.12.0', 'tsparticles.bundle.min.js'),
  'sheets/chessboard.css': pkg('_chrisoakman_chessboardjs', 'dist/chessboard-1.0.0.min.css'),
  'sheets/swiper.css': pkg('swiper', 'swiper-bundle.min.css'),
  'sheets/aos.css': pkg('aos', 'dist/aos.css'),
  'sheets/toastify.css': pkg('toastify-js', 'src/toastify.css'),
  'sheets/notyf.css': pkg('notyf', 'notyf.min.css'),
  // Whole looks for a page, see KEPT_SHEETS in shared/page-links.js
  'sheets/bootstrap.css': pkg('bootstrap', 'dist/css/bootstrap.min.css'),
  'sheets/animate.css': pkg('animate.css', 'animate.min.css'),
  'sheets/bulma.css': pkg('bulma', 'css/bulma.min.css'),
  'sheets/pico.css': pkg('_picocss_pico', 'css/pico.min.css'),
  'sheets/water.css': pkg('water.css', 'out/water.min.css'),
  'sheets/win98.css': pkg('98.css', 'dist/98.css'),
  'sheets/winxp.css': pkg('xp.css', 'dist/XP.css'),
  'sheets/win7.css': pkg('7.css', 'dist/7.css'),
  'sheets/normalize.css': pkg('normalize.css', 'normalize.css'),
  'sheets/reset.css': pkg('reset-css', 'reset.css'),
  'sheets/paper.css': pkg('papercss', 'dist/paper.min.css'),
  'sheets/mvp.css': pkg('mvp.css', 'mvp.css'),
  'sheets/simple.css': pkg('simpledotcss', 'simple.min.css'),
  'sheets/materialize.css': pkg('materialize-css', 'dist/css/materialize.min.css'),
  'sheets/sakura.css': pkg('sakura.css', 'css/sakura.css'),
  'sheets/milligram.css': pkg('milligram', 'dist/milligram.min.css'),
  'sheets/skeleton.css': pkg('skeleton-css', 'css/skeleton.css'),
  'sheets/spectre.css': pkg('spectre.css', 'dist/spectre.min.css'),
  'sheets/terminal.css': pkg('terminal.css', 'dist/terminal.min.css'),
  'sheets/props.css': pkg('open-props', 'open-props.min.css'),
  'sheets/jqueryui.css': pkg('jquery-ui-dist', 'jquery-ui.min.css'),
  'classic/vue2.min.js': pkg('vue2', 'dist/vue.min.js'),
  'classic/jquery-ui.min.js': pkg('jquery-ui-dist', 'jquery-ui.min.js'),
  'classic/materialize.min.js': pkg('materialize-css', 'dist/js/materialize.min.js'),
  'classic/ammo.min.js': pkg('ammojs-typed', 'ammo/ammo.js'),
  'sheets/nes.css': pkg('nes.css', 'css/nes.min.css'),
  'esm/cannon-es.mjs': pkg('cannon-es-0.20.0', 'dist/cannon-es.js'),
  'esm/canvas-confetti.mjs': pkg('canvas-confetti-1.9.4', 'dist/confetti.module.mjs'),
  'esm/kaplay.mjs': pkg('kaplay-3001.0.19', 'dist/kaplay.mjs'),
  'esm/kaboom.mjs': pkg('kaboom-3000.1.17', 'dist/kaboom.mjs'),
  'esm/simplex-noise.mjs': pkg('simplex-noise-4.0.3', 'dist/esm/simplex-noise.js'),
  'maker/tailwind/animate.css': pkg('tw-animate-css', 'dist/tw-animate.css'),
  // For makers only: turns React code and Tailwind classes into plain files when a game is added
  'maker/babel.min.js': pkg('babel-standalone-8.1.9', 'babel.min.js'),
  ...Object.fromEntries(['dist/lib.mjs', 'dist/chunk-3IIMCCN4.mjs', 'dist/chunk-DCG7AFIE.mjs', 'dist/chunk-JYLR5UAN.mjs', 'theme.css', 'preflight.css']
    .map((f) => [`maker/tailwind/${path.basename(f)}`, pkg('tailwindcss-4.3.5', f)]))
};

for (const f of ['ScrollTrigger', 'Draggable', 'MotionPathPlugin', 'TextPlugin', 'Observer', 'EasePack', 'CustomEase', 'SplitText', 'Flip', 'Physics2DPlugin', 'InertiaPlugin', 'PixiPlugin']) {
  FILES[`classic/gsap/${f}.min.js`] = pkg('gsap-3.15.1', `dist/${f}.min.js`);
}

// Phaser plugins that games fetch from their maker's own store
for (const f of 'virtualjoystick,ui,bbcodetext,roundrectangle,outlinepipeline,glowfilterpipeline,gestures,webfontloader,slider,button,texttyping,inputtext,dropshadowpipeline,shockwavepipeline,dissolvepipeline,moveto,flash,shakeposition,scaleouter,tagtext,ninepatch,pinch,board,circularprogress,soundfade,fade,perlin,lifetime,bullet,eightdirection,toonifypipeline,crtpipeline,pixelationpipeline,swirlpipeline,horrifipipeline,kawaseblurpipeline'.split(',')) FILES[`classic/rex/rex${f}plugin.min.js`] = pkg('phaser3-rex-plugins', `dist/rex${f}plugin.min.js`);

for (const f of ['birds', 'cells', 'clouds', 'clouds2', 'dots', 'fog', 'globe', 'halo', 'net', 'rings', 'ripple', 'topology', 'trunk', 'waves']) FILES[`classic/vanta/vanta.${f}.min.js`] = pkg('vanta', `dist/vanta.${f}.min.js`);

// Add-ons for the classic three.js that most AI tools still write (they set THREE.OrbitControls and so on)
for (const f of ['controls/OrbitControls', 'controls/PointerLockControls', 'controls/FirstPersonControls', 'loaders/GLTFLoader',
  'postprocessing/EffectComposer', 'postprocessing/RenderPass', 'postprocessing/ShaderPass', 'postprocessing/UnrealBloomPass',
  'shaders/CopyShader', 'shaders/LuminosityHighPassShader']) {
  FILES[`classic/three-r128/${f}.js`] = pkg('three-0.128.0', `examples/js/${f}.js`);
}

// The letters three.js games build signs from; they ask three.js's own site for them
for (const f of ['helvetiker', 'optimer', 'gentilis'].flatMap((n) => [`${n}_regular`, `${n}_bold`])) FILES[`three-fonts/${f}.typeface.json`] = pkg('three-0.128.0', `examples/fonts/${f}.typeface.json`);

fs.mkdirSync(path.join(vendor, 'three-fonts'), { recursive: true });
fs.copyFileSync(pkg('three-0.128.0', 'examples/fonts/LICENSE'), path.join(vendor, 'three-fonts/LICENSE.txt'));

// Add-ons as modules, with everything they lean on. Left out: loaders of files
// a game here cannot bring along.
const jsm = (f) => pkg('three-0.187.0', `examples/jsm/${f}`);
const FOLDERS = ['animation', 'controls', 'curves', 'effects', 'environments', 'geometries', 'helpers', 'interactive', 'lights', 'lines', 'math', 'misc',
  'modifiers', 'objects', 'postprocessing', 'renderers', 'shaders', 'utils'];
const LOADERS = ['FBXLoader', 'FontLoader', 'HDRLoader', 'MTLLoader', 'OBJLoader', 'PLYLoader', 'STLLoader', 'SVGLoader', 'TTFLoader', 'VOXLoader'];
const NODES = ['tsl/display', 'tsl/lighting', 'tsl/math', 'tsl/shadows', 'tsl/utils', 'gpgpu'];
const FOLDERS_ALL = [...FOLDERS, ...NODES.filter((d) => fs.existsSync(jsm(d)))];
const wantedAddons = [...FOLDERS_ALL.flatMap((d) => fs.readdirSync(jsm(d)).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`)), ...LOADERS.map((f) => `loaders/${f}.js`), 'capabilities/WebGL.js', 'libs/stats.module.js', 'libs/lil-gui.module.min.js', 'libs/tween.module.js'];
const near = (f) => [...fs.readFileSync(jsm(f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:from|import)\s*['"]([^'"]+)['"]/g)].map((m) => (m[1].startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])) : m[1]));
const fine = new Map();
const isFine = (f) => {
  if (fine.has(f)) return fine.get(f);
  fine.set(f, true); // a circle leans on itself
  const ok = near(f).every((n) => (/^three(?:\/(?:webgpu|tsl))?$/.test(n) ? true : n.endsWith('.js') && !n.startsWith('three') && fs.existsSync(jsm(n)) && isFine(n)));
  fine.set(f, ok);
  return ok;
};
const addons = new Set();
const take = (f) => {
  if (addons.has(f) || f === 'loaders/GLTFLoader.js' || f === 'controls/OrbitControls.js') return;
  addons.add(f);
  FILES[`three-addons/${f}`] = jsm(f);
  near(f).filter((n) => !n.startsWith('three')).forEach(take);
};
wantedAddons.filter(isFine).forEach(take);
fs.writeFileSync(path.join(root, 'shared/three-addons.js'), `/** Written by scripts/vendor-libraries.js: the three.js add-ons in public/vendor/three-addons/. */\nexport const THREE_ADDONS = \`\n${[...addons].sort().join('\n')}\n\`.trim().split('\\n');\n`);

for (const [to, source] of Object.entries(FILES)) {
  const target = path.join(vendor, to);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, [source].flat().map((f) => fs.readFileSync(f, 'utf8').replace(/\n?\/\/# sourceMappingURL=[^\s"'`]*\s*$/, '\n').replace(/\n?\/\*# sourceMappingURL=[^*]*\*\/\s*$/, '\n').replace(/\nmodule\.exports = Box2D\s*$/, "\nif (typeof module === 'object') module.exports = Box2D;\n")).join('\n'));
}

// A look keeps to itself: letters and pictures it would fetch from a folder of its own are left out
for (const f of fs.readdirSync(path.join(vendor, 'sheets'))) {
  const file = path.join(vendor, 'sheets', f);
  const css = fs.readFileSync(file, 'utf8');
  const own = css.replace(/@font-face\s*\{[^}]*\}/g, (face) => (/url\(\s*["']?(?!["']?data:)/.test(face) ? '' : face)).replace(/url\(\s*(["']?)(?!["']?(?:data:|#|%23))[^)]*\)/g, 'none');
  if (own !== css) fs.writeFileSync(file, own);
}

// daisyUI's looks, picked by class name in portal/creator/buildStyles.js
fs.writeFileSync(path.join(vendor, 'maker/tailwind/daisyui.json'), JSON.stringify(daisyRules(path.join(from, 'x-daisyui/package'))));

// chessboard.js with men of our own, which any other chess game gets too (see inlineChessmen in portal/cartridge/libraryLoader.js)
const men = Object.fromEntries(Object.keys(CHESS_PIECES).map((n) => [n, chessPiece(n)]));
fs.writeFileSync(path.join(vendor, 'classic/chessboard.min.js'), `${fs.readFileSync(pkg('_chrisoakman_chessboardjs', 'dist/chessboard-1.0.0.min.js'), 'utf8').trimEnd()}\n${fs.readFileSync(path.join(root, 'scripts/vendor-src/chessboard-pieces.js'), 'utf8').replace('__PIECES__', () => JSON.stringify(men))}`);
fs.mkdirSync(path.join(vendor, 'icons'), { recursive: true });
fs.writeFileSync(path.join(vendor, 'icons/chess.json'), JSON.stringify(men));

// glMatrix 2 put mat4 and vec3 straight on the page, glMatrix 3 keeps them in one object: here both hold
fs.writeFileSync(path.join(vendor, 'classic/gl-matrix.min.js'), `${fs.readFileSync(pkg('gl-matrix', 'gl-matrix-min.js'), 'utf8')}\n;(function(g){var m=g.glMatrix;for(var k in m)if(k!=='glMatrix'&&!(k in g))g[k]=m[k]})(self);\n`);

// Babylon's physics comes as code and a program beside it; here both travel in one file
const havok = (f) => pkg('_babylonjs_havok', `lib/umd/${f}`);
fs.writeFileSync(path.join(vendor, 'classic/havok.min.js'), `${fs.readFileSync(havok('HavokPhysics_umd.js'), 'utf8').trimEnd()}
(function(){var make=typeof module==="object"&&module.exports?module.exports:self.HavokPhysics,own=function(o){var t=atob("${fs.readFileSync(havok('HavokPhysics.wasm')).toString('base64')}"),b=new Uint8Array(t.length);for(var i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return make(Object.assign({},o,{wasmBinary:b}));};if(typeof module==="object"&&module.exports)module.exports=own;self.HavokPhysics=own;})();\n`);

const pin = (f) => JSON.stringify(`data:image/png;base64,${fs.readFileSync(pkg('leaflet', `dist/images/${f}.png`)).toString('base64')}`);
fs.writeFileSync(path.join(vendor, 'classic/leaflet.min.js'), `${fs.readFileSync(pkg('leaflet', 'dist/leaflet.js'), 'utf8').replace(/\n?\/\/# sourceMappingURL=.*\s*$/, '')}
${fs.readFileSync(path.join(root, 'scripts/vendor-src/leaflet-pins.js'), 'utf8').replace('__SHADOW__', () => pin('marker-shadow')).replace('__PIN__', () => pin('marker-icon'))}`);

// The jsx-runtime ships as CommonJS only; it is small enough to stand here as a wrapper around it
const runtime = fs.readFileSync(pkg('react-18.3.1', 'cjs/react-jsx-runtime.production.min.js'), 'utf8');
fs.writeFileSync(path.join(vendor, 'classic/react-jsx-runtime.min.js'), `${runtime.trimEnd()}\n(function(fix){if(fix){var own=exports.jsx;exports.jsx=exports.jsxs=function(t,p,k){return fix(own(t,p,k))}}})(require("react").__nexoraFix);\n`);

// lucide icons: name -> drawing, older names pointing at the newer ones
const icons = {};
const context = { module: { exports: {} } };
context.exports = context.module.exports;
context.window = context.globalThis = context.self = context;
vm.runInNewContext(fs.readFileSync(pkg('lucide-1.96.0', 'dist/umd/lucide.js'), 'utf8'), context);
const lucide = context.module.exports;
const seen = new Map();
for (const [name, node] of Object.entries(lucide)) {
  if (!Array.isArray(node) || !/^[A-Z]/.test(name)) continue;
  const drawing = JSON.stringify(node);
  if (seen.has(drawing)) icons[name] = seen.get(drawing);
  else { seen.set(drawing, name); icons[name] = node; }
}
fs.writeFileSync(path.join(vendor, 'maker/lucide-icons.json'), JSON.stringify(icons));

// Names of the UMD libraries
const load = (file, requires = {}, page = true) => {
  const box = { React: requires.react, module: { exports: {} }, console, setTimeout, clearTimeout, queueMicrotask, performance, require: (n) => { if (!requires[n]) throw new Error(`needs ${n}`); return requires[n]; } };
  box.exports = box.module.exports;
  box.self = box.globalThis = box.global = box;
  if (page) {
    box.window = box;
    box.navigator = { userAgent: '' };
    box.document = { createElement: () => ({ style: {} }), documentElement: { style: {} }, addEventListener() {}, body: {} };
    box.addEventListener = () => {};
  }
  vm.runInNewContext(fs.readFileSync(path.join(vendor, file), 'utf8'), box);
  return box.module.exports;
};
const names = (m) => Object.keys(m).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== 'default' && k !== '__esModule').sort();
const react = load('classic/react.min.js');
const reactDom = load('classic/react-dom.min.js', { react }, false);
const PHASER = 'AUTO Actions Animations BlendModes CANVAS Cache Cameras Class Core Create Curves DOM Data Display Events FX Game GameObjects Geom HEADLESS Input Loader Math Physics Plugins Renderer Scale ScaleModes Scene Scenes Sound Structs Textures Tilemaps Time Tweens Types Utils VERSION WEBGL';
const out = {
  react: names(react),
  'react-dom': names(reactDom),
  'react/jsx-runtime': names(load('classic/react-jsx-runtime.min.js', { react })),
  tone: names(load('classic/tone.min.js', {}, false)),
  'matter-js': names(load('classic/matter.min.js')),
  howler: names(load('classic/howler.min.js')),
  // Phaser needs a whole page to start, so its main names stand here
  phaser: PHASER.split(' '),
  'phaser@4': `${PHASER} Filters TintModes`.split(' '),
  'animejs@4': names((() => { const m = { exports: {} }; new Function('module', 'exports', fs.readFileSync(path.join(vendor, 'classic/anime4.min.js'), 'utf8'))(m, m.exports); return m.exports; })()),
  paper: 'Color CompoundPath Group Layer PaperScope Path Point PointText Raster Rectangle Shape Size Tool'.split(' '),
  playcanvas: [...fs.readFileSync(pkg('playcanvas', 'build/playcanvas.min.mjs'), 'utf8').match(/export\s*\{([^}]*)\};?\s*$/)[1].matchAll(/(?:as\s+)?([\w$]+)\s*(?:,|$)/g)].map((m) => m[1]).sort(),
  'framer-motion': names(load('classic/framer-motion.min.js', { react }, false)),
  vue: names(vm.runInNewContext(`${fs.readFileSync(path.join(vendor, 'classic/vue.min.js'), 'utf8')};Vue`, { document: { createElement: () => ({}) }, window: {}, navigator: {}, console })),
  lodash: names(load('classic/lodash.min.js', {}, false)).filter((n) => n !== '_'),
  gsap: names(load('classic/gsap.min.js')),
  '@tweenjs/tween.js': names(load('classic/tween.min.js')),
  'lil-gui': names(load('classic/lil-gui.min.js')),
  babylonjs: names(load('classic/babylon.min.js')),
  '@babylonjs/gui': names(load('classic/babylon-gui.min.js', { babylonjs: load('classic/babylon.min.js') })),
  nipplejs: names(load('classic/nipplejs.min.js')),
  planck: names(load('classic/planck.min.js')),
  d3: names(load('classic/d3.min.js')),
  // Chart.js looks at the page as it starts
  'chart.js': 'Chart registerables'.split(' '),
  konva: names(load('classic/konva.min.js')),
  pathfinding: names(load('classic/pathfinding.min.js')),
  easystarjs: names(load('classic/easystar.min.js')),
  'rot-js': names(load('classic/rot.min.js')),
  'lz-string': names(createRequire(import.meta.url)(pkg('lz-string', 'libs/lz-string.min.js'))),
  dexie: 'Dexie Entity PropModification RangeSet add cmp liveQuery mergeRanges rangesOverlap remove replacePrefix'.split(' '),
  sortablejs: names(load('classic/sortable.min.js')),
  preact: names(load('classic/preact.min.js')),
  'preact/hooks': names(load('classic/preact-hooks.min.js', { preact: load('classic/preact.min.js') })),
  'socket.io-client': 'io Socket Manager'.split(' '),
  peerjs: ['Peer'],
  '@supabase/supabase-js': ['createClient']
};
fs.writeFileSync(path.join(root, 'shared/umd-exports.js'), `/** Written by scripts/vendor-libraries.js: what each older-style library offers by name. */\nexport const UMD_EXPORTS = ${JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join(' ')])), null, 2)};\n`);
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(', '), `| ${Object.keys(icons).length} icons, ${Object.keys(FILES).length} files, ${addons.size} add-ons`);

// Fonts and the Font Awesome icons, see portal/cartridge/libraryLoader.js
fs.mkdirSync(path.join(vendor, 'fonts'), { recursive: true });
const fonts = {};
for (const [name, weights] of Object.entries(FONTS)) {
  const id = slug(name);
  if (weights === 'wght') {
    const file = `${id}.woff2`;
    fs.copyFileSync(path.join(from, `x-_fontsource-variable_${id}`, 'package/files', `${id}-latin-wght-normal.woff2`), path.join(vendor, 'fonts', file));
    const range = /font-weight:\s*(\d+ \d+)/.exec(fs.readFileSync(path.join(from, `x-_fontsource-variable_${id}`, 'package/index.css'), 'utf8'))[1];
    fonts[name] = [[range, file]];
  } else {
    fonts[name] = weights.map((w) => {
      const file = weights.length > 1 ? `${id}-${w}.woff2` : `${id}.woff2`;
      fs.copyFileSync(path.join(from, `x-_fontsource_${id}`, 'package/files', `${id}-latin-${w}-normal.woff2`), path.join(vendor, 'fonts', file));
      return [String(w), file];
    });
  }
}
const awesome = path.join(from, 'x-_fortawesome_fontawesome-free/package');
for (const [file, to] of [['fa-solid-900', 'fa-solid'], ['fa-regular-400', 'fa-regular'], ['fa-brands-400', 'fa-brands']]) fs.copyFileSync(path.join(awesome, 'webfonts', `${file}.woff2`), path.join(vendor, 'fonts', `${to}.woff2`));
const glyphs = {};
for (const m of fs.readFileSync(path.join(awesome, 'css/all.css'), 'utf8').matchAll(/((?:\.fa-[\w-]+,?\s*)+)\{\s*--fa:\s*"\\?([^"]+)"/g)) for (const c of m[1].matchAll(/\.fa-([\w-]+)/g)) glyphs[c[1]] = m[2];
fs.writeFileSync(path.join(vendor, 'fonts/fa-icons.json'), JSON.stringify(glyphs));
fs.writeFileSync(path.join(root, 'shared/game-fonts.js'), `/** Written by scripts/vendor-libraries.js: the fonts in public/vendor/fonts/, as [weights, file]. */\nexport const GAME_FONTS = ${JSON.stringify(fonts).replace(/\]\],/g, ']],\n  ')};\n`);

// The other icon fonts AI tools like: the drawings, and a list of names, see iconSetRules in portal/cartridge/libraryLoader.js
fs.mkdirSync(path.join(vendor, 'icons'), { recursive: true });
const ICONS = {
  bi: ['bootstrap-icons', 'font/bootstrap-icons.css', { bi: 'font/fonts/bootstrap-icons.woff2' }],
  ri: ['remixicon', 'fonts/remixicon.css', { ri: 'fonts/remixicon.woff2' }],
  bx: ['boxicons', 'css/boxicons.css', { bx: 'fonts/boxicons.woff2' }],
  ph: ['_phosphor-icons_web', 'src/regular/style.css', { ph: 'src/regular/Phosphor.woff2', 'ph-fill': 'src/fill/Phosphor-Fill.woff2', 'ph-bold': 'src/bold/Phosphor-Bold.woff2' }],
  mdi: ['_mdi_font', 'css/materialdesignicons.css', { mdi: 'fonts/materialdesignicons-webfont.woff2' }],
  lucide: ['lucide-static', 'font/lucide.css', { lucide: 'font/lucide.woff2' }],
  material: ['material-icons', null, { material: 'iconfont/material-icons.woff2', 'material-outlined': 'iconfont/material-icons-outlined.woff2', 'material-round': 'iconfont/material-icons-round.woff2' }]
};
for (const [set, [name, css, files]] of Object.entries(ICONS)) {
  for (const [to, file] of Object.entries(files)) fs.copyFileSync(pkg(name, file), path.join(vendor, `icons/${to}.woff2`));
  if (!css) continue;
  const list = {};
  for (const m of fs.readFileSync(pkg(name, css), 'utf8').matchAll(/\.((?:bi|ri|bx[sl]?|ph|mdi|icon)-[a-z0-9-]+)::?before\s*\{\s*content:\s*["']\\([0-9a-fA-F]+)["']/g)) list[m[1]] = m[2].toLowerCase();
  fs.writeFileSync(path.join(vendor, `icons/${set}.json`), JSON.stringify(list));
}
// Ionicons are drawings, not letters
const ion = {};
for (const f of fs.readdirSync(pkg('ionicons', 'dist/svg'))) if (f.endsWith('.svg')) ion[f.slice(0, -4)] = fs.readFileSync(pkg('ionicons', `dist/svg/${f}`), 'utf8').replace(/<\?xml[^>]*>|<title>.*?<\/title>|\s(?:xmlns|width|height|class="ionicon")(?:="[^"]*")?(?=[\s>])/g, '').trim();
fs.writeFileSync(path.join(vendor, 'icons/ion.json'), JSON.stringify(ion));
console.log(`${Object.keys(fonts).length} fonts, ${Object.keys(glyphs).length} icon names`);
