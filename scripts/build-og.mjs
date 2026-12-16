/**
 * Scales docs/screenshots/og-source.png (1440×756, captured by scripts/capture-demos.mjs)
 * down to the 1200×630 Open Graph card at public/og.png.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, 'docs/screenshots/og-source.png');
const target = resolve(root, 'public/og.png');

if (!existsSync(source)) {
  console.error('Missing docs/screenshots/og-source.png. Run `npm run capture` first.');
  process.exit(1);
}

const candidates = [
  process.env.FFMPEG_BIN,
  '/opt/homebrew/Cellar/ffmpeg-full/9.1/bin/ffmpeg',
  'ffmpeg',
].filter(Boolean);

let done = false;
let lastError = '';
for (const bin of candidates) {
  try {
    execFileSync(bin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', source, '-vf', 'scale=1200:630', target], {
      stdio: 'pipe',
    });
    done = true;
    break;
  } catch (error) {
    lastError = error instanceof Error ? error.message : String(error);
  }
}

if (!done) {
  console.error('Could not build public/og.png with ffmpeg. Set FFMPEG_BIN to a working binary.\n' + lastError);
  process.exit(1);
}

console.log(`Wrote ${target} (${statSync(target).size} bytes)`);
