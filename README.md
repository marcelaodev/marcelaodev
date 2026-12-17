# marcelao.dev

Personal site and creative-engineering studio of **Marcelão Dev** — a software engineer who builds 3D launch loops, live WebGL, useful tools and small games for dev tools & SaaS.

The site does four jobs at once:

1. **Positions the offer** — productized 3D launch-loop packages (Spec Loop, Launch Loop, Launch Kit, WebGL Hero) with fixed scope and async process.
2. **Ships a free lead magnet** — **Loop Studio** (`/studio/`): a browser tool that turns a few lines of copy into a 6-second 3D loop with a synthesized soundtrack and exports it as MP4/WebM + PNG poster. Everything renders locally; nothing is uploaded.
3. **Ships a playable game** — **Orbit Lock** (`/play/`): a one-button Three.js timing game (tap when the satellite crosses the orange arc). Mobile-first, offline-capable, with optional CrazyGames/Poki SDK hooks and a standalone portal zip.
4. **Keeps the audience connected** — all existing social channels (YouTube, Substack, TikTok, Instagram, Twitch, LinkedIn, GitHub, Discord, WhatsApp) plus the legacy `/trilha/`, `/blog/`, `/agenda-posts.html` and `/assets/*.pdf` URLs.

## Stack

- **Vite + React 19 + TypeScript**
- **Three.js** (PBR materials, PMREM studio lighting, custom GLSL backgrounds) + **troika-three-text** for SDF typography
- **Web Audio API** for the generative 120 BPM soundtrack and Orbit Lock sound cues
- **MediaRecorder + canvas.captureStream** for in-browser export (`src/export/recorder.ts`), preferring H.264/AAC MP4 and falling back to VP9/Opus WebM
- Plain CSS with bundled fonts (Space Grotesk, JetBrains Mono, Instrument Serif) — no runtime font CDN
- **Vitest** for unit tests, **Playwright** for end-to-end tests (local Chrome)
- Bespoke **portal SDK bridge** (`src/game/portal.ts`) for optional CrazyGames / Poki lifecycle and ad hooks

## Commands

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ at http://localhost:4173
npm test             # unit tests (Vitest)
npm run test:e2e     # browser E2E tests (Playwright + local Chrome)
npm run capture      # rebuild + regenerate posters and docs screenshots
npm run og           # scale docs/screenshots/og-source.png -> public/og.png
npm run export:videos  # export the three 9:16 demo MP4s from Loop Studio
npm run launch:video   # rebuild cover.png, end-card.png and launch-video-9x16.mp4 (needs ffmpeg)
npm run build:portal   # standalone Orbit Lock build -> public/downloads/orbit-lock-portal.zip
```

## Configuration

Copy `.env.example` to `.env` to override defaults:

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
  pages/Landing.tsx        # PT-BR sales page: hero, specimens, game promo, process, pricing, FAQ, socials
  pages/Studio.tsx         # Loop Studio: scene/copy/palette/format controls + export panel
  pages/Brief.tsx          # Async project brief with validation, clipboard + mailto fallback
  pages/Play.tsx           # Orbit Lock UI: overlays, HUD, touch/keyboard input, game links
  game/OrbitGame.ts        # Three.js game renderer, particles, timers, persistence, portal lifecycle
  game/orbitLockLogic.ts   # Pure rules: scoring, fairness, difficulty curve, direction flips
  game/gameAudio.ts        # Synthesized hit/perfect/miss/flip/start/game-over cues
  game/portal.ts           # Optional CrazyGames/Poki SDK bridge (no-op on the open web)
  three/LoopEngine.ts      # WebGL renderer, scene lifecycle, clock, capture helpers
  three/scenes/            # Orbit, Kinetic Grid and Ribbon procedural scenes
  three/text.ts            # Fitted SDF text + pill helpers
  three/background.ts      # Fullscreen GLSL background (glows, grid, grain)
  audio/soundtrack.ts      # 3-bar Am → F → G synth soundtrack rendered into the export stream
  export/recorder.ts       # MP4/WebM recorder, MIME selection, download helpers
  content.ts               # Offers, add-ons, process, FAQ, specimens (pt-BR)
  brief.ts                 # Brief validation/formatting/mailto helpers
  studio/presets.ts        # Sample specimens + random presets
  portal-main.tsx          # Standalone Orbit Lock entry point for portal packages
  portal.css               # Standalone portal styles/fonts/tokens
  styles/game.css          # Orbit Lock UI + landing game promo styles
public/
  demos/                   # Real 1080×1080 poster frames + 9:16 MP4 loops + launch video
  demos/orbit-9x16.mp4, kinetic-9x16.mp4, ribbon-9x16.mp4   # 6s exports with soundtrack
  demos/launch-video-9x16.mp4                              # 24s vertical launch video
  downloads/orbit-lock-portal.zip                          # Standalone portal package (~333 KB)
  trilha*/ blog/ assets/ agenda-posts.html Imagens/        # Preserved legacy content (same URLs)
portal.html, vite.portal.config.ts   # Standalone portal build entry/config
docs/
  screenshots/             # Visual evidence from capture scripts + game screenshots
  business-plan.md         # Offer ladder, unit economics, validation plan, product/game tracks
  launch-playbook.md       # Distribution engine + outreach templates
  outreach-tracker.csv     # Pipeline tracker template
  game-portal-submission.md # Orbit Lock SDK hooks, verified mock results, portal notes
  launch-bundle/           # Ready-to-post launch video, cover/end cards, Substack post, YouTube + social scripts
scripts/
  capture-demos.mjs        # Playwright script that exports posters and documentation screenshots
  export-demos.mjs         # Exports the three 9:16 loop MP4s from the production studio UI
  build-launch-video.mjs   # Renders cover/end cards + assembles the 24s launch video with ffmpeg
  build-og.mjs             # Builds public/og.png
  package-portal.mjs       # Zips dist-portal/ into public/downloads/orbit-lock-portal.zip
tests/
  site.spec.ts             # E2E: landing, anchors, FAQ, studio, export, brief, 404, legacy routes, game, mobile
```

