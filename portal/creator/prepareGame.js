/**
 * Turns whatever an AI tool hands out into the one HTML file a game is here: a whole chat answer
 * with code blocks in it, a React component, a plain script, a folder of files or a .zip.
 * Most games are one HTML file already and leave this file untouched; everything that has to be
 * built is done by buildGame.js, in the maker's own browser, and only then is it loaded.
 */

import { unpackDeflate } from '../utils/deflate.js';
import { ASKS_A_PLATFORM, BUILT, IGNORED, SHOPPING_LIST } from './fileTypes.js';

/** Something the maker can act on. `code` names a sentence in the `creator` texts. */
export class GameProblem extends Error {
  constructor(code, params = {}) {
    super(code);
    this.code = code;
    this.params = params;
  }
}

const CODE_FILE = /\.(?:html?|jsx?|mjs|tsx?|css|json|txt|md|glsl|vert|frag|fnt|xml|csv|tmx|tmj|tsj|atlas|obj|mtl|vue|svelte)$/i;
const ASSET_TYPES = {
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf',
  glb: 'model/gltf-binary', gltf: 'model/gltf+json', bin: 'application/octet-stream'
};
const MAX_TOTAL = 12 * 1024 * 1024;

const extension = (name) => (/\.([a-z0-9]+)$/i.exec(name)?.[1] || '').toLowerCase();

export const looksLikeHtml = (code) => /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<(?:!doctype\b|[a-z][a-z0-9-]*[\s/>])/i.test(code);

/** Games for something other than a browser: the maker hears which, and what to ask for instead. */
const OTHER_FILES = [[/\.(?:py|pyw|ipynb)$/i, 'Python'], [/\.(?:cs|unity|unitypackage)$/i, 'Unity'], [/\.(?:gd|tscn|godot)$/i, 'Godot'], [/\.(?:java|kt|jar)$/i, 'Java'], [/\.(?:lua|love)$/i, 'Lua'],
  [/\.(?:cpp|cc|c|hpp)$/i, 'C++'], [/\.swift$/i, 'Swift'], [/\.rs$/i, 'Rust'], [/\.sb[23]?$/i, 'Scratch']];
