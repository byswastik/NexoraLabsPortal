/**
 * Writes the Tailwind classes a game uses as plain CSS. The generator (Tailwind's own, 250 KB) runs
 * once, in the maker's browser; the game carries only the finished styles, usually 5 to 15 KB.
 *
 * Most AI tools still write version 3 classes, and pages with cdn.tailwindcss.com expect version 3
 * looks, so that is the default. Pages with @tailwindcss/browser or @import "tailwindcss" get 4.
 */
import { GameProblem } from './prepareGame.js';

const DIR = '/vendor/maker/tailwind/';

let toolsReady = null;
export function loadTailwind(given) {
  if (given) toolsReady = Promise.resolve(given);
  toolsReady ||= Promise.all([
    import(/* @vite-ignore */ `${location.origin}${DIR}lib.mjs`),
    ...['theme.css', 'preflight.css'].map((f) => fetch(DIR + f).then((r) => (r.ok ? r.text() : Promise.reject(new Error(f)))))
  ]).then(([lib, theme, preflight]) => ({ compile: lib.compile, theme, preflight })).catch(() => {
    toolsReady = null;
    throw new GameProblem('try_again');
  });
  return toolsReady;
}

/** The moves of `animate-in fade-in`, which every shadcn/ui project brings as a package of its own. */
let movesReady = null;
export function loadMoves(given) {
  if (given) movesReady = Promise.resolve(given);
  movesReady ||= fetch(`${DIR}animate.css`).then((r) => (r.ok ? r.text() : '')).catch(() => { movesReady = null; return ''; });
  return movesReady;
}

/** daisyUI's looks, one rule after another with the class each belongs to: scripts/vendor-src/daisy.mjs. */
let daisyReady = null;
export function loadDaisy(given) {
  if (given) daisyReady = Promise.resolve(given);
  daisyReady ||= fetch(`${DIR}daisyui.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error('daisyui')))).catch(() => { daisyReady = null; throw new GameProblem('try_again'); });
  return daisyReady;
}

export const usesTailwindSource = (css = '') => /@tailwind\b|@import\s+["']tailwindcss|@apply\b|@theme\b/.test(css);

/** What version 3 had and 4 changed: sizes that moved by one step, the ring, the grey border. */
const LIKE_VERSION_3 = `
@theme default {
  --radius-sm: 0.125rem;
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --drop-shadow-sm: 0 1px 1px rgb(0 0 0 / 0.05);
  --blur-sm: 4px;
  --default-ring-width: 3px;
  --default-ring-color: rgb(59 130 246 / 0.5);
}
@utility outline-none { outline: 2px solid transparent; outline-offset: 2px; }
*, ::before, ::after { border-color: #e5e7eb; }
button, [role="button"] { cursor: pointer; }
input::placeholder, textarea::placeholder { color: #9ca3af; opacity: 1; }
`;

/** `bg-black bg-opacity-50` became `bg-black/50`; version 4 no longer knows the first form. */
export function modernOpacity(code) {
  return code.replace(/(["'`])((?:(?!\1)[^\\])*?-opacity-\d(?:(?!\1)[^\\])*)\1/g, (all, quote, list) => {
    if (list.length > 2000) return all;
    const parts = list.split(/(\s+)/);
    const colour = (kind) => parts.findIndex((p) => new RegExp(`^${kind}-(?:black|white|[a-z]+-\\d{2,3}|\\[#[0-9a-fA-F]+\\])$`).test(p));
    let changed = false;
    for (let i = 0; i < parts.length; i += 1) {
      const m = /^((?:[\w-]+:)*)(bg|text|border|ring|divide|placeholder)-opacity-(\d{1,3})$/.exec(parts[i]);
      if (!m) continue;
      const at = colour(m[2]);
      if (at < 0) continue;
      if (m[1]) parts[i] = `${m[1]}${parts[at]}/${m[3]}`;
      else { parts[at] += `/${m[3]}`; parts[i] = ''; }
      changed = true;
    }
    return changed ? quote + parts.join('') + quote : all;
  });
}

