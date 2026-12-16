import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * GitHub Pages has no server-side rewrites. Emitting the SPA shell as real files for
 * /studio/ and /brief/ gives those deep links a clean HTTP 200, while 404.html lets any
 * other client-side route (e.g. a typo URL) boot the router and render the localized 404.
 */
function githubPagesRoutes(): Plugin {
  return {
    name: 'marcelao-github-pages-routes',
    apply: 'build',
    closeBundle() {
      const outDir = resolve(process.cwd(), 'dist');
      const index = resolve(outDir, 'index.html');
      copyFileSync(index, resolve(outDir, '404.html'));
      for (const route of ['studio', 'brief', 'play']) {
        const dir = resolve(outDir, route);
        mkdirSync(dir, { recursive: true });
        copyFileSync(index, resolve(dir, 'index.html'));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), githubPagesRoutes()],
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
