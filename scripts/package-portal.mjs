/**
 * Packages the standalone Orbit Lock build (dist-portal/) into a portal-ready zip:
 * public/downloads/orbit-lock-portal.zip
 *
 * Usage: npm run build:portal
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const portalDir = resolve(root, 'dist-portal');
const downloadsDir = resolve(root, 'public/downloads');
const zipPath = resolve(downloadsDir, 'orbit-lock-portal.zip');

if (!existsSync(portalDir)) {
  console.error('dist-portal not found. Run `vite build --config vite.portal.config.ts` first.');
  process.exit(1);
}

// Vite names the HTML entry after the input; keep the portal convention index.html.
const nested = resolve(portalDir, 'portal.html');
const indexFile = resolve(portalDir, 'index.html');
if (existsSync(nested) && !existsSync(indexFile)) renameSync(nested, indexFile);
if (!existsSync(indexFile)) {
  console.error('Could not find index.html / portal.html in dist-portal.');
  process.exit(1);
}

writeFileSync(
  resolve(portalDir, 'README.txt'),
  [
    'Orbit Lock — Marcelão Dev',
    '',
    'How to play: tap / click / press Space when the satellite crosses the orange arc.',
    'Perfect hits (center of the arc) are worth 2 points. Three misses end the run.',
    '',
    'Controls: pointer/touch, Space/Enter (lock), P or Esc (pause), Mute button top-right.',
    'Audio: synthesized with Web Audio after the first user gesture; respects mute + localStorage.',
    '',
    'Portal SDK hooks (auto-detected; no-op on the open web):',
    '  ?portal=crazygames  -> loads sdk.crazygames.com/crazygames-sdk-v3.js',
    '  ?portal=poki        -> loads game-cdn.poki.com/scripts/v2/poki-sdk.js',
    '  Or simply inject the SDK before this bundle: window.CrazyGames.SDK / window.PokiSDK',
    'Hooks used: init, loadingStart/loadingStop, gameplayStart/gameplayStop,',
    'happyTime, commercialBreak (on replay).',
    '',
    'Built with Three.js + Web Audio. Original art, code and sound. No external ads, no tracking.',
    'More: https://marcelao.dev/play/',
    '',
  ].join('\n'),
);

mkdirSync(downloadsDir, { recursive: true });
// Never update an old archive in place: stale hashed bundles would linger in the zip.
rmSync(zipPath, { force: true });
try {
  execFileSync('zip', ['-r', '-q', '-X', zipPath, '.'], { cwd: portalDir, stdio: 'pipe' });
} catch (error) {
  console.error('zip failed:', error instanceof Error ? error.message : error);
  process.exit(1);
}

const files = readdirSync(portalDir, { recursive: true });
let total = 0;
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else total += statSync(full).size;
  }
};
walk(portalDir);
console.log(`Packaged ${files.length} entries (${(total / 1024).toFixed(0)} KB uncompressed)`);
console.log(`Wrote ${zipPath} (${(statSync(zipPath).size / 1024).toFixed(0)} KB)`);
