/**
 * Builds the ready-to-post launch bundle video:
 *   cover card (2.8s) → Orbit loop → Kinetic Grid loop → Ribbon loop → end card (3.4s)
 * = ~24s, 1080×1920, H.264/AAC.
 *
 * Also renders cover.png and end-card.png (usable as carousel slides).
 *
 * Requires: built site + preview server (auto-started if missing), Chrome (Playwright), ffmpeg.
 * Output: docs/launch-bundle/launch-video-9x16.mp4, cover.png, end-card.png
 *         public/demos/launch-video-9x16.mp4
 */
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.EXPORT_BASE_URL || 'http://127.0.0.1:4173';
const bundleDir = resolve(root, 'docs/launch-bundle');
const publicDemos = resolve(root, 'public/demos');
mkdirSync(bundleDir, { recursive: true });

function findFfmpeg() {
  const candidates = [
    process.env.FFMPEG_BIN,
    '/opt/homebrew/Cellar/ffmpeg-full/9.1/bin/ffmpeg',
    '/opt/homebrew/bin/ffmpeg',
    'ffmpeg',
  ].filter(Boolean);
  for (const bin of candidates) {
    try {
      execFileSync(bin, ['-version'], { stdio: 'pipe' });
      return bin;
    } catch {
      // try next
    }
  }
  throw new Error('ffmpeg not found. Set FFMPEG_BIN to a working ffmpeg binary.');
}

function run(bin, args) {
  execFileSync(bin, args, { stdio: 'pipe' });
}

async function isUp(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return response.ok;
  } catch {
    return false;
  }
}

