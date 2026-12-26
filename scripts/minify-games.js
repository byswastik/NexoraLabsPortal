/**
 * Minifies the built-in games in dist/: each game's inline script and the shared game files.
 * Top-level names stay, because the shared files and the page talk through them.
 * Called after every copy of games into dist (vite build, then the SEO step).
 * NEXORA_READABLE_GAMES=1 skips it, for the CI job whose drivers read game internals.
 */
import fs from 'fs';
import path from 'path';
import { transformSync } from 'esbuild';

const MINIFY_OPTS = { minify: true, target: 'es2022', legalComments: 'none', charset: 'utf8' };

export function minifyGames(activeDir, sharedDir) {
  const inlineScript = /(<script>)([\s\S]*?)(<\/script>)/g;
  if (fs.existsSync(activeDir)) {
    for (const id of fs.readdirSync(activeDir)) {
      const file = path.join(activeDir, id, 'index.html');
      if (!fs.existsSync(file)) continue;
      const html = fs.readFileSync(file, 'utf8');
      const out = html.replace(inlineScript, (_, open, code, close) => {
        if (!code.trim()) return open + code + close;
        const min = transformSync(code, MINIFY_OPTS).code.trim();
        // a minified script must never close its own tag early
        return open + min.replace(/<\/script/gi, '<\\/script') + close;
      });
      fs.writeFileSync(file, out, 'utf8');
    }
  }
  if (fs.existsSync(sharedDir)) {
    for (const name of fs.readdirSync(sharedDir)) {
      const file = path.join(sharedDir, name);
      if (!name.endsWith('.js') || name.endsWith('.min.js') || !fs.statSync(file).isFile()) continue;
      fs.writeFileSync(file, transformSync(fs.readFileSync(file, 'utf8'), MINIFY_OPTS).code, 'utf8');
    }
  }
}

export function minifyGamesUnlessReadable(activeDir, sharedDir) {
  if (process.env.NEXORA_READABLE_GAMES === '1') return;
  minifyGames(activeDir, sharedDir);
}
