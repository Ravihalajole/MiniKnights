import { fileURLToPath } from 'node:url';

const sharedIndex = fileURLToPath(new URL('../shared/src/index.ts', import.meta.url));

export default {
  base: './',
  resolve: {
    alias: {
      '@shared': sharedIndex,
    },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: {
      '/ws': { target: 'ws://127.0.0.1:8080', ws: true },
      '/health': { target: 'http://127.0.0.1:8080' },
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 2000,
  },
};
