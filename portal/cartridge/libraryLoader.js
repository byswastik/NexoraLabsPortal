/**
 * Gives a maker's game its libraries. The game runs in a frame without an origin and may fetch
 * nothing, so the page around it fetches the files (offline from the worker's store) and writes them
 * into the game's document: scripts in place, modules as addresses the frame makes for itself.
 */
import { GAME_MODULES } from '../../shared/game-modules.js';
import { UMD_EXPORTS } from '../../shared/umd-exports.js';
import { GAME_FONTS } from '../../shared/game-fonts.js';
import { apartFromData } from '../../shared/apart.js';
import { FONT_SHEET, ICON_SHEET } from '../../shared/page-links.js';

const inScript = (text) => text.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');

async function read(url) {
  try {
    const res = await fetch(url, { credentials: 'same-origin' });
    return res && res.ok ? await res.text() : null;
  } catch (_) {
    return null;
  }
}

/** Static addresses, for the document as compiled: what cannot be written in stays a link. */
export function moduleAddresses(origin) {
  return Object.fromEntries(Object.entries(GAME_MODULES).filter(([, m]) => m.esm).map(([name, m]) => [name, `${origin}${m.esm}`]));
}

/**
 * Puts the built-in classic libraries and the shared game scripts into the document itself. The
 * frame has no origin, and in Safari the site's own files are then not "self": its policy blocks
 * them, and the game never starts. A library that cannot be fetched stays a link.
 */
export async function inlineClassicLibraries(html, origin) {
  const tagRe = /<script\b[^>]*\ssrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi;
  const ours = (url) => /^\/(vendor\/(?:classic|own)|games\/shared)\/(?:[\w-]+\/)*[\w.-]+\.js$/.test(url.startsWith(origin) ? url.slice(origin.length) : url);
  const urls = new Set([...html.matchAll(tagRe)].map((m) => m[1]).filter(ours));
  html = await inlineLoads(html, origin, ours);
  if (!urls.size) return html;
  const sources = new Map();
  await Promise.all([...urls].map(async (url) => {
    const text = await read(url);
    if (text !== null) sources.set(url, inScript(text));
  }));
  return html.replace(tagRe, (tag, url) => (sources.has(url) ? `<script>${sources.get(url)}</script>` : tag));
}

/** Phaser fetches a plugin itself, `this.load.plugin(key, url)`: it gets the file handed in as an address. */
async function inlineLoads(html, origin, ours) {
  const re = /(\bload\.(?:script|plugin|scenePlugin)\([^)]{0,300}?["'`]|\burl\s*:\s*["'`])((?:https?:\/\/[\w.:-]+)?\/vendor\/(?:classic|own)\/[\w/.-]+\.js)(?=["'`])/g;
  const urls = new Set([...html.matchAll(re)].map((m) => m[2]).filter(ours));
  if (!urls.size) return html;
  const data = new Map(await Promise.all([...urls].map(async (url) => [url, await readData(url.startsWith('/') ? `${origin}${url}` : url, 'text/javascript')])));
  return html.replace(re, (all, before, url) => before + (data.get(url) || url));
}

async function readData(url, type) {
  try {
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) return '';
    const bytes = new Uint8Array(await res.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return `data:${type};base64,${btoa(bin)}`;
  } catch (_) {
    return '';
  }
}

const FONT_NAMES = new Map(Object.keys(GAME_FONTS).map((n) => [n.toLowerCase(), n]).concat([['fredoka one', 'Fredoka'], ['roboto flex', 'Roboto'], ['inter tight', 'Inter'], ['nunito sans', 'Nunito']]));

/** The rules for the fonts a page asked for, each file written in. A font we do not keep is left out. */
async function fontRules(query, origin) {
  const rules = await Promise.all(query.split('|').map(async (raw) => {
    let asked = raw;
    try { asked = decodeURIComponent(raw); } catch (_) { return ''; }
    const material = /^material (?:icons|symbols)(?: (outlined|round(?:ed)?|sharp|two tone))?$/i.exec(asked);
    if (material) return materialRules(asked, material[1], origin);
    const ours = FONT_NAMES.get(asked.toLowerCase().replace(/ variable$/, ''));
    if (!ours) return '';
    return (await Promise.all(GAME_FONTS[ours].map(async ([weight, file]) => {
      const data = await readData(`${origin}/vendor/fonts/${file}`, 'font/woff2');
      return data ? `@font-face{font-family:"${asked.replace(/["\\<]/g, '')}";font-weight:${weight};src:url(${data}) format("woff2")}` : '';
    }))).join('');
  }));
  return rules.join('\n');
}

