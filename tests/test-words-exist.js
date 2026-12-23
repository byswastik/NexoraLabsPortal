/** Every word the pages ask for by name is in the English list (the other languages are held to the same keys). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { i18n } from '../portal/utils/i18n.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../portal');
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : e.name.endsWith('.js') && !dir.endsWith('locales') ? [path.join(dir, e.name)] : []));
const has = (key) => i18n.t(key) !== key;

const missing = [];
let asked = 0;
for (const file of files(root)) {
  const code = fs.readFileSync(file, 'utf8');
  // The short names some files give a group of words: const st = (key, …) => i18n.t(`studio.${key}`, …)
  const short = [...code.matchAll(/const (\w+) = \((\w+)[^)]*\) => i18n\.t\(`([\w.]+)\.\$\{\2\}`/g)].map((m) => [m[1], `${m[3]}.`]);
  for (const [call, prefix] of [['i18n\\.t', ''], ...short]) {
    for (const m of code.matchAll(new RegExp(`(?<![\\w.])${call}\\(\\s*'([\\w.-]+)'\\s*[,)]`, 'g'))) {
      asked += 1;
      if (!has(prefix + m[1])) missing.push(`${path.relative(root, file)}: ${prefix}${m[1]}`);
    }
  }
}
assert.ok(asked > 700, `only ${asked} found: did the way of asking change?`);
assert.deepEqual(missing, []);
console.log(`${asked} words asked for by name, all there.`);
