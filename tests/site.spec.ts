import { readFileSync, statSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const BASE = process.env.E2E_BASE_URL || 'http://127.0.0.1:4173';

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function waitForStudio(page: Page) {
  await page.waitForSelector('[data-testid="loop-canvas"]', { timeout: 20_000 });
  await page.waitForFunction(
    () => {
      const overlay = document.querySelector('.preview-shell .canvas-overlay');
      const record = document.querySelector('[data-testid="record-button"]');
      return !overlay && record && !(record as HTMLButtonElement).disabled;
    },
    null,
    { timeout: 30_000 },
  );
}

async function pauseAndSeek(page: Page, seconds: number) {
  const playButton = page.getByTestId('play-button');
  if ((await playButton.getAttribute('aria-label')) === 'Pausar prévia') {
    await playButton.click();
    await page.waitForTimeout(80);
  }
  await page.locator('.timeline').evaluate((el, value) => {
    const input = el as HTMLInputElement;
    input.value = String(value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, seconds);
  await page.waitForTimeout(200);
}

test.describe('marcelao.dev landing', () => {
  test('renders the full offer, live 3D hero, socials and specimens without errors', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveTitle(/Marcelão Dev/);
    await expect(page.locator('h1')).toHaveText('Lançamentos que param o feed.');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');

    await page.waitForFunction(() => !document.querySelector('.hero-canvas-shell .canvas-overlay'), null, {
      timeout: 30_000,
    });
    const heroCanvas = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('.hero-canvas-shell canvas');
      return canvas ? { width: canvas.width, height: canvas.height } : null;
    });
    expect(heroCanvas).toEqual({ width: 1080, height: 1920 });

    // Posters must actually load, not just sit as broken <img> tags.
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll<HTMLImageElement>('.specimen-media img')].every(
          (img) => img.complete && img.naturalWidth > 100,
        ),
      null,
      { timeout: 15_000 },
    );

    await expect(page.locator('.price-card')).toHaveCount(4);
    await expect(page.locator('.price-card.is-featured')).toContainText('US$ 950');
    await expect(page.locator('.price-card')).toContainText(['US$ 450', 'US$ 1.900', 'US$ 2.800']);
    await expect(page.locator('.price-card').last()).toContainText('a partir de');
    await expect(page.locator('.faq-item')).toHaveCount(9);
    await expect(page.locator('.nav-links a', { hasText: 'Jogo' })).toHaveAttribute('href', '/#jogo');
    await expect(page.locator('.game-promo a.btn')).toHaveAttribute('href', '/play/');
    await expect(page.locator('.specimen-downloads-links a')).toHaveCount(4);

    const socialLinks = page.locator('.connect-link');
    await expect(socialLinks).toHaveCount(9);
    const hrefs = await socialLinks.evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    expect(hrefs).toEqual(
      expect.arrayContaining([
        'https://www.youtube.com/@marcelao_dev',
        'https://marcelaodev.substack.com/',
        'https://www.tiktok.com/@marcelao_dev',
        'https://www.instagram.com/marcelao_dev',
        'https://www.twitch.tv/marcelao_dev',
        'https://www.linkedin.com/in/marcelobcortes/',
        'https://github.com/marcelaodev',
        'https://discord.gg/RJ9rdnnhqb',
        'https://chat.whatsapp.com/Ege14EtHEsF9AMMprSQBhN',
      ]),
    );

    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      height: document.documentElement.scrollHeight,
    }));
    expect(layout.overflow).toBe(0);
    expect(layout.height).toBeGreaterThan(3500);
    expect(errors).toEqual([]);
  });

  test('nav anchor scrolls to pricing and pricing CTA carries the package', async ({ page }) => {
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('.nav-links a', { hasText: 'Preços' }).click();
    await expect(page).toHaveURL(/#pricing$/);
    await expect
      .poll(async () => page.evaluate(() => Math.round(document.getElementById('pricing')!.getBoundingClientRect().top)), {
        timeout: 5_000,
      })
      .toBeLessThan(140);

    await page.locator('.price-card.is-featured a.price-cta').click();
    await expect(page).toHaveURL(/\/brief\?package=launch-loop$/);
    await expect(page.locator('input[name="package"][value="launch-loop"]')).toBeChecked();
  });

  test('FAQ items open and close', async ({ page }) => {
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    const second = page.locator('.faq-item').nth(1);
    await expect(second).not.toHaveAttribute('open', '');
    await second.locator('summary').click();
    await expect(second).toHaveAttribute('open', '');
    await expect(second.locator('.faq-answer')).toContainText('Nome e URL do produto');
  });
});

