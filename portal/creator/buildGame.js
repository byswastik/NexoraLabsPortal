/**
 * Builds one HTML file out of what an AI tool handed over: a React component, a small project, a
 * page with Babel, Tailwind or Lucide from a CDN. It runs in the maker's browser and stores the
 * finished code, so players download neither a compiler nor a style generator.
 * Loaded only when a game needs it, see prepareGame.js.
 */
import { ASKS_A_PLATFORM } from './fileTypes.js';
import { amongPages, joinPages } from '../cartridge/morePages.js';
import { withoutMirrors } from '../../shared/mirrors.js';
import { GameProblem, localLinks } from './prepareGame.js';
import { GAME_MODULES, moduleForUrl, tidySpecifier } from '../../shared/game-modules.js';
import { pagesEntry } from './buildRoutes.js';
import { phoneEntry, phoneTitle } from './buildPhone.js';
import { buildTailwind, modernOpacity, usesTailwindSource } from './buildStyles.js';
import { FILES_SCRIPT, SHIMS } from './buildShims.js';
import { svelteComponent, vueComponent } from './buildComponents.js';

const TOOLS = '/vendor/maker/';

let babelReady = null;
/** Babel, once per visit. Exported so that a test can hand in its own. */
export function loadBabel(given) {
  if (given) babelReady = Promise.resolve(given);
  babelReady ||= new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = `${TOOLS}babel.min.js`;
    tag.onload = () => (globalThis.Babel ? resolve(globalThis.Babel) : reject(new GameProblem('try_again')));
    tag.onerror = () => { babelReady = null; tag.remove(); reject(new GameProblem('try_again')); };
    document.head.append(tag);
  });
  return babelReady;
}

