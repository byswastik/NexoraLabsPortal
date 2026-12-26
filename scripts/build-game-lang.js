/**
 * Builds the word lists the games load (games/shared/lang/xx.js) from the plain
 * tables in scripts/game-lang/. Run it after changing a table:
 *   node scripts/build-game-lang.js          write the lists
 *   node scripts/build-game-lang.js --check  fail if they are out of date
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'scripts/game-lang');
const outDir = path.join(root, 'games/shared/lang');
export const GAME_LANGS = ['es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi'];

export function readTables() {
  const rows = new Map();
  const own = {};
  const problems = [];
  for (const file of fs.readdirSync(srcDir).filter((f) => f.endsWith('.txt')).sort()) {
    fs.readFileSync(path.join(srcDir, file), 'utf8').split('\n').forEach((line, i) => {
      if (!line.trim() || line.startsWith('//')) return;
      const at = `${file}:${i + 1}`;
      const cells = line.split(' | ').map((c) => c.trim());
      if (cells.length !== GAME_LANGS.length + 1) { problems.push(`${at} has ${cells.length} columns`); return; }
      const [en, ...out] = cells;
      // French puts a space before : ! ? and ;. It must not break there, or the mark starts a line.
      const fr = GAME_LANGS.indexOf('fr');
      out[fr] = out[fr].replace(/ ([:!?;»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
      out.forEach((t, n) => {
        if (!t) problems.push(`${at} ${GAME_LANGS[n]} is empty`);
        const slots = (s) => (s.match(/\{\d\}/g) || []).sort().join();
        if (slots(en) !== slots(t)) problems.push(`${at} ${GAME_LANGS[n]} has other {n} words than the English`);
        const figures = (s) => (s.match(/#/g) || []).length;
        if (figures(t) > figures(en)) problems.push(`${at} ${GAME_LANGS[n]} asks for more numbers than the English has`);
      });
      const game = file.replace(/\.txt$/, '');
      if (!rows.has(en)) rows.set(en, { out, game });
      // The same English can mean two things: the second game keeps its own words
      else if (rows.get(en).game === game) problems.push(`${at} "${en}" is there twice`);
      else if (rows.get(en).out.join() !== out.join()) (own[game] ??= new Map()).set(en, out);
    });
  }
  return { rows, own, problems };
}

export function buildLists() {
  const { rows, own, problems } = readTables();
  const lists = {};
  GAME_LANGS.forEach((lang, n) => {
    const words = {};
    rows.forEach((r, en) => { words[en] = r.out[n]; });
    const mine = Object.fromEntries(Object.entries(own).map(([game, m]) => [game, Object.fromEntries([...m].map(([en, out]) => [en, out[n]]))]));
    lists[lang] = `/* Built by scripts/build-game-lang.js. Change the tables in scripts/game-lang instead. */\nwindow.NexoraLang && window.NexoraLang.add(${JSON.stringify(words, null, 0).replace(/","/g, '",\n"')}, ${JSON.stringify(mine)});\n`;
  });
  return { lists, problems, count: rows.size };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { lists, problems, count } = buildLists();
  const check = process.argv.includes('--check');
  if (!check) fs.mkdirSync(outDir, { recursive: true });
  for (const [lang, text] of Object.entries(lists)) {
    const file = path.join(outDir, `${lang}.js`);
    if (!check) fs.writeFileSync(file, text);
    else if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) problems.push(`games/shared/lang/${lang}.js is out of date`);
  }
  problems.forEach((p) => console.error(p));
  console.log(`${count} game lines in ${GAME_LANGS.length} languages`);
  if (problems.length) process.exit(1);
}
