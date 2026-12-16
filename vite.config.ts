import { copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * GitHub Pages serves 404.html for unknown paths. Copying the SPA shell there lets
 * deep links such as /studio and /brief boot the router on a hard refresh.
 */
function spaFallback(): Plugin {
  return {
    name: 'marcelao-spa-fallback',
    apply: 'build',
    closeBundle() {
      const outDir = resolve(process.cwd(), 'dist');
      copyFileSync(resolve(outDir, 'index.html'), resolve(outDir, '404.html'));
    },
  };
}

export default defineConfig({
  plugins: [react(), spaFallback()],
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
