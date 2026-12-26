import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { minifyGames } from './scripts/minify-games.js';

function copyStaticGamesAndSwPlugin() {
  return {
    name: 'copy-static-games-and-sw',
    apply: 'build',
    closeBundle() {
      const rootDir = process.cwd();
      const distDir = path.resolve(rootDir, 'dist');
      if (!fs.existsSync(distDir)) return;

      // Copy ONLY games/active and games/shared into dist/games/
      const activeSrc = path.resolve(rootDir, 'games/active');
      const activeDest = path.resolve(distDir, 'games/active');
      if (fs.existsSync(activeSrc)) {
        fs.cpSync(activeSrc, activeDest, { recursive: true, force: true });
      }
      const sharedSrc = path.resolve(rootDir, 'games/shared');
      const sharedDest = path.resolve(distDir, 'games/shared');
      if (fs.existsSync(sharedSrc)) {
        fs.cpSync(sharedSrc, sharedDest, { recursive: true, force: true });
      }

      // Ship the games minified, the same as the portal bundle: inline game scripts and shared
      // game files lose whitespace, comments and local names. Top-level names stay, because the
      // shared files and the page talk through them. NEXORA_READABLE_GAMES=1 keeps them readable
      // for the CI job whose test drivers read game internals.
      if (process.env.NEXORA_READABLE_GAMES !== '1') minifyGames(activeDest, sharedDest);

      // Copy sw.js and inject production hashed asset bundles into PRECACHE_SHELL
      const swSrc = path.resolve(rootDir, 'sw.js');
      const swDest = path.resolve(distDir, 'sw.js');
      if (fs.existsSync(swSrc)) {
        let swContent = fs.readFileSync(swSrc, 'utf8');
        const assetsDir = path.resolve(distDir, 'assets');
        if (fs.existsSync(assetsDir)) {
          // Precache all critical route chunks (main, metadata, view-player, view-home, etc.) so offline play never fails
          const assetNames = fs.readdirSync(assetsDir)
            .filter(file => (file.endsWith('.js') || file.endsWith('.css')) && !file.includes('.map'))
            .sort();
          const coreAssetFiles = assetNames.filter(file => !/^(locale-|Admin\.)/.test(file)).map(file => `  '/assets/${file}',`);
          // Strip unbundled dev paths from production sw.js
          swContent = swContent.replace(/\s*'\/(?:portal\/[^\r\n']+|styles\/[^\r\n']+)',?/g, '');
          if (coreAssetFiles.length > 0) {
            swContent = swContent.replace(
              /(const PRECACHE_SHELL = \[\r?\n)/,
              `$1${coreAssetFiles.join('\n')}\n`
            );
          }
          const buildHash = crypto
            .createHash('sha256')
            .update(assetNames.join('|') + '|' + swContent)
            .digest('hex')
            .slice(0, 8);
          swContent = swContent.replace(
            /const SHELL_VERSION = '[^']+';/,
            `const SHELL_VERSION = 'v2.3.0-${buildHash}';`
          );
        }
        fs.writeFileSync(swDest, swContent, 'utf8');
      }
    }
  };
}

// Note: Production CSS uses standard <link rel="stylesheet"> (CSP-compliant; zero inline onload= handlers under script-src 'self')

function corsAssetHeadersPlugin() {
  const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.glb': 'model/gltf-binary',
    '.wasm': 'application/wasm',
    '.woff2': 'font/woff2',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.svg': 'image/svg+xml'
  };

  const handleCorsAssets = (req, res, next) => {
    const reqPath = (req.url || '').split('?')[0];
    if (
      reqPath.startsWith('/fonts/') ||
      reqPath.endsWith('.woff2') ||
      reqPath.startsWith('/vendor/') ||
      reqPath.endsWith('.glb') ||
      reqPath.endsWith('.mjs') ||
      reqPath.endsWith('.wasm')
    ) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      const origWriteHead = res.writeHead.bind(res);
      res.writeHead = function (...args) {
        res.setHeader('Access-Control-Allow-Origin', '*');
        return origWriteHead(...args);
      };
    }
    next();
  };

  // Serve sandboxed game HTML directly in Vite dev without /@vite/client injection (eliminates origin:null CORS errors)
  const handleRawGameFiles = (req, res, next) => {
    const reqPath = decodeURIComponent((req.url || '').split('?')[0]);
    if (req.method === 'GET' && (reqPath.startsWith('/games/active/') || reqPath.startsWith('/games/shared/'))) {
      const rootDir = process.cwd();
      const target = path.resolve(rootDir, reqPath.replace(/^\/+/, ''));
      const allowedRoot = path.resolve(rootDir, 'games');
      if (target.startsWith(allowedRoot + path.sep) && fs.existsSync(target) && fs.statSync(target).isFile()) {
        const ext = path.extname(target).toLowerCase();
        res.statusCode = 200;
        res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
        res.setHeader('Access-Control-Allow-Origin', '*');
        fs.createReadStream(target).pipe(res);
        return;
      }
    }
    next();
  };

  // Honest local Vite dev/preview fallback when Cloudflare Pages Functions are not attached
  const handleStaticApiFallback = (req, res, next) => {
    const reqPath = (req.url || '').split('?')[0];
    if (reqPath === '/api/run/start' && req.method === 'POST') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ ok: false, fallback: true, mode: 'vite-static-preview', runToken: null }));
      return;
    }
    next();
  };

  return {
    name: 'cors-asset-headers',
    configureServer(server) {
      server.middlewares.use(handleRawGameFiles);
      server.middlewares.use(handleStaticApiFallback);
      server.middlewares.use(handleCorsAssets);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleStaticApiFallback);
      server.middlewares.use(handleCorsAssets);
    }
  };
}

