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

      // Copy sw.js and offline.html to dist/
      for (const file of ['sw.js', 'offline.html']) {
        const src = path.resolve(rootDir, file);
        const dest = path.resolve(distDir, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, dest);
        }
      }

      // Recursively copy games/active and games/shared into dist/games/
      const gamesSrc = path.resolve(rootDir, 'games');
      const gamesDest = path.resolve(distDir, 'games');
      if (fs.existsSync(gamesSrc)) {
        fs.cpSync(gamesSrc, gamesDest, { recursive: true, force: true });
      }
    }
  };
}

export default defineConfig({
  root: '.',
  publicDir: 'public', // Use public as public assets directory
  plugins: [copyStaticGamesAndSwPlugin()],
  build: {
    outDir: 'dist',
    minify: 'esbuild',
    cssMinify: true,
    emptyOutDir: true,
    target: 'es2020',
    rollupOptions: {
      input: {
        main: './index.html'
      },
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) return 'vendor';
          if (id.includes('/metadata/')) return 'metadata';
          if (id.includes('/pages/GamePlayer')) return 'view-player';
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
