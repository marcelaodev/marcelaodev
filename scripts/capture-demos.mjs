/**
 * Captures real poster frames from the built Loop Studio for the landing page
 * (`public/demos/*.png`), plus documentation screenshots.
 *
 * Usage:
 *   npm run build
 *   npm run preview -- --host 127.0.0.1 --port 4173   # in another terminal, or let this script start it
 *   npm run capture
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.CAPTURE_BASE_URL || 'http://127.0.0.1:4173';
const presets = ['orbit', 'kinetic', 'ribbon'];
const screenshotsDir = resolve(root, 'docs/screenshots');
const demosDir = resolve(root, 'public/demos');
mkdirSync(screenshotsDir, { recursive: true });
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
    // eslint-disable-next-line no-await-in-loop
    await new Promise((r) => setTimeout(r, 250));
    // eslint-disable-next-line no-await-in-loop
    if (await isUp(base)) break;
  }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function waitForCanvas(page) {
  await page.waitForSelector('[data-testid="loop-canvas"]', { timeout: 20000 });
  await page.waitForFunction(
    () => {
      const overlay = document.querySelector('.preview-shell .canvas-overlay');
      const button = document.querySelector('[data-testid="poster-button"]');
      return !overlay && button && !button.disabled;
    },
    null,
    { timeout: 30000 },
  );
}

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
    await waitForCanvas(page);
    await page.waitForTimeout(700);

    // Pause and move to a settled moment so posters are deterministic.
    const playButton = page.getByTestId('play-button');
    if ((await playButton.getAttribute('aria-label')) === 'Pausar prévia') {
      await playButton.click();
    }
    await page.waitForTimeout(120);
    await page.locator('.timeline').evaluate((el) => {
      el.value = '3.4';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(250);

    const downloadPromise = page.waitForEvent('download', { timeout: 20000 });
    await page.getByTestId('poster-button').click();
    const download = await downloadPromise;
    const target = resolve(demosDir, `${preset}.png`);
    await download.saveAs(target);
    console.log(`saved ${target}`);

    await page.screenshot({ path: resolve(screenshotsDir, `studio-${preset}.png`) });
  }

  // Landing page hero at 1440×1000.
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => {
      const overlay = document.querySelector('.hero-canvas-shell .canvas-overlay');
      return !overlay;
    },
    null,
    { timeout: 30000 },
  );
  await page.waitForTimeout(1700);
  await page.screenshot({ path: resolve(screenshotsDir, 'landing-hero.png') });
  await page.screenshot({ path: resolve(screenshotsDir, 'landing-full.png'), fullPage: true });
  console.log('saved landing screenshots');

  // Brief page.
  await page.goto(`${base}/brief`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: resolve(screenshotsDir, 'brief-page.png'), fullPage: true });
  console.log('saved brief screenshot');

  // OG image source at 1440×756 (scaled to 1200×630 by `npm run og` / ffmpeg).
  await page.setViewportSize({ width: 1440, height: 756 });
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.querySelector('.hero-canvas-shell .canvas-overlay'), null, {
    timeout: 30000,
  });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: resolve(screenshotsDir, 'og-source.png') });
  console.log('saved og-source screenshot');

  // Mobile checks.
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  await mobilePage.waitForFunction(() => !document.querySelector('.hero-canvas-shell .canvas-overlay'), null, {
    timeout: 30000,
  });
  await mobilePage.waitForTimeout(1500);
  await mobilePage.screenshot({ path: resolve(screenshotsDir, 'mobile-landing.png'), fullPage: false });
  await mobilePage.goto(`${base}/studio`, { waitUntil: 'domcontentloaded' });
  await waitForCanvas(mobilePage);
  await mobilePage.waitForTimeout(900);
  await mobilePage.screenshot({ path: resolve(screenshotsDir, 'mobile-studio.png'), fullPage: false });
  console.log('saved mobile screenshots');
  await mobile.close();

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

if (!existsSync(resolve(demosDir, 'orbit.png'))) {
  console.error('Expected poster captures in public/demos');
  process.exitCode = 1;
}