/** Reads a plain object out of code without running it: the page has no business executing it here. */
async function readConfig(source, loadBabel) {
  const Babel = await loadBabel();
  let found = null;
  const value = (node) => {
    switch (node?.type) {
      case 'ObjectExpression': {
        const out = {};
        for (const p of node.properties) {
          if (p.type !== 'ObjectProperty' || p.computed) continue;
          const v = value(p.value);
          if (v !== undefined) out[p.key.name ?? p.key.value] = v;
        }
        return out;
      }
      case 'ArrayExpression': return node.elements.map(value).filter((v) => v !== undefined);
      case 'StringLiteral': case 'NumericLiteral': case 'BooleanLiteral': return node.value;
      case 'TemplateLiteral': return node.expressions.length ? undefined : node.quasis[0].value.cooked;
      case 'TSAsExpression': case 'TSSatisfiesExpression': return value(node.expression);
      default: return undefined;
    }
  };
  const seen = (node) => { const v = value(node); if (v && typeof v === 'object' && !Array.isArray(v)) found = v; };
  try {
    Babel.transform(source, {
      filename: 'config.ts', presets: ['typescript'], sourceType: 'module',
      plugins: [() => ({ visitor: {
        AssignmentExpression(path) { seen(path.node.right); },
        ExportDefaultDeclaration(path) { seen(path.node.declaration); },
        VariableDeclarator(path) { if (!found) seen(path.node.init); }
      } })]
    });
  } catch (_) { /* a config that cannot be read changes nothing */ }
  return found;
}

/** The theme of a version 3 config in version 4's words. */
export function themeFrom(config) {
  const lines = [];
  const frames = [];
  const safe = (v) => String(v).replace(/[;{}<]/g, '');
  const key = (k) => String(k).replace(/[^\w-]/g, (c) => (c === '.' ? '_' : ''));
  const add = (prefix, group) => {
    for (const [k, v] of Object.entries(group || {})) {
      if (Array.isArray(v)) {
        const [size, more] = v;
        if (prefix === '--text') {
          lines.push(`--text-${key(k)}: ${safe(size)};`);
          const height = typeof more === 'object' ? more?.lineHeight : more;
          if (height) lines.push(`--text-${key(k)}--line-height: ${safe(height)};`);
        } else lines.push(`${prefix}-${key(k)}: ${safe(v.map((f) => (/[\s]/.test(f) && !/["']/.test(f) ? `"${f}"` : f)).join(', '))};`);
      } else if (v && typeof v === 'object') {
        for (const [shade, c] of Object.entries(v)) if (typeof c !== 'object') lines.push(`${prefix}-${key(k)}${shade === 'DEFAULT' ? '' : `-${key(shade)}`}: ${safe(c)};`);
      } else lines.push(`${prefix}${k === 'DEFAULT' ? '' : `-${key(k)}`}: ${safe(v)};`);
    }
  };
  for (const theme of [config?.theme, config?.theme?.extend]) {
    if (!theme) continue;
    add('--color', theme.colors);
    add('--font', theme.fontFamily);
    add('--text', theme.fontSize);
    add('--animate', theme.animation);
    add('--shadow', theme.boxShadow);
    add('--radius', theme.borderRadius);
    add('--spacing', theme.spacing);
    add('--breakpoint', theme.screens);
    for (const [name, steps] of Object.entries(theme.keyframes || {})) {
      const body = Object.entries(steps || {}).map(([at, rules]) => `${at.replace(/[;{}<]/g, '')} { ${Object.entries(rules || {}).map(([p, v]) => `${p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}: ${safe(v)};`).join(' ')} }`).join(' ');
      frames.push(`@keyframes ${key(name)} { ${body} }`);
    }
  }
  return lines.length || frames.length ? `@theme {\n${lines.join('\n')}\n${frames.join('\n')}\n}` : '';
}

/** Older names of daisyUI's looks that answers still use, with the newer ones. */
const DAISY_NAMES = { 'card-bordered': 'card-border', 'tabs-boxed': 'tabs-box', 'tabs-lifted': 'tabs-lift', 'tabs-bordered': 'tabs-border', 'btm-nav': 'dock', 'badge-outline': 'badge-outline' };