## Orbit Lock (game)

- **URL:** `https://marcelao.dev/play/`
- **Rules:** tap/click/Space when the satellite is inside the orange arc. Perfect center = +2, edge = +1, miss = lose one of 3 lives. Each hit speeds up the orbit and shrinks the arc; every 8 hits reverses direction. Best score + mute saved locally.
- **Mobile-first:** full-viewport stage on phones, safe-area padding, pointer/touch + keyboard, pause on tab hide, canvas DPR capped at 2.
- **Portal ready:** `?portal=crazygames` / `?portal=poki` lazily loads the matching SDK, or the bridge auto-detects an injected `window.CrazyGames.SDK` / `window.PokiSDK`. Hooks: `init`, `loadingStart/Stop`, `gameplayStart/Stop`, `happyTime`, `commercialBreak` on replay. Everything is defensive and no-op on the open web.
- **Standalone package:** `npm run build:portal` emits the relative-path zip `public/downloads/orbit-lock-portal.zip` (~333 KB compressed, ~1.05 MB uncompressed). Verified with a mocked CrazyGames SDK: `init → loadingStart → loadingStop → gameplayStart → gameplayStop → ad:midgame → gameplayStart`.
- See `docs/game-portal-submission.md` for portal-by-portal notes and the user-only steps (developer accounts, payout onboarding, upload).

## Launch bundle (social distribution)

Ready-to-post assets live in `docs/launch-bundle/`:

- `launch-video-9x16.mp4` — 24.4s, 1080×1920, 30 fps, H.264/AAC; cover card → Orbit → Kinetic Grid → Ribbon → end card. Also served at `/demos/launch-video-9x16.mp4`.
- `cover.png`, `end-card.png` — 1080×1920 cards for covers/carousels/stories.
- `substack-post.md` — full PT-BR launch article ready to publish.
- `youtube-script.md` — 55s Short script + 8–12 min long-form outline, title, description, chapters.
- `social-posts.md` — LinkedIn post, X thread, Instagram/TikTok/Shorts captions, community message, 1-week calendar.
- Individual 9:16 loops with soundtrack: `public/demos/{orbit,kinetic,ribbon}-9x16.mp4` (6s each, ~7 MB).

## Deployment

Pushes to `main` run `.github/workflows/deploy.yml`, which uploads the static legacy link-tree site in `linktree/` directly to **GitHub Pages** (custom domain `marcelao.dev`). The link tree was restored from the pre-studio version and intentionally omits the Trilha de Estudos link. The studio/game source remains in this repository for local development (`npm run dev`), but the current Pages workflow does not build or publish `dist/`.

## Test status (2026-12-16)

- **Unit tests:** 34 passing across brief validation/formatting, recorder MIME/filename helpers, format/palette/contrast helpers, Orbit Lock rules, and portal detection/no-op bridge.
- **Playwright E2E:** 11 passing — landing (live canvas, images, socials, pricing, FAQ, game promo, downloads), anchor scroll, FAQ toggle, studio editing, poster + 6s video export with audio, brief flow, localized 404, legacy routes + MP4 assets, Orbit Lock desktop flows, mobile landing/studio/game.

## Export notes

- **MP4** (`video/mp4;codecs=avc1.42E01E,mp4a.40.2`) is preferred on Chromium browsers that support MP4 recording; otherwise the tool falls back to **WebM** (VP9/Opus).
- A 6-second 1080×1920 MP4 export is around 6–8 MB, H.264 ~30 fps + AAC 48 kHz stereo.
- Video and soundtrack are generated entirely client-side. Nothing is uploaded and no watermark is applied.
- Verified live export (ffprobe): `h264, 1080×1920, 30 fps nominal, aac 48 kHz stereo, duration ~6.10s, mean_volume -19.9 dB, max_volume -2.9 dB`.