const ICON_LOOK = `.fa,.fas,.far,.fab,.fa-solid,.fa-regular,.fa-brands{font-family:"Font Awesome 6 Free";font-weight:900;font-style:normal;font-variant:normal;line-height:1;display:inline-block;text-rendering:auto;-webkit-font-smoothing:antialiased}
.far,.fa-regular{font-weight:400}.fab,.fa-brands{font-family:"Font Awesome 6 Brands";font-weight:400}
.fa-xs{font-size:.75em}.fa-sm{font-size:.875em}.fa-lg{font-size:1.25em}.fa-xl{font-size:1.5em}.fa-2xl{font-size:2em}.fa-fw{text-align:center;width:1.25em}
.fa-rotate-90{transform:rotate(90deg)}.fa-rotate-180{transform:rotate(180deg)}.fa-rotate-270{transform:rotate(270deg)}.fa-flip-horizontal{transform:scaleX(-1)}
@keyframes fa-spin{to{transform:rotate(360deg)}}@keyframes fa-beat{0%,90%{transform:scale(1)}45%{transform:scale(1.25)}}@keyframes fa-bounce{0%,60%,100%{transform:none}30%{transform:translateY(-.5em)}}
.fa-spin{animation:fa-spin 2s linear infinite}.fa-pulse{animation:fa-spin 1s steps(8) infinite}.fa-beat{animation:fa-beat 1s ease-in-out infinite}.fa-bounce{animation:fa-bounce 1s ease infinite}
${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `.fa-${n}x{font-size:${n}em}`).join('')}`;

/** Font Awesome's look with only the icons the page names, wherever in its code it names them. */
async function iconRules(html, origin) {
  const names = JSON.parse(await read(`${origin}/vendor/fonts/fa-icons.json`) || '{}');
  const used = [...new Set([...html.matchAll(/\bfa-([a-z0-9]+(?:-[a-z0-9]+)*)/g)].map((m) => m[1]))].filter((n) => Object.prototype.hasOwnProperty.call(names, n));
  if (!used.length) return '';
  const files = [['"Font Awesome 6 Free";font-weight:900', 'fa-solid', true], ['"Font Awesome 6 Free";font-weight:400', 'fa-regular', /\bfar\b|fa-regular/.test(html)], ['"Font Awesome 6 Brands"', 'fa-brands', /\bfab\b|fa-brands/.test(html)]];
  const faces = await Promise.all(files.filter((f) => f[2]).map(async ([look, file]) => `@font-face{font-family:${look};src:url(${await readData(`${origin}/vendor/fonts/${file}.woff2`, 'font/woff2')}) format("woff2")}`));
  return `${faces.join('')}\n${ICON_LOOK}\n${used.map((n) => `.fa-${n}::before{content:"\\${names[n]}"}`).join('')}`;
}

