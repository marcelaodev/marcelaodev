import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  build: {
    target: 'es2022',
    sourcemap: false,
    // Keep generated bundles separate from legacy files served from /assets (pricing PDFs).
    assetsDir: 'bundle',
    chunkSizeWarningLimit: 1200,
  },
});