test.describe('Loop Studio', () => {
  test('edits copy, switches scene, palette and format, and re-renders the canvas', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${BASE}/studio`, { waitUntil: 'domcontentloaded' });
    await waitForStudio(page);
    await page.waitForTimeout(400);

    await pauseAndSeek(page, 3);
    const firstFrame = await page.getByTestId('loop-canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL());

    // Edit brand + headline. Rebuild is debounced, so wait for a new frame.
    const brandInput = page.locator('label.field', { hasText: 'Marca / produto' }).locator('input');
    await brandInput.fill('Órbita Labs');
    const headlineInput = page.locator('label.field', { hasText: 'Headline' }).locator('textarea');
    await headlineInput.fill('Novo release.\nSem drama.');
    await page.waitForTimeout(650);
    await pauseAndSeek(page, 3);
    const secondFrame = await page.getByTestId('loop-canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
    expect(secondFrame).not.toBe(firstFrame);
    expect(secondFrame.length).toBeGreaterThan(50_000);

    // Load a sample scene; it swaps copy + palette while keeping the current format.
    await page.locator('.scene-option', { hasText: 'Kinetic Grid' }).click();
    await expect(headlineInput).toHaveValue('Novo release.\nZero drama.');
    await expect(page.locator('.scene-option.is-active')).toContainText('Kinetic Grid');
    await expect(page.locator('.palette-row .swatch.is-active')).toHaveAttribute('aria-label', 'Paleta Cítrico');
    await page.waitForTimeout(650);
    await pauseAndSeek(page, 3);

    // Switch format to 16:9 and confirm the actual canvas buffer changes.
    await page.locator('.format-option', { hasText: '16:9' }).click();
    await page.waitForFunction(
      () => {
        const c = document.querySelector<HTMLCanvasElement>('[data-testid="loop-canvas"]');
        return c?.width === 1280 && c?.height === 720;
      },
      null,
      { timeout: 10_000 },
    );
    await expect(page.locator('.export-summary')).toContainText('1280×720');
    await expect(page.locator('.stage-toolbar')).toContainText('16:9');

    // Palette switch.
    await page.locator('.swatch[aria-label="Paleta Papel"]').click();
    await expect(page.locator('.palette-row .swatch.is-active')).toHaveAttribute('aria-label', 'Paleta Papel');

    // Transport controls.
    const playButton = page.getByTestId('play-button');
    await expect(playButton).toHaveAttribute('aria-label', /Pausar|Reproduzir/);
    const labelBefore = await page.locator('.time-label').textContent();
    if ((await playButton.getAttribute('aria-label')) === 'Reproduzir prévia') await playButton.click();
    await page.waitForTimeout(600);
    await expect(playButton).toHaveAttribute('aria-label', 'Pausar prévia');
    await playButton.click();
    await expect(playButton).toHaveAttribute('aria-label', 'Reproduzir prévia');
    const labelAfter = await page.locator('.time-label').textContent();
    expect(labelAfter).not.toBe(labelBefore);

    expect(errors).toEqual([]);
  });

  test('exports a real PNG poster and a 6-second video with soundtrack', async ({ page }, testInfo) => {
    const errors = collectErrors(page);
    await page.goto(`${BASE}/studio`, { waitUntil: 'domcontentloaded' });
    await waitForStudio(page);
    await page.waitForTimeout(300);
    await pauseAndSeek(page, 3.2);

    const posterPromise = page.waitForEvent('download', { timeout: 20_000 });
    await page.getByTestId('poster-button').click();
    const poster = await posterPromise;
    expect(poster.suggestedFilename()).toBe('marcelao-dev-poster-9x16.png');
    const posterPath = testInfo.outputPath('poster.png');
    await poster.saveAs(posterPath);
    expect(statSync(posterPath).size).toBeGreaterThan(50_000);
    const posterBytes = readFileSync(posterPath);
    expect([...posterBytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    // Record the full 6-second loop. MP4 (H.264/AAC) is preferred; WebM is the fallback.
    const downloadPromise = page.waitForEvent('download', { timeout: 35_000 });
    await page.getByTestId('record-button').click();
    await expect(page.locator('.btn-record')).toContainText('Gravando');
    const video = await downloadPromise;
    expect(video.suggestedFilename()).toMatch(/^marcelao-dev-loop-9x16\.(mp4|webm)$/);
    const videoPath = testInfo.outputPath(video.suggestedFilename());
    await video.saveAs(videoPath);
    expect(statSync(videoPath).size).toBeGreaterThan(300_000);

    const videoBytes = readFileSync(videoPath);
    if (video.suggestedFilename().endsWith('.mp4')) {
      expect(videoBytes.subarray(4, 8).toString('ascii')).toBe('ftyp');
    } else {
      expect([...videoBytes.subarray(0, 4)]).toEqual([0x1a, 0x45, 0xdf, 0xa3]);
    }

    await expect(page.locator('.export-status')).toContainText('trilha sonora inclusa');
    await expect(page.locator('.export-status')).toContainText('Baixar de novo');
    await expect(page.locator('.btn-record')).toContainText('Gravar loop de 6s');
    expect(errors).toEqual([]);
  });
});

test.describe('project brief', () => {
  test('validates, prepares a copyable brief and preselects the package from the URL', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${BASE}/brief?package=launch-kit`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('input[name="package"][value="launch-kit"]')).toBeChecked();

    await page.getByTestId('brief-submit').click();
    await expect(page.locator('.field-error')).toHaveCount(5);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('productName');

    await page.locator('#productName').fill('Pulseboard');
    await page.locator('#productUrl').fill('https://pulseboard.app');
    await page.locator('#productDescription').fill('Um changelog hospedado que transforma releases do GitHub em posts prontos.');
    await page.locator('#keyMessage').fill('Novo release. Zero drama.');
    await page.locator('#launchDate').fill('2027-01-20');
    await page.locator('#notes').fill('Laranja #FF6B1A e azul #2F9BFF');
    await page.locator('#name').fill('Marcelo');
    await page.locator('#email').fill('marcelo@example.com');
    await page.getByTestId('brief-submit').click();

    const result = page.getByTestId('brief-result');
    await expect(result).toBeVisible();
    await expect(result).toContainText('Seu briefing está pronto');
    const preview = page.getByTestId('brief-preview');
    const previewText = await preview.inputValue();
    expect(previewText).toContain('BRIEFING — MARCELÃO DEV');
    expect(previewText).toContain('Pacote: Launch Kit (US$ 1.900)');
    expect(previewText).toContain('Nome: Pulseboard');
    expect(previewText).toContain('Precisa comunicar: Novo release. Zero drama.');
    expect(previewText).toContain('Marcelo · marcelo@example.com');

    const mailto = await page.getByTestId('brief-mailto').getAttribute('href');
    expect(mailto).toMatch(/^mailto:marcelobcortes@gmail\.com\?subject=/);
    expect(mailto).toContain(encodeURIComponent('Pulseboard'));
    expect(mailto).toContain(encodeURIComponent('BRIEFING — MARCELÃO DEV'));

    await page.getByTestId('brief-copy').click();
    await page.getByRole('button', { name: /Editar briefing/ }).click();
    await expect(page.getByTestId('brief-form')).toBeVisible();
    await expect(page.locator('#productName')).toHaveValue('Pulseboard');
    expect(errors).toEqual([]);
  });
});

