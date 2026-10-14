import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: 'public', // Use public as public assets directory
  build: {
    outDir: 'dist',
    minify: 'esbuild',
    cssMinify: true,
    emptyOutDir: true,
    target: 'esnext',
    modulePreload: {
      polyfill: true
    },
    rollupOptions: {
      input: {
        main: './index.html'
      },
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) return 'vendor';
          if (id.includes('/metadata/')) return 'metadata';
        },
        entryFileNames: 'assets/[name].[hash].js',
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]'
      }
    }
  },
  server: {
    port: 3000,
    open: true
  }
});
