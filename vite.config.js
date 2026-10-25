import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

function copyStaticGamesAndSwPlugin() {
  return {
    name: 'copy-static-games-and-sw',
    closeBundle() {
      const rootDir = process.cwd();
      const distDir = path.resolve(rootDir, 'dist');
      if (!fs.existsSync(distDir)) return;

      // Copy offline.html to dist/
      const offlineSrc = path.resolve(rootDir, 'offline.html');
      const offlineDest = path.resolve(distDir, 'offline.html');
      if (fs.existsSync(offlineSrc)) {
        fs.copyFileSync(offlineSrc, offlineDest);
      }

      // Recursively copy games/active and games/shared into dist/games/
      const gamesSrc = path.resolve(rootDir, 'games');
      const gamesDest = path.resolve(distDir, 'games');
      if (fs.existsSync(gamesSrc)) {
        fs.cpSync(gamesSrc, gamesDest, { recursive: true, force: true });
      }

      // Copy sw.js and inject production hashed asset bundles into PRECACHE_SHELL
      const swSrc = path.resolve(rootDir, 'sw.js');
      const swDest = path.resolve(distDir, 'sw.js');
      if (fs.existsSync(swSrc)) {
        let swContent = fs.readFileSync(swSrc, 'utf8');
        const assetsDir = path.resolve(distDir, 'assets');
        if (fs.existsSync(assetsDir)) {
          // Strictly precache ONLY the core main entrypoint and main CSS!
          // Lazy route chunks (view-player, comp-palette, etc.) are fetched on-demand by SW fetch handler.
          const coreAssetFiles = fs.readdirSync(assetsDir)
            .filter(file => (file.startsWith('main.') && (file.endsWith('.js') || file.endsWith('.css'))) || file.startsWith('metadata.'))
            .map(file => `  '/assets/${file}',`);
          if (coreAssetFiles.length > 0) {
            swContent = swContent.replace(
              /(const PRECACHE_SHELL = \[\r?\n)/,
              `$1${coreAssetFiles.join('\n')}\n`
            );
          }
        }
        fs.writeFileSync(swDest, swContent, 'utf8');
      }
    }
  };
}

function mockApiEndpointsPlugin() {
  const handleTelemetry = (req, res, next) => {
    if (req.url === '/api/telemetry' && req.method === 'POST') {
      res.statusCode = 204;
      res.setHeader('Content-Type', 'text/plain');
      res.end();
      return;
    }
    next();
  };

  return {
    name: 'mock-api-endpoints',
    configureServer(server) {
      server.middlewares.use(handleTelemetry);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleTelemetry);
    }
  };
}

export default defineConfig({
  root: '.',
  publicDir: 'public', // Use public as public assets directory
  plugins: [copyStaticGamesAndSwPlugin(), mockApiEndpointsPlugin()],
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
          if (id.includes('node_modules')) return 'vendor';
          if (id.includes('/metadata/')) return 'metadata';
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