test.describe('errors and legacy routes', () => {
  test('renders a localized 404 for unknown client-side routes', async ({ page }) => {
    await page.goto(`${BASE}/pagina-que-nao-existe`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText('Esse loop não existe.');
    await expect(page.getByRole('link', { name: /Voltar para o início/ })).toBeVisible();
  });

  test('keeps the old study guide, blog redirect, agenda and pricing PDFs reachable', async ({ page, request }) => {
    const trilha = await request.get(`${BASE}/trilha/`);
    expect(trilha.status()).toBe(200);
    expect(await trilha.text()).toContain('Trilha de Estudos');

    const blog = await request.get(`${BASE}/blog/`);
    expect(blog.status()).toBe(200);
    expect(await blog.text()).toContain('marcelaodev.substack.com');

    const agenda = await request.get(`${BASE}/agenda-posts.html`);
    expect(agenda.status()).toBe(200);
    expect(await agenda.text()).toContain('Agenda de Posts');

    const pdf = await request.get(`${BASE}/assets/pricing.pdf`);
    expect(pdf.status()).toBe(200);
    expect((await pdf.body()).subarray(0, 4).toString('ascii')).toBe('%PDF');

    for (const file of ['orbit-9x16.mp4', 'kinetic-9x16.mp4', 'ribbon-9x16.mp4', 'launch-video-9x16.mp4']) {
      const video = await request.get(`${BASE}/demos/${file}`);
      expect(video.status()).toBe(200);
      expect(video.headers()['content-type']).toContain('video/mp4');
      expect((await video.body()).subarray(4, 8).toString('ascii')).toBe('ftyp');
    }

    const play = await request.get(`${BASE}/play/`);
    expect(play.status()).toBe(200);
    expect(await play.text()).toContain('Marcelão Dev');

    // Root index is now the new SPA, not the old linktree.
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toHaveText('Lançamentos que param o feed.');
  });
});

test.describe('Orbit Lock game', () => {
  test('starts, scores a timed hit, pauses and resumes', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${BASE}/play/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => document.querySelector('[data-testid="game-stage"]')?.getAttribute('data-ready') === 'true',
      null,
      { timeout: 30_000 },
    );
    await expect(page).toHaveTitle(/Orbit Lock/);
    await expect(page.getByTestId('game-start-screen')).toBeVisible();
    await expect(page.getByTestId('game-start')).toHaveText(/Jogar/);
    await expect(page.locator('.play-footer')).toContainText('marcelão.dev');

    await page.getByTestId('game-start').click();
    await expect(page.getByTestId('game-stage')).toHaveAttribute('data-phase', 'playing');
    await expect(page.getByTestId('game-hud')).toBeVisible();
    await expect(page.getByTestId('hud-score')).toHaveText('0');

    // The satellite starts at angle 0 and reaches the opposite arc around t≈2.03s.
    await page.waitForTimeout(2020);
    await page.getByTestId('game-tap').click({ position: { x: 120, y: 260 } });
    await expect(page.getByTestId('hud-score')).not.toHaveText('0');
    const score = Number(await page.getByTestId('hud-score').innerText());
    expect(score).toBeGreaterThanOrEqual(1);
    await expect(page.getByTestId('game-toast')).toContainText(/PERFEITO|\+1/);

    await page.waitForTimeout(350);
    await page.keyboard.press('p');
    await expect(page.getByTestId('game-stage')).toHaveAttribute('data-phase', 'paused');
    await expect(page.getByTestId('game-pause-screen')).toBeVisible();
    await page.getByTestId('game-resume').click();
    await expect(page.getByTestId('game-stage')).toHaveAttribute('data-phase', 'playing');
    expect(errors).toEqual([]);
  });

  test('three quick misses end the run and the game-over screen links to Loop Studio', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${BASE}/play/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => document.querySelector('[data-testid="game-stage"]')?.getAttribute('data-ready') === 'true',
      null,
      { timeout: 30_000 },
    );
    await page.getByTestId('game-start').click();
    await expect(page.getByTestId('game-stage')).toHaveAttribute('data-phase', 'playing');

    for (let i = 0; i < 3; i += 1) {
      await page.getByTestId('game-tap').click({ position: { x: 90, y: 280 } });
      await page.waitForTimeout(90);
    }
    await expect(page.getByTestId('game-stage')).toHaveAttribute('data-phase', 'over');
    const over = page.getByTestId('game-over-screen');
    await expect(over).toBeVisible();
    await expect(over).toContainText(/fim de jogo/i);
    await expect(page.getByTestId('game-final-score')).toHaveText('0');
    await expect(page.getByTestId('game-studio-link')).toHaveAttribute('href', '/studio/');

    await page.getByTestId('game-restart').click();
    await expect(page.getByTestId('game-stage')).toHaveAttribute('data-phase', 'playing');
    await page.getByTestId('game-pause').click();
    await expect(page.getByTestId('game-pause-screen')).toBeVisible();
    await page.getByTestId('game-restart-paused').click();
    await expect(page.getByTestId('game-stage')).toHaveAttribute('data-phase', 'playing');
    expect(errors).toEqual([]);
  });
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('landing and studio fit a phone viewport and the mobile menu navigates', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.querySelector('.hero-canvas-shell .canvas-overlay'), null, {
      timeout: 30_000,
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await expect(page.locator('.nav-menu-btn')).toBeVisible();
    await page.locator('.nav-menu-btn').click();
    await expect(page.locator('#primary-mobile-menu')).toBeVisible();
    await page.locator('#primary-mobile-menu a', { hasText: 'Preços' }).click();
    await expect(page).toHaveURL(/#pricing$/);
    await expect(page.locator('#primary-mobile-menu')).toHaveCount(0);

    await page.goto(`${BASE}/studio`, { waitUntil: 'domcontentloaded' });
    await waitForStudio(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await expect(page.getByTestId('record-button')).toBeVisible();
    const shell = await page.locator('.preview-shell').boundingBox();
    expect(shell?.width).toBeGreaterThan(180);
    expect(shell?.width).toBeLessThanOrEqual(390);

    // Orbit Lock fills the phone viewport and starts with a tap.
    await page.goto(`${BASE}/play/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => document.querySelector('[data-testid="game-stage"]')?.getAttribute('data-ready') === 'true',
      null,
      { timeout: 30_000 },
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    const stage = await page.getByTestId('game-stage').boundingBox();
    expect(Math.round(stage?.width ?? 0)).toBe(390);
    expect(Math.round(stage?.height ?? 0)).toBe(844);
    await page.getByTestId('game-start').tap();
    await expect(page.getByTestId('game-stage')).toHaveAttribute('data-phase', 'playing');
    await expect(page.getByTestId('game-hud')).toBeVisible();
    expect(errors).toEqual([]);
  });
});