const OTHER_CODE = [
  [/^(?:from [\w.]+ import [\w*(]|import \w+(?:, ?\w+)*[ \t]*(?:#.*)?$|def \w+\([^)]*\)[^{}\n]*:[ \t]*$)/m, 'Python'],
  [/^\s*using (?:UnityEngine|System|Godot|Microsoft)\b[\w.]*;/m, 'C#'],
  [/^extends \w+[ \t]*$[\s\S]*^func \w+\(/m, 'Godot'],
  [/^\s*import java|^\s*public (?:final )?class \w+[^;\n]*\{[\s\S]*\bvoid \w+\(/m, 'Java'],
  [/^\s*(?:local )?function [\w.:]+\([^)]*\)[ \t]*$[\s\S]*^\s*end[ \t]*$/m, 'Lua'],
  [/^\s*#include\s*[<"]/m, 'C++'],
  [/^import (?:SwiftUI|SpriteKit|UIKit|Foundation)\b/m, 'Swift'],
  [/^\s*(?:pub )?fn \w+\([^)]*\)[^;\n]*\{[\s\S]*\blet mut\b/m, 'Rust']
];
/** `vue` or `svelte` for a component in a file of its own kind, which looks like a page at first. */
const componentKind = (code) => (/<!doctype|<html[\s>]/i.test(code) ? ''
  : /^\s*<(?:template|script setup|script lang="ts" setup|script setup lang="ts")[\s>][\s\S]*<\/(?:template|script)>/.test(code) || (/<\/template>\s*(?:<style[\s\S]*)?$/.test(code) && /^\s*<script/.test(code)) ? 'vue'
    : /\son:\w+(?:\|\w+)*=\{|\{#(?:if|each|await)\s|=\s*\$state\(|\son\w+=\{[^}]*\}[^>]*>/.test(code) && /^\s*(?:<script|<svelte:|<[a-z])/.test(code) && !/\bexport default\b/.test(code) ? 'svelte' : '');
const otherCode = (code) => (/<!doctype|<html[\s>]/i.test(code) ? '' : OTHER_CODE.find(([re]) => re.test(code))?.[1] || '');
const otherFile = (names) => OTHER_FILES.find(([re]) => names.some((n) => re.test(n)))?.[1] || '';

/** The code blocks of a chat answer, each with its language and, when the answer gives one, a file name. */
function codeBlocks(text) {
  const out = [];
  const fence = /(?:^|\n)([^\n]*)\n?[ \t]*(`{3,}|~{3,})[ \t]*([\w+#-]*)([^\n]*)\n([\s\S]*?)(?:\n[ \t]*\2(?=\s|$)|$)/g;
  for (let m = fence.exec(text); m; m = fence.exec(text)) {
    const [, before, , lang, rest, code] = m;
    const named = /([\w./@-]+\.(?:html?|jsx?|mjs|tsx?|css|json|vue|svelte))\b/i;
    const first = /^\s*(?:\/\/|\/\*|<!--|#)\s*([\w./@-]+\.(?:html?|jsx?|mjs|tsx?|css|json))\b/i.exec(code);
    const name = named.exec(rest)?.[1] || first?.[1] || (before.length < 90 ? named.exec(before)?.[1] : '') || '';
    out.push({ lang: lang.toLowerCase(), name: name.replace(/^\.?\//, ''), code });
    fence.lastIndex -= 1; // the closing line may be the line before the next block
  }
  return out;
}

const LANG_EXT = { html: 'html', htm: 'html', xml: 'html', jsx: 'jsx', tsx: 'tsx', javascript: 'js', js: 'js', typescript: 'ts', ts: 'ts', css: 'css', react: 'jsx', vue: 'vue', svelte: 'svelte' };

const kindOf = (block) => {
  if (otherCode(block.code)) return '';
  if (componentKind(block.code)) return componentKind(block.code);
  if (looksLikeHtml(block.code)) return 'html';
  return LANG_EXT[block.lang] || extension(block.name) || (/^\s*(?:import|export|const|let|var|function|class|\/\/|\/\*|['"]use)/.test(block.code) ? 'js' : '');
};

/**
 * A page that ran out of room and went on in the next answer, made whole. The second part mostly
 * begins with the line the first one broke off in, or with a few lines given again.
 */
function joinParts(blocks) {
  const out = [];
  for (const block of blocks) {
    const page = out[out.length - 1];
    if (!page || !looksLikeHtml(page.code) || !stopsHalfway(page.code) || /^\s*<(?:!doctype|html)\b/i.test(block.code)) {
      out.push({ ...block });
      continue;
    }
    const had = page.code.trimEnd().split('\n');
    const broke = had[had.length - 1].trim();
    const more = block.code.split('\n');
    const again = more.slice(0, 12).findIndex((line) => broke.length > 3 && line.trim().startsWith(broke));
    page.code = [...(again < 0 ? had : had.slice(0, -1)), ...more.slice(Math.max(0, again))].join('\n');
  }
  return out;
}

/** Files out of a pasted text: usually one, several when the answer spells out several. */
function filesFromText(text) {
  const clean = text.replace(/^\uFEFF/, '').trim();
  const link = /^(?:https?:\/\/)(?:www\.)?([\w.-]+\.[a-z]{2,})(?:[/?#:]\S*)?$/i.exec(clean);
  if (link) throw new GameProblem('is_link', { name: link[1].toLowerCase() });
  const notFor = otherCode(clean);
  const component = /(?:`{3}|~{3})/.test(clean) ? '' : componentKind(clean);
  if (component) return [{ name: `App.${component}`, text: clean }];
  if (looksLikeHtml(clean) && !notFor) return [{ name: 'index.html', text: clean.replace(/(<\/html>)\s*(?:`{3}[\s\S]*)?$/i, '$1') }];
  if (notFor && !/(?:`{3}|~{3})/.test(clean)) throw new GameProblem('other_language', { name: notFor });
  const blocks = /(?:`{3}|~{3})/.test(clean) ? joinParts(codeBlocks(clean)).map((b) => ({ ...b, ext: kindOf(b) })).filter((b) => b.ext) : [];
  if (blocks.length) {
    const pages = blocks.filter((b) => b.ext === 'html');
    const longest = (list) => list.reduce((a, b) => (b.code.length > a.code.length ? b : a));
    // A whole page wins; the other blocks matter only when the page asks for them by name.
    const names = new Set();
    const files = [];
    // Two pages by name, and the first leads to the other: a game of several pages
    const start = pages.length > 1 && pages.every((b) => b.name) ? pages.filter((b) => /(?:^|\/)index\.html?$/i.test(b.name)).pop() : null;
    const several = start && pages.some((b) => b.name !== start.name && start.code.includes(b.name.split('/').pop()));
    const main = several ? start : pages.length ? longest(pages) : null;
    for (const b of blocks) {
      if (b.ext === 'html' && b !== main && !several) continue;
      let name = b === main && !several ? 'index.html' : b.name || { css: 'style.css', js: 'script.js', vue: 'App.vue', svelte: 'App.svelte' }[b.ext] || `game.${b.ext}`;
      const twice = files.find((f) => f.name === name);
      if (twice) {
        // The same file given again is a corrected one; without a name keep the longer.
        if (b.name || b.code.length > twice.text.length) twice.text = b.code;
        continue;
      }
      if (names.has(name)) name = `${names.size}-${name}`;
      names.add(name);
      files.push({ name, text: b.code });
    }
    return files;
  }
  if (notFor) throw new GameProblem('other_language', { name: notFor });
  // Some chat tools copy an answer without the fences: the page then starts somewhere in the text.
  const at = clean.search(/<!doctype html|<html[\s>]/i);
  if (at > 0) {
    const end = clean.toLowerCase().lastIndexOf('</html>');
    return [{ name: 'index.html', text: end > at ? clean.slice(at, end + 7) : clean.slice(at) }];
  }
  const jsx = /<[A-Za-z][\w.]*(?:\s[^<>]*)?\/?>/.test(clean) && /\b(?:return|=>|from\s+['"]react)/.test(clean);
  const typed = /\binterface\s+\w+\s*\{|\btype\s+\w+\s*=|:\s*(?:string|number|boolean|void)\b|\buseState<|\bas const\b/.test(clean);
  const script = jsx || /^\s*(?:['"]use |import\b|export\b|const\b|let\b|var\b|function\b|class\b|\/\/|\/\*|\(|window\.|document\.|new\b|async\b|kaboom|kaplay|title\s*=\s*["'`])/.test(clean);
  if (!script || !/[;{}()]/.test(clean)) throw new GameProblem('not_playable');
  return [{ name: `game.${typed ? 'tsx' : jsx ? 'jsx' : 'js'}`, text: clean }];
}

async function unzip(buffer, seen = []) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new GameProblem('bad_zip');
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const out = [];
  let total = 0;
  for (let i = 0; i < count && at + 46 <= buffer.byteLength && view.getUint32(at, true) === 0x02014b50; i += 1) {
    const method = view.getUint16(at + 10, true);
    const packed = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    const local = view.getUint32(at + 42, true);
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    seen.push(name);
    if (name.endsWith('/') || (IGNORED.test(name) && !(SHOPPING_LIST.test(name) && !/node_modules\//.test(name))) || !wanted(name)) continue;
    total += size;
    if (total > MAX_TOTAL) throw new GameProblem('too_big');
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    let data = bytes.subarray(start, start + packed);
    if (method === 8) data = await inflate(data, size);
    else if (method !== 0) throw new GameProblem('bad_zip');
    out.push({ name, blob: new Blob([data]) });
  }
  return out;
}

/** Unpacks one entry, and stops when it turns out larger than the archive said. */
async function inflate(data, size) {
  try {
    return await unpackDeflate(data, size);
  } catch (_) {
    throw new GameProblem('bad_zip');
  }
}

const wanted = (name) => CODE_FILE.test(name) || extension(name) in ASSET_TYPES;

async function toDataUrl(blob, type) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(bin)}`;
}

/**
 * A game has 512 KB, and one picture out of an image tool is often larger than that. As WebP it is a
 * tenth of it and looks the same. The size in pixels stays, because sprite sheets are cut by pixels.
 */
async function lighter(blob, type, quality) {
  if (!/png|jpeg|webp/.test(type) || (quality === FINE && (type === 'image/webp' || blob.size < 24_000)) || blob.size < 6_000 || typeof createImageBitmap !== 'function' || typeof document === 'undefined') return { blob, type };
  try {
    const picture = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = picture.width;
    canvas.height = picture.height;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(picture, 0, 0);
    picture.close();
    const as = (kind) => new Promise((done) => { canvas.toBlob(done, kind, quality); });
    let small = await as('image/webp');
    // A browser that cannot write WebP, Safari for one, hands back a PNG. JPEG does if nothing shines through.
    if (small?.type !== 'image/webp') {
      const px = g.getImageData(0, 0, canvas.width, canvas.height).data;
      let solid = true;
      for (let i = 3; i < px.length && solid; i += 4) solid = px[i] === 255;
      small = solid ? await as('image/jpeg') : null;
    }
    if (small && small.size < blob.size * 0.9) return { blob: small, type: small.type };
  } catch (_) { /* not a picture this browser reads: it goes in as it is */ }
  return { blob, type };
}
const FINE = 0.86;
const ROOM = 470 * 1024; // of the 512 KB, the rest for the page around the game

/** Everything a drop or a file box holds, folders and archives opened. */
export async function readFiles(list) {
  let raw = [];
  let total = 0;
  const seen = [];
  for (const file of list) {
    const name = String(file.path || file.webkitRelativePath || file.name || '').replace(/^\/+/, '');
    total += file.size || 0;
    seen.push(name);
    if (total > MAX_TOTAL) throw new GameProblem('too_big');
    if (/\.zip$/i.test(name) || /zip/.test(file.type || '')) {
      let inside;
      try {
        inside = await unzip(await file.arrayBuffer(), seen);
      } catch (err) {
        throw err instanceof GameProblem ? err : new GameProblem('bad_zip');
      }
      raw.push(...inside);
    } else if (list.length === 1 || ((!IGNORED.test(name) || SHOPPING_LIST.test(name)) && wanted(name))) {
      raw.push({ name, blob: file });
    }
  }
  const lists = list.length > 1 || raw.length > 1 ? raw.filter((f) => SHOPPING_LIST.test(f.name)) : [];
  raw = raw.filter((f) => !lists.includes(f));
  const notFor = otherFile(seen);
  if (notFor && !raw.some((f) => /\.(?:html?|jsx?|mjs|tsx?|vue|svelte)$/i.test(f.name))) throw new GameProblem('other_language', { name: notFor });
  if (!raw.length) throw new GameProblem('not_playable');
  const source = raw.filter((f) => !BUILT.test(f.name));
  if (source.some((f) => CODE_FILE.test(f.name))) raw = source;
  // A zipped or dropped folder puts its own name in front of every file.
  const root = /^[^/]+\//.exec(raw[0].name)?.[0];
  if (root && raw.every((f) => f.name.startsWith(root))) raw = raw.map((f) => ({ ...f, name: f.name.slice(root.length) }));
  const pack = (quality) => Promise.all(raw.map(async ({ name, blob }) => {
    const type = ASSET_TYPES[extension(name)];
    if (!type) return { name, text: await blob.text() };
    const kept = await lighter(blob, type, quality);
    return { name, dataUrl: await toDataUrl(kept.blob, kept.type) };
  }));
  // Only when it says something the game cannot: a library whose majors differ, see Project.major()
  const versions = (await Promise.all(lists.map((f) => f.blob.text()))).filter((t) => /"(?:phaser|p5|animejs)"\s*:/.test(t)).map((t, i) => ({ name: i ? `${i}/package.json` : 'package.json', text: t }));
  const files = await pack(FINE);
  const weight = (all) => all.reduce((sum, f) => sum + (f.dataUrl || f.text).length, 0);
  // Many pictures together can still be too much. Coarser ones beat a game that is turned away.
  if (weight(files) > ROOM && files.some((f) => /^data:image\/(?:webp|png|jpeg)/.test(f.dataUrl || ''))) {
    for (const quality of [0.7, 0.5, 0.32]) {
      const coarser = await pack(quality);
      if (weight(coarser) <= ROOM) return [...coarser, ...versions];
    }
  }
  return [...files, ...versions];
}

const TAILWIND_SHEETS = /<link\b[^>]*\btailwindcss(?:@[^"'/]*|\/[\d.]+)?\/(?:dist\/)?tailwind(?:\.min)?\.css[^>]*>/gi;
const TAILWIND_SHEET = new RegExp(TAILWIND_SHEETS.source, 'i');
const NEEDS_BUILD = /type\s*=\s*["']?text\/(?:babel|jsx|typescript|tailwindcss)|cdn\.tailwindcss\.com|@tailwindcss\/browser|\/daisyui|\/lucide(?:@[^"'/]*)?(?:\/|["'])/i;

/** Files of the same folder a page points at: they have to come along, a game is one file here. */
export function localLinks(html) {
  const links = new Set();
  for (const m of html.matchAll(/<(?:script|link|img|audio|video|source)\b[^>]*?\s(?:src|href)\s*=\s*["']([^"'#?]+)(?:[?#][^"']*)?["']/gi)) {
    const url = m[1].trim();
    if (!/^(?:[a-z][\w+.-]*:|\/\/|\/vendor\/|\/games\/shared\/|$)/i.test(url)) links.add(url);
  }
  return [...links];
}

/**
 * @param {{ text?: string, files?: Array<{name: string, text?: string, dataUrl?: string}> }} input
 * @returns {Promise<{ html: string, title: string }>} the game as one HTML file, and a name for it
 *   when the code itself gives one. Throws GameProblem with a sentence for the maker.
 */
/** An answer that ran out of room ends inside a script, which a browser then drops without a word. */
export function stopsHalfway(page) {
  const code = page.toLowerCase();
  return ['script', 'style'].some((tag) => code.lastIndexOf(`<${tag}`) > code.lastIndexOf(`</${tag}`));
}

const LEFT_OUT = [
  /(?:\/\/|\/\*|<!--|\{\/\*)\s*(?:\.{3}|…)\s*\(?(?:the |your |all )?(?:rest|remaining|existing|previous|other|same|unchanged|keep)\b[^\n]{0,90}/i,
  /(?:\/\/|\/\*|<!--|\{\/\*)\s*\[?\(?(?:the |your |all )?(?:rest of|remaining|existing|previous|original)\b[^\n]{0,50}\b(?:unchanged|(?:stays?|remains?) (?:the same|as is|as before)|goes here|same as before|as before)[^\n]{0,30}/i
];

/** "// ... rest of the code stays the same": the tool gave a part and meant the whole. */
export function leftOut(code) {
  for (const re of LEFT_OUT) {
    const line = re.exec(code)?.[0];
    if (line) return line.replace(/\*\/\}?|-->/g, '').trim().slice(0, 70);
  }
  return '';
}

export async function prepareGame({ text, files }) {
  let all = files;
  if (all && all.length === 1 && typeof all[0].text === 'string' && !/\.(?:jsx|tsx|ts|mjs)$/i.test(all[0].name)) {
    text = all[0].text;
    all = null;
  }
  if (!all) all = filesFromText(String(text ?? ''));
  // CodePen hands out both the finished pen (dist) and what it was written in (src)
  const pen = all.map((f) => /^(.*\/|)dist\/index\.html$/.exec(f.name)?.[1]).find((dir) => dir !== undefined && all.some((f) => f.name === `${dir}src/index.html`));
  if (pen !== undefined && !all.some((f) => f.name === `${pen}package.json`)) all = all.filter((f) => !f.name.startsWith(`${pen}src/`));
  // Tailwind 2 as one finished sheet: the same class names, made here for those the game uses
  all = all.map((f) => (/\.html?$/i.test(f.name) && TAILWIND_SHEET.test(f.text || '') ? { ...f, text: f.text.replace(TAILWIND_SHEETS, '<script src="https://cdn.tailwindcss.com"></script>') } : f));
  if (all.some((f) => /\.html?$/i.test(f.name) && typeof f.text === 'string' && stopsHalfway(f.text))) throw new GameProblem('cut_off');
  const page = all.length === 1 && /\.html?$/i.test(all[0].name) ? all[0].text : null;
  if (page !== null && !NEEDS_BUILD.test(page) && !ASKS_A_PLATFORM.test(page) && !localLinks(page).some((l) => /\.(?:m?js|jsx|tsx?|css)$/i.test(l))) {
    return { html: page, title: '' };
  }
  const { buildGame } = await import('./buildGame.js');
  return buildGame(all);
}
