/**
 * A name that another file offers but this one forgot to import only fails when that line runs, which can be
 * the one press nobody checked. This reads every source file and asks for each such call to be imported.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['portal', 'shared', 'functions'].flatMap((dir) => fs.readdirSync(path.join(root, dir), { recursive: true })
  .map(String).filter((f) => f.endsWith('.js') && !f.includes('locales')).map((f) => path.join(dir, f)));
const plain = (code) => code
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|[\s;,({])\/\/.*$/gm, '$1');
const sources = new Map(files.map((f) => [f, plain(fs.readFileSync(path.join(root, f), 'utf8'))]));

const offered = new Set();
for (const code of sources.values()) for (const m of code.matchAll(/^export (?:async )?(?:function\*?|const|let|class) (\w+)/gm)) offered.add(m[1]);

const missing = [];
for (const [file, code] of sources) {
  const imported = new Set([...code.matchAll(/import\s*(?:\w+\s*,\s*)?\{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((n) => n.trim().split(/\s+as\s+/).pop())));
  for (const m of code.matchAll(/(?<![\w$.'"`-])([A-Za-z_]\w*)\(/g)) {
    const name = m[1];
    if (!offered.has(name) || imported.has(name)) continue;
    // Made in this file: a function, a method, a constant, a parameter or a taken-apart value
    if (new RegExp(`(?:function\\*?|const|let|var|class)\\s+${name}\\b|[{,(]\\s*(?:\\w+:\\s*)?${name}\\s*(?:=[^=]|[,})])|^\\s*(?:static |async )*${name}\\([^)]*\\)\\s*\\{`, 'm').test(code)) continue;
    missing.push(`${file}: ${name}()`);
  }
}
// The same for constants, which are used without brackets: SITE_CONFIG.url, STARTERS.map(...)
const siteConfig = fs.readFileSync(path.join(root, 'site.config.js'), 'utf8');
for (const m of siteConfig.matchAll(/^export const (\w+)/gm)) offered.add(m[1]);
for (const [file, code] of sources) {
  const words = code.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, "''");
  for (const m of words.matchAll(/(?<![\w$.#-])([A-Z][A-Z0-9]*_[A-Z0-9_]+|STARTERS)(?=\.|\[|\)|,|;| )/g)) {
    const name = m[1];
    if (!offered.has(name) || new RegExp(`(?:const|let|var)\\s+${name}\\b|import[^;]*\\b${name}\\b|[{,]\\s*${name}\\s*[,}=:]`).test(code)) continue;
    missing.push(`${file}: ${name}`);
  }
}
if (missing.length) {
  console.error(`✘ Called but never imported:\n  ${[...new Set(missing)].join('\n  ')}`);
  process.exit(1);
}
console.log(`✔ Imports: every call to another file's function is imported (${files.length} files)`);

// The page names the style layers before the style sheet does, and the first order counts: a layer left
// out there lands on top of all others, where it beat the focus rings and the reduced-motion rule.
{
  const orderIn = (file) => /@layer ([\w, ]+);/.exec(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'))?.[1];
  const [page, sheet] = [orderIn('index.html'), orderIn('portal/styles/main.css')];
  if (!page || page !== sheet) {
    console.error(`Style layers in another order: index.html "${page}", main.css "${sheet}"`);
    process.exit(1);
  }
  console.log('Style layers are named in one order.');
}