const LOGO = `<svg width="84" height="84" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="2" y="16" width="14" height="14" rx="3.6" fill="#2F9BFF"/>
  <path d="M10.6 19.2 6.1 23l4.5 3.8" stroke="#08090B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="16" y="2" width="14" height="14" rx="3.6" fill="#FF6B1A"/>
  <path d="M21.4 5.2 25.9 9l-4.5 3.8" stroke="#08090B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const sharedCss = `
  @font-face { font-family: 'Space Grotesk'; src: url('/fonts/SpaceGrotesk-Regular.ttf') format('truetype'); font-weight: 400; }
  @font-face { font-family: 'Space Grotesk'; src: url('/fonts/SpaceGrotesk-Medium.ttf') format('truetype'); font-weight: 500; }
  @font-face { font-family: 'Space Grotesk'; src: url('/fonts/SpaceGrotesk-Bold.ttf') format('truetype'); font-weight: 600 800; }
  @font-face { font-family: 'JetBrains Mono'; src: url('/fonts/JetBrainsMono-Medium.ttf') format('truetype'); font-weight: 400 700; }
  @font-face { font-family: 'Instrument Serif'; src: url('/fonts/InstrumentSerif-Italic.ttf') format('truetype'); font-weight: 400; font-style: italic; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1080px; height: 1920px; overflow: hidden; background: #07080A; }
  body { font-family: 'Space Grotesk', sans-serif; color: #F5F2E9; -webkit-font-smoothing: antialiased; }
  .card { position: relative; width: 1080px; height: 1920px; overflow: hidden; padding: 88px 84px 78px; display: flex; flex-direction: column;
    background:
      radial-gradient(ellipse 62% 42% at 92% 4%, rgba(255,107,26,.28), transparent 62%),
      radial-gradient(ellipse 62% 42% at 2% 96%, rgba(47,155,255,.24), transparent 62%),
      #07080A; }
  .grid { position: absolute; inset: 0; opacity: .5; pointer-events: none;
    background-image: linear-gradient(rgba(245,242,233,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(245,242,233,.045) 1px, transparent 1px);
    background-size: 108px 108px;
    -webkit-mask-image: radial-gradient(ellipse at 50% 42%, black, transparent 78%);
    mask-image: radial-gradient(ellipse at 50% 42%, black, transparent 78%); }
  .topbar { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; }
  .brandrow { display: flex; align-items: center; gap: 20px; }
  .brandname { font-size: 42px; font-weight: 700; letter-spacing: -1.8px; }
  .brandname span { color: #FF6B1A; }
  .topmeta { font-family: 'JetBrains Mono', monospace; font-size: 22px; letter-spacing: 4px; text-transform: uppercase; color: #9A9EA5; text-align: right; line-height: 1.5; }
  .kicker { position: relative; z-index: 2; display: inline-flex; align-items: center; gap: 16px; margin-top: 54px; font-family: 'JetBrains Mono', monospace; font-size: 24px; letter-spacing: 5px; text-transform: uppercase; color: #FF6B1A; }
  .kicker::before { content: ''; width: 14px; height: 14px; border-radius: 50%; background: #FF6B1A; box-shadow: 0 0 26px rgba(255,107,26,.8); }
  h1 { position: relative; z-index: 2; margin-top: 28px; font-size: 132px; line-height: .9; letter-spacing: -6px; font-weight: 700; }
  h1 em { display: block; margin-top: 8px; font-family: 'Instrument Serif', serif; font-style: italic; font-weight: 400; font-size: 152px; line-height: .86; letter-spacing: -3px; color: #FF6B1A; }
  .lead { position: relative; z-index: 2; margin-top: 30px; max-width: 900px; font-size: 35px; line-height: 1.36; color: #D6D3CA; letter-spacing: -0.6px; }
  .lead strong { color: #F5F2E9; font-weight: 600; }
  .visual { position: relative; z-index: 2; margin-top: 26px; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
  .visual-frame { position: relative; width: 660px; height: 660px; border-radius: 48px; overflow: hidden; border: 2px solid rgba(245,242,233,.18); box-shadow: 0 60px 140px rgba(0,0,0,.65), 0 0 0 14px rgba(245,242,233,.03); transform: rotate(-1.2deg); }
  .visual-frame img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tag { position: absolute; z-index: 3; font-family: 'JetBrains Mono', monospace; font-size: 22px; letter-spacing: 2px; text-transform: uppercase; padding: 16px 26px; border-radius: 999px; background: #FF6B1A; color: #130805; font-weight: 600; box-shadow: 0 18px 50px rgba(255,107,26,.35); }
  .tag-a { top: 112px; right: 66px; transform: rotate(5deg); }
  .tag-b { bottom: 112px; left: 46px; transform: rotate(-4deg); background: #0D0F13; color: #F5F2E9; border: 2px solid rgba(245,242,233,.22); box-shadow: 0 18px 40px rgba(0,0,0,.4); }
  .bottombar { position: relative; z-index: 2; margin-top: 22px; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
  .cta-pill { display: inline-flex; align-items: center; gap: 18px; padding: 26px 40px; border-radius: 999px; background: #FF6B1A; color: #130805; font-size: 36px; font-weight: 700; letter-spacing: -1px; white-space: nowrap; box-shadow: 0 22px 60px rgba(255,107,26,.35); }
  .bottombar small { font-family: 'JetBrains Mono', monospace; font-size: 20px; letter-spacing: 2.2px; text-transform: uppercase; color: #9A9EA5; line-height: 1.6; text-align: right; }
  .mono-foot { position: relative; z-index: 2; margin-top: 30px; display: flex; justify-content: space-between; font-family: 'JetBrains Mono', monospace; font-size: 21px; letter-spacing: 3px; text-transform: uppercase; color: #6F747C; }
`;

const coverHtml = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${sharedCss}</style></head><body>
<div class="card">
  <div class="grid"></div>
  <div class="topbar">
    <div class="brandrow">${LOGO}<div class="brandname">marcelão<span>.dev</span></div></div>
    <div class="topmeta">Engenharia criativa<br>para lançamentos</div>
  </div>
  <div class="kicker">Loops de lançamento em 3D</div>
  <h1>Lançamentos que <em>param o feed.</em></h1>
  <p class="lead"><strong>6 segundos</strong> em Three.js com trilha sonora, tipografia cinética e todos os formatos. Primeiro corte em 48h, sem reunião obrigatória.</p>
  <div class="visual">
    <div class="visual-frame"><img src="/demos/orbit.png" alt=""></div>
    <span class="tag tag-a">6.0s</span>
    <span class="tag tag-b">9:16 · 1:1 · 16:9</span>
  </div>
  <div class="bottombar">
    <div class="cta-pill">Crie o seu grátis <span>→</span></div>
    <small>marcelao.dev/studio<br>sem cadastro · sem marca d'água</small>
  </div>
</div>
</body></html>`;

const endHtml = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${sharedCss}</style></head><body>
<div class="card" style="align-items:flex-start;">
  <div class="grid"></div>
  <div class="topbar" style="width:100%;">
    <div class="brandrow">${LOGO}<div class="brandname">marcelão<span>.dev</span></div></div>
    <div class="topmeta">loop studio<br>grátis</div>
  </div>
  <div class="kicker" style="margin-top:150px;">Agora é a sua vez</div>
  <h1 style="font-size:150px;">Crie o seu loop <em style="font-size:178px;">em 1 minuto.</em></h1>
  <p class="lead" style="font-size:44px; max-width: 860px; margin-top: 46px;">Digite o texto, escolha a cena, grave. Tudo roda no seu navegador — <strong>sem cadastro</strong>, <strong>sem upload</strong> e <strong>sem marca d'água</strong>.</p>
  <div class="visual" style="flex: 0 0 auto; margin-top: 70px; align-items: stretch;">
    <div style="width:100%; padding: 44px 46px; border-radius: 44px; border: 2px solid rgba(245,242,233,.16); background: rgba(15,17,22,.8); display:flex; flex-direction:column; gap: 22px; box-shadow: 0 40px 100px rgba(0,0,0,.45);">
      <div style="font-family:'JetBrains Mono',monospace; font-size:22px; letter-spacing:3px; text-transform:uppercase; color:#9A9EA5;">Loop Studio · grátis</div>
      <div style="display:flex; align-items:center; justify-content:space-between; gap:24px;">
        <div style="font-size:74px; font-weight:700; letter-spacing:-3.5px;">marcelao.dev<span style="color:#FF6B1A;">/studio</span></div>
        <div style="width:104px; height:104px; border-radius:50%; background:#FF6B1A; color:#130805; display:grid; place-items:center; font-size:58px; font-weight:700; flex-shrink:0;">→</div>
      </div>
      <div style="height:2px; background: rgba(245,242,233,.12); margin-top: 6px;"></div>
      <div style="display:flex; justify-content:space-between; gap:20px; font-family:'JetBrains Mono',monospace; font-size:23px; letter-spacing:2px; text-transform:uppercase; color:#D6D3CA;">
        <span>3 cenas</span><span>6 paletas</span><span>MP4 + trilha</span><span>3 formatos</span>
      </div>
    </div>
  </div>
  <div class="bottombar" style="margin-top: 60px;">
    <div style="display:inline-flex; align-items:center; gap:18px; padding: 28px 42px; border-radius: 999px; border: 2px solid rgba(245,242,233,.22); font-size: 36px; font-weight: 600; letter-spacing:-.8px;">Quer sob medida? <span style="color:#FF6B1A;">marcelao.dev/brief</span></div>
  </div>
  <div class="mono-foot" style="width:100%; margin-top:auto;"><span>Feito com Three.js + Web Audio</span><span>Sem banco de imagens</span></div>
</div>
</body></html>`;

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

const ffmpeg = findFfmpeg();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });

  for (const [name, html] of [
    ['cover', coverHtml],
    ['end-card', endHtml],
  ]) {
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
              }),
        ),
      );
    });
    await page.waitForTimeout(350);
    const target = resolve(bundleDir, `${name}.png`);
    await page.screenshot({ path: target, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
    console.log(`rendered ${target}`);
  }
  await page.close();

  const tmp = mkdtempSync(resolve(tmpdir(), 'marcelao-launch-'));
  const segments = [];
  const encodeCommon = [
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '19',
    '-r',
    '30',
    '-g',
    '60',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-movflags',
    '+faststart',
    '-video_track_timescale',
    '15360',
  ];

  const buildCardSegment = (image, duration, output) => {
    run(ffmpeg, [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-loop',
      '1',
      '-framerate',
      '30',
      '-t',
      String(duration),
      '-i',
      image,
      '-f',
      'lavfi',
      '-t',
      String(duration),
      '-i',
      'anullsrc=channel_layout=stereo:sample_rate=48000',
      '-vf',
      'scale=1080:1920,format=yuv420p',
      ...encodeCommon,
      '-shortest',
      output,
    ]);
    segments.push(output);
  };

  const buildClipSegment = (clip, output) => {
    run(ffmpeg, [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-i',
      clip,
      '-vf',
      'fps=30,scale=1080:1920:flags=lanczos,format=yuv420p',
      ...encodeCommon,
      '-shortest',
      output,
    ]);
    segments.push(output);
  };

  buildCardSegment(resolve(bundleDir, 'cover.png'), 2.8, resolve(tmp, 'seg0.mp4'));
  buildClipSegment(resolve(publicDemos, 'orbit-9x16.mp4'), resolve(tmp, 'seg1.mp4'));
  buildClipSegment(resolve(publicDemos, 'kinetic-9x16.mp4'), resolve(tmp, 'seg2.mp4'));
  buildClipSegment(resolve(publicDemos, 'ribbon-9x16.mp4'), resolve(tmp, 'seg3.mp4'));
  buildCardSegment(resolve(bundleDir, 'end-card.png'), 3.4, resolve(tmp, 'seg4.mp4'));

  const listPath = resolve(tmp, 'list.txt');
  writeFileSync(listPath, segments.map((segment) => `file '${segment}'`).join('\n') + '\n');
  const finalTarget = resolve(bundleDir, 'launch-video-9x16.mp4');
  run(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', '-movflags', '+faststart', finalTarget]);
  copyFileSync(finalTarget, resolve(publicDemos, 'launch-video-9x16.mp4'));
  rmSync(tmp, { recursive: true, force: true });

  const size = statSync(finalTarget).size;
  console.log(`built ${finalTarget} (${(size / (1024 * 1024)).toFixed(1)} MB)`);
  if (!existsSync(resolve(publicDemos, 'launch-video-9x16.mp4'))) {
    throw new Error('Public launch video copy missing');
  }
} finally {
  await browser.close();
  if (server) server.kill('SIGTERM');
}