let iconsReady = null;
export function loadIcons(given) {
  if (given) iconsReady = Promise.resolve(given);
  iconsReady ||= fetch(`${TOOLS}lucide-icons.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error('icons')))).catch(() => {
    iconsReady = null;
    throw new GameProblem('try_again');
  });
  return iconsReady;
}

const CODE = /\.(?:jsx?|mjs|tsx?)$/i;
const COMPONENT = /\.(?:vue|svelte|svelte\.[jt]s)$/i;
const escapeText = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const inScript = (s) => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const toBase64 = (text) => {
  let bin = '';
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin);
};
const words = (name) => name.replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ').trim();

function join(dir, rel) {
  const parts = rel.startsWith('/') ? [] : dir.split('/').filter(Boolean);
  for (const step of rel.split('/')) {
    if (step === '..') parts.pop();
    else if (step && step !== '.') parts.push(step);
  }
  return parts.join('/');
}
const dirOf = (name) => name.split('/').slice(0, -1).join('/');

class Project {
  constructor(files) {
    this.files = new Map(files.map((f) => [f.name, f]));
    this.styles = [];
    this.sources = [];
    this.config = '';
    this.placed = new Set();
    this.imported = new Set();
    this.sheets = new Set(); // icon fonts, letters and looks a project takes from its packages
    this.home = ''; // the folder the page stands in: client/ in a project with a server half
  }

  sheet(url) {
    this.sheets.add(`<link rel="stylesheet" href="${url}">\n`);
  }

  find(ref, dir = '') {
    let name = ref.replace(/[?#].*$/, '');
    try { name = decodeURIComponent(name); } catch (_) { /* a plain % in a name */ }
    const tops = this.home ? [this.home, ''] : [''];
    name = name.replace(/^\$lib(?=\/|$)/, 'src/lib'); // SvelteKit's own word for it
    const own = /^@(\w+)\/(.+)$/.exec(name); // @shared/schema, @components/Tile, @assets/hero.png
    const tries = /^[@~]\//.test(name) ? tops.flatMap((t) => [join(t, `src/${name.slice(2)}`), join(t, name.slice(2))])
      : own ? [...tops.flatMap((t) => [join(t, `${own[1]}/${own[2]}`), join(t, `src/${own[1]}/${own[2]}`)]), `attached_${own[1]}/${own[2]}`]
        : [join(dir, name), ...tops.flatMap((t) => [join(t, `./${name}`), join(t, `public/${name}`), join(t, `src/${name}`)])];
    for (const base of tries) {
      for (const end of ['', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.json', '.vue', '.svelte', '.svelte.ts', '.svelte.js', '/index.tsx', '/index.ts', '/index.jsx', '/index.js']) {
        if (this.files.has(base + end)) return this.files.get(base + end);
      }
      // TypeScript projects write `./x.js` for the file x.ts
      const swapped = base.replace(/\.js(x?)$/, '.ts$1');
      if (swapped !== base && this.files.has(swapped)) return this.files.get(swapped);
    }
    return null;
  }

  /**
   * `phaser` or `phaser@4`: some libraries come in two majors that do not get along. The address says
   * which one, or the project's package.json, or for anime.js and Chakra how the game writes it.
   */
  major(name, ref, from) {
    if (!/^(?:phaser|p5|animejs|@chakra-ui\/react)$/.test(name)) return name;
    let asked = /.@\^?~?v?(\d+)/.exec(ref.replace(/^npm:/, ''))?.[1] || '';
    for (const f of asked ? [] : this.files.values()) {
      if (!/(?:^|\/)package\.json$/.test(f.name)) continue;
      try { const all = JSON.parse(f.text); asked ||= /^\D*(\d+)/.exec({ ...all.devDependencies, ...all.dependencies }[name] || '')?.[1] || ''; } catch (_) { /* a broken one says nothing */ }
    }
    if (!asked && name === 'animejs' && /import\s*\{[^}]*\}\s*from\s*['"]animejs['"]/.test(this.files.get(from)?.text || '')) asked = '4';
    if (!asked && name === '@chakra-ui/react' && [...this.files.values()].some((f) => /<ChakraProvider(?:>|\s+theme=)|\b(?:extendTheme|useToast|colorScheme|ModalOverlay)\b/.test(f.text || ''))) asked = '2';
    if (name === 'animejs' && Number(asked) > 4) asked = '4';
    return GAME_MODULES[`${name}@${asked}`] ? `${name}@${asked}` : name;
  }

  /** The same file by its last name, wherever it lies: answers often leave the folder out. */
  findLoose(ref, dir) {
    const exact = this.find(ref, dir);
    if (exact) return exact;
    const last = ref.replace(/[?#].*$/, '').split('/').pop();
    const same = [...this.files.values()].filter((f) => f.name.split('/').pop() === last);
    return same.length === 1 ? same[0] : null;
  }

  /**
   * Pictures and sounds named in the page or its styles become part of it. Code finds its files while
   * it runs, see files(): only `url(…)` is filled in there.
   */
  withAssets(code, dir, script = false) {
    if (![...this.files.values()].some((f) => f.dataUrl)) return code;
    const known = /(["'`(])([^"'`()\s<>]+\.(?:svg|png|jpe?g|gif|webp|mp3|ogg|wav|m4a|woff2?|ttf|otf))(?=["'`)])/gi;
    return code.replace(known, (all, open, ref, at) => {
      // `import hero from './hero.png'` is a file of its own, see bundle()
      if ((script && open !== '(' && !/url\(\s*$/.test(code.slice(Math.max(0, at - 6), at))) || /^(?:data:|https?:|\/\/)/i.test(ref) || /\b(?:from|import)\s*\(?\s*$/.test(code.slice(Math.max(0, at - 12), at))) return all;
      const file = this.findLoose(ref, dir);
      if (file?.dataUrl) this.placed.add(file.name);
      return file?.dataUrl ? open + file.dataUrl : all;
    });
  }

  /** The files code may ask for, as a script for the top of the page, or ''. */
  filesScript() {
    const code = [...this.files.values()].map((f) => (CODE.test(f.name) ? f.text : /\.html?$/i.test(f.name) ? [...f.text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script/gi)].map((m) => m[1]).join('\n') : ''))
      .join('\n').replace(/\b(?:from|import)\s*(["'])[^"'\n]*\1/g, '');
    const list = {};
    for (const f of this.files.values()) {
      const [, last, end] = /([^/]*?\.(\w+))$/.exec(f.name) || [];
      const asked = last && code.includes(last);
      const text = !f.dataUrl && f.text && /^(?:json|txt|glsl|vert|frag|fnt|xml|csv|tmx|tmj|tsj|atlas|obj|mtl)$/i.test(end || '');
      if (f.dataUrl ? (this.placed.has(f.name) || this.imported.has(f.name)) && !asked : !text || (!asked && (this.imported.has(f.name) || !new RegExp(`\\.${end}["'\`]`).test(code)))) continue;
      const type = /^(?:json|tmj|tsj)$/i.test(end) ? 'application/json' : /^(?:xml|tmx)$/i.test(end) ? 'text/xml' : 'text/plain';
      list[(this.home && f.name.startsWith(`${this.home}/`) ? f.name.slice(this.home.length + 1) : f.name).replace(/^public\//, '')] = f.dataUrl || `data:${type};base64,${toBase64(f.text)}`;
    }
    return Object.keys(list).length ? `<script>\n${inScript(FILES_SCRIPT.replace('__FILES__', () => JSON.stringify(list)))}\n</script>` : '';
  }
}

/** Where the mistake is, for the maker: the first line of code the compiler could not read. */
function brokenCode(err) {
  return new GameProblem(err?.loc?.line ? 'code_broken' : 'not_playable', { line: err?.loc?.line || 0 });
}

function compile(Babel, code, name, options) {
  const run = (file, presets) => Babel.transform(code, { filename: file, compact: false, comments: false, presets, ...options }).code;
  const react = ['react', { runtime: options.sourceType === 'script' ? 'classic' : 'automatic' }];
  const stem = name.replace(CODE, '');
  try {
    return run(`${stem}.tsx`, [react, 'typescript']);
  } catch (first) {
    // A comparison can read like a type to TypeScript, and an old cast like a tag to JSX.
    try { return run(`${stem}.jsx`, [react]); } catch (_) { /* the first message is the better one */ }
    try { return run(`${stem}.ts`, ['typescript']); } catch (_) { /* same */ }
    throw brokenCode(first);
  }
}

const THREAD = /\bnew\s+Worker\(\s*(?:new\s+URL\(\s*(["'`])([^"'`$\n]+)\1\s*(?:,[^()]*)?\)|(["'`])([^"'`$\n]+)\3)/g;

/** A file that runs in a thread of its own, as one piece of code; '' when it leans on a library. */
async function threadCode(project, file) {
  const text = file.text.replace(/\bimportScripts\(([^)]*)\)\s*;?/g, (all, list) => {
    const parts = [...list.matchAll(/(["'`])([^"'`]+)\1/g)].map((m) => project.findLoose(m[2], dirOf(file.name)));
    return parts.length && parts.every(Boolean) ? `${parts.map((p) => p.text).join('\n;')}\n;` : all;
  });
  if (/^\s*(?:import\b(?!\s*\()|export\b)/m.test(text)) {
    const code = await bundle(project, { name: file.name, text });
    return /^import /.test(code) ? '' : code;
  }
  return /\.tsx?$/i.test(file.name) ? compile(await loadBabel(), text, file.name, { sourceType: 'script' }) : text;
}
const threadFrom = (code) => `URL.createObjectURL(new Blob([${JSON.stringify(code).replace(/<\//g, '<\\/')}],{type:"text/javascript"}))`;

/** `new Worker('ai.js')` names a file the game's frame cannot fetch: its code goes in where it is started. */
async function placeThreads(project) {
  const placed = new Set();
  for (const f of [...project.files.values()]) {
    if (!f.text || !(CODE.test(f.name) || COMPONENT.test(f.name) || /\.html?$/i.test(f.name))) continue;
    const made = new Map();
    for (const m of f.text.matchAll(THREAD)) {
      const local = project.findLoose(m[2] || m[4], dirOf(f.name));
      if (!local || !CODE.test(local.name) || local === f) continue;
      const code = await threadCode(project, local);
      if (code) made.set(m[0], `new Worker(${threadFrom(code)}`);
      if (code) placed.add(local.name);
    }
    if (made.size) project.files.set(f.name, { ...f, text: f.text.replace(THREAD, (all) => made.get(all) || all) });
  }
  placed.forEach((name) => project.files.delete(name));
}

const HOOKS = ['useState', 'useEffect', 'useRef', 'useCallback', 'useMemo', 'useReducer', 'useLayoutEffect', 'useContext', 'createContext', 'memo', 'forwardRef', 'Fragment'];

/** Components are often shown without their first lines, or without the last. */
function completeComponent(code, single) {
  let out = code.replace(/^\s*(['"])use (?:client|strict)\1;?/, '');
  if (!/from\s*['"]react['"]|require\(\s*['"]react['"]/.test(out)) {
    const free = HOOKS.filter((h) => new RegExp(`(?:^|[^.\\w])${h}\\b`).test(out) && !new RegExp(`(?:const|let|var)\\s*\\{[^}]*\\b${h}\\b[^}]*\\}\\s*=\\s*React|function\\s+${h}\\b`).test(out));
    if (free.length || /\bReact\b/.test(out)) out = `import React${free.length ? `, { ${free.join(', ')} }` : ''} from 'react';${out}`;
  }
  if (single && !/\bexport\s+default\b|\bas\s+default\b|module\.exports/.test(out) && !mountsItself(out)) {
    const names = [...out.matchAll(/^(?:export\s+)?(?:async\s+)?(?:function|class|const|let|var)\s+([A-Z]\w*)/gm)].map((m) => m[1]);
    const main = names.reverse().find((n) => /^(?:App|Game|Main)$|Game$|App$/.test(n)) || names.find((n) => new RegExp(`function\\s+${n}|${n}\\s*(?::[^=]+)?=\\s*(?:\\(|\\w+\\s*=>|React\\.|memo|function)|class\\s+${n}`).test(out));
    if (main) out += `\nexport default ${main};`;
  }
  return out;
}

const mountsItself = (code) => /\b(?:createRoot|hydrateRoot)\s*\(|ReactDOM\.render\s*\(/.test(code);

/** The name of a library an import asks for, without a version: `lucide-react@0.263` or a CDN address. */
/** The half of a project that runs on its maker's server, and the table lists it shares with the page. */
const SERVER_KITS = /^(?:web-vitals|react-ga4?|react-gtm-module|@sentry\/[\w-]+|posthog-js|mixpanel-browser|@amplitude\/[\w-]+|drizzle-(?:orm|zod)|express|pg|@neondatabase\/serverless|@prisma\/client|mongoose|next\/(?:server|headers)|server-only|dotenv|node:\w+|fs|path|http|crypto|@vercel\/(?:postgres|kv|blob)|@trpc\/(?:client|react-query|server)|superjson|next-auth|stripe|@stripe\/[\w-]+)(?:\/|$)/;
const AI_KITS = /^(?:@google\/(?:genai|generative-ai)|openai|@anthropic-ai\/sdk|groq-sdk|@mistralai\/mistralai|@huggingface\/inference|replicate|@fal-ai\/client|ai|@ai-sdk\/[\w-]+|@openrouter\/[\w-]+|@elevenlabs\/[\w-]+)(?:\/|$)/;

function library(asked) {
  const ref = withoutMirrors(asked);
  if (/^(?:https?:)?\/\//.test(ref)) {
    const ours = moduleForUrl(ref);
    if (ours) return ours;
    const pkg = /(?:npm\/|aistudiocdn\.com\/|esm\.sh\/(?:v\d+\/|stable\/)?|unpkg\.com\/|skypack\.dev\/|npm:)((?:@[\w.-]+\/)?[\w.-]+)(?:@[^/?]+)?(\/[^?]*)?/.exec(ref);
    const whole = pkg && pkg[1] + (pkg[2] || '').replace(/\/$/, '');
    return pkg ? (SHIMS[whole] ? whole : pkg[1]) : ref;
  }
  // Babylon's parts by their own address: all of them are in one file
  const babylon = /^@babylonjs\/(core|gui|loaders)(?:\/|$)/.exec(ref)?.[1];
  if (babylon) return babylon === 'core' ? 'babylonjs' : `@babylonjs/${babylon}`;
  const plain = ref.replace(/^npm:/, '').replace(/^((?:@[\w.-]+\/)?[\w.-]+)@[^/]+/, '$1');
  if (plain === 'motion/react' || plain === 'motion') return 'framer-motion';
  if (plain === 'cannon') return 'cannon-es';
  return tidySpecifier(plain);
}

/** Icon sets other than Lucide: their drawings are swapped for the nearest Lucide one, see iconFor(). */
const ICON_SETS = '(?:react-icons|@heroicons\\/react|@tabler\\/icons-react|@phosphor-icons\\/react|phosphor-react|react-feather|@radix-ui\\/react-icons|@mui\\/icons-material|@ant-design\\/icons|@chakra-ui\\/icons)(?:\\/[\\w/]+)?';
const ICON_SET = new RegExp(`^${ICON_SETS}$`);

const SAME_ICON = {
  ArrowPath: 'RefreshCw', RotateClockwise: 'RotateCw', ArrowClockwise: 'RotateCw', ArrowCounterClockwise: 'RotateCcw', SpeakerWave: 'Volume2', SpeakerHigh: 'Volume2', SpeakerLow: 'Volume1',
  SpeakerXMark: 'VolumeX', SpeakerSlash: 'VolumeX', SpeakerX: 'VolumeX', SpeakerNone: 'VolumeX', SpeakerLoud: 'Volume2', SpeakerOff: 'VolumeX', Cross1: 'X', Cross2: 'X', DeviceGamepad: 'Gamepad2', DeviceGamepad2: 'Gamepad2', Redo: 'RotateCw', Undo: 'RotateCcw', Replay: 'RotateCcw', Refresh: 'RefreshCw', Sync: 'RefreshCw', Reload: 'RotateCw', Times: 'X', Close: 'X', Cog: 'Settings', Gear: 'Settings', Bars: 'Menu', Hamburger: 'Menu',
  Bolt: 'Zap', Flash: 'Zap', Thunder: 'Zap', Lightning: 'Zap', Fire: 'Flame', Question: 'CircleQuestionMark', Help: 'CircleQuestionMark', Exclamation: 'TriangleAlert', Warning: 'TriangleAlert', Mute: 'VolumeX', Sound: 'Volume2', Volume: 'Volume2',
  Coins: 'Coins', Coin: 'Coins', Medal: 'Medal', Bullseye: 'Target', Crosshairs: 'Crosshair', Clock: 'Clock', Stopwatch: 'Timer', Hourglass: 'Hourglass', Money: 'Coins', Person: 'User', Controller: 'Gamepad2', Running: 'PersonStanding', Tick: 'Check',
  Checkmark: 'Check', Arrows: 'Move', Sword: 'Sword', Blade: 'Sword', Backpack: 'Backpack', Potion: 'FlaskRound', Spaceship: 'Rocket', Robot: 'Bot', Tree: 'TreePine', Smile: 'Smile', Stop: 'Square', Brain: 'Brain', Dice: 'Dices', VolumeMute: 'VolumeX', VolumeOff: 'VolumeX', VolumeXmark: 'VolumeX', Restart: 'RotateCcw', Reset: 'RotateCcw', Leaderboard: 'Trophy', Ranking: 'Trophy', Broadsword: 'Sword', React: 'Atom', Crossed: 'Swords', Explosion: 'Bomb', Castle: 'Castle', Expand: 'Maximize', Compress: 'Minimize', Remove: 'Trash2', Add: 'Plus', Pointer: 'MousePointer2', Home: 'House', Share: 'Share2', Edit: 'Pencil', Delete: 'Trash2' };

/** Older names point at the newer ones. */
function drawingOf(name, all) {
  let hit = all[name];
  for (let i = 0; typeof hit === 'string' && i < 4; i += 1) hit = all[hit];
  return Array.isArray(hit) ? hit : null;
}

/** The Lucide drawing nearest to an icon of another set: `FaVolumeMute`, `GiBroadsword`, `MdPlayArrow`. */
export function iconFor(name, all) {
  const parts = name.replace(/^(?:Vsc|Lia|[A-Z][a-z]\d?)(?=[A-Z\d])/, '').match(/[A-Z][a-z]*|\d+/g) || [];
  const plain = parts.filter((w) => !/^(?:Outline|Outlined|Fill|Filled|Line|Alt|Solid|Regular|Sharp|Rounded|Round|Two|Tone|Sign|Icon|Circle)$/.test(w));
  const tries = [parts.join('')];
  for (let n = plain.length; n > 0; n -= 1) tries.push(plain.slice(0, n).join(''));
  tries.push(...[...plain].reverse());
  for (const t of tries) {
    const hit = drawingOf(SAME_ICON[t], all) || drawingOf(t, all) || drawingOf(`${t}2`, all);
    if (hit) return hit;
  }
  return [['circle', { cx: '12', cy: '12', r: '9' }]];
}

/** Bundles the module `entry` and all it imports into the text of one module script. */
async function bundle(project, entry, { mount = false } = {}) {
  const Babel = await loadBabel();
  const done = new Map();
  const outside = new Map();
  let icons = null;
  const others = new Set();

  const need = async (ref, from) => {
    const dir = dirOf(from);
    if (/\?(?:shared)?worker\b/.test(ref)) {
      const file = project.find(ref, dir);
      const code = file && await threadCode(project, file);
      if (code) {
        done.set(`${file.name}?worker`, `module.exports={__esModule:true,default:function(){return new Worker(${threadFrom(code)})}};`);
        return `${file.name}?worker`;
      }
    }
    const local = /^(?:\.|\/|[@~]\/|src\/|@\w+\/|\$lib\b)/.test(ref) ? project.find(ref, dir) : null;
    if (local) {
      if (/\.css$/i.test(local.name)) {
        if (!project.styles.some((s) => s.name === local.name)) project.styles.push({ name: local.name, text: project.withAssets(local.text, dirOf(local.name)) });
        return '';
      }
      await add(local);
      return local.name;
    }
    const face = /^@fontsource(?:-variable)?\/([a-z0-9-]+)/.exec(ref);
    if (face) {
      project.sheet(`https://fonts.googleapis.com/css2?family=${face[1].split('-').map((w) => w.length < 3 && !/^(?:up|in|of)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)).join('+')}${/-variable/.test(ref) ? '+Variable' : ''}`);
      return '';
    }
    if (/\.(?:css|scss|less)$/i.test(ref)) {
      if (/^(?:bootstrap|bootstrap-icons|remixicon|boxicons|@phosphor-icons\/web|@mdi\/font|material-icons|material-symbols|animate\.css|nes\.css|swiper|aos|toastify-js|notyf|@fortawesome\/fontawesome-free)\//.test(ref)) project.sheet(`https://unpkg.com/${ref}`);
      return '';
    }
    const shadcn = /^(?:[@~]|\.{1,2}(?:\/\.\.)*)\/(?:src\/)?components\/ui\/([\w-]+)$/.exec(ref);
    if (shadcn) {
      const set = ['nexora/ui', 'nexora/ui-more', 'nexora/toast'].find((n) => SHIMS[n].parts.includes(shadcn[1]));
      if (!set) throw new GameProblem('needs_library', { name: `shadcn/ui ${shadcn[1]}` });
      return shim(set);
    }
    if (/^(?:[@~]|\.{1,2}(?:\/\.\.)*)\/(?:src\/)?hooks\/use-toast$/.test(ref)) return shim('nexora/toast');
    if (/^[@~]\/(?:src\/)?lib\/utils$/.test(ref)) return shim('clsx');
    if (/^(?:\.|\/|[@~]\/)/.test(ref)) throw new GameProblem('needs_file', { name: ref.replace(/^[@~.]*\/(?:\.\.\/)*/, '') });
    const name = project.major(library(ref), ref, from);
    // `import Play from '@mui/icons-material/PlayArrow'`, `import Button from '@mui/material/Button'`
    const mui = /^@mui\/(icons-material|material)\/(?:esm\/)?([A-Z]\w*)$/.exec(name);
    if (mui) {
      if (mui[1] === 'icons-material') others.add(mui[2]);
      const whole = mui[1] === 'icons-material' ? await shim('react-icons') : await need('@mui/material', '');
      done.set(name, `const all=require("${whole}");module.exports={__esModule:true,...all,default:all.${mui[2]}};`);
      return name;
    }
    if (/^@mui\/(?:material\/styles|system)$/.test(name)) return need('@mui/material', '');
    // Rex's plugins for Phaser: `plugins/virtualjoystick-plugin.js` is the plugin, `plugins/virtualjoystick.js` the thing itself
    const rex = /^phaser3-rex-plugins\/(?:plugins|templates\/ui)\/([\w-]+?)(-plugin)?(?:\.js)?$/.exec(name);
    if (rex && GAME_MODULES[`phaser3-rex-plugins/${rex[1].replace(/-/g, '')}`]) {
      const plugin = await need(`phaser3-rex-plugins/${rex[1].replace(/-/g, '')}`, '');
      done.set(name, `const P=require("${plugin}").default;module.exports={__esModule:true,default:${rex[2] ? 'P' : 'class{constructor(scene,...rest){return new P(scene.plugins).add(scene,...rest)}}'}};`);
      return name;
    }
    if (/^swiper\/(?:css|scss)(?:\/|$)/.test(name)) { project.sheet('https://unpkg.com/swiper/swiper-bundle.css'); return ''; }
    if (/^figma:asset\//.test(ref)) {
      const drawn = [...project.files.values()].find((f) => f.name.endsWith(`/${ref.slice(12)}`) && f.dataUrl);
      done.set(ref, `module.exports=${JSON.stringify(drawn ? drawn.dataUrl : 'data:image/gif;base64,R0lGODlhAQABAAAAACw=')};`);
      return ref;
    }
    const letters = /^@expo-google-fonts\/([\w-]+)/.exec(name)?.[1];
    if (letters) {
      const family = letters.split('-').map((w) => (/^(?:\d\w|\w\d|vt323)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(' ');
      project.sheet(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@400;700`);
      const fonts = await shim('expo-font');
      done.set(name, `module.exports=new Proxy({__esModule:true,...require("${fonts}")},{get:(t,k)=>k in t?t[k]:{google:${JSON.stringify(family)},weight:parseInt((/_(\\d{3})/.exec(String(k))||[])[1])||400},has:()=>true});`);
      return name;
    }
    // Every icon set of a phone app under one roof; `@expo/vector-icons/Ionicons` is the same drawing
    if (/^(?:@expo\/vector-icons|react-native-vector-icons)(?:\/|$)/.test(name)) return shim('@expo/vector-icons');
    if (/^react-native-gesture-handler\/|^react-native-get-random-values$|^react-native-url-polyfill\//.test(name)) return '';
    if (/^expo-(?:notifications|location|contacts|camera|media-library|image-picker|document-picker|file-system|in-app-purchases|tracking-transparency|ads-admob|auth-session|apple-authentication|battery|network|task-manager|background-fetch|sqlite)(?:\/|$)|^(?:react-native-google-mobile-ads|react-native-purchases|react-native-iap)$/.test(name)) return shim('nexora/phone-none');
    if (ICON_SET.test(name)) return shim('react-icons');
    if (/^@babylonjs\/(?:materials|serializers|inspector)(?:\/|$)/.test(name)) return '';
    if (name === 'lucide-react') return shim('lucide-react');
    if (name === 'lucide-react-native') { await shim('lucide-react'); return shim('lucide-react-native'); }
    if (/^@react-three\/(?:fiber|drei)\/native$/.test(name)) return need(name.slice(0, -7), '');
    if (name === 'react-query') return need('@tanstack/react-query', '');
    if (AI_KITS.test(name)) return shim('nexora/ai');
    if (SERVER_KITS.test(name)) return shim('nexora/server');
    if (name === 'classnames') return shim('clsx');
    if (/^svelte(?:\/|$)/.test(name)) {
      if (/internal\/(?!client)/.test(name)) return ''; // set-up the packed runtime has done already
      if (!outside.has('svelte/all')) outside.set('svelte/all', `lib${outside.size}`);
      done.set(name, `module.exports=require("svelte/all").${name.slice(7).replace(/\//g, '_') || 'main'};`);
      return name;
    }
    // One function out of a larger library, by its own address: lodash/debounce, date-fns/format, d3-scale
    const [, whole, part] = /^(lodash|lodash-es|date-fns|react-use|gsap)[/.](?:lib\/|dist\/|esm\/)?([A-Za-z]\w*)(?:\.js)?$/.exec(name) || [];
    if (whole && !GAME_MODULES[name]) {
      const from = whole === 'gsap' ? null : await need(whole, '');
      done.set(name, from ? `module.exports={default:require("${from}").${part},${part}:require("${from}").${part},__esModule:true};` : `module.exports={__esModule:true,default:{},${part}:{create(){return{kill(){},revert(){}}},refresh(){}}};`);
      return name;
    }
    if (/^d3-[a-z]/.test(name)) return need('d3', '');
    if (SHIMS[name]) return shim(name);
    const radix = /^@radix-ui\/react-([a-z-]+)$/.exec(name)?.[1];
    if (radix && radix !== 'icons') {
      if (!outside.has('radix-ui')) outside.set('radix-ui', `lib${outside.size}`);
      done.set(name, `module.exports=require("radix-ui").${radix.replace(/(?:^|-)([a-z])/g, (all, c) => c.toUpperCase())}||{};`);
      return name;
    }
    // `components/Tile`, from a project that counts its folders from src
    const loose = GAME_MODULES[name] ? null : project.find(ref.replace(/^#/, ''), '');
    if (loose) { await add(loose); return loose.name; }
    if (!GAME_MODULES[name]) throw new GameProblem('needs_library', { name: name.replace(/^https?:\/\//, '').slice(0, 60) });
    if (!outside.has(name)) outside.set(name, `lib${outside.size}`);
    return name;
  };

  const shim = async (name) => {
    if (!done.has(name)) {
      project.sources.push(SHIMS[name].code); // its class names need styles too
      await add({ name, text: `${SHIMS[name].code}\nif("default" in module.exports)Object.defineProperty(module.exports,"__esModule",{value:true});`, ready: true });
    }
    return name;
  };

  const add = async (file) => {
    if (done.has(file.name)) return;
    if (file.dataUrl) { project.imported.add(file.name); done.set(file.name, `module.exports=${JSON.stringify(file.dataUrl)};`); return; }
    if (/\.json$/i.test(file.name)) {
      project.imported.add(file.name);
      let data;
      try { data = JSON.parse(file.text); } catch (_) { throw new GameProblem('needs_file', { name: file.name }); }
      done.set(file.name, `module.exports=${JSON.stringify(data)};`);
      return;
    }
    if (!CODE.test(file.name) && !COMPONENT.test(file.name) && !file.ready) { done.set(file.name, `module.exports=${JSON.stringify(file.text)};`); return; }
    done.set(file.name, '');
    let code = file.text;
    if (COMPONENT.test(file.name)) {
      const made = await (/\.vue$/i.test(file.name) ? vueComponent : svelteComponent)(file.name, code);
      made.styles.forEach((css, i) => project.styles.push({ name: `${file.name}#${i}`, text: project.withAssets(css, dirOf(file.name)) }));
      project.sources.push(code); // its class names
      file = { ...file, name: file.name, text: made.code, whole: true };
    }
    if (!file.ready) {
      const plain = file.text.replace(/\bimport\.meta\.env\b/g, '({MODE:"production",BASE_URL:"/",PROD:true,DEV:false})').replace(/\bprocess\.env\b(?!\s*=)/g, '({NODE_ENV:"production"})');
      const source = project.withAssets(file.whole ? plain : completeComponent(plain, file === entry && mount), dirOf(file.name), true);
      project.sources.push(source);
      const wanted = [...source.matchAll(/import\s*(?:\w+\s*,\s*)?\{([^}]*)\}\s*from\s*['"]lucide-react(?:-native)?(?:@[^'"]*)?['"]/g)].flatMap((m) => m[1].split(',')).map((n) => n.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]).filter(Boolean);
      const whole = /import\s*\*\s*as\s+(\w+)\s+from\s*['"]lucide-react/.exec(source)?.[1];
      if (whole) wanted.push(...[...source.matchAll(new RegExp(`\\b${whole}\\.([A-Z]\\w*)`, 'g'))].map((m) => m[1]));
      if (wanted.length) icons = new Set([...(icons || []), ...wanted]);
      for (const m of source.matchAll(new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*['"]${ICON_SETS}['"]`, 'g'))) for (const n of m[1].split(',')) if (n.trim()) others.add(n.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]);
      code = compile(Babel, source, file.name, { sourceType: 'module', plugins: ['transform-modules-commonjs'] });
      // Everything is in this one file: a part that was to be fetched later is simply there
      code = code.replace(/\bimport\(\s*(["'`])([^"'`\n$]+)\1\s*\)/g, (all, q, ref) => `Promise.resolve().then(()=>require(${JSON.stringify(ref)}))`);
    }
    const refs = [...new Set([...code.matchAll(/\brequire\(\s*(["'])([^"'\n]+)\1\s*\)/g)].map((m) => m[2]))];
    const names = new Map();
    for (const ref of refs) names.set(ref, await need(ref, file.name));
    done.set(file.name, code.replace(/\brequire\(\s*(["'])([^"'\n]+)\1\s*\)/g, (all, q, ref) => (names.has(ref) ? `require(${JSON.stringify(names.get(ref))})` : all)));
  };

  await add(entry);
  if (mount) for (const name of ['react/jsx-runtime', 'react-dom/client']) if (!outside.has(name)) outside.set(name, `lib${outside.size}`);
  if (icons) {
    const all = await loadIcons();
    const used = {};
    for (const n of icons) {
      const plain = n.replace(/^Lucide(?=[A-Z])/, '').replace(/Icon$/, '');
      const drawing = drawingOf(n, all) || drawingOf(plain, all);
      // A drawing Lucide has dropped (brand marks mostly) becomes a ring: without any, React stops.
      used[n] = drawing || [['circle', { cx: '12', cy: '12', r: '9' }]];
    }
    done.set('lucide-react', done.get('lucide-react').replace('__ICONS__', () => JSON.stringify(used)));
  }

  if (done.has('@iconify/react')) {
    const all = await loadIcons();
    const used = {};
    for (const s of project.sources) for (const m of s.matchAll(/["'`](([a-z0-9-]+):([a-z0-9-]+))["'`]/g)) used[m[1]] = iconFor(m[3].replace(/(?:^|-)([a-z0-9])/g, (hit, c) => c.toUpperCase()), all);
    done.set('@iconify/react', done.get('@iconify/react').replace('__ICONIFY__', () => JSON.stringify(used)));
  }

  if (done.has('react-native')) done.set('react-native', done.get('react-native').replace('__NAMED__', () => String(project.sources.some((s, i) => /\bclassName=/.test(s)))));
  if (done.has('@expo/vector-icons')) {
    const all = await loadIcons();
    const used = {};
    for (const s of project.sources) for (const m of s.matchAll(/["'`]([a-z][a-z0-9]*(?:[-_][a-z0-9]+)*)["'`]/g)) {
      if (m[1].length < 3 || used[m[1]]) continue;
      const hit = iconFor(m[1].replace(/(?:^|[-_])([a-z0-9])/g, (x, c) => c.toUpperCase()), all);
      if (hit[0][0] !== 'circle' || hit.length > 1) used[m[1]] = hit;
    }
    done.set('@expo/vector-icons', done.get('@expo/vector-icons').replace('__VECTORS__', () => JSON.stringify(used)));
  }

  if (done.has('react-icons')) {
    const all = await loadIcons();
    const used = Object.fromEntries([...others].filter((n) => n !== 'IconContext').map((n) => [n, iconFor(n, all)]));
    done.set('react-icons', done.get('react-icons').replace('__REACT_ICONS__', () => JSON.stringify(used)));
  }

  return [
    ...[...outside].map(([name, id]) => `import * as ${id} from ${JSON.stringify(name)};`),
    `const libs={${[...outside].map(([name, id]) => `${JSON.stringify(name)}:${id}`).join(',')}},made={},parts={`,
    ...[...done].map(([name, code]) => `${JSON.stringify(name)}(module,exports,require){${code}\n},`),
    '};',
    'function require(name){',
    '  if(!name)return {};',
    '  if(made[name])return made[name].exports;',
    '  const module=made[name]={exports:{}};',
    '  if(libs[name]){const lib=libs[name];module.exports=Object.assign({},lib);if(!("default" in lib))module.exports.default=lib;Object.defineProperty(module.exports,"__esModule",{value:true});}',
    '  else parts[name](module,module.exports,require);',
    '  return module.exports;',
    '}',
    mount
      ? `const game=require(${JSON.stringify(entry.name)});const{jsx}=require("react/jsx-runtime");require("react-dom/client").createRoot(document.getElementById("root")).render(jsx(game.default||game,{}));`
      : `require(${JSON.stringify(entry.name)});`
  ].join('\n');
}

const CLASSIC_GLOBALS = [
  [/\bPhaser\./, 'phaser.min.js'], [/\bTHREE\./, 'three-r159.min.js'], [/\bPIXI\./, 'pixi8.min.js'], [/\bMatter\./, 'matter.min.js'],
  [/\bnew Howl\b/, 'howler.min.js'], [/\bTone\./, 'tone.min.js'], [/\bcreateCanvas\s*\(/, 'p5.min.js'], [/\bkaplay\s*\(/, 'kaplay.min.js'], [/\bkaboom\s*\(/, 'kaboom.min.js']
];

const page = ({ title, head = '', body }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${title ? `<title>${escapeText(title)}</title>\n` : ''}${head}</head>
<body>
${body}
</body>
</html>
`;

/** A name from the code: its heading, or the component's own name when it says more than "App". */
function titleOf(code) {
  const named = /<title>\s*([^<>{}\n]{3,48}?)\s*<\/title>/i.exec(code)?.[1];
  if (named) return named;
  const metas = [...code.matchAll(/(?:createFileRoute\(|\bmetadata\b[^=\n]*=|\bmeta\s*:\s*\[)[\s\S]{0,500}?\btitle\s*:\s*(?:\{[^}]*?default\s*:\s*)?["'`]([^"'`$\n]{3,80})["'`]/g)].map((m) => m[1].split(/\s+[|–—-]\s+/)[0].trim());
  const meta = metas.find((m) => !/^(?:lovable|v0|vite|my app|create next)|tanstack|not found/i.test(m));
  if (meta) return meta;
  const heading = /<h1\b[^>]*>\s*([^<>{}\n]{3,48}?)\s*<\/h1>/.exec(code)?.[1];
  if (heading && /\p{L}/u.test(heading)) return heading.replace(/&\w+;/g, ' ').replace(/^[^\p{L}\d]+|\s+$/gu, '').trim();
  const name = /export\s+default\s+(?:async\s+)?(?:function\s+|class\s+)?([A-Z]\w+)/.exec(code)?.[1] || '';
  return /^(?:App|Game|Main|Index|Page|Home|Component)$/.test(name) ? '' : words(name);
}

function pickEntry(project) {
  const names = [...project.files.keys()].filter((n) => CODE.test(n) && !/\.config\.\w+$|(?:^|\/)components\/ui\//i.test(n));
  const best = ['src/main', 'main', 'src/index', 'index', 'src/App', 'App', 'app/page', 'src/app/page', 'game', 'Game', 'script'];
  for (const stem of best) {
    const hit = names.find((n) => n.replace(CODE, '') === stem);
    if (hit) return project.files.get(hit);
  }
  if (!names.length) throw new GameProblem('not_playable');
  return project.files.get(names.sort((a, b) => project.files.get(b).text.length - project.files.get(a).text.length)[0]);
}

/** A script file without a page around it. */
async function fromScript(project, first) {
  let entry = first || pickEntry(project);
  // Next.js brings its styles in through the frame around the page, which a game does without
  if (/^(?:src\/)?app\/(?:page|nexora-start)\./.test(entry.name)) for (const f of project.files.values()) if (/(?:^|\/)globals\.css$/i.test(f.name) && !project.styles.length) project.styles.push({ name: f.name, text: project.withAssets(f.text, dirOf(f.name)) });
  const code = entry.text;
  const all = [...project.files.values()].filter((f) => CODE.test(f.name)).map((f) => f.text).join('\n');
  const react = /from\s*['"]react(?:\/|['"])|<\/[A-Za-z][\w.]*>|\/>|\buseState\s*\(/.test(code);
  const modules = react || /^\s*(?:import\b|export\b)/m.test(code);
  if (modules) {
    const mount = react && !mountsItself(code);
    const body = await bundle(project, entry, { mount });
    if (react) {
      return { react, title: titleOf(all), body: `<div id="root"></div>\n<script type="module">\n${inScript(body)}\n</script>` };
    }
    return { title: '', body: `${missingElements(all)}<script type="module">\n${inScript(body)}\n</script>` };
  }
  const extras = CLASSIC_GLOBALS.filter(([re]) => re.test(code)).slice(0, 2).map(([, file]) => `<script src="/vendor/classic/${file}"></script>\n`).join('');
  // crisp-game-lib has no name of its own in a game: the game fills in `title`, `description` and `update()`
  const crisp = /\bfunction\s+update\s*\(/.test(code) && /^\s*characters\s*=\s*\[/m.test(code) && /\bticks\b/.test(code);
  let plain = crisp ? `${code}\nonLoad();` : code;
  if (/\.tsx?$/i.test(entry.name)) plain = compile(await loadBabel(), plain, entry.name, { sourceType: 'script' });
  for (const f of project.files.values()) if (/\.css$/i.test(f.name)) project.styles.push(f);
  // Four of its looks are drawn by Pixi
  const drawn = /\btheme\s*:\s*["'](?:pixel|shape|shapeDark|crt)["']/.test(code) ? ['pixi7.min', 'pixi-filters5.min'] : [];
  const around = crisp ? [...drawn, 'sounds-some-sounds', 'crisp-game-lib'].map((f) => `<script src="/vendor/classic/${f}.js"></script>\n`).join('') : extras;
  return { title: crisp ? /^\s*title\s*=\s*["'`]([^"'`\n]{2,48})["'`]/m.exec(code)?.[1] || '' : '', body: `${missingElements(code)}${around}<script>\n${inScript(project.withAssets(plain, '', true))}\n</script>` };
}

/** A script alone still expects its canvas and its score line to be on the page. */
function missingElements(code) {
  const ids = [...new Set([...code.matchAll(/getElementById\(\s*['"]([\w-]+)['"]\s*\)|querySelector\(\s*['"]#([\w-]+)['"]\s*\)/g)].map((m) => m[1] || m[2]))];
  for (const m of code.matchAll(/\bmount\(\s*['"]#([\w-]+)/g)) if (!ids.includes(m[1])) ids.push(m[1]);
  const tags = ids.filter((id) => !new RegExp(`\\.id\\s*=\\s*['"]${id}['"]`).test(code)).map((id) => (/canvas|^game$|^c$|board|stage/i.test(id) && /getContext/.test(code) ? `<canvas id="${id}" width="800" height="600"></canvas>\n` : `<div id="${id}"></div>\n`));
  if (!ids.length && /querySelector\(\s*['"]canvas['"]\s*\)/.test(code)) tags.push('<canvas width="800" height="600"></canvas>\n');
  return tags.join('');
}

const TAG = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const attr = (attrs, name) => new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(attrs)?.[1] ?? null;

/** A page that needs building: other files, Babel, Tailwind or Lucide. */
async function fromPage(project, file) {
  let html = file.text.replace(/%PUBLIC_URL%/g, '').replace(/<script\b[^>]*\bsrc\s*=\s*["']%\w+%[^>]*>\s*<\/script>/gi, '');
  const dir = dirOf(file.name);
  // Create React App and webpack add the first script themselves, so their page names none
  const scripts = [...html.matchAll(TAG)].filter((m) => !/^(?:https?:)?\/\//.test(attr(m[1], 'src') || '') && (attr(m[1], 'src') || !/ld\+json/.test(m[1])));
  if (!scripts.some((m) => attr(m[1], 'src') || !/<div\b[^>]*\bid\s*=\s*["']root["'][^>]*>\s*<\/div>/i.test(html))) {
    const first = [...project.files.keys()].filter((n) => /(?:^|\/)(?:index|main)\.[jt]sx?$/i.test(n) && !/server|test/i.test(n)).sort((a, b) => a.split('/').length - b.split('/').length)[0];
    if (first) html = /<\/body\s*>/i.test(html) ? html.replace(/<\/body\s*>/i, (end) => `<script type="module" src="/${first}"></script>\n${end}`) : `${html}\n<script type="module" src="/${first}"></script>`;
  }
  // Google AI Studio and others name a style sheet they never made; a page styled by Tailwind does without
  const loose = /cdn\.tailwindcss\.com|@tailwindcss\/browser|["']importmap["']/i.test(html);
  for (const link of localLinks(html)) {
    if (loose && /\.css$/i.test(link) && !project.findLoose(link, dir)) continue;
    if (/\.(?:m?js|jsx|tsx?|css)$/i.test(link) && !project.findLoose(link, dir)) throw new GameProblem('needs_file', { name: link });
  }

  const late = [];
  const pieces = [];
  let hasTailwind = /cdn\.tailwindcss\.com|@tailwindcss\/browser|\/daisyui/i.test(html);
  const v4 = /@tailwindcss\/browser/i.test(html);
  let lucide = false;
  // Tags are replaced one after another because most of the work waits for something.
  let at = 0;
  for (const m of html.matchAll(TAG)) {
    const [whole, attrs, inner] = m;
    const src = attr(attrs, 'src');
    const type = (attr(attrs, 'type') || '').toLowerCase();
    let out = null;
    if (src && /cdn\.tailwindcss\.com|@tailwindcss\/browser/i.test(src)) out = '';
    else if (src && /@babel\/standalone|babel-standalone|babel\.min\.js/i.test(src)) out = '';
    else if (src && /\/lucide(?:@[^/]*)?(?:\/|$)/i.test(src)) { lucide = true; out = '<!--nexora-icons-->'; }
    else if (!src && /\btailwind\.config\s*=/.test(inner)) { project.config += `${inner}\n`; out = ''; }
    else {
      const local = src && project.findLoose(src, dir);
      const code = local ? local.text : src ? null : inner;
      const name = local ? local.name : `${dir ? `${dir}/` : ''}page-${m.index}.jsx`;
      if (code !== null && (local || type.startsWith('text/babel') || type === 'text/jsx' || type === 'text/typescript' || type === 'module')) {
        const babel = type.startsWith('text/') || /\.(?:jsx|tsx|ts)$/i.test(name) && Boolean(local);
        const linked = /^\s*(?:import\b(?!\s*\()|export\b)/m.test(code);
        const near = /(?:from|import)\s*\(?\s*['"][./@~]/.test(code) || ASKS_A_PLATFORM.test(code);
        project.sources.push(code);
        if (local && type === 'module' && !babel && !linked && !/\bimport\s*\(/.test(code)) {
          // One finished file, as a project's own build step makes it: no need to take it apart
          out = `<script type="module">\n${inScript(project.withAssets(code, dirOf(name), true).replace(/\bimport\.meta\.url\b/g, 'document.baseURI'))}\n</script>`;
        } else if ((babel && linked) || (local && type === 'module') || (type === 'module' && near)) {
          out = `<script type="module">\n${inScript(await bundle(project, { name, text: code }))}\n</script>`;
        } else if (babel) {
          // Babel ran these after the page was read, one by one, all in the page's own scope.
          late.push(`<script>\n${inScript(compile(await loadBabel(), project.withAssets(code, dirOf(name), true), name, { sourceType: 'script' }))}\n</script>`);
          out = '';
        } else if (local) {
          const rest = attrs.replace(/\b(?:src|integrity|crossorigin|async|defer)(?:\s*=\s*(?:"[^"]*"|'[^']*'))?/gi, '').replace(/\s+/g, ' ').trimEnd();
          const tag = `<script${rest}>\n${inScript(project.withAssets(code, dirOf(name), true))}\n</script>`;
          if (/\bdefer\b/i.test(attrs)) { late.push(tag); out = ''; } else out = tag;
        }
      }
    }
    if (out === null) out = src ? whole : whole.replace(inner, () => project.withAssets(inner, dir, true));
    pieces.push(html.slice(at, m.index), out);
    at = m.index + whole.length;
  }
  html = pieces.join('') + html.slice(at);

  html = html.replace(/<link\b[^>]*>/gi, (tag) => {
    const href = attr(tag, 'href');
    if (!href || !/stylesheet/i.test(tag) || /^(?:[a-z]+:|\/\/)/i.test(href)) return tag;
    const css = project.findLoose(href, dir);
    if (!css) return loose ? '' : tag;
    if (!css.text) return '';
    if (usesTailwindSource(css.text)) { hasTailwind = true; project.styles.push(css); return ''; }
    return `<style>\n${project.withAssets(css.text, dirOf(css.name))}\n</style>`;
  });
  html = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi, (all, attrs, css) => {
    if (!/text\/tailwindcss/i.test(attrs)) return all;
    hasTailwind = true;
    project.styles.push({ name: `page-${project.styles.length}.css`, text: css });
    return '';
  });
  // Everything that is left with a file name in it: <img src>, style attributes, sounds
  html = html.replace(/<(?!script|\/)[a-z][^>]*>/gi, (tag) => project.withAssets(tag, dir));

  const head = [];
  const styles = await finishStyles(project, `${html}\n${late.join('\n')}`, { hasTailwind, v4 });
  if (styles) head.push(styles);
  if (late.length) html = /<\/body\s*>/i.test(html) ? html.replace(/<\/body\s*>/i, (end) => `${late.join('\n')}\n${end}`) : `${html}\n${late.join('\n')}`;
  if (lucide) {
    const icons = await loadIcons();
    const used = {};
    const byName = new Map(Object.keys(icons).map((n) => [n.toLowerCase(), n]));
    for (const m of html.matchAll(/["'`]([a-z][a-z0-9-]{1,40})["'`]/g)) {
      const hit = byName.get(m[1].replace(/-/g, ''));
      if (hit) used[m[1]] = drawingOf(hit, icons);
    }
    html = html.replace('<!--nexora-icons-->', () => `<script>\n${inScript(SHIMS['lucide-page'].code.replace('__ICONS__', () => JSON.stringify(used)))}\n</script>`).replace(/<!--nexora-icons-->/g, '');
  }
  if (head.length) {
    const added = head.join('\n');
    if (/<\/head\s*>/i.test(html)) html = html.replace(/<\/head\s*>/i, (end) => `${added}\n${end}`);
    else if (/<html\b[^>]*>/i.test(html)) html = html.replace(/<html\b[^>]*>/i, (start) => `${start}\n${added}`);
    else html = `${added}\n${html}`;
  }
  return { html, title: '' };
}

async function finishStyles(project, code, { hasTailwind, v4 = false }) {
  const tailwind = hasTailwind || project.styles.some((s) => usesTailwindSource(s.text));
  const own = project.styles.map((s) => s.text).join('\n');
  const sheets = [...project.sheets].join('');
  if (!tailwind) return sheets + (own.trim() ? `<style>\n${own.replace(/<\/style/gi, '<\\/style')}\n</style>` : '');
  let config = project.config;
  for (const f of project.files.values()) if (/(?:^|\/)tailwind\.config\.\w+$/i.test(f.name)) config += `\n${f.text}`;
  const daisy = /daisyui/i.test(`${code.slice(0, 20000)}\n${own}\n${config}`);
  const css = await buildTailwind({ code: [code, ...project.sources].join('\n'), styles: own, config, v4: v4 || /@import\s+["']tailwindcss/.test(own), daisy, loadBabel });
  return `${sheets}<style>\n${css.replace(/<\/style/gi, '<\\/style')}\n</style>`;
}

/** Next.js fetches a page's letters from Google while it is built: here the page asks for ours. */
function nextFonts(project) {
  for (const f of project.files.values()) {
    const names = /import\s*\{([^}]*)\}\s*from\s*['"]next\/font\/google['"]/.exec(f.text || '')?.[1];
    if (!names) continue;
    for (const one of names.split(',').map((n) => n.trim()).filter(Boolean)) {
      const [name, own = name] = one.split(/\s+as\s+/);
      const family = name.replace(/_/g, ' ');
      project.sheet(`https://fonts.googleapis.com/css2?family=${name.replace(/_/g, '+')}`);
      const call = new RegExp(`(\\w+)\\s*=\\s*${own}\\(\\{([^}]*)\\}`).exec(f.text);
      const variable = /variable\s*:\s*['"`](--[\w-]+)/.exec(call?.[2] || '')?.[1];
      const rules = [variable && `:root{${variable}:"${family}",sans-serif}`, call && new RegExp(`<body[^>]*${call[1]}\\.className`).test(f.text) && `body{font-family:"${family}",sans-serif}`].filter(Boolean).join('');
      if (rules) project.sheets.add(`<style>${rules}</style>\n`);
    }
  }
}

const baseName = (f) => f.name.split('/').pop();

/** A start page that goes on in game.html: every page it leads to is made ready and travels along. Null for one page. */
async function fromPages(files, pages) {
  const others = files.filter((f) => !pages.includes(f));
  const script = others.filter((f) => /\.(?:jsx?|mjs|tsx?)$/i.test(f.name)).map((f) => f.text).join('\n');
  const leadsTo = (text, name) => new RegExp(`(?:href|location|assign|replace|open|url|action|page|go\\w*|navigate\\w*)\\b[^;\\n]{0,40}["'\`=/](?:\\.{0,2}/)?${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:[?#"'\`&\\s>]|$)`, 'i').test(text);
  const found = [pages[0]];
  for (const page of found) {
    for (const next of pages) if (!found.some((f) => baseName(f) === baseName(next)) && leadsTo(`${page.text}\n${script}`, baseName(next))) found.push(next);
  }
  if (found.length < 2) return null;
  const known = found.map(baseName);
  const made = {};
  for (const page of found) {
    made[baseName(page)] = amongPages((await buildGame([...others, page])).html, known, baseName(page));
  }
  const { [known[0]]: first, ...rest } = made;
  return { html: joinPages(first, known[0], rest), title: '' };
}

/** See prepareGame(): several files, or one that is not a plain page. */
export async function buildGame(files) {
  const older = !files.some((f) => /@tailwindcss\/browser|@import\s+["']tailwindcss/.test(f.text || ''));
  const project = new Project(older ? files.map((f) => (f.text && /-opacity-\d/.test(f.text) ? { ...f, text: modernOpacity(f.text) } : f)) : files);
  await placeThreads(project);
  files = [...project.files.values()];
  const parts = files.filter((f) => /\.(?:vue|svelte)$/i.test(f.name));
  const pages = files.filter((f) => /\.html?$/i.test(f.name) && !/%sveltekit\./.test(f.text || '')).sort((a, b) => a.name.split('/').length - b.name.split('/').length || (/(^|\/)index\.html?$/i.test(b.name) ? 1 : 0) - (/(^|\/)index\.html?$/i.test(a.name) ? 1 : 0));
  const phone = pages.length ? null : phoneEntry(project);
  const first = phone || pagesEntry(project, { hasPage: pages.length > 0 });
  nextFonts(project);
  if (pages.length) {
    project.home = dirOf(pages[0].name).replace(/(?:^|\/)public$/, '');
    const more = await fromPages(files, pages);
    if (more) return more;
    const made = await fromPage(project, pages[0]);
    const list = project.filesScript();
    if (list) made.html = /<head\b[^>]*>/i.test(made.html) ? made.html.replace(/<head\b[^>]*>/i, (all) => `${all}\n${list}`) : made.html.replace(/^(\s*(?:<!doctype[^>]*>)?\s*(?:<html\b[^>]*>)?)/i, (all) => `${all}\n${list}\n`);
    return made;
  }
  // Components without the few lines that put them on a page
  if (parts.length && !files.some((f) => /(?:^|\/)(?:main|index)\.[jt]s$/i.test(f.name))) {
    const top = parts.find((f) => /(?:^|\/)(?:App\.\w+|routes\/\+page\.svelte)$/i.test(f.name)) || parts.reduce((a, b) => (b.text.length > a.text.length ? b : a));
    const styles = files.filter((f) => /\.css$/i.test(f.name)).map((f) => `import './${f.name}';\n`).join('');
    const from = JSON.stringify(`./${top.name}`);
    project.files.set('main.js', { name: 'main.js', text: `${styles}${/\.vue$/i.test(top.name) ? `import { createApp } from 'vue';\nimport App from ${from};\ncreateApp(App).mount('#app');` : `import { mount } from 'svelte';\nimport App from ${from};\nmount(App, { target: document.getElementById('app') });`}` });
  }
  const made = await fromScript(project, first);
  if (!made.title && parts.length) made.title = titleOf(parts.map((f) => f.text).join('\n'));
  const code = [...project.files.values()].filter((f) => CODE.test(f.name)).map((f) => f.text).join('\n');
  // Class names in a component mean Tailwind nearly always; its own style sheet says otherwise.
  const hasTailwind = Boolean(made.react) && /className=/.test(code) && !project.styles.some((s) => s.text.trim() && !usesTailwindSource(s.text));
  const styles = await finishStyles(project, code, { hasTailwind });
  const list = project.filesScript();
  const native = made.react && /["']react-native["']/.test(code);
  if (native) made.title = phoneTitle(project) || made.title;
  const base = native ? '<style>html,body,#root{height:100%;margin:0}body{overflow:hidden}#root{display:flex;flex-direction:column;isolation:isolate}</style>\n' : made.react ? '<style>html,body{height:100%;margin:0}#root{min-height:100%}</style>\n' : '<style>html,body{height:100%;margin:0}body{display:grid;place-items:center;background:#101218;color:#f2f3f7;font-family:system-ui,sans-serif}canvas{max-width:100vw;max-height:100vh}</style>\n';
  return { title: made.title, html: page({ title: made.title, head: `${list ? `${list}\n` : ''}${base}${styles ? `${styles}\n` : ''}`, body: made.body }) };
}
