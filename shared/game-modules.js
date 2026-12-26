/**
 * The libraries a maker's game can import by name, and where NexoraPlay keeps them.
 *   esm: a module as it is
 *   umd: an older-style file; portal/cartridge/libraryLoader.js wraps it into a module and offers the
 *        names listed in shared/umd-exports.js
 */
import { THREE_ADDONS } from './three-addons.js';

// Small things around a React project, packed by scripts/vendor-bundles.js, one file each
const PACKED = `zod date-fns react-hook-form immer jotai valtio @emotion/react @emotion/styled styled-components @react-spring/web @react-spring/three @use-gesture/react react-dnd react-dnd-html5-backend
  react-dnd-touch-backend @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities @dnd-kit/modifiers react-hot-toast react-toastify use-sound react-confetti react-use cmdk vaul embla-carousel-react input-otp
  react-resizable-panels react-konva mitt eventemitter3 bezier-easing chroma-js tinycolor2 xstate @xstate/react axios react-day-picker maath/random maath/easing maath/misc @hookform/resolvers/zod wouter
  pinia vue-router @vueuse/core
  redux react-redux @reduxjs/toolkit mobx mobx-react-lite nanostores @nanostores/react @preact/signals-core @preact/signals @preact/signals-react preact/compat swr use-immer react-use-measure react-hotkeys-hook
  react-draggable react-rnd leva @formkit/auto-animate @formkit/auto-animate/react @react-three/cannon react-chessboard react-markdown miniplex miniplex-react bitecs ecsy p2-es ogl littlejsengine
  excalibur melonjs twgl.js regl lit rxjs rxjs/operators underscore ramda roughjs gl-matrix poly-decomp earcut rbush kdbush quickselect delaunator fastnoise-lite open-simplex-noise
  javascript-astar tonal pako marked decimal.js big.js bignumber.js file-saver jszip qrcode html2canvas jsfxr hotkeys-js mousetrap keyboardjs screenfull camera-controls meshline three-spritetext three-stdlib
  three-bvh-csg ecctrl pixi-filters @pixi/sound @pixi/tilemap tweakpane stats-gl alea
  @headlessui/react @hello-pangea/dnd react-countup react-type-animation react-simple-typewriter react-parallax-tilt react-modal react-select react-slick re-resizable react-responsive-masonry
  react-swipeable react-transition-group react-error-boundary react-intersection-observer react-chartjs-2 qrcode.react react-qr-code react-confetti-explosion lottie-web lottie-react react-joystick-component suspend-react
  its-fine @react-three/csg swiper swiper/react swiper/modules keen-slider keen-slider/react i18next react-i18next js-cookie dompurify papaparse crypto-js md5 events buffer tiny-emitter ts-pattern tslib
  random-seed prando randomcolor polished color fraction.js mathjs katex short-uuid recoil yup luxon wavesurfer.js ngraph.path ngraph.graph behaviortree sudoku-gen random-words notistack @mui/material
  popmotion oimo pizzicato velocity-animate @mojs/core ky path-browserify tailwind-variants react-bootstrap react-tsparticles tsparticles-slim @tsparticles/react @tsparticles/slim @tsparticles/engine html-to-image
  dom-to-image @tonejs/midi noisejs perlin-noise maath
  @pixi/react pixi-viewport @pixi/ui boardgame.io/client boardgame.io/react boardgame.io/core boardgame.io/ai boardgame.io/multiplayer honeycomb-grid detect-collisions flatbush heap-js tinyqueue priorityqueuejs
  poisson-disk-sampling @timohausmann/quadtree-js break_infinity.js break_eternity.js three.quarks three-csg-ts three-nebula usehooks-ts ahooks react-window react-typed typewriter-effect lenis lenis/react
  an-array-of-english-words unique-names-generator react-countdown react-intl use-local-storage-state redux-persist redux-persist/integration/react redux-persist/lib/storage kbar prismjs perfect-freehand
  tinykeys tunnel-rat wgpu-matrix flatqueue chance party-js three-pathfinding navmesh react-use-gesture
  mobx-react koota koota/react effector effector-react phaser-matter-collision-plugin phaser-navmesh react-colorful culori react-device-detect nosleep.js js-sha256 react-virtuoso @uidotdev/usehooks n8ao
  three-custom-shader-material three-custom-shader-material/vanilla gifuct-js @floating-ui/react expr-eval react-flip-toolkit react-flip-move compromise react-tooltip react-simple-keyboard atropos atropos/react
  signature_pad react-sketch-canvas react-canvas-draw dagre fflate nanoevents invariant tiny-invariant fast-deep-equal remeda ml-matrix @stitches/react comlink vanilla-tilt split-type
  js-chess-engine pokersolver sat @datastructures-js/priority-queue @datastructures-js/queue @datastructures-js/heap @datastructures-js/graph fast-simplex-noise js-quadtree react-timer-hook react-katex prop-types
  @mantine/core @mantine/hooks @mantine/notifications antd @chakra-ui/react @xyflow/react reactflow @faker-js/faker highlight.js react-p5 @p5-wrapper/react`.split(/\s+/);

