/**
 * Swaps the CDN links AI tools usually write for game libraries with NexoraPlay's own copies.
 *
 * User games run in a sandbox whose CSP blocks every outside host, so a game that loads Phaser
 * from jsDelivr would just show a blank screen. AI tools write those links constantly, so instead
 * of rejecting the game we point the well-known ones at files we serve from /vendor/:
 *
 *   classic <script src>: three.js, Phaser 3, p5.js, Matter.js, Howler.js, Tone.js, PixiJS, React,
 *     kaboom, KAPLAY, cannon.js, jQuery and a few small ones → /vendor/classic/…
 *   ES module URLs: three.js with its add-ons, PixiJS, Rapier, React, Tone.js and friends → the bare
 *     names our import map serves (portal/cartridge/libraryLoader.js)
 *   game portal SDKs (Poki, CrazyGames, GameDistribution) → small local stand-ins in /vendor/classic/
 *     that answer every call at once and never show an ad, so a game made for those portals still
 *     starts here, and NexoraPlay keeps its promise of no video ads inside games.
 *
 * Only known library files on the usual CDNs are touched; anything else is left
 * as it is (the validators then warn about or refuse it). Used by the browser validator and by the
 * edge validator, so a game published through either path ends up the same.
 */

import { normalizeModules } from './game-modules.js';
import { localizeLinks } from './page-links.js';
import { withoutMirrors } from './mirrors.js';
import { apartFromData } from './apart.js';

const CDN_HOSTS = String.raw`(?:https?:)?\/\/(?:(?:cdn|fastly)\.jsdelivr\.net\/npm|unpkg\.com|esm\.sh|cdn\.skypack\.dev|ga\.jspm\.io\/npm:)\/?`;
const CDNJS = String.raw`(?:https?:)?\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/`;
// An optional @version, then an optional /-separated rest that must not leave the string.
const VERSION = (major) => String.raw`(?:@${major}(?:\.[0-9]+){0,2}(?:-[0-9A-Za-z.]+)?|@latest)?`;

const CLASSIC_THREE_ADDONS = [
  'controls\\/OrbitControls', 'controls\\/PointerLockControls', 'controls\\/FirstPersonControls', 'loaders\\/GLTFLoader',
  'postprocessing\\/EffectComposer', 'postprocessing\\/RenderPass', 'postprocessing\\/ShaderPass', 'postprocessing\\/UnrealBloomPass',
  'shaders\\/CopyShader', 'shaders\\/LuminosityHighPassShader'
];

/**
 * A library with one file: any address for it on the public CDNs leads there. `on` names its packages
 * on npm, `dir` its folders on cdnjs, `major` the versions that fit; `file` its own name when the
 * package holds other scripts too.
 */
const plain = (name, file, on, { dir = '', major = '[0-9]+', only = '[^"\'\\s?]*', extra = [] } = {}) => ({
  name,
  file: `/vendor/${file}`,
  patterns: [
    new RegExp(String.raw`${CDN_HOSTS}(?:${on})(?:@(?:${major})(?:\.[0-9x]+){0,2}(?:-[0-9A-Za-z.]+)?|@latest)?(?:\/${only}\.m?js|\/?)(?=["'])`, 'gi'),
    ...(dir ? [new RegExp(String.raw`${CDNJS}(?:${dir})\/(?:r|v)?(?:${major})(?:\.[0-9]+){0,2}(?:[-.][0-9A-Za-z.]+)?\/${only}\.js`, 'gi')] : []),
    ...extra.map((e) => new RegExp(String.raw`(?:https?:)?\/\/${e}(?=["'])`, 'gi'))
  ]
});