/** The part of daisyUI a game uses: its themes, and the rules of the classes that stand in the code. */
function daisyFor({ base, rules, themes: kept }, names, v4, own) {
  const themes = { ...kept };
  for (const t of own) { themes[t.name] = `${kept[t.name] || kept.light}${t.rules}`; names.add(t.name); }
  for (const [old, now] of Object.entries(DAISY_NAMES)) if (names.has(old)) names.add(now);
  const used = rules.filter(([name]) => !name || names.has(name)).map(([, rule]) => rule);
  for (const [old, now] of Object.entries(DAISY_NAMES)) if (old !== now && names.has(old)) used.push(...rules.filter(([name]) => name === now).map(([, rule]) => rule.replaceAll(`.${now}`, `.${old}`)));
  const asked = Object.keys(themes).filter((n) => names.has(n));
  const first = own.find((t) => t.first)?.name || own[0]?.name || (asked.length && !names.has('light') ? asked[0] : 'light');
  const colors = /--color-[^;]+;/g;
  const looks = `:root{${themes[first]}}\n${asked.length ? '' : `@media (prefers-color-scheme:dark){:root:not([data-theme]){${themes.dark}}}\n`}${asked.map((n) => `[data-theme="${n}"]{${themes[n]}}`).join('\n')}\n${base}\n.form-control{display:flex;flex-direction:column}.label-text{font-size:.875rem}\n${used.join('\n')}`;
  return `@theme reference {\n${themes.light.match(colors).join('\n')}\n}\n${v4 ? `@layer components {\n${looks}\n}` : looks}`;
}

/** Themes of the project's own: version 5 writes them as a block in the style sheet, version 4 in the config. */
function daisyThemes(styles, config) {
  const clean = (rules) => rules.replace(/[{}<]/g, '');
  const out = [...styles.matchAll(/@plugin\s+["']daisyui\/theme["']\s*\{([^}]*)\}/g)].map(([, body]) => ({
    name: /\bname\s*:\s*["']?([\w-]+)/.exec(body)?.[1] || 'own', first: /\bdefault\s*:\s*true/.test(body), rules: clean([...body.matchAll(/(?:--[\w-]+|color-scheme)\s*:[^;]+;/g)].map((m) => m[0]).join(''))
  }));
  for (const t of Array.isArray(config?.daisyui?.themes) ? config.daisyui.themes : []) {
    if (!t || typeof t !== 'object') continue;
    for (const [name, colors] of Object.entries(t)) if (/^[\w-]+$/.test(name) && colors && typeof colors === 'object') out.push({ name, first: !out.length, rules: clean(Object.entries(colors).map(([k, v]) => `${k.startsWith('--') ? k : `--color-${k}`}:${v};`).join('')) });
  }
  return out;
}

export async function buildTailwind({ code, styles, config, v4, daisy, loadBabel }) {
  const { compile, theme, preflight } = await loadTailwind();
  // Fonts from elsewhere are fetched later, see shared/page-links.js; the generator must not see them.
  const fetched = [];
  const read = config ? await readConfig(config, loadBabel) : null;
  const own = styles
    .replace(/@plugin\s+[^;{]+\{[^}]*\}/g, '')
    .replace(/@import\s+(?:url\(\s*)?["']?(?:[^"'();]|;[\d.])+["']?\s*\)?[^;]*;/g, (line) => { if (/\/\//.test(line)) fetched.push(line); return ''; })
    .replace(/@tailwind\s+[\w-]+\s*;/g, '')
    .replace(/@(?:config|plugin|source)\s+[^;]+;/g, '');
  const moves = /\banimate-(?:in|out|accordion|collapsible)\b/.test(code) ? await loadMoves() : '';
  const names = new Set(code.split(/[\s"'`<>=\\]+/).concat(code.split(/[\s"'`<>=\\;,{}()]+/)).filter((n) => n && n.length < 120 && /^[!@*\-a-z[]/.test(n)));
  const extra = `${daisy ? daisyFor(await loadDaisy(), names, v4, daisyThemes(styles, read)) : ''}\n${moves}\n${read ? themeFrom(read) : ''}`;
  // Version 3 put no layers around its styles. With them, a game's own `* { padding: 0 }`, which
  // half of all pages start with, would win over every p-4.
  const base = v4
    ? `@layer theme, base, components, utilities;\n${theme}\n@layer base {\n${preflight}\n}\n@layer utilities {\n@tailwind utilities;\n}\n`
    : `${theme}\n${preflight}\n${LIKE_VERSION_3}\n`;
  const make = async (withOwn) => compile(`${base}${extra}\n${withOwn ? own : ''}\n${v4 ? '' : '@tailwind utilities;'}`, { base: '/' });
  let built;
  try {
    built = await make(true);
  } catch (_) {
    // One rule Tailwind cannot read must not cost the game all its looks.
    built = await make(false).catch(() => { throw new GameProblem('try_again'); });
  }
  return `${fetched.join('\n')}\n${built.build([...names]).replace(/^\s*\n/gm, '')}`.trim();
}