// Phaser's best known plugins, by the letters their file has after "rex"
const REX = `virtualjoystick ui bbcodetext roundrectangle outlinepipeline glowfilterpipeline gestures webfontloader slider button texttyping inputtext dropshadowpipeline shockwavepipeline dissolvepipeline moveto
  flash shakeposition scaleouter tagtext ninepatch pinch board circularprogress soundfade fade perlin lifetime bullet eightdirection toonifypipeline crtpipeline pixelationpipeline swirlpipeline horrifipipeline kawaseblurpipeline`.split(/\s+/);

export const GAME_MODULES = {
  ...Object.fromEntries(REX.map((part) => [`phaser3-rex-plugins/${part}`, { name: 'Rex plugins', umd: `/vendor/classic/rex/rex${part}plugin.min.js`, needs: ['phaser'], gives: `rex${part}plugin` }])),
  ...Object.fromEntries(PACKED.map((name) => [name, { name, esm: `/vendor/esm/${name.replace(/^@/, '').replace(/\//g, '-')}.mjs` }])),
  // The one with the compiler does for both
  ...Object.fromEntries(['inkjs', 'inkjs/full'].map((name) => [name, { name: 'inkjs', esm: '/vendor/esm/inkjs-full.mjs' }])),
  'svelte/all': { name: 'Svelte', esm: '/vendor/esm/svelte.mjs' },
  'jotai/utils': { name: 'jotai', same: 'jotai', needs: ['jotai'] },
  'valtio/utils': { name: 'valtio', same: 'valtio', needs: ['valtio'] },
  'three/webgpu': { name: 'three.js for WebGPU', esm: '/vendor/esm/three-webgpu.mjs' },
  'three/tsl': { name: 'three.js for WebGPU', esm: '/vendor/esm/three-tsl.mjs' },
  three: { name: 'three.js', esm: '/vendor/three.module.min.js' },
  'three/addons/loaders/GLTFLoader.js': { name: 'three.js GLTFLoader', esm: '/vendor/GLTFLoader.js' },
  'three/addons/controls/OrbitControls.js': { name: 'three.js OrbitControls', esm: '/vendor/OrbitControls.js' },
  ...Object.fromEntries(THREE_ADDONS.map((f) => [`three/addons/${f}`, { name: 'three.js', esm: `/vendor/three-addons/${f}` }])),
  'pixi.js': { name: 'PixiJS', esm: '/vendor/pixi.min.mjs' },
  '@dimforge/rapier3d-compat': { name: 'Rapier', esm: '/vendor/rapier3d-compat.mjs' },
  '@dimforge/rapier2d-compat': { name: 'Rapier', esm: '/vendor/rapier2d-compat.mjs' },
  'cannon-es': { name: 'cannon-es', esm: '/vendor/esm/cannon-es.mjs' },
  'canvas-confetti': { name: 'canvas-confetti', esm: '/vendor/esm/canvas-confetti.mjs' },
  'simplex-noise': { name: 'simplex-noise', esm: '/vendor/esm/simplex-noise.mjs' },
  kaplay: { name: 'KAPLAY', esm: '/vendor/esm/kaplay.mjs' },
  kaboom: { name: 'kaboom.js', esm: '/vendor/esm/kaboom.mjs' },
  react: { name: 'React', umd: '/vendor/classic/react.min.js' },
  'react/jsx-runtime': { name: 'React', umd: '/vendor/classic/react-jsx-runtime.min.js', needs: ['react'] },
  'react-dom': { name: 'React', umd: '/vendor/classic/react-dom.min.js', needs: ['react'] },
  'react-dom/client': { name: 'React', same: 'react-dom', needs: ['react-dom'] },
  'framer-motion': { name: 'Motion', umd: '/vendor/classic/framer-motion.min.js', needs: ['react'] },
  // What app builders put around a React game, packed by scripts/vendor-bundles.js
  zustand: { name: 'Zustand', esm: '/vendor/esm/zustand.mjs' },
  'zustand/middleware': { name: 'Zustand', same: 'zustand', needs: ['zustand'] },
  '@react-three/fiber': { name: 'React Three Fiber', esm: '/vendor/esm/react-three-fiber.mjs' },
  '@react-three/drei': { name: 'Drei', esm: '/vendor/esm/react-three-drei.mjs' },
  'react-native-web': { name: 'React Native', esm: '/vendor/esm/react-native-web.mjs' },
  '@react-three/rapier': { name: 'React Three Rapier', esm: '/vendor/esm/react-three-rapier.mjs' },
  postprocessing: { name: 'Postprocessing', esm: '/vendor/esm/postprocessing.mjs' },
  '@react-three/postprocessing': { name: 'React Three Postprocessing', esm: '/vendor/esm/react-three-postprocessing.mjs' },
  'react-router-dom': { name: 'React Router', esm: '/vendor/esm/react-router-dom.mjs' },
  '@tanstack/react-query': { name: 'TanStack Query', esm: '/vendor/esm/react-query.mjs' },
  'radix-ui': { name: 'Radix', esm: '/vendor/esm/radix-ui.mjs' },
  recharts: { name: 'Recharts', esm: '/vendor/esm/recharts.mjs' },
  sonner: { name: 'Sonner', esm: '/vendor/esm/sonner.mjs' },
  'next-themes': { name: 'next-themes', esm: '/vendor/esm/next-themes.mjs' },
  'react-router': { name: 'React Router', same: 'react-router-dom', needs: ['react-router-dom'] },
  vue: { name: 'Vue', umd: '/vendor/classic/vue.min.js', gives: 'Vue' },
  lodash: { name: 'Lodash', umd: '/vendor/classic/lodash.min.js' },
  'lodash-es': { name: 'Lodash', same: 'lodash', needs: ['lodash'] },
  babylonjs: { name: 'Babylon.js', umd: '/vendor/classic/babylon.min.js' },
  '@babylonjs/core': { name: 'Babylon.js', same: 'babylonjs', needs: ['babylonjs'] },
  '@babylonjs/gui': { name: 'Babylon.js GUI', umd: '/vendor/classic/babylon-gui.min.js', needs: ['babylonjs'] },
  'babylonjs-gui': { name: 'Babylon.js GUI', same: '@babylonjs/gui', needs: ['@babylonjs/gui'] },
  '@babylonjs/havok': { name: 'Havok', umd: '/vendor/classic/havok.min.js', gives: 'HavokPhysics' },
  '@babylonjs/loaders': { name: 'Babylon.js loaders', umd: '/vendor/classic/babylon-loaders.min.js', needs: ['babylonjs'] },
  'babylonjs-loaders': { name: 'Babylon.js loaders', same: '@babylonjs/loaders', needs: ['@babylonjs/loaders'] },
  '@tweenjs/tween.js': { name: 'tween.js', umd: '/vendor/classic/tween.min.js' },
  'stats.js': { name: 'stats.js', umd: '/vendor/classic/stats.min.js' },
  'lil-gui': { name: 'lil-gui', umd: '/vendor/classic/lil-gui.min.js' },
  'dat.gui': { name: 'dat.gui', umd: '/vendor/classic/dat.gui.min.js' },
  gsap: { name: 'GSAP', umd: '/vendor/classic/gsap.min.js' },
  animejs: { name: 'anime.js', umd: '/vendor/classic/anime.min.js' },
  seedrandom: { name: 'seedrandom', umd: '/vendor/classic/seedrandom.min.js' },
  'seed-random': { name: 'seedrandom', same: 'seedrandom', needs: ['seedrandom'] },
  tone: { name: 'Tone.js', umd: '/vendor/classic/tone.min.js' },
  phaser: { name: 'Phaser 3', umd: '/vendor/classic/phaser.min.js' },
  // The next majors, under a name of their own: a game gets them when it asks for them by number
  'phaser@4': { name: 'Phaser 4', umd: '/vendor/classic/phaser4.min.js' },
  'p5@2': { name: 'p5.js 2', umd: '/vendor/classic/p5v2.min.js', gives: 'p5' },
  'animejs@4': { name: 'anime.js 4', umd: '/vendor/classic/anime4.min.js' },
  playcanvas: { name: 'PlayCanvas', umd: '/vendor/classic/playcanvas.min.js' },
  jquery: { name: 'jQuery', umd: '/vendor/classic/jquery.min.js' },
  alpinejs: { name: 'Alpine.js', umd: '/vendor/classic/alpine.min.js', gives: 'Alpine' },
  hammerjs: { name: 'Hammer.js', umd: '/vendor/classic/hammer.min.js' },
  zdog: { name: 'Zdog', umd: '/vendor/classic/zdog.min.js', gives: 'Zdog' },
  paper: { name: 'Paper.js', umd: '/vendor/classic/paper.min.js', gives: 'paper' },
  fabric: { name: 'Fabric.js', umd: '/vendor/classic/fabric.min.js' },
  'typed.js': { name: 'Typed.js', umd: '/vendor/classic/typed.min.js' },
  p5: { name: 'p5.js', umd: '/vendor/classic/p5.min.js' },
  'matter-js': { name: 'Matter.js', umd: '/vendor/classic/matter.min.js' },
  'crisp-game-lib': { name: 'crisp-game-lib', umd: '/vendor/classic/crisp-game-lib.js', gives: 'init' },
  'matter-attractors': { name: 'Matter attractors', umd: '/vendor/classic/matter-attractors.min.js', needs: ['matter-js'], gives: 'MatterAttractors' },
  'phaser-raycaster': { name: 'Phaser Raycaster', umd: '/vendor/classic/phaser-raycaster.min.js', needs: ['phaser'], gives: 'PhaserRaycaster' },
  howler: { name: 'Howler.js', umd: '/vendor/classic/howler.min.js' },
  nipplejs: { name: 'nipplejs', umd: '/vendor/classic/nipplejs.min.js' },
  planck: { name: 'planck.js', umd: '/vendor/classic/planck.min.js' },
  'planck-js': { name: 'planck.js', same: 'planck', needs: ['planck'] },
  sortablejs: { name: 'SortableJS', umd: '/vendor/classic/sortable.min.js' },
  interactjs: { name: 'interact.js', umd: '/vendor/classic/interact.min.js' },
  'lz-string': { name: 'lz-string', umd: '/vendor/classic/lz-string.min.js' },
  // IndexedDB made easy; the frame has its own, see portal/cartridge/gameDatabase.js
  idb: { name: 'idb', esm: '/vendor/esm/idb.mjs' },
  'idb-keyval': { name: 'idb-keyval', esm: '/vendor/esm/idb-keyval.mjs' },
  localforage: { name: 'localForage', umd: '/vendor/classic/localforage.min.js' },
  dexie: { name: 'Dexie.js', umd: '/vendor/classic/dexie.min.js' },
  dayjs: { name: 'Day.js', umd: '/vendor/classic/dayjs.min.js' },
  moment: { name: 'Moment.js', umd: '/vendor/classic/moment.min.js' },
  'two.js': { name: 'Two.js', esm: '/vendor/esm/two.mjs' },
  kontra: { name: 'Kontra', esm: '/vendor/esm/kontra.mjs' },
  yuka: { name: 'Yuka', esm: '/vendor/esm/yuka.mjs' },
  'three-mesh-bvh': { name: 'three-mesh-bvh', esm: '/vendor/esm/three-mesh-bvh.mjs' },
  'chess.js': { name: 'chess.js', esm: '/vendor/esm/chess.mjs' },
  zzfx: { name: 'ZzFX', esm: '/vendor/esm/zzfx.mjs' },
  d3: { name: 'D3', umd: '/vendor/classic/d3.min.js' },
  'chart.js': { name: 'Chart.js', esm: '/vendor/esm/chart.js.mjs' },
  'react-beautiful-dnd': { name: '@hello-pangea/dnd', same: '@hello-pangea/dnd', needs: ['@hello-pangea/dnd'] },
  'react-spring': { name: 'React Spring', same: '@react-spring/web', needs: ['@react-spring/web'] },
  'fast-noise-lite': { name: 'FastNoiseLite', same: 'fastnoise-lite', needs: ['fastnoise-lite'] },
  'mo-js': { name: 'mo.js', same: '@mojs/core', needs: ['@mojs/core'] },
  'react-three-fiber': { name: 'React Three Fiber', same: '@react-three/fiber', needs: ['@react-three/fiber'] },
  'chart.js/auto': { name: 'Chart.js', same: 'chart.js', needs: ['chart.js'] },
  // Chakra 2 and 3 share a name and little else, see major() in portal/creator/buildGame.js
  '@chakra-ui/react@2': { name: 'Chakra UI 2', esm: '/vendor/esm/chakra-ui-react-2.mjs' },
  '@studio-freight/lenis': { name: 'Lenis', same: 'lenis', needs: ['lenis'] },
  '@studio-freight/react-lenis': { name: 'Lenis', same: 'lenis/react', needs: ['lenis/react'] },
  '@faker-js/faker/locale/en': { name: 'Faker', same: '@faker-js/faker', needs: ['@faker-js/faker'] },
  'highlight.js/lib/common': { name: 'highlight.js', same: 'highlight.js', needs: ['highlight.js'] },
  'boardgame.io': { name: 'boardgame.io', same: 'boardgame.io/core', needs: ['boardgame.io/core'] },
  'troika-three-text': { name: 'Troika text', esm: '/vendor/own/troika-text.mjs' },
  aframe: { name: 'A-Frame', umd: '/vendor/classic/aframe.min.js', gives: 'AFRAME' },
  'particles.js': { name: 'particles.js', umd: '/vendor/classic/particles.min.js', gives: 'particlesJS' },
  tsparticles: { name: 'tsParticles', umd: '/vendor/classic/tsparticles.min.js', gives: 'tsParticles' },
  aos: { name: 'AOS', umd: '/vendor/classic/aos.min.js' },
  'feather-icons': { name: 'Feather', umd: '/vendor/classic/feather.min.js' },
  konva: { name: 'Konva', umd: '/vendor/classic/konva.min.js' },
  pathfinding: { name: 'PathFinding.js', umd: '/vendor/classic/pathfinding.min.js' },
  easystarjs: { name: 'EasyStar.js', umd: '/vendor/classic/easystar.min.js', gives: 'EasyStar' },
  'rot-js': { name: 'rot.js', umd: '/vendor/classic/rot.min.js' },
  sweetalert2: { name: 'SweetAlert2', umd: '/vendor/classic/sweetalert2.min.js' },
  preact: { name: 'Preact', umd: '/vendor/classic/preact.min.js' },
  'preact/hooks': { name: 'Preact', umd: '/vendor/classic/preact-hooks.min.js', needs: ['preact'] },
  htm: { name: 'htm', umd: '/vendor/classic/htm.min.js' },
  'htm/preact': { name: 'htm', esm: '/vendor/own/htm-preact.mjs' },
  '@dimforge/rapier3d': { name: 'Rapier', esm: '/vendor/own/rapier3d-ready.mjs', needs: ['@dimforge/rapier3d-compat'] },
  '@dimforge/rapier2d': { name: 'Rapier', esm: '/vendor/own/rapier2d-ready.mjs', needs: ['@dimforge/rapier2d-compat'] },
  'socket.io-client': { name: 'Socket.IO', umd: '/vendor/own/online-play.js', gives: 'io' },
  '@heyputer/puter.js': { name: 'Puter', umd: '/vendor/own/puter.js', gives: 'puter' },
  peerjs: { name: 'PeerJS', umd: '/vendor/own/online-play.js', gives: 'Peer' },
  // Online services a game cannot reach from here. These are NexoraPlay's own files with the same calls:
  // what a game saves stays on the player's device, and an AI service says no.
  'firebase/app': { name: 'Firebase', esm: '/vendor/own/firebase-app.mjs' },
  ...Object.fromEntries(['auth', 'analytics', 'storage', 'functions', 'performance', 'remote-config', 'messaging'].map((part) => [`firebase/${part}`, { name: 'Firebase', same: 'firebase/app', needs: ['firebase/app'] }])),
  'firebase/firestore': { name: 'Firebase', esm: '/vendor/own/firebase-firestore.mjs' },
  'firebase/firestore/lite': { name: 'Firebase', same: 'firebase/firestore', needs: ['firebase/firestore'] },
  'firebase/database': { name: 'Firebase', esm: '/vendor/own/firebase-database.mjs' },
  '@supabase/supabase-js': { name: 'Supabase', umd: '/vendor/own/supabase.js', gives: 'supabase' },
  '@google/genai': { name: 'Google Gen AI', esm: '/vendor/own/ai-kit.mjs' },
  ...Object.fromEntries(['@google/generative-ai', 'openai', '@anthropic-ai/sdk', 'groq-sdk'].map((name) => [name, { name: 'AI service', same: '@google/genai', needs: ['@google/genai'] }]))
};

