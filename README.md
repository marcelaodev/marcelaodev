# marcelao.dev

Personal site and creative-engineering studio of **Marcelão Dev** — a software engineer who builds 3D launch loops, live WebGL and useful tools for dev tools & SaaS.

The site does three jobs at once:

1. **Positions the offer** — productized 3D launch-loop packages (Spec Loop, Launch Loop, Launch Kit, WebGL Hero) with fixed scope and async process.
2. **Ships a free lead magnet** — **Loop Studio** (`/studio`): a browser tool that turns a few lines of copy into a 6-second 3D loop with a synthesized soundtrack and exports it as MP4/WebM + PNG poster. Everything renders locally; nothing is uploaded.
3. **Keeps the audience connected** — all existing social channels (YouTube, Substack, TikTok, Instagram, Twitch, LinkedIn, GitHub, Discord, WhatsApp) plus the legacy `/trilha/`, `/blog/`, `/agenda-posts.html` and `/assets/*.pdf` URLs.

## Stack

- **Vite + React 19 + TypeScript**
- **Three.js** (PBR materials, PMREM studio lighting, custom GLSL background) + **troika-three-text** for SDF typography
- **Web Audio API** for the generative 120 BPM soundtrack (`src/audio/soundtrack.ts`)
- **MediaRecorder + canvas.captureStream** for in-browser export (`src/export/recorder.ts`), preferring H.264/AAC MP4 and falling back to VP9/Opus WebM
- Plain CSS with bundled fonts (Space Grotesk, JetBrains Mono, Instrument Serif) — no runtime font CDN
- **Vitest** for unit tests, **Playwright** for end-to-end tests (local Chrome)

## Commands

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview    # serve dist/ at http://localhost:4173
npm test           # unit tests (Vitest)
npm run test:e2e   # browser E2E tests (Playwright + local Chrome)
npm run capture    # rebuild + regenerate posters and docs screenshots
npm run og         # scale docs/screenshots/og-source.png -> public/og.png
```

## Configuration

Copy `.env.example` to `.env` if you want to override defaults:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_CONTACT_EMAIL` | `marcelobcortes@gmail.com` | Reply-to shown on the brief page and footer |
| `VITE_FORM_ENDPOINT` | _(empty)_ | Optional POST endpoint (Formspree/Web3Forms/own API). When empty, `/brief` copies a formatted brief and offers a pre-filled `mailto:` draft — nothing is sent silently. |
| `VITE_FOUNDING_SLOTS` | `3` | Number shown in the "founding slots" badges |
| `VITE_SITE_URL` | `https://marcelao.dev` | Canonical URL |

Social links live in `src/config.ts`.

## Project layout

```
src/
  pages/Landing.tsx      # PT-BR sales page: hero, specimens, process, pricing, FAQ, socials
  pages/Studio.tsx       # Loop Studio: scene/copy/palette/format controls + export panel
  pages/Brief.tsx        # Async project brief with validation, clipboard + mailto fallback
  three/LoopEngine.ts    # WebGL renderer, scene lifecycle, clock, capture helpers
  three/scenes/          # Orbit, Kinetic Grid and Ribbon procedural scenes
  three/text.ts          # Fitted SDF text + pill helpers
  three/background.ts    # Fullscreen GLSL background (glows, grid, grain)
  audio/soundtrack.ts    # 3-bar Am → F → G synth soundtrack rendered straight into the export stream
  export/recorder.ts     # MP4/WebM recorder, MIME selection, download helpers
  content.ts             # Offers, add-ons, process, FAQ (pt-BR)
  brief.ts               # Brief validation/formatting/mailto helpers
  studio/presets.ts      # Sample specimens + random presets
public/
  demos/                 # Real 1080×1080 poster frames exported from Loop Studio
  trilha*/ blog/ assets/ agenda-posts.html Imagens/  # Preserved legacy content (same URLs as before)
docs/
  screenshots/           # Visual evidence from the capture script
  business-plan.md       # Offer ladder, unit economics, validation plan, track B (products/games)
  launch-playbook.md     # Distribution engine + outreach templates
scripts/
  capture-demos.mjs      # Playwright script that exports posters and documentation screenshots
  build-og.mjs           # Builds public/og.png
tests/
  site.spec.ts           # End-to-end coverage of landing, studio, export, brief, 404, legacy routes, mobile
```

## Deployment

Pushes to `main` run `.github/workflows/deploy.yml`: install → typecheck → unit tests → build → upload `dist/` → deploy to **GitHub Pages** (custom domain `marcelao.dev`, CNAME preserved in `public/CNAME`).

The previous S3 workflow (`irmaos.dev`) was removed so pushes here no longer touch that bucket.

## Export notes

- **MP4** (`video/mp4;codecs=avc1.42E01E,mp4a.40.2`) is preferred on Chromium browsers that support MP4 recording; otherwise the tool falls back to **WebM** (VP9/Opus).
- A 6-second 1080×1920 MP4 export is around 6–8 MB, H.264 30 fps + AAC 48 kHz stereo.
- Video and soundtrack are generated entirely client-side. Nothing is uploaded and no watermark is applied.
- Verified output example (ffprobe): `h264, 1080×1920, 30/1 fps, aac 48 kHz stereo, duration 6.09s, mean_volume -19.9 dB, max_volume -2.9 dB`.