export default defineConfig({
  root: '.',
  publicDir: 'public', // Use public as public assets directory
  plugins: [copyStaticGamesAndSwPlugin(), corsAssetHeadersPlugin()],
  build: {
    outDir: 'dist',
    minify: 'esbuild',
    cssMinify: true,
    emptyOutDir: true,
    target: 'es2022',
    cssCodeSplit: true,
    modulePreload: {
      polyfill: true,
      resolveDependencies(filename, deps, { hostId, hostType }) {
        // DEF-BOOT-05: Strip heavy gameplay sandbox and modal chunks from initial HTML preload!
        // Only preload critical modules needed for the immediate catalog landing view.
        return deps.filter(dep => {
          const isUnneededPreload = dep.includes('view-player') ||
                                   dep.includes('comp-palette') ||
                                   dep.includes('comp-quests') ||
                                   dep.includes('view-legal');
          return !isUnneededPreload;
        });
      }
    },
    rollupOptions: {
      input: {
        main: './index.html'
      },
      output: {
        manualChunks: (id) => {
          if (id.includes('vite/preload-helper')) return 'shared-core';
          // Each language other than English is its own small file, fetched only by people who use it.
          const localeMatch = id.match(/\/portal\/utils\/locales\/([a-z-]+)\.js$/);
          if (localeMatch && localeMatch[1] !== 'en') return `locale-${localeMatch[1]}`;
          if (id.includes('node_modules')) return 'vendor';
          // The search and its words in nine languages: only for people who search
          if (/\/(?:utils\/fuzzySearch|metadata\/(?:search|small)-words)\.js$/.test(id)) return 'search';
          if (id.includes('/metadata/')) return 'metadata';
          if (
            (id.includes('/portal/utils/') && !id.includes('/utils/cryptoVerify') && !id.includes('/utils/challengeManager') && !id.includes('/utils/qr')) ||
            id.includes('/portal/config/') ||
            id.includes('/games/shared/protocol') ||
            id.includes('/components/Toast') ||
            id.includes('/components/GameCard') ||
            // Tiny, and read by the consent prompt on every page: keep it out of the player chunk.
            id.includes('/components/NetworkBanner') ||
            // Read by main and by several pages. Left alone, each would land in whichever page's chunk
            // comes first, and every other page would then fetch that whole page.
            id.includes('/creator/coverPack') ||
            id.includes('/shared/today-order') ||
            id.endsWith('/shared/builds.js') ||
            id.includes('/components/liveGames') ||
            id.includes('/creator/starters') ||
            id.includes('/components/DailyRow') ||
            id.includes('/components/nightBand') ||
            id.endsWith('/site.config.js')
          ) return 'shared-core';
          // The banner strip, read by the player and by three other pages
          if (id.includes('/components/SponsorSlot') || id.includes('/shared/sponsor-campaigns')) return 'comp-strip';
          // What the home page, the gallery and a made game's page have in common: cards, makers, the games API.
          if (/\/(?:portal\/creator\/(?:creatorCards|creatorGamePanel|creatorIdentity|gamesApi|following|makerNews|heldRecords|jamText|playedGames|localCards|toolLinks|starterPrompt|fileTypes|jamArt|crew)|shared\/(?:plain-line|jams))\.js$/.test(id)) return 'creator-core';
          if (id.includes('/pages/GamePlayer')) return 'view-player';
          if (id.includes('/pages/Home')) return 'view-home';
          if (id.includes('/pages/Legal')) return 'view-legal';
          if (id.includes('/components/CommandPalette')) return 'comp-palette';
          if (id.includes('/components/DailyQuestsModal')) return 'comp-quests';
        },
        entryFileNames: 'assets/[name].[hash].js',
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]'
      }
    }
  },
  server: {
    port: 3000,
    open: false
  }
});