export const VENDORED_CLASSIC_LIBRARIES = [
  {
    name: 'three.js letters',
    file: '/vendor/own/nothing.js', // the older three.js holds these two itself
    patterns: [new RegExp(String.raw`(?:${CDN_HOSTS}three(?:@[0-9.]+)?|(?:https?:)?\/\/(?:www\.)?threejs\.org)\/examples\/js\/(?:loaders\/FontLoader|geometries\/TextGeometry)(?:\.min)?\.js`, 'gi')]
  },
  {
    name: 'three.js fonts',
    file: '/vendor/three-fonts/$1.typeface.json',
    patterns: [/(?:https?:)?\/\/[^"'`\s]+\/((?:helvetiker|optimer|gentilis)_(?:regular|bold))\.typeface\.json/gi]
  },
  plain('p5.sound', 'classic/p5.sound.min.js', 'p5', { dir: 'p5\\.js', major: '1', only: '(?:lib\\/)?addons\\/p5\\.sound(?:\\.min)?' }),
  plain('Motion', 'classic/framer-motion.min.js', 'framer-motion', { dir: 'framer-motion' }),
  {
    name: 'GSAP plugins',
    file: '/vendor/classic/gsap/$1.min.js',
    patterns: [new RegExp(String.raw`(?:${CDN_HOSTS}gsap(?:@3[0-9.]*|@latest)?\/dist|${CDNJS}gsap\/3(?:\.[0-9]+){1,2})\/(ScrollTrigger|Draggable|MotionPathPlugin|TextPlugin|Observer|EasePack|CustomEase|SplitText|Flip|PixiPlugin|Physics2DPlugin|InertiaPlugin)(?:\.min)?\.js`, 'gi')]
  },
  plain('nipplejs', 'classic/nipplejs.min.js', 'nipplejs', { dir: 'nipplejs' }),
  plain('ZzFX', 'classic/zzfx.min.js', 'zzfx', { extra: ['cdn\\.jsdelivr\\.net\\/gh\\/KilledByAPixel\\/ZzFX(?:@[\\w.-]+)?\\/ZzFX[\\w.]*\\.js', 'killedbyapixel\\.github\\.io\\/ZzFX\\/ZzFX[\\w.]*\\.js'] }),
  plain('jsfxr', 'classic/jsfxr.min.js', 'jsfxr', { dir: 'jsfxr', only: '(?:sfxr|jsfxr)(?:\\.min)?', extra: ['sfxr\\.me\\/sfxr\\.js'] }),
  plain('planck.js', 'classic/planck.min.js', 'planck|planck-js', { dir: 'planck|planck-js' }),
  plain('Box2D', 'classic/box2d.min.js', 'box2dweb', { dir: 'box2dweb' }),
  plain('chess.js', 'classic/chess.min.js', 'chess\\.js', { dir: 'chess\\.js', major: '0' }),
  plain('SweetAlert2', 'classic/sweetalert2.min.js', 'sweetalert2', { dir: 'limonte-sweetalert2|sweetalert2' }),
  plain('A-Frame', 'classic/aframe.min.js', 'aframe', { dir: 'aframe', major: '1', extra: ['aframe\\.io\\/releases\\/1[0-9.]*\\/aframe(?:\\.min)?\\.js'] }),
  plain('CreateJS', 'classic/createjs.min.js', 'createjs', { dir: 'createjs|EaselJS|TweenJS|SoundJS|PreloadJS', extra: ['code\\.createjs\\.com\\/(?:[0-9.]+\\/)?(?:createjs|easeljs|tweenjs|soundjs|preloadjs)[\\w.-]*\\.js'] }),
  plain('Konva', 'classic/konva.min.js', 'konva', { dir: 'konva' }),
  plain('Fabric.js', 'classic/fabric.min.js', 'fabric', { dir: 'fabric\\.js', major: '[1-5]' }),
  plain('PathFinding.js', 'classic/pathfinding.min.js', 'pathfinding', { dir: 'pathfinding' }),
  plain('EasyStar.js', 'classic/easystar.min.js', 'easystarjs', { dir: 'easystarjs' }),
  plain('rot.js', 'classic/rot.min.js', 'rot-js', { dir: 'rot\\.js' }),
  plain('LittleJS', 'classic/littlejs.min.js', 'littlejsengine', { major: '1', extra: ['cdn\\.jsdelivr\\.net\\/gh\\/KilledByAPixel\\/LittleJS(?:@[\\w.-]+)?\\/(?:dist|build)\\/littlejs(?:\\.min|\\.release)?\\.js'] }),
  plain('Hammer.js', 'classic/hammer.min.js', 'hammerjs', { dir: 'hammer\\.js', extra: ['hammerjs\\.github\\.io\\/dist\\/hammer(?:\\.min)?\\.js'] }),
  plain('Typed.js', 'classic/typed.min.js', 'typed\\.js', { dir: 'typed\\.js' }),
  plain('D3', 'classic/d3.min.js', 'd3', { dir: 'd3', major: '[4-7]', extra: ['d3js\\.org\\/d3\\.v[4-7](?:\\.min)?\\.js'] }),
  plain('Chart.js', 'classic/chart.min.js', 'chart\\.js', { dir: 'Chart\\.js', major: '[34]' }),
  plain('Alpine.js', 'classic/alpine.min.js', 'alpinejs', { dir: 'alpinejs', major: '3' }),
  plain('Preact hooks', 'classic/preact-hooks.min.js', 'preact', { major: '10', only: 'hooks\\/dist\\/hooks\\.umd(?:\\.min)?' }),
  plain('Preact', 'classic/preact.min.js', 'preact', { dir: 'preact', major: '10', only: '(?:dist\\/)?preact(?:\\.min)?(?:\\.umd)?(?:\\.min)?' }),
  plain('htm', 'classic/htm.min.js', 'htm', { dir: 'htm', only: '(?:dist\\/)?htm(?:\\.umd)?(?:\\.min)?' }),
  plain('Babylon.js loaders', 'classic/babylon-loaders.min.js', 'babylonjs-loaders', { extra: ['(?:cdn|preview)\\.babylonjs\\.com\\/(?:v?[0-9.]+\\/)?loaders\\/babylonjs?\\.[\\w.]*\\.js'] }),
  plain('Havok', 'classic/havok.min.js', '@babylonjs\\/havok', { extra: ['(?:cdn|preview)\\.babylonjs\\.com\\/(?:v?[0-9.]+\\/)?havok\\/HavokPhysics_umd(?:\\.min)?\\.js'] }),
  plain('Babylon.js GUI', 'classic/babylon-gui.min.js', 'babylonjs-gui', { extra: ['(?:cdn|preview)\\.babylonjs\\.com\\/(?:v?[0-9.]+\\/)?gui\\/babylon\\.gui(?:\\.min)?\\.js'] }),
  plain('particles.js', 'classic/particles.min.js', 'particles\\.js', { dir: 'particles\\.js' }),
  plain('SortableJS', 'classic/sortable.min.js', 'sortablejs', { dir: 'Sortable' }),
  plain('interact.js', 'classic/interact.min.js', 'interactjs', { dir: 'interact\\.js' }),
  plain('lz-string', 'classic/lz-string.min.js', 'lz-string', { dir: 'lz-string' }),
  plain('Day.js', 'classic/dayjs.min.js', 'dayjs', { dir: 'dayjs', only: '(?:dayjs(?:\\.min)?)' }),
  plain('localForage', 'classic/localforage.min.js', 'localforage', { dir: 'localforage' }),
  plain('Dexie.js', 'classic/dexie.min.js', 'dexie', { dir: 'dexie', major: '[2-4]', only: '(?:dist\\/)?(?:latest\\/)?dexie(?:\\.min)?' }),
  plain('idb', 'classic/idb.min.js', 'idb', { only: 'build\\/(?:iife\\/index-min|umd)' }),
  plain('idb-keyval', 'classic/idb-keyval.min.js', 'idb-keyval', { only: 'dist\\/(?:umd|idb-keyval-iife(?:\\.min)?)' }),
  plain('Moment.js', 'classic/moment.min.js', 'moment', { dir: 'moment\\.js' }),
  plain('Two.js', 'classic/two.min.js', 'two\\.js', { dir: 'two\\.js' }),
  plain('Zdog', 'classic/zdog.min.js', 'zdog', { dir: 'zdog' }),
  plain('Kontra', 'classic/kontra.min.js', 'kontra', { dir: 'kontra' }),
  plain('Bootstrap', 'classic/bootstrap.min.js', 'bootstrap', { dir: 'bootstrap|twitter-bootstrap', major: '5' }),
  // Online services a game cannot reach: NexoraPlay's own files with the same calls, see public/vendor/own/
  plain('Socket.IO', 'own/online-play.js', 'socket\\.io-client|peerjs', { dir: 'socket\\.io|peerjs', extra: ['cdn\\.socket\\.io\\/[\\w./-]*socket\\.io[\\w.-]*\\.js'] }),
  { name: 'Socket.IO', file: '/vendor/own/online-play.js', patterns: [/\/socket\.io\/socket\.io(?:\.min)?\.js/gi] },
  // Small helpers for buttons, codes to scan, confetti, letters and shapes
  plain('Lucide', 'classic/lucide.min.js', 'lucide', { dir: 'lucide' }),
  plain('Feather', 'classic/feather.min.js', 'feather-icons', { dir: 'feather-icons' }),
  plain('QRCode.js', 'classic/qrcodejs.min.js', 'qrcodejs2?', { dir: 'qrcodejs', extra: ['cdn\\.jsdelivr\\.net\\/gh\\/davidshimjs\\/qrcodejs(?:@[\\w.-]+)?\\/qrcode(?:\\.min)?\\.js'] }),
  plain('QR code generator', 'classic/qrcode-generator.js', 'qrcode-generator', { dir: 'qrcode-generator' }),
  plain('node-qrcode', 'classic/qrcode.min.js', 'qrcode', { dir: 'qrcode' }),
  plain('PixiJS Sound', 'classic/pixi-sound.min.js', 'pixi-sound|@pixi\\/sound', { dir: 'pixi-sound', major: '[1-5]' }),
  plain('tsParticles', 'classic/tsparticles.min.js', 'tsparticles', { dir: 'tsparticles', major: '[12]' }),
  plain('chessboard.js', 'classic/chessboard.min.js', '(?:@chrisoakman\\/)?chessboardjs', { dir: 'chessboard-js|chessboard\\.js', extra: ['(?:www\\.)?chessboardjs\\.com\\/js\\/chessboard[\\w.-]*\\.js'] }),
  {
    name: 'Rex plugins',
    file: '/vendor/classic/rex/rex$1plugin.min.js',
    patterns: [new RegExp(String.raw`(?:(?:https?:)?\/\/(?:raw\.githubusercontent\.com\/rexrainbow\/phaser3-rex-notes\/(?:refs\/heads\/)?[\w.-]+|cdn\.jsdelivr\.net\/gh\/rexrainbow\/phaser3-rex-notes(?:@[\w.-]+)?)|${CDN_HOSTS}phaser3-rex-plugins(?:@[\w.-]+)?)\/dist\/rex(virtualjoystick|ui|bbcodetext|roundrectangle|outlinepipeline|glowfilterpipeline|gestures|webfontloader|slider|button|texttyping|inputtext|dropshadowpipeline|shockwavepipeline|dissolvepipeline|moveto|flash|shakeposition|scaleouter|tagtext|ninepatch|pinch|board|circularprogress|soundfade|fade|perlin|lifetime|bullet|eightdirection|toonifypipeline|crtpipeline|pixelationpipeline|swirlpipeline|horrifipipeline|kawaseblurpipeline)plugin(?:\.min)?\.js`, 'gi')]
  },
  plain('Party.js', 'classic/party.min.js', 'party-js', { dir: 'party\\.js' }),
  plain('JS Confetti', 'classic/js-confetti.min.js', 'js-confetti'),
  plain('Fireworks.js', 'classic/fireworks.min.js', 'fireworks-js', { major: '2' }),
  plain('Swiper', 'classic/swiper.min.js', 'swiper', { dir: 'Swiper', only: '(?:[\\w-]+\\/)*swiper(?:-bundle)?(?:\\.min)?' }),
  plain('AOS', 'classic/aos.min.js', 'aos', { dir: 'aos' }),
  {
    name: 'Vanta',
    file: '/vendor/classic/vanta/vanta.$1.min.js',
    patterns: [new RegExp(String.raw`(?:${CDN_HOSTS}vanta(?:@[\w.-]+)?|${CDNJS}vanta\/[\w.-]+)\/(?:dist\/)?vanta\.(birds|cells|clouds2?|dots|fog|globe|halo|net|rings|ripple|topology|trunk|waves)(?:\.min)?\.js`, 'gi')]
  },
  plain('math.js', 'classic/math.min.js', 'mathjs', { dir: 'mathjs' }),
  plain('SweetAlert', 'classic/sweetalert.min.js', 'sweetalert', { dir: 'sweetalert' }),
  plain('Toastify', 'classic/toastify.min.js', 'toastify-js', { dir: 'toastify-js' }),
  plain('Notyf', 'classic/notyf.min.js', 'notyf', { dir: 'notyf' }),
  plain('Underscore', 'classic/underscore.min.js', 'underscore', { dir: 'underscore\\.js' }),
  plain('Velocity.js', 'classic/velocity.min.js', 'velocity-animate', { dir: 'velocity', only: '(?:[\\w-]+\\/)*velocity(?:\\.min)?' }),
  plain('mo.js', 'classic/mo.min.js', '@mojs\\/core|mo-js', { dir: 'mo-js' }),
  plain('Snap.svg', 'classic/snap.svg.min.js', 'snapsvg', { dir: 'snap\\.svg' }),
  plain('SVG.js', 'classic/svg.min.js', '@svgdotjs\\/svg\\.js', { dir: 'svg\\.js', major: '3' }),
  plain('Raphaël', 'classic/raphael.min.js', 'raphael', { dir: 'raphael' }),
  plain('Pizzicato', 'classic/pizzicato.min.js', 'pizzicato', { dir: 'pizzicato' }),
  plain('abcjs', 'classic/abcjs.min.js', 'abcjs', { dir: 'abcjs' }),
  plain('Crafty', 'classic/crafty.min.js', 'craftyjs', { dir: 'crafty' }),
  plain('Oimo.js', 'classic/oimo.min.js', 'oimo', { dir: 'oimo' }),
  plain('axios', 'classic/axios.min.js', 'axios', { dir: 'axios' }),
  plain('Popmotion', 'classic/popmotion.min.js', 'popmotion', { dir: 'popmotion' }),
  plain('Proton', 'classic/proton.min.js', 'proton-engine|proton-js', { dir: 'proton-engine' }),
  plain('Cash', 'classic/cash.min.js', 'cash-dom', { dir: 'cash' }),
  plain('crisp-game-lib', 'classic/crisp-game-lib.js', 'crisp-game-lib'),
  // Stories written in ink, with or without its compiler: the full one has both
  plain('inkjs', 'classic/ink-full.min.js', 'inkjs', { dir: 'inkjs' }),
  plain('sounds-some-sounds', 'classic/sounds-some-sounds.js', 'sounds-some-sounds'),
  // crisp-game-lib asks for either of the two; this one fetches parts of itself from its own site
  plain('sounds-some-sounds', 'classic/sounds-some-sounds.js', 'algo-chip', { only: 'packages\\/core\\/dist\\/[\\w.-]+' }),
  plain('sounds-some-sounds', 'own/nothing.js', 'algo-chip', { only: 'packages\\/util\\/dist\\/[\\w.-]+' }),
  plain('gif-capture-canvas', 'classic/gif-capture-canvas.js', 'gif-capture-canvas'),
  plain('lodash.clonedeep', 'classic/clone-deep.js', 'lodash\\.clonedeep'),
  plain('Pixi filters', 'classic/pixi-filters5.min.js', 'pixi-filters', { major: '[2-5]' }),
  plain('Pixi filters', 'classic/pixi-filters5.min.js', 'pixi-filters', { only: 'dist\\/browser\\/pixi-filters(?:\\.min)?' }),
  plain('Pixi filters', 'classic/pixi-filters6.min.js', 'pixi-filters', { major: '6' }),
  plain('Phaser Raycaster', 'classic/phaser-raycaster.min.js', 'phaser-raycaster'),
  plain('Matter attractors', 'classic/matter-attractors.min.js', 'matter-attractors'),
  plain('Pts', 'classic/pts.min.js', 'pts', { dir: 'pts' }),
  plain('Phaser 2', 'classic/phaser2.min.js', 'phaser-ce', { dir: 'phaser-ce' }),
  plain('Phaser 2', 'classic/phaser2.min.js', 'phaser', { dir: 'phaser', major: '2' }),
  plain('Web Font Loader', 'own/web-fonts.js', 'webfontloader', { dir: 'webfont', extra: ['ajax\\.googleapis\\.com\\/ajax\\/libs\\/webfont\\/[\\d.]+\\/webfont(?:loader)?\\.js'] }),
  // Tools for the maker's own eyes only
  plain('jQuery UI Touch Punch', 'classic/touch-punch.min.js', 'jquery-ui-touch-punch(?:-c)?', { dir: 'jqueryui-touch-punch' }),
  plain('PropTypes', 'classic/prop-types.min.js', 'prop-types', { dir: 'prop-types' }),
  plain('Mustache', 'classic/mustache.min.js', 'mustache', { dir: 'mustache\\.js' }),
  plain('Handlebars', 'classic/handlebars.min.js', 'handlebars', { dir: 'handlebars\\.js' }),
  plain('Mithril', 'classic/mithril.min.js', 'mithril', { dir: 'mithril', only: 'mithril(?:\\.min)?' }),
  plain('Zepto', 'classic/zepto.min.js', 'zepto', { dir: 'zepto' }),
  plain('toastr', 'classic/toastr.min.js', 'toastr', { dir: 'toastr\\.js', extra: ['cdnjs\\.cloudflare\\.com\\/ajax\\/libs\\/toastr\\.js\\/latest\\/(?:js\\/)?toastr(?:\\.min)?\\.js'] }),
  plain('keymaster', 'classic/keymaster.js', 'keymaster', { dir: 'keymaster' }),
  plain('Leaflet', 'classic/leaflet.min.js', 'leaflet', { dir: 'leaflet', only: '(?:dist\\/)?leaflet(?:-src)?(?:\\.min)?' }),
  plain('highlight.js', 'classic/highlight.min.js', '@highlightjs\\/cdn-assets|highlight\\.js', { dir: 'highlight\\.js', only: '(?:[\\w-]+\\/)*highlight(?:\\.min)?' }),
  plain('Polyfills', 'own/nothing.js', 'core-js-bundle', { extra: ['(?:cdn\\.)?polyfill(?:-fastly)?\\.io\\/v[23]\\/polyfill(?:\\.min)?\\.js(?:\\?[^"\']*)?', 'cdnjs\\.cloudflare\\.com\\/polyfill\\/v[23]\\/polyfill(?:\\.min)?\\.js(?:\\?[^"\']*)?'] }),
  plain('jQuery UI', 'classic/jquery-ui.min.js', 'jquery-ui-dist|jquery-ui|jqueryui', { dir: 'jqueryui' }),
  plain('Materialize', 'classic/materialize.min.js', 'materialize-css|@materializecss\\/materialize', { dir: 'materialize' }),
  plain('Ammo.js', 'classic/ammo.min.js', 'ammo\\.js|ammojs-typed|ammojs3', { dir: 'ammo\\.js', extra: ['(?:www\\.)?threejs\\.org\\/examples\\/js(?:m)?\\/libs\\/ammo\\.(?:wasm\\.)?js'] }),
  {
    name: 'Vue 2',
    file: '/vendor/classic/vue2.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}vue@2[0-9.]*(?:\/dist\/vue(?:\.common|\.esm\.browser)?(?:\.min|\.dev|\.prod)?\.js)?(?=["\'])`, 'gi'),
      new RegExp(String.raw`${CDN_HOSTS}vue\/dist\/vue(?:\.min)?\.js(?=["\'])`, 'gi'),
      new RegExp(String.raw`${CDNJS}vue\/2(?:\.[0-9]+){1,2}\/vue(?:\.min)?\.js`, 'gi')
    ]
  },
  plain('WeChat', 'own/nothing.js', 'jweixin(?:-module)?', { extra: ['res\\.wx\\.qq\\.com\\/open\\/js\\/jweixin-[\\w.-]+\\.js'] }),
  plain('Eruda', 'own/nothing.js', 'eruda|vconsole', { dir: 'eruda|vConsole' }),
  plain('Supabase', 'own/supabase.js', '@supabase\\/supabase-js', { major: '[12]' }),
  { name: 'Firebase', file: '/vendor/own/firebase-compat.js', patterns: [/(?:https?:)?\/\/www\.gstatic\.com\/firebasejs\/(?:[0-9.]+\/firebase-app-compat|[0-8][0-9.]*\/firebase(?:-app)?)\.js/gi] },
  {
    name: 'Phaser 4',
    file: '/vendor/classic/phaser4.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}phaser@4[0-9.]*\/dist\/phaser(?:-arcade-physics)?(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}phaser\/4(?:\.[0-9]+){1,2}\/phaser(?:-arcade-physics)?(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'p5.js 2',
    file: '/vendor/classic/p5v2.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}p5@2[0-9.]*\/lib\/p5(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}p5\.js\/2(?:\.[0-9]+){1,2}\/p5(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'anime.js 4',
    file: '/vendor/classic/anime4.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}animejs(?:@(?:latest|[4-9][0-9.]*))?\/(?:lib|dist\/bundles)\/anime\.(?:umd|iife)(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}animejs\/4(?:\.[0-9]+){1,2}\/anime\.(?:umd|iife)(?:\.min)?\.js`, 'gi')
    ]
  },
  plain('PlayCanvas', 'classic/playcanvas1.min.js', 'playcanvas', { dir: 'playcanvas', major: '1', extra: ['code\\.playcanvas\\.com\\/playcanvas-1[0-9.]*(?:\\.min)?\\.js'] }),
  plain('Excalibur', 'classic/excalibur.min.js', 'excalibur', { dir: 'excalibur' }),
  plain('PlayCanvas', 'classic/playcanvas.min.js', 'playcanvas', { major: '2', extra: ['code\\.playcanvas\\.com\\/playcanvas-(?:stable|latest|2[0-9.]*)(?:\\.min)?\\.js'] }),
  plain('glMatrix', 'classic/gl-matrix.min.js', 'gl-matrix', { dir: 'gl-matrix', major: '[23]' }),
  plain('poly-decomp', 'classic/decomp.min.js', 'poly-decomp', { dir: 'poly-decomp' }),
  plain('p2.js', 'classic/p2.min.js', 'p2', { dir: 'p2\\.js' }),
  plain('Rough.js', 'classic/rough.min.js', 'roughjs', { dir: 'rough\\.js' }),
  plain('Paper.js', 'classic/paper.min.js', 'paper', { dir: 'paper\\.js' }),
  plain('regl', 'classic/regl.min.js', 'regl', { dir: 'regl' }),
  plain('Marked', 'classic/marked.min.js', 'marked', { dir: 'marked', major: '[0-9]+' }),
  plain('JSZip', 'classic/jszip.min.js', 'jszip', { dir: 'jszip' }),
  plain('FileSaver.js', 'classic/filesaver.min.js', 'file-saver', { dir: 'FileSaver\\.js' }),
  plain('html2canvas', 'classic/html2canvas.min.js', 'html2canvas', { dir: 'html2canvas', extra: ['html2canvas\\.hertzen\\.com\\/dist\\/html2canvas(?:\\.min)?\\.js'] }),
  plain('Mousetrap', 'classic/mousetrap.min.js', 'mousetrap', { dir: 'mousetrap' }),
  plain('hotkeys-js', 'classic/hotkeys.min.js', 'hotkeys-js', { dir: 'hotkeys-js' }),
  {
    name: 'Phaser 3',
    file: '/vendor/classic/phaser.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}phaser${VERSION('3')}\/dist\/phaser(?:-arcade-physics)?(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}phaser\/3(?:\.[0-9]+){1,2}\/phaser(?:-arcade-physics)?(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'p5.js',
    file: '/vendor/classic/p5.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}p5${VERSION('1')}\/lib\/p5(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}p5\.js\/1(?:\.[0-9]+){1,2}\/p5(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'Matter.js',
    file: '/vendor/classic/matter.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}matter-js${VERSION('0')}\/build\/matter(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}matter-js\/0(?:\.[0-9]+){1,2}\/matter(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'Howler.js',
    file: '/vendor/classic/howler.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}howler${VERSION('2')}\/dist\/howler(?:\.core)?(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}howler\/2(?:\.[0-9]+){1,2}\/howler(?:\.core)?(?:\.min)?\.js`, 'gi')
    ]
  },
  // three.js as one global THREE: what most AI tools write. Colours changed for good in r152, so an
  // older game gets r128 (the version they nearly always name) and a newer one r159, the last of its kind.
  {
    name: 'three.js',
    file: '/vendor/classic/three-r128.min.js',
    patterns: [
      new RegExp(String.raw`${CDNJS}three\.js\/(?:r|0\.)(?:[5-9][0-9]|1[0-4][0-9]|15[01])(?:\.[0-9]+)?\/three(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDN_HOSTS}three@0?\.?(?:[5-9][0-9]|1[0-4][0-9]|15[01])(?:\.[0-9]+)?\/build\/three(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`(?:https?:)?\/\/(?:www\.)?threejs\.org\/build\/three(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'three.js',
    file: '/vendor/classic/three-r159.min.js',
    patterns: [
      new RegExp(String.raw`${CDNJS}three\.js\/(?:r|0\.)1(?:5[2-9]|[6-9][0-9])(?:\.[0-9]+)?\/three(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDN_HOSTS}three(?:@latest|@0?\.?1(?:5[2-9]|[6-9][0-9])(?:\.[0-9]+)?)?\/build\/three(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'three.js add-ons',
    // $1 is the add-on: the global kind only ever existed next to the older three.js
    file: '/vendor/classic/three-r128/$1.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}three(?:@[0-9.]+)?\/examples\/js\/(${CLASSIC_THREE_ADDONS.join('|')})(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`(?:https?:)?\/\/(?:www\.)?threejs\.org\/examples\/js\/(${CLASSIC_THREE_ADDONS.join('|')})(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'React',
    file: '/vendor/classic/react.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}react(?:@[0-9.]+)?\/umd\/react\.(?:development|production\.min|production|profiling\.min)\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}react\/1[678](?:\.[0-9]+){1,2}\/umd\/react\.(?:development|production\.min)(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'React DOM',
    file: '/vendor/classic/react-dom.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}react-dom(?:@[0-9.]+)?\/umd\/react-dom\.(?:development|production\.min|production|profiling\.min)\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}react-dom\/1[678](?:\.[0-9]+){1,2}\/umd\/react-dom\.(?:development|production\.min)(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'Tone.js',
    file: '/vendor/classic/tone.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}tone(?:@[0-9.]+)?(?:\/build\/Tone(?:\.min)?\.js)?(?=["'])`, 'gi'),
      new RegExp(String.raw`${CDNJS}tone\/1[345](?:\.[0-9]+){1,2}\/Tone(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`(?:https?:)?\/\/tonejs\.github\.io\/build\/Tone(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'PixiJS',
    file: '/vendor/classic/pixi7.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}pixi(?:\.js|js-legacy|\.js-legacy)@[567](?:\.[x0-9]+){0,2}\/dist\/(?:browser\/)?pixi(?:-legacy)?(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}pixi\.js\/[567](?:\.[0-9]+){1,2}\/(?:browser\/)?pixi(?:-legacy)?(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`(?:https?:)?\/\/pixijs\.download\/v[567][^"'/]*\/pixi(?:-legacy)?(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'PixiJS',
    file: '/vendor/classic/pixi8.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}pixi\.js(?:@(?:latest|8(?:\.[x0-9]+){0,2}))?\/dist\/pixi(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}pixi\.js\/8(?:\.[0-9]+){1,2}\/pixi(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`(?:https?:)?\/\/pixijs\.download\/(?:release|v8[^"'/]*)\/pixi(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'kaboom.js',
    file: '/vendor/classic/kaboom.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}kaboom(?:@[0-9a-z.-]+)?(?:\/dist\/kaboom(?:\.min)?\.js)`, 'gi'),
      new RegExp(String.raw`(?:https?:)?\/\/kaboomjs\.com\/lib\/(?:[0-9a-z.]+)\/kaboom\.js`, 'gi')
    ]
  },
  {
    name: 'KAPLAY',
    file: '/vendor/classic/kaplay.min.js',
    patterns: [new RegExp(String.raw`${CDN_HOSTS}kaplay(?:@[0-9a-z.-]+)?(?:\/dist\/(?:kaplay|kaboom)(?:\.min)?\.js)`, 'gi')]
  },
  {
    name: 'cannon.js',
    file: '/vendor/classic/cannon.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}cannon(?:@0[0-9.]*)?\/build\/cannon(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}cannon\.js\/0(?:\.[0-9]+){1,2}\/cannon(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'canvas-confetti',
    file: '/vendor/classic/confetti.min.js',
    patterns: [new RegExp(String.raw`${CDN_HOSTS}canvas-confetti(?:@[0-9.]+)?(?:\/dist\/confetti\.browser(?:\.min)?\.js)`, 'gi')]
  },
  {
    name: 'jQuery',
    file: '/vendor/classic/jquery.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}jquery(?:@[123][0-9.]*)?\/dist\/jquery(?:\.slim)?(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}jquery\/[123](?:\.[0-9]+){1,2}\/jquery(?:\.slim)?(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`(?:https?:)?\/\/code\.jquery\.com\/jquery-[123](?:\.[0-9]+){1,2}(?:\.slim)?(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`(?:https?:)?\/\/ajax\.googleapis\.com\/ajax\/libs\/jquery\/[123](?:\.[0-9]+){1,2}\/jquery(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'simplex-noise',
    file: '/vendor/classic/simplex-noise.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}simplex-noise@[23][0-9.]*\/(?:dist\/)?simplex-noise(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}simplex-noise\/[23](?:\.[0-9]+){1,2}\/simplex-noise(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'Vue',
    file: '/vendor/classic/vue.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}vue(?:@(?:latest|next|3(?:\.[0-9]+){0,2}))?(?:\/dist\/vue\.global(?:\.prod|\.min)?\.js)?(?=["\'])`, 'gi'),
      new RegExp(String.raw`${CDNJS}vue\/3(?:\.[0-9]+){1,2}\/vue\.global(?:\.prod|\.min)?(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'Lodash',
    file: '/vendor/classic/lodash.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}lodash(?:@[34][0-9.]*|@latest)?(?:\/lodash(?:\.core)?(?:\.min)?\.js)?(?=["\'])`, 'gi'),
      new RegExp(String.raw`${CDNJS}lodash\.js\/[34](?:\.[0-9]+){1,2}\/lodash(?:\.core)?(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'GSAP',
    file: '/vendor/classic/gsap.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}gsap(?:@3[0-9.]*|@latest)?(?:\/dist\/gsap(?:\.min)?\.js)?(?=["\'])`, 'gi'),
      new RegExp(String.raw`${CDNJS}gsap\/3(?:\.[0-9]+){1,2}\/gsap(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'anime.js',
    file: '/vendor/classic/anime.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}animejs@[23][0-9.]*\/(?:lib\/)?anime(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}animejs\/[23](?:\.[0-9]+){1,2}\/anime(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'seedrandom',
    file: '/vendor/classic/seedrandom.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}seedrandom(?:@[0-9.]+)?\/seedrandom(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}seedrandom\/[23](?:\.[0-9]+){1,2}\/seedrandom(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'Babylon.js',
    file: '/vendor/classic/babylon.min.js',
    patterns: [
      new RegExp(String.raw`(?:https?:)?\/\/(?:cdn|preview)\.babylonjs\.com\/(?:v?[0-9.]+\/)?babylon(?:\.max|\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDN_HOSTS}babylonjs(?:@[0-9.]+)?(?:\/babylon(?:\.max|\.min)?\.js)?(?=["\'])`, 'gi'),
      new RegExp(String.raw`${CDNJS}babylonjs\/[4-9](?:\.[0-9]+){1,2}\/babylon(?:\.max|\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'tween.js',
    file: '/vendor/classic/tween.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}@tweenjs\/tween\.js(?:@[0-9.]+)?\/dist\/tween\.umd(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}tween\.js\/[0-9.]+\/[Tt]ween(?:\.umd)?(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'stats.js',
    file: '/vendor/classic/stats.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}stats\.js(?:@[0-9.]+)?\/build\/stats(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}stats\.js\/(?:r|[0-9.])+\/(?:[Ss]tats)(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'dat.gui',
    file: '/vendor/classic/dat.gui.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}dat\.gui(?:@[0-9.]+)?\/build\/dat\.gui(?:\.min)?\.js`, 'gi'),
      new RegExp(String.raw`${CDNJS}dat-gui\/[0-9.]+\/dat\.gui(?:\.min)?\.js`, 'gi')
    ]
  },
  {
    name: 'lil-gui',
    file: '/vendor/classic/lil-gui.min.js',
    patterns: [
      new RegExp(String.raw`${CDN_HOSTS}lil-gui(?:@[0-9.]+)?(?:\/dist\/lil-gui\.umd(?:\.min)?\.js)?(?=["\'])`, 'gi'),
      new RegExp(String.raw`${CDNJS}lil-gui\/[0-9.]+\/lil-gui\.umd(?:\.min)?\.js`, 'gi')
    ]
  }
];

// Ad and analytics SDKs that games written for web portals load. The stand-ins resolve every
// promise straight away (an ad break ends at once, a rewarded break grants the reward) and send
// nothing anywhere.
const kit = (name, file, address) => ({ name, file: `/vendor/own/${file}.js`, patterns: [new RegExp(String.raw`(?:https?:)?\/\/${address}(?=["'])`, 'gi')] });

export const PORTAL_SDK_SHIMS = [
  kit('Telegram', 'telegram', 'telegram\\.org\\/js\\/telegram-web-app\\.js(?:\\?\\d+)?'),
  kit('Yandex Games SDK', 'yandex-games', '(?:sdk\\.games\\.s3\\.yandex\\.net|yandex\\.(?:ru|com|net)\\/games)\\/sdk(?:\\/v2|\\.js)?'),
  kit('Facebook Instant Games', 'fb-instant', 'connect\\.facebook\\.net\\/\\w+\\/fbinstant[\\w.]*\\.js'),
  kit('GameMonetize SDK', 'gamemonetize', '(?:\\w+\\.)?gamemonetize\\.com\\/(?:sdk|cms)\\.js'),
  kit('Kongregate', 'kongregate', '(?:cdn1|www)\\.kongregate\\.com\\/javascripts\\/kongregate_api\\.js'),
  kit('Puter', 'puter', 'js\\.puter\\.com\\/v2\\/?'),
  kit('Farcaster', 'farcaster', '(?:cdn\\.jsdelivr\\.net\\/npm|unpkg\\.com)\\/@farcaster\\/(?:miniapp|frame)-sdk(?:@[\\w.^~-]+)?(?:\\/dist\\/index(?:\\.min)?\\.js)?'),
  {
    name: 'Poki SDK',
    file: '/vendor/classic/poki-sdk-shim.js',
    patterns: [new RegExp(String.raw`(?:https?:)?\/\/game-cdn\.poki\.com\/scripts\/v2\/poki-sdk(?:-[a-z0-9]+)?\.js`, 'gi')]
  },
  {
    name: 'CrazyGames SDK',
    file: '/vendor/classic/crazygames-sdk-shim.js',
    patterns: [new RegExp(String.raw`(?:https?:)?\/\/sdk\.crazygames\.com\/crazygames-sdk-v[0-9]\.js`, 'gi')]
  },
  {
    name: 'GameDistribution SDK',
    file: '/vendor/classic/gamedistribution-sdk-shim.js',
    patterns: [new RegExp(String.raw`(?:https?:)?\/\/html5\.api\.gamedistribution\.com\/main\.min\.js`, 'gi')]
  }
];

const ADDRESS = /(?:https?:)?\/\/[^"'`\s<>)\\]{6,}|\/socket\.io\/socket\.io(?:\.min)?\.js/g;
const LIBRARY_HOSTS = /polyfill|res\.wx\.qq\.com|jsdelivr|unpkg|cdnjs|gstatic|esm\.sh|skypack|jspm|threejs\.org|pixijs\.download|kaboomjs|tonejs|jquery\.com|googleapis\.com\/ajax|poki\.com|crazygames\.com|gamedistribution\.com|babylonjs|aframe\.io|d3js\.org|socket\.io|createjs\.com|playcanvas\.com|hertzen\.com|sfxr\.me|github\.io|telegram\.org|yandex|kongregate|gamemonetize|puter\.com|fbinstant|chessboardjs\.com|rexrainbow|raphaeljs|snapsvg|\.typeface\.json/i;

/** Our own address for a library's, given with the letter that follows it in the page; null when we have none. */
function ourCopy(text) {
  for (const lib of [...VENDORED_CLASSIC_LIBRARIES, ...PORTAL_SDK_SHIMS]) {
    for (const re of lib.patterns) {
      re.lastIndex = 0;
      const m = re.exec(text);
      if (m && m.index === 0) return { name: lib.name, url: lib.file.replace('$1', m[1] || '') + text.slice(m[0].length, /["'`\s<>)\\]$/.test(text) ? -1 : undefined) };
    }
  }
  return null;
}

/**
 * Returns `{ html, swapped }`: the game with known library links pointed at NexoraPlay's copies,
 * and the names of the libraries that were swapped (empty when nothing changed).
 */
export function normalizeCdnLibraries(page, options) {
  if (typeof page !== 'string') return { html: page, swapped: [] };
  const { thin, whole } = apartFromData(page);
  const made = swapLinks(withoutMirrors(thin), options);
  return { html: whole(made.html), swapped: made.swapped };
}

function swapLinks(html, { drop = false } = {}) {
  if (!/(?:polyfill|res\.wx\.qq\.com|cdnfonts\.com|simplecss\.org|jsdelivr|unpkg|cdnjs|gstatic|aistudiocdn|esm\.(?:sh|run)|skypack|jspm|threejs\.org|pixijs\.download|kaboomjs|tonejs|jquery\.com|googleapis\.com\/ajax|three\/|importmap|poki\.com|crazygames\.com|gamedistribution\.com|babylonjs|aframe\.io|d3js\.org|socket\.io|createjs\.com|playcanvas\.com|hertzen\.com|sfxr\.me|github\.io|telegram\.org|yandex|kongregate|gamemonetize|puter\.com|fbinstant|chessboardjs\.com|rexrainbow|raphaeljs|snapsvg|\.typeface\.json|<link\b[^>]*\/\/|@import|<script\b[^>]*\/\/)/i.test(html)) {
    return { html, swapped: [] };
  }
  const links = localizeLinks(html, { drop });
  const modules = normalizeModules(links.html);
  const swapped = [...links.swapped, ...modules.swapped];
  const known = new Map();
  // Address by address, not pattern by pattern over the whole game: that is a tenth of the work, and
  // the server has only a few milliseconds for each game it is given.
  const out = modules.html.replace(ADDRESS, (url, at, whole) => {
    if (!LIBRARY_HOSTS.test(url)) return url;
    const text = url + (whole[at + url.length] || '');
    if (!known.has(text)) known.set(text, ourCopy(text));
    const ours = known.get(text);
    if (!ours) return url;
    if (!swapped.includes(ours.name)) swapped.push(ours.name);
    return ours.url;
  });
  return { html: out, swapped };
}
