/**
 * Swaps the CDN links AI tools usually write for game libraries with NexoraPlay's own copies.
 *
 * User games run in a sandbox whose CSP blocks every outside host, so a game that loads Phaser
 * from jsDelivr would just show a blank screen. AI tools write those links constantly, so instead
 * of rejecting the game we point the well-known ones at files we serve from /vendor/:
 *
 *   classic <script src>: Phaser 3, p5.js 1.x, Matter.js 0.x, Howler.js 2.x → /vendor/classic/…
 *   ES module URLs: three.js core, OrbitControls, GLTFLoader → the bare names our import map serves
 *   game portal SDKs (Poki, CrazyGames, GameDistribution) → small local stand-ins in /vendor/classic/
 *     that answer every call at once and never show an ad, so a game made for those portals still
 *     starts here, and NexoraPlay keeps its promise of no video ads inside games.
 *
 * Only exact library files on jsDelivr, unpkg, cdnjs and esm.sh are touched; anything else is left
 * as it is (the validators then warn about or refuse it). Used by the browser validator and by the
 * edge validator, so a game published through either path ends up the same.
 */

const CDN_HOSTS = String.raw`(?:https?:)?\/\/(?:cdn\.jsdelivr\.net\/npm|unpkg\.com|esm\.sh)\/`;
const CDNJS = String.raw`(?:https?:)?\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/`;
// An optional @version, then an optional /-separated rest that must not leave the string.
const VERSION = (major) => String.raw`(?:@${major}(?:\.[0-9]+){0,2}(?:-[0-9A-Za-z.]+)?|@latest)?`;

export const VENDORED_CLASSIC_LIBRARIES = [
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
  }
];

// Ad and analytics SDKs that games written for web portals load. The stand-ins resolve every
// promise straight away (an ad break ends at once, a rewarded break grants the reward) and send
// nothing anywhere.
export const PORTAL_SDK_SHIMS = [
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

const THREE_VERSION = String.raw`(?:@0\.[0-9]+(?:\.[0-9]+)?|@latest)?`;
const THREE_BASE = String.raw`${CDN_HOSTS}three${THREE_VERSION}`;

export const VENDORED_MODULES = [
  {
    name: 'three.js',
    specifier: 'three',
    patterns: [
      new RegExp(String.raw`${THREE_BASE}\/build\/three\.module(?:\.min)?\.js`, 'gi'),
      // esm.sh and jsDelivr's "+esm" serve the package root as a module.
      new RegExp(String.raw`${THREE_BASE}(?:\/\+esm)?(?=["'])`, 'gi')
    ]
  },
  {
    name: 'three.js OrbitControls',
    specifier: 'three/addons/controls/OrbitControls.js',
    patterns: [
      new RegExp(String.raw`${THREE_BASE}\/examples\/jsm\/controls\/OrbitControls\.js`, 'gi'),
      new RegExp(String.raw`(?<=["'])three\/examples\/jsm\/controls\/OrbitControls\.js(?=["'])`, 'g')
    ]
  },
  {
    name: 'three.js GLTFLoader',
    specifier: 'three/addons/loaders/GLTFLoader.js',
    patterns: [
      new RegExp(String.raw`${THREE_BASE}\/examples\/jsm\/loaders\/GLTFLoader\.js`, 'gi'),
      new RegExp(String.raw`(?<=["'])three\/examples\/jsm\/loaders\/GLTFLoader\.js(?=["'])`, 'g')
    ]
  }
];

/**
 * Returns `{ html, swapped }`: the game with known library links pointed at NexoraPlay's copies,
 * and the names of the libraries that were swapped (empty when nothing changed).
 */
export function normalizeCdnLibraries(html) {
  if (typeof html !== 'string' || !/(?:jsdelivr|unpkg|cdnjs|esm\.sh|three\/examples\/jsm|poki\.com|crazygames\.com|gamedistribution\.com)/i.test(html)) {
    return { html, swapped: [] };
  }
  let out = html;
  const swapped = [];
  for (const lib of [...VENDORED_CLASSIC_LIBRARIES, ...PORTAL_SDK_SHIMS]) {
    for (const re of lib.patterns) {
      re.lastIndex = 0;
      if (re.test(out)) {
        re.lastIndex = 0;
        out = out.replace(re, lib.file);
        if (!swapped.includes(lib.name)) swapped.push(lib.name);
      }
    }
  }
  for (const mod of VENDORED_MODULES) {
    for (const re of mod.patterns) {
      re.lastIndex = 0;
      if (re.test(out)) {
        re.lastIndex = 0;
        out = out.replace(re, mod.specifier);
        if (!swapped.includes(mod.name)) swapped.push(mod.name);
      }
    }
  }
  return { html: out, swapped };
}
