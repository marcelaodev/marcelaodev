/**
 * Exports three ready-to-post 9:16 demo loops (6 s, MP4 with synthesized soundtrack)
 * straight from the production Loop Studio UI, one per scene preset.
 *
 * Output: public/demos/{orbit,kinetic,ribbon}-9x16.mp4
 */
import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.EXPORT_BASE_URL || 'http://127.0.0.1:4173';
const presets = ['orbit', 'kinetic', 'ribbon'];
const demosDir = resolve(root, 'public/demos');
mkdirSync(demosDir, { recursive: true });

async function isUp(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return response.ok;
  } catch {
    return false;
  }
}

let server = null;
if (!(await isUp(base))) {
  console.log('Starting preview server…');
  server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173'], {
    cwd: root,
    stdio: 'ignore',
  });
  for (let i = 0; i < 40; i += 1) {
    await new Promise((r) => setTimeout(r, 250));
    if (await isUp(base)) break;
  }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  for (const preset of presets) {
    await page.goto(`${base}/studio?preset=${preset}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => {
        const overlay = document.querySelector('.preview-shell .canvas-overlay');
        const record = document.querySelector('[data-testid="record-button"]');
        return !overlay && record && !record.disabled;
      },
      null,
      { timeout: 30000 },
    );
    await page.waitForTimeout(450);

    // Sample copy loads in 1:1; switch to 9:16 for ready-to-post vertical exports.
    await page.locator('.format-option', { hasText: '9:16' }).click();
    await page.waitForFunction(
      () => {
        const c = document.querySelector('[data-testid="loop-canvas"]');
        return c?.width === 1080 && c?.height === 1920;
      },
      null,
      { timeout: 12000 },
    );
    await page.waitForTimeout(650);

    const downloadPromise = page.waitForEvent('download', { timeout: 35000 });
    await page.getByTestId('record-button').click();
    const download = await downloadPromise;
    const name = download.suggestedFilename();
    if (!name.endsWith('.mp4')) {
      throw new Error(`Expected an MP4 export in Chrome, got ${name}`);
    }
    const target = resolve(demosDir, `${preset}-9x16.mp4`);
    await download.saveAs(target);
    console.log(`exported ${target} (${(statSync(target).size / (1024 * 1024)).toFixed(1)} MB)`);
    await page.waitForTimeout(350);
  }

  if (errors.length > 0) {
    console.error('Page errors captured:\n' + errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('No page errors.');
  }
  await context.close();
} finally {
  await browser.close();
  if (server) server.kill('SIGTERM');
}