// Majors we do not have: a game written for them would break in ways nobody can see from outside.
const OTHER_MAJORS = { 'pixi.js': /^[1-7](\.|$)/, phaser: /^[24](\.|$)/, p5: /^2(\.|$)/, vue: /^2(\.|$)/, animejs: /^4(\.|$)/ };

const CDN = /^(?:https?:)?\/\/(?:(?:cdn|fastly)\.jsdelivr\.net\/npm\/|unpkg\.com\/|(?:cdn\.)?esm\.sh\/(?:v\d+\/|stable\/)?\*?|jspm\.dev\/(?:npm:)?|esm\.run\/|aistudiocdn\.com\/|cdn\.skypack\.dev\/|ga\.jspm\.io\/npm:)(@[\w.-]+\/[\w.-]+|[\w.-]+)(?:@([^/?]+))?(\/[^?]*)?(?:\?.*)?$/i;
const FIREBASE = /^(?:https?:)?\/\/www\.gstatic\.com\/firebasejs\/[^/]+\/firebase-([a-z-]+?)(-lite)?\.js$/i;
const CDNJS_THREE = /^(?:https?:)?\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/[^/]+\/three\.module(?:\.min)?\.js$/i;

/** The import name for a module address on a public CDN, or '' when it is not one of ours. */
export function moduleForUrl(url) {
  if (CDNJS_THREE.test(url)) return 'three';
  const fire = FIREBASE.exec(url);
  if (fire) return GAME_MODULES[`firebase/${fire[1]}`] ? `firebase/${fire[1]}${fire[2] ? '/lite' : ''}` : '';
  if (/^(?:https?:)?\/\/cdn\.socket\.io\/.*\.esm(?:\.min)?\.js$/i.test(url)) return 'socket.io-client';
  const m = CDN.exec(url);
  if (!m) return '';
  const [, pkg, version = '', rest = ''] = m;
  const major = `${pkg}@${pkg === 'animejs' ? Math.min(4, parseInt(version, 10)) : parseInt(version, 10)}`;
  if (GAME_MODULES[major]) return major;
  if (OTHER_MAJORS[pkg]?.test(version)) return '';
  if (pkg === 'three') {
    const kind = /^\/build\/three\.(webgpu|tsl)\b/.exec(rest);
    if (kind) return `three/${kind[1]}`;
    const extra = /^\/(?:examples\/jsm|addons)\/(.+?)(?:\.js)?(?:\/\+esm)?$/.exec(rest);
    if (extra) return GAME_MODULES[`three/addons/${extra[1]}.js`] ? `three/addons/${extra[1]}.js` : '';
  }
  const inside = rest.replace(/\/\+esm$/, '').replace(/^\//, '').replace(/\.m?js$/, '');
  if (GAME_MODULES[`${pkg}/${inside}`]) return `${pkg}/${inside}`;
  return GAME_MODULES[pkg] && (inside === '' || inside === '+esm' || /(?:^|\/)(?:build|dist|esm|lib)\//.test(`/${inside}`)) ? pkg : '';
}

/** `three/examples/jsm/…` and `three/addons/…` without the ending are the same add-ons. */
export function tidySpecifier(name) {
  const m = /^three\/(?:examples\/jsm|addons)\/(.+?)(?:\.js)?$/.exec(name);
  return m && GAME_MODULES[`three/addons/${m[1]}.js`] ? `three/addons/${m[1]}.js` : name;
}

const IMPORT = /((?:\bfrom|\bimport)\s*\(?\s*)(["'])([^"'\s]+)\2/g;

/**
 * Points every import of a known library at its plain name, whatever it was called: a CDN address,
 * an older path, or a name the game's own import map made up. Returns `{ html, swapped }`.
 */
export function normalizeModules(html) {
  const swapped = new Set();
  const names = new Map();
  const folders = [];
  for (const [, body] of html.matchAll(/<script\b[^>]*type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let imports = {};
    try { imports = JSON.parse(body).imports || {}; } catch (_) { /* a broken map maps nothing */ }
    for (const [alias, url] of Object.entries(imports)) {
      if (typeof url !== 'string') continue;
      if (alias.endsWith('/')) {
        if (/\/three(?:@[^/]+)?\/(?:examples\/jsm|addons)\/$/.test(url)) folders.push([alias, 'three/addons/']);
        else if (/\/three(?:@[^/]+)?\/$/.test(url)) folders.push([alias, 'three/']);
        continue;
      }
      const ours = moduleForUrl(url);
      if (ours) names.set(alias, ours);
    }
  }
  const out = html.replace(IMPORT, (all, before, quote, name, at) => {
    let to = names.get(name) || '';
    if (!to && /^(?:https?:)?\/\//.test(name)) to = moduleForUrl(name);
    if (!to) {
      const folder = folders.find(([alias]) => name.startsWith(alias));
      to = tidySpecifier(folder ? folder[1] + name.slice(folder[0].length) : name);
    }
    // anime.js 4 hands out its parts by name, the older one is a single function
    if (to === 'animejs' && /\{[^{}]*$/.test(html.slice(Math.max(0, at - 400), at).split(/;|\bimport\b/).pop())) to = 'animejs@4';
    if (!GAME_MODULES[to]) return all;
    if (to !== name || names.has(name)) swapped.add(GAME_MODULES[to].name);
    return `${before}${quote}${to}${quote}`;
  });
  return { html: out, swapped: [...swapped] };
}
