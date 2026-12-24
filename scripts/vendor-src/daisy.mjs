/**
 * daisyUI's looks in a shape the maker's page can pick from: a list of [class, rule], deepest layer
 * first. Its style sheet orders itself with cascade layers; a page made here has none around Tailwind 3's
 * classes, so the layers are laid out one after another instead, which comes to the same.
 */
import fs from 'node:fs';
import path from 'node:path';

/** Splits `a{…}b{…}` at the outermost braces. */
function blocks(css) {
  const out = [];
  let depth = 0;
  let start = 0;
  let open = -1;
  let quote = '';
  for (let i = 0; i < css.length; i += 1) {
    const c = css[i];
    if (quote) { if (c === '\\') i += 1; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '\\') { i += 1; continue; }
    if (c === '(') { let n = 1; while (n && i < css.length) { i += 1; if (css[i] === '\\') i += 1; else if (css[i] === '(') n += 1; else if (css[i] === ')') n -= 1; } continue; }
    if (c === '{') { if (!depth) open = i; depth += 1; } else if (c === '}') {
      depth -= 1;
      if (!depth) { out.push([css.slice(start, open).trim(), css.slice(open + 1, i)]); start = i + 1; }
    } else if (c === ';' && !depth) { out.push([css.slice(start, i).trim(), null]); start = i + 1; }
  }
  const rest = css.slice(start).trim();
  if (rest) out.push([rest, null]);
  return out;
}

/** The part of a sheet that stands in the layer of this depth, without the layers around it. */
function atDepth(css, want, now = 0) {
  return blocks(css).map(([head, body]) => {
    if (body === null) return now === want ? `${head};` : '';
    const layer = /^@layer\s+([\w.]+)$/.exec(head)?.[1];
    if (layer) return atDepth(body, want, layer === 'utilities' ? now : layer.split('.').length - 1);
    if (/^@(?:-webkit-)?keyframes|^@property|^@font-face/.test(head)) return now === want || (now === 0 && want === 0) ? `${head}{${body}}` : '';
    const inner = atDepth(body, want, now);
    return inner ? `${head}{${inner}}` : '';
  }).join('');
}

const firstClass = (rule) => /\.((?:\\.|[\w-])+)/.exec(rule.replace(/^@[^{]+\{/, '').replace(/:not\([^)]*\)/g, ''))?.[1].replace(/\\(.)/g, '$1') || '';

export function daisyRules(from) {
  const read = (f) => fs.readFileSync(path.join(from, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const parts = fs.readdirSync(path.join(from, 'components')).filter((f) => f.endsWith('.css')).map((f) => read(`components/${f}`));
  parts.push(read('utilities/join.css'), read('utilities/glass.css'));
  const rules = [];
  for (const depth of [3, 2, 1, 0]) {
    for (const css of parts) for (const [head, body] of blocks(atDepth(css, depth))) if (body !== null) rules.push([/^@(?:-webkit-)?keyframes/.test(head) ? '' : firstClass(`${head}{${body}}`), `${head}{${body}}`]);
  }
  const themes = {};
  for (const f of fs.readdirSync(path.join(from, 'theme'))) if (f.endsWith('.css')) themes[f.slice(0, -4)] = /\{([\s\S]*)\}/.exec(read(`theme/${f}`))[1].replace(/\s*\n\s*/g, '').trim();
  return { base: ['properties', 'rootcolor', 'svg'].map((f) => atDepth(read(`base/${f}.css`), 0) + atDepth(read(`base/${f}.css`), 1)).join(''), rules, themes };
}