/** Google's own icon fonts: a word like play_arrow becomes the drawing. The newer Symbols are drawn with them too. */
async function materialRules(name, look, origin) {
  const file = !look || /two/i.test(look) ? (/symbols/i.test(name) ? 'material-outlined' : 'material') : /round/i.test(look) ? 'material-round' : 'material-outlined';
  const data = await readData(`${origin}/vendor/icons/${file}.woff2`, 'font/woff2');
  const family = name.replace(/["\\<]/g, '');
  return data ? `@font-face{font-family:"${family}";src:url(${data}) format("woff2")}.${family.toLowerCase().replace(/ /g, '-')}{font-family:"${family}";font-weight:400;font-style:normal;font-size:24px;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;font-feature-settings:"liga";-webkit-font-feature-settings:"liga";-webkit-font-smoothing:antialiased}` : '';
}

const FONT_ICON = 'font-style:normal;font-weight:400;font-variant:normal;text-transform:none;line-height:1;display:inline-block;-webkit-font-smoothing:antialiased';
const SET_LOOKS = {
  bi: `[class^="bi-"]::before,[class*=" bi-"]::before,.bi::before{font-family:"icons-bi"!important;vertical-align:-.125em;${FONT_ICON}}`,
  ri: `[class^="ri-"],[class*=" ri-"]{font-family:"icons-ri"!important;font-style:normal;-webkit-font-smoothing:antialiased}${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `.ri-${n}x{font-size:${n}em}`).join('')}.ri-lg{font-size:1.3333em;line-height:.75em;vertical-align:-.0667em}.ri-xl{font-size:1.5em;line-height:.6666em;vertical-align:-.075em}.ri-fw{text-align:center;width:1.25em}`,
  bx: `.bx{font-family:"icons-bx"!important;${FONT_ICON}}.bx-xs{font-size:1rem!important}.bx-sm{font-size:1.55rem!important}.bx-md{font-size:2.25rem!important}.bx-lg{font-size:3rem!important}.bx-fw{font-size:1.2857142857em;line-height:.8em;width:1.2857142857em;height:.8em;margin-top:-.2em!important;vertical-align:middle}.bx-rotate-90{transform:rotate(90deg)}.bx-rotate-180{transform:rotate(180deg)}.bx-rotate-270{transform:rotate(270deg)}.bx-flip-horizontal{transform:scaleX(-1)}.bx-flip-vertical{transform:scaleY(-1)}@keyframes bx-turn{to{transform:rotate(359deg)}}@keyframes bx-flash{45%{opacity:0}}.bx-spin,.bx-spin-hover:hover{animation:bx-turn 2s linear infinite}.bx-flashing,.bx-flashing-hover:hover{animation:bx-flash 1.5s infinite linear}`,
  ph: `.ph,.ph-light,.ph-thin,.ph-duotone{font-family:"icons-ph"!important;${FONT_ICON}}.ph-fill{font-family:"icons-ph-fill"!important;${FONT_ICON}}.ph-bold{font-family:"icons-ph-bold"!important;${FONT_ICON}}`,
  lucide: `[class^="icon-"]::before,[class*=" icon-"]::before{font-family:"icons-lucide"!important;${FONT_ICON}}`,
  mdi: `.mdi::before{font-family:"icons-mdi";font-size:inherit;${FONT_ICON};line-height:inherit}${[18, 24, 36, 48].map((n) => `.mdi-${n}px.mdi::before{font-size:${n}px}`).join('')}.mdi-rotate-90::before{transform:rotate(90deg)}.mdi-rotate-180::before{transform:rotate(180deg)}.mdi-rotate-270::before{transform:rotate(270deg)}@keyframes mdi-turn{to{transform:rotate(359deg)}}.mdi-spin::before{animation:mdi-turn 2s infinite linear}`
};

/** One of the other icon fonts: its look, with only the icons the page names. */
async function iconSetRules(set, html, origin) {
  if (set === 'material') return (await Promise.all(['Material Icons', 'Material Icons Outlined', 'Material Icons Round', 'Material Symbols Outlined', 'Material Symbols Rounded']
    .filter((n, i) => (i === 0 ? /material-icons(?!-)/ : new RegExp(n.toLowerCase().replace(/ /g, '-'))).test(html)).map((n) => materialRules(n, n.split(' ')[2], origin)))).join('');
  if (!SET_LOOKS[set]) return '';
  const names = JSON.parse(await read(`${origin}/vendor/icons/${set}.json`) || '{}');
  // Names are put together while the game runs too ("ri-" + kind), so every name whose end stands in the code counts
  const words = new Set([...html.matchAll(/[a-z0-9]+(?:-[a-z0-9]+)*/g)].map((m) => m[0]));
  const used = Object.keys(names).filter((n) => words.has(n) || (words.has(n.slice(n.indexOf('-') + 1)) && n.length > 5));
  const files = set === 'ph' ? ['ph', ...['ph-fill', 'ph-bold'].filter((f) => words.has(f))] : [set];
  const faces = await Promise.all(files.map(async (f) => `@font-face{font-family:"icons-${f}";src:url(${await readData(`${origin}/vendor/icons/${f}.woff2`, 'font/woff2')}) format("woff2")}`));
  return `${faces.join('')}\n${SET_LOOKS[set]}\n${used.map((n) => `.${n}::before{content:"\\${names[n]}"}`).join('')}`;
}

/** Ionicons are a tag of their own, <ion-icon name="play">: here it draws itself from what the page names. */
async function ionScript(html, origin) {
  const all = JSON.parse(await read(`${origin}/vendor/icons/ion.json`) || '{}');
  const words = new Set([...html.matchAll(/[a-z0-9]+(?:-[a-z0-9]+)*/g)].map((m) => m[0]));
  const used = {};
  for (const n of Object.keys(all)) if (words.has(n) || (/-(?:outline|sharp)$/.test(n) && words.has(n.replace(/-(?:outline|sharp)$/, '')))) used[n] = all[n];
  return `<script>(function(all){
if(customElements.get('ion-icon'))return;
class Icon extends HTMLElement{
static get observedAttributes(){return['name','ios','md','size']}
connectedCallback(){this.draw()}
attributeChangedCallback(){this.draw()}
get name(){return this.getAttribute('name')}
set name(v){this.setAttribute('name',v)}
draw(){var r=this.shadowRoot||this.attachShadow({mode:'open'}),n=this.getAttribute('name')||this.getAttribute('ios')||this.getAttribute('md')||'';
r.innerHTML='<style>:host{display:inline-block;width:1em;height:1em;contain:strict;fill:currentColor;box-sizing:content-box!important}:host([size=small]){font-size:18px!important}:host([size=large]){font-size:32px!important}svg{display:block;width:100%;height:100%}.ionicon{stroke:currentColor}.ionicon-fill-none{fill:none}.ionicon-stroke-width{stroke-width:32px}</style>'+(all[n]||all[n+'-outline']||'');}
}
customElements.define('ion-icon',Icon);
})(${inScript(JSON.stringify(used))});</script>`;
}

/** The icon sets a page asked for, see ICON_SETS in shared/page-links.js. */
async function inlineIconSets(html, origin) {
  const at = `(?:${origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})?/vendor/icons/(\\w+)\\.css`;
  const tags = new RegExp(`<link\\b[^>]*href="${at}"[^>]*>`, 'g');
  const imports = new RegExp(`@import url\\("${at}"\\);`, 'g');
  const sets = new Set([tags, imports].flatMap((re) => [...html.matchAll(re)].map((m) => m[1])));
  if (!sets.size) return html;
  const text = new Map(await Promise.all([...sets].map(async (n) => [n, await (n === 'ion' ? ionScript(html, origin) : iconSetRules(n, html, origin))])));
  return html.replace(tags, (all, n) => (n === 'ion' ? text.get(n) : text.get(n) ? `<style>${text.get(n)}</style>` : '')).replace(imports, (all, n) => (n === 'ion' ? '' : text.get(n)));
}

/** The letters a three.js game builds its signs from: written in, since its frame can fetch nothing. */
async function inlineLetters(html, origin) {
  const files = new Set([...html.matchAll(/\/vendor\/three-fonts\/(\w+\.typeface\.json)/g)].map((m) => m[1]));
  if (!files.size) return html;
  const data = new Map(await Promise.all([...files].map(async (f) => [f, await readData(`${origin}/vendor/three-fonts/${f}`, 'application/json')])));
  return html.replace(/(?:https?:\/\/[\w.:-]+)?\/vendor\/three-fonts\/(\w+\.typeface\.json)/g, (all, f) => data.get(f) || all);
}

/** Stand-in pictures AI tools write, https://placehold.co/64x64/ff0055/fff?text=Hero: the same plate, drawn here. */
function drawPlates(html) {
  return html.replace(/(?:https?:)?\/\/(?:placehold\.co|via\.placeholder\.com|dummyimage\.com|fakeimg\.pl|placehold\.it)\/(\d{1,4})(?:x(\d{1,4}))?((?:\/[\w.,-]+)*)\/?(\?[^"'`\s)<>]*)?(?=["'`\s)])/g, (all, w, h, path, query) => {
    const width = Number(w);
    const height = Number(h || w);
    if (!width || !height) return all;
    const colors = path.split('/').map((p) => p.replace(/\.(?:png|jpe?g|gif|svg|webp)$/i, '').split(',')[0]).filter((p) => p && !/^(?:png|jpe?g|gif|svg|webp|avif)$/i.test(p));
    const color = (c, other) => (!c ? other : /^(?:[\da-f]{3}|[\da-f]{6})$/i.test(c) ? `#${c}` : /^[a-z]+$/i.test(c) ? c : other);
    let text = `${width} × ${height}`;
    const asked = /[?&]text=([^&]*)/.exec((query || '').replace(/&amp;/g, '&'));
    if (asked) try { text = decodeURIComponent(asked[1].replace(/\+/g, ' ')); } catch (_) { text = ''; }
    const lines = text.slice(0, 80).split(/\\n|\n/);
    const size = Math.max(6, Math.min(height * 0.4 / lines.length, (width * 1.5) / Math.max(...lines.map((l) => l.length), 1)));
    const plain = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    const words = lines.map((l, i) => `<text x="50%" y="${(50 + ((i - (lines.length - 1) / 2) * size * 120) / height).toFixed(1)}%" dominant-baseline="central">${plain(l)}</text>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${color(colors[0], '#dddddd')}"/><g fill="${color(colors[1], colors[0] ? '#ffffff' : '#888888')}" font-family="Arial,sans-serif" font-weight="700" font-size="${size.toFixed(1)}" text-anchor="middle">${words}</g></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg).replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;
  });
}

const CHESSMEN = { k: 'K', q: 'Q', r: 'R', b: 'B', n: 'N', p: 'P' };
/** Chess men that a game takes from Wikipedia or a chess site by their full address: drawn here instead. */
async function inlineChessmen(html, origin) {
  // Address by address, and each looked at once from its end: a long run of slashes must not hold up a game
  const man = (url) => {
    const wiki = /\/Chess_([kqrbnp])([ld])t\d+\.svg(?:\/[^/]*)?$/.exec(url);
    const club = !wiki && /\/([wb])([KQRBNP])\.(?:png|svg)$/.exec(url);
    return wiki ? `${wiki[2] === 'l' ? 'w' : 'b'}${CHESSMEN[wiki[1]]}` : club ? club[1] + club[2] : '';
  };
  const re = /(?:https?:)?\/\/[^"'`\s)<>]+/g;
  let men = null;
  for (const m of html.matchAll(re)) {
    if (!man(m[0].slice(-120))) continue;
    men = JSON.parse(await read(`${origin}/vendor/icons/chess.json`) || '{}');
    break;
  }
  return men ? html.replace(re, (all) => men[man(all.slice(-120))] || all) : html;
}

/** Whole looks a page is built on, like Bootstrap's: written in where the page asked for them. */
async function inlineSheets(html, origin) {
  const at = `(?:${origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})?/vendor/sheets/(\\w+)\\.css`;
  const tags = new RegExp(`<link\\b[^>]*href="${at}"[^>]*>`, 'g');
  const imports = new RegExp(`@import url\\("${at}"\\);`, 'g');
  const names = new Set([tags, imports].flatMap((re) => [...html.matchAll(re)].map((m) => m[1])));
  if (!names.size) return html;
  const text = new Map(await Promise.all([...names].map(async (n) => [n, await read(`${origin}/vendor/sheets/${n}.css`) || ''])));
  return html.replace(tags, (all, n) => `<style>${text.get(n)}</style>`).replace(imports, (all, n) => text.get(n));
}

/** Puts the fonts and icons a page asked for into it, see shared/page-links.js for how it asks. */
export async function inlineFonts(page, origin) {
  const { thin, whole } = apartFromData(page);
  return whole(await lookOf(thin, origin));
}

async function lookOf(html, origin) {
  html = await inlineIconSets(await inlineSheets(await inlineLetters(await inlineChessmen(drawPlates(html), origin), origin), origin), origin);
  const sheet = `(?:${origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})?(${FONT_SHEET.replace('.', '\\.')}\\?family=([^"')\\s>]*)|${ICON_SHEET.replace('.', '\\.')})`;
  const tags = new RegExp(`<link\\b[^>]*href="${sheet}"[^>]*>`, 'g');
  const imports = new RegExp(`@import url\\("${sheet}"\\);`, 'g');
  const rules = new Map();
  for (const re of [tags, imports]) for (const m of html.matchAll(re)) rules.set(m[1], m[2]);
  if (!rules.size) return html;
  await Promise.all([...rules].map(async ([key, query]) => rules.set(key, await (query === undefined ? iconRules(html, origin) : fontRules(query, origin)))));
  return html.replace(tags, (all, key) => (rules.get(key) ? `<style>${rules.get(key)}</style>` : '')).replace(imports, (all, key) => rules.get(key) || '');
}

/** An older-style library as a module: its own scope, its needs handed in, its names handed out. */
function wrapUmd(name, code) {
  // One that `gives` a name puts that on the page, so it is not told of the way modules hand things out
  const { needs = [], gives } = GAME_MODULES[name];
  const heads = needs.map((n, i) => `import __need${i} from ${JSON.stringify(n)};`).join('');
  const table = needs.map((n, i) => `${JSON.stringify(n)}:__need${i}`).join(',');
  const names = (UMD_EXPORTS[name] || '').split(' ').filter(Boolean);
  // Motion looks for a global React besides the one it is handed, and Rex's plugins know only a global Phaser
  const globals = needs.map((n, i) => ({ react: `globalThis.React||=__need${i};`, phaser: `globalThis.Phaser||=__need${i};`, 'matter-js': `globalThis.Matter||=__need${i};` })[n] || '').join('');
  return `${heads}${globals}const __box={exports:{}};(function(module,exports,require,define){${code}\n${gives ? `;globalThis.${gives}=__box.exports=${gives};` : ''}}).call(globalThis,${gives ? 'undefined,undefined' : '__box,__box.exports'},(n)=>({${table}})[n],undefined);`
    + `const __lib=__box.exports;export default __lib&&__lib.default||__lib;${names.length ? `const{${names.map((n) => `${n}:__${n}`).join(',')}}=__lib;export{${names.map((n) => `__${n} as ${n}`).join(',')}};` : ''}`;
}

/** Imports between the add-ons are written as paths; the frame knows them by name only. */
function namedImports(name, code) {
  if (!name.startsWith('three/addons/')) return code;
  const here = name.split('/').slice(0, -1);
  return code.replace(/(\bfrom\s*)(["'])(\.[^"']+)\2/g, (all, before, quote, rel) => {
    if (/three\.module/.test(rel)) return `${before}"three"`;
    const parts = [...here];
    for (const step of rel.split('/')) {
      if (step === '..') parts.pop();
      else if (step !== '.') parts.push(step);
    }
    return `${before}"${parts.join('/')}"`;
  });
}

const IMPORTED = '(\\bfrom\\s*|\\bimport\\s*\\(?\\s*)(["\'])([^"\'\\s]+)\\2';
const IMPORT_MAP_PLACE = '<!--nexora-modules-->';
const forScript = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

/** Safari learned import maps with iOS 16.4; Chrome before 96 has them but cannot be asked. */
function knowsImportMaps() {
  const Script = globalThis.HTMLScriptElement;
  if (!Script) return true;
  return typeof Script.supports === 'function' ? Script.supports('importmap') : /Chrom/.test(navigator.userAgent);
}

/**
 * The same for a browser without import maps: every library gets its address first, those it leans on
 * before it, and each import then names the address itself, in the libraries and in the game.
 */
function withoutImportMap(html, sources) {
  const order = [];
  const visit = (name, above) => {
    if (order.some(([n]) => n === name) || above.includes(name)) return;
    for (const m of sources[name].matchAll(new RegExp(IMPORTED, 'g'))) if (sources[m[3]]) visit(m[3], [...above, name]);
    order.push([name, sources[name]]);
  };
  Object.keys(sources).forEach((name) => visit(name, []));
  const setUp = `<script>(function(){var m=Object.create(null);function fix(t){return t.replace(new RegExp(${forScript(IMPORTED)},'g'),function(all,before,q,name){return m[name]?before+q+m[name]+q:all})}`
    + `${forScript(order)}.forEach(function(p){m[p[0]]=URL.createObjectURL(new Blob([fix(p[1])],{type:'application/javascript'}))});`
    + `Object.defineProperty(window,'__nexoraModule',{value:function(a,t){document.write('<scr'+'ipt'+a+'>'+fix(t)+'</scr'+'ipt>')}})})();</script>`;
  return html
    .replace(/<script\b([^>]*\btype=["']module["'][^>]*)>([\s\S]*?)<\/script>/gi, (_all, attributes, code) => `<script>__nexoraModule(${forScript(attributes)},${forScript(code)})</script>`)
    .replace(IMPORT_MAP_PLACE, () => setUp);
}

/**
 * Finds the modules a document imports, with everything those import, and has the frame turn them
 * into addresses of its own before the game's code runs.
 */
export async function inlineModules(html, origin) {
  const importMapTagRe = /<script\b[^>]*type=["']importmap["'][^>]*>[\s\S]*?<\/script>/i;
  // The document's own import map names every library, so look outside it: otherwise all of them,
  // several megabytes, would be written into every game.
  const code = html.replace(importMapTagRe, '');
  const wanted = new Set([...code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*(["'])([^"'\s]+)\1/g)].map((m) => m[2]));
  const sources = {};
  const seen = new Set();
  const take = async (name) => {
    if (seen.has(name) || !GAME_MODULES[name]) return;
    seen.add(name);
    const m = GAME_MODULES[name];
    let text;
    if (m.same) {
      text = `import*as all from "${m.same}";export*from "${m.same}";export default all.default??all;`; // not all of them have a default
    } else {
      const file = await read(`${origin}${m.esm || m.umd}`);
      if (file === null) return;
      text = m.umd ? wrapUmd(name, file) : namedImports(name, file);
    }
    sources[name] = text;
    const inner = m.esm ? [...text.replace(/\/\*\*[\s\S]*?\*\//g, '').matchAll(/\bfrom\s*(["'])([^"'\s]+)\1/g)].map((x) => x[2]) : m.needs || [];
    await Promise.all(inner.map(take));
  };
  await Promise.all([...wanted].map(take));
  if (!Object.keys(sources).length) return html;
  if (!knowsImportMaps()) return withoutImportMap(html.replace(importMapTagRe, () => IMPORT_MAP_PLACE), sources);

  const links = Object.fromEntries(Object.entries(moduleAddresses(origin)).filter(([name]) => seen.has(name) && !sources[name]));
  const tag = `<script>(function(){var s=${forScript(sources)};var m=${forScript(links)};for(var k in s){if(Object.prototype.hasOwnProperty.call(s,k)){m[k]=URL.createObjectURL(new Blob([s[k]],{type:'application/javascript'}));}}document.write('<scr'+'ipt type="importmap">'+JSON.stringify({imports:m}).replace(/</g,'\\\\u003c')+'</scr'+'ipt>');})();</script>`;
  // A function, not a string: the library sources hold `$'` and `$&`, which a replacement string expands.
  return html.replace(importMapTagRe, () => tag);
}
