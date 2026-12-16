# YouTube launch script — Loop Studio + Orbit Lock

_Objetivo: um vídeo curto (45–75s) para Shorts/Reels/TikTok e um vídeo longo opcional (8–12 min) para o YouTube principal. Sem edição sofisticada: gravação de tela do Loop Studio + os clipes prontos._

## A. Short / Reels / TikTok — 55 segundos

**Formato:** 9:16, 1080×1920. Grave a tela do Loop Studio no celular? Melhor: grave a tela do desktop em 16:9 e recorte/posicione no editor, ou use gravação vertical do navegador (DevTools device toolbar 1080×1920). Intercale com os loops exportados (`public/demos/orbit-9x16.mp4`, `kinetic-9x16.mp4`, `ribbon-9x16.mp4`) e o `launch-video-9x16.mp4`.

**Título sugerido (Short):** `Fiz um estúdio de animação 3D que roda no navegador`

**Legenda/descrição do Short:**

> Loops de 6 segundos em Three.js, com trilha sonora, direto no navegador. Grátis em marcelao.dev/studio — sem cadastro e sem marca d'água. #threejs #webgl #devbr #motiondesign #buildinpublic

### Roteiro (fala + tela)

| Tempo | Fala (PT-BR) | Tela / B-roll |
| --- | --- | --- |
| 0–3s | "Eu construí um estúdio de animação 3D que roda inteiramente no navegador." | Comece com o loop Orbit já se movendo (ou `launch-video-9x16.mp4` do 0:03–0:06). Texto na tela: **"3D no navegador"** |
| 3–10s | "Você digita o nome do produto, uma headline e uma linha de apoio…" | Gravação do Loop Studio: trocando os campos de texto. Corte seco, sem transição. |
| 10–18s | "…escolhe uma cena, uma paleta e o formato. Pode ser vertical, quadrado ou 16:9." | Cliques em Orbit/Kinetic/Ribbon, paleta e formato. Mostre o canvas mudando em tempo real. |
| 18–25s | "Aperta gravar e em seis segundos o navegador exporta um MP4 com trilha sonora sintetizada." | Botão "Gravar loop de 6s" → estado "Gravando 3.2 / 6.0s" → card de sucesso "MP4 · trilha sonora inclusa". |
| 25–37s | "Por baixo: Three.js, tipografia SDF, iluminação de estúdio e um sintetizador em Web Audio. Sem After Effects, sem banco de imagens." | Mostre os três loops exportados em sequência rápida (2–3s cada), em tela cheia. |
| 37–46s | "É grátis, sem cadastro e sem marca d'água. Dá para usar no seu lançamento hoje." | Tela do site `marcelao.dev/studio` + card final `end-card.png` por 2s. |
| 46–55s | "E se você quiser uma cena sob medida para o seu produto, é só chamar em marcelao.dev. Link na bio." | Loop Ribbon ou Orbit fechando; texto na tela: **marcelao.dev/studio** e **marcelao.dev/brief**. |

**Dica de retenção:** coloque o loop mais bonito (Orbit ou Ribbon) no primeiro segundo, sem introdução falada. A primeira frase entra como legenda na tela.

---

## B. Vídeo longo opcional — 8 a 12 minutos

**Título:** `Como eu fiz um estúdio de loops 3D que exporta MP4 com som direto no navegador`

**Thumbnail:** use `docs/launch-bundle/cover.png` (recortar para 16:9 ou usar o loop Orbit em close + texto "Loop Studio" em laranja).

**Descrição:**

> Construí o Loop Studio: uma ferramenta grátis que transforma texto em um loop 3D de 6 segundos com trilha sonora e exporta em MP4/WebM, tudo no navegador.
>
> Teste grátis: https://marcelao.dev/studio/
> Site / estúdio: https://marcelao.dev
> Jogo grátis Orbit Lock: https://marcelao.dev/play/
> Briefing para um loop sob medida: https://marcelao.dev/brief/
>
> Stack: React + Vite + TypeScript, Three.js, troika-three-text, Web Audio API, Canvas captureStream + MediaRecorder, GitHub Pages.
>
> Capítulos:
> 00:00 — Demo
> 00:30 — O problema com vídeos de lançamento
> 01:30 — Arquitetura do motor de cenas
> 03:00 — Tipografia nítida em 3D (SDF)
> 04:30 — Look-dev: PBR, PMREM, shader de fundo
> 06:00 — Trilha sonora generativa em Web Audio
> 08:00 — Gravação MP4/WebM no navegador
> 09:30 — O que aprendi e o que vem depois
>
> #threejs #webgl #creativecoding #devbr

### Estrutura do vídeo longo (com B-roll)

1. **00:00 — Cold open (20s).** Rode `launch-video-9x16.mp4` ou mostre o Orbit mudando de paleta em tempo real. "Em vez de abrir o After Effects, eu abri o VS Code."
2. **00:30 — Por que vídeo de lançamento é caro/lento.** Mostre o problema (print de post de lançamento) vs. um loop. Sem citar concorrentes nominais; foque no custo de tempo.
3. **01:30 — Tour pelo Loop Studio.** Grave uma criação do zero: copy → cena → paleta → formato → gravar → MP4 baixado. Mostre o arquivo exportado abrindo no player.
4. **03:00 — Como a cena é construída.** Abra `src/three/scenes/orbit.ts`: cristal icosaédrico, anéis, satélites, layout que muda entre 9:16, 1:1 e 16:9.
5. **04:30 — O segredo da tipografia.** Mostre `src/three/text.ts`: por que SDF, como o texto é medido e ajustado, o helper da pill.
6. **06:00 — Background e look-dev.** `src/three/background.ts` (glow, grade, grão) e `props.ts` (PMREM, materiais físicos). Fale sobre por que não usar post-processing pesado.
7. **07:30 — Som sem samples.** `src/audio/soundtrack.ts`: progressão Lá menor → Fá → Sol, sidechain simples no music bus, roteamento direto pro `MediaStreamDestination`.
8. **09:00 — Exportação.** `src/export/recorder.ts`: escolha de MIME (MP4 H.264/AAC vs WebM), fallback, bits por segundo, captura de pôster.
9. **10:30 — Engenharia de site e armadilhas.** GitHub Pages sem rewrites → 404.html + pastas `/studio/` e `/brief/`; por que o bundle é grande; o que otimizei.
10. **11:30 — Próximos passos e CTA.** Mostre Orbit Lock por 10s, depois `end-card.png`: "Crie o seu grátis em marcelao.dev/studio". Peça comentários sobre qual cena fazer depois.

**Dica:** grave a narração em uma sentada só, sem roteiro decorado; o tom de "estou construindo em público" funciona melhor do que locução perfeita.
