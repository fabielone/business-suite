import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { offlineShell } from './offline-shell';

export default defineConfig(({ mode }) => ({
  base: process.env.VITE_SUITE_BASE || '/',
  plugins: [react(), ...(['desktop', 'desktop-demo'].includes(mode) ? [] : [offlineShell()])],
  build: {
    // Keep framework assets stable across operations releases and in the offline manifest.
    rollupOptions:
      mode === 'operations'
        ? {
            output: { manualChunks: { react: ['react', 'react-dom/client'] } },
          }
        : {},
    outDir: ['demo', 'desktop', 'desktop-demo', 'operations'].includes(mode)
      ? `dist-${mode}`
      : 'dist',
  },
  server: {
    host: '127.0.0.1',
    port: 5178,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4310',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 5178,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4310',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
}));
