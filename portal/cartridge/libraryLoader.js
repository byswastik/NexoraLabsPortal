/**
 * Gives a maker's game its libraries. The game runs in a frame without an origin and may fetch
 * nothing, so the page around it fetches the files (offline from the worker's store) and writes them
 * into the game's document: scripts in place, modules as addresses the frame makes for itself.
 */
import { GAME_MODULES } from '../../shared/game-modules.js';
import { UMD_EXPORTS } from '../../shared/umd-exports.js';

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
  const ours = (url) => /^\/(vendor\/classic|games\/shared)\/(?:[\w-]+\/)*[\w.-]+\.js$/.test(url.startsWith(origin) ? url.slice(origin.length) : url);
  const urls = new Set([...html.matchAll(tagRe)].map((m) => m[1]).filter(ours));
  if (!urls.size) return html;
  const sources = new Map();
  await Promise.all([...urls].map(async (url) => {
    const text = await read(url);
    if (text !== null) sources.set(url, inScript(text));
  }));
  return html.replace(tagRe, (tag, url) => (sources.has(url) ? `<script>${sources.get(url)}</script>` : tag));
}

/** An older-style library as a module: its own scope, its needs handed in, its names handed out. */
function wrapUmd(name, code) {
  const { needs = [] } = GAME_MODULES[name];
  const heads = needs.map((n, i) => `import __need${i} from ${JSON.stringify(n)};`).join('');
  const table = needs.map((n, i) => `${JSON.stringify(n)}:__need${i}`).join(',');
  const names = (UMD_EXPORTS[name] || '').split(' ').filter(Boolean);
  // Motion looks for a global React besides the one it is handed
  const globals = needs.includes('react') ? 'if(!globalThis.React)globalThis.React=__need0;' : '';
  return `${heads}${globals}const __box={exports:{}};(function(module,exports,require,define){${code}\n}).call(globalThis,__box,__box.exports,(n)=>({${table}})[n],undefined);`
    + `const __lib=__box.exports;export default __lib;${names.length ? `const{${names.map((n) => `${n}:__${n}`).join(',')}}=__lib;export{${names.map((n) => `__${n} as ${n}`).join(',')}};` : ''}`;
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
      text = `export * from "${m.same}";export{default}from "${m.same}";`;
    } else {
      const file = await read(`${origin}${m.esm || m.umd}`);
      if (file === null) return;
      text = m.umd ? wrapUmd(name, file) : namedImports(name, file);
    }
    sources[name] = text;
    const inner = m.esm ? [...text.matchAll(/\bfrom\s*(["'])([^"'\s]+)\1/g)].map((x) => x[2]) : m.needs || [];
    await Promise.all(inner.map(take));
  };
  await Promise.all([...wanted].map(take));
  if (!Object.keys(sources).length) return html;

  const links = Object.fromEntries(Object.entries(moduleAddresses(origin)).filter(([name]) => !sources[name]));
  const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  const tag = `<script>(function(){var s=${json(sources)};var m=${json(links)};for(var k in s){if(Object.prototype.hasOwnProperty.call(s,k)){m[k]=URL.createObjectURL(new Blob([s[k]],{type:'application/javascript'}));}}document.write('<scr'+'ipt type="importmap">'+JSON.stringify({imports:m}).replace(/</g,'\\\\u003c')+'</scr'+'ipt>');})();</script>`;
  // A function, not a string: the library sources hold `$'` and `$&`, which a replacement string expands.
  return html.replace(importMapTagRe, () => tag);
}
