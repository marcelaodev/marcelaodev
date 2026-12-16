# Launch Bundle — marcelao.dev + Loop Studio + Orbit Lock

Tudo pronto para publicar e começar a distribuir. O objetivo deste pacote é transformar o lançamento do novo site em conteúdo real e em conversas com possíveis clientes, sem depender de uma rotina diária de posts.

## Arquivos

| Arquivo | O que é | Onde usar |
| --- | --- | --- |
| `launch-video-9x16.mp4` | Vídeo de lançamento de **24s**, 1080×1920, 30 fps, H.264/AAC (20,6 MB) | Reels, TikTok, Shorts, LinkedIn, X |
| `cover.png` | Card de capa 1080×1920 (título + loop Orbit) | Capa do Substack/Short, 1º slide de carrossel, story |
| `end-card.png` | Card final 1080×1920 (CTA para `marcelao.dev/studio`) | Último slide, story final |
| `substack-post.md` | Artigo completo em PT-BR pronto para publicar no Substack | `marcelaodev.substack.com` |
| `youtube-script.md` | Roteiro de Short (55s) + estrutura de vídeo longo (8–12 min) com título, descrição e capítulos | YouTube |
| `social-posts.md` | Legendas e textos prontos para LinkedIn, X, Instagram, TikTok, Shorts, comunidades + calendário de 1 semana | Redes sociais |
| `scripts/export-demos.mjs` | Reexporta os três loops 9:16 a partir do Loop Studio | `npm run export:videos` (precisa do preview rodando ou inicia sozinho) |
| `scripts/build-launch-video.mjs` | Recria `cover.png`, `end-card.png` e o vídeo de lançamento | `npm run launch:video` (precisa de ffmpeg; veja `FFMPEG_BIN`) |

## Mídias adicionais já no site

- `public/demos/orbit-9x16.mp4` — loop Orbit, 6s, 9:16, com trilha
- `public/demos/kinetic-9x16.mp4` — loop Kinetic Grid, 6s, 9:16, com trilha
- `public/demos/ribbon-9x16.mp4` — loop Ribbon, 6s, 9:16, com trilha
- `public/demos/launch-video-9x16.mp4` — cópia pública do vídeo de lançamento
- `public/demos/{orbit,kinetic,ribbon}.png` — pôsteres 1080×1080
- `public/og.png` — cartão Open Graph 1200×630

Todos os vídeos foram exportados pelo próprio Loop Studio em produção (H.264 1080×1920 + AAC 48 kHz estéreo, ~6,7 MB cada). O vídeo de lançamento foi montado com esses clipes + cards.

## Ordem sugerida de publicação

1. **Substack:** publique `substack-post.md` com `cover.png` e o link do vídeo.
2. **LinkedIn:** post com `launch-video-9x16.mp4` + primeiro comentário com links.
3. **YouTube Shorts + TikTok + Reels:** suba `launch-video-9x16.mp4` com a legenda de `social-posts.md`.
4. **X:** publique a thread de 5 posts usando os loops de 6s.
5. **Instagram:** carrossel com capa + 3 pôsteres + end-card.
6. **Comunidades:** mensagem curta no Discord/WhatsApp pedindo feedback.
7. **Outreach:** depois de publicar, use o Loop Studio para criar 10 spec loops personalizados e envie usando os templates de `docs/launch-playbook.md`.

## Checagens técnicas (executadas em 16/12/2026)

- `launch-video-9x16.mp4`: duração **24,37s**, 1080×1920, 30 fps, H.264 + AAC 48 kHz estéreo, áudio médio −21,2 dB / pico −2,9 dB.
- `orbit-9x16.mp4`: 1080×1920, ~6,09s, H.264 + AAC, 7,0 MB; `kinetic-9x16.mp4` e `ribbon-9x16.mp4`: 1080×1920, 30 fps, ~6,09s, ~7,0 MB cada.
- Todos os arquivos são servidos em `https://marcelao.dev/demos/...` após o deploy.

## Observações

- Não há métricas de audiência inventadas neste pacote. Se você tiver números reais (inscritos, views, projetos anteriores), vale acrescentar no post do Substack e na bio.
- Para vídeos verticais, o Loop Studio exporta MP4 no Chrome/Chromium e WebM como fallback. Se for publicar em plataforma que exige MP4 e o navegador tiver exportado WebM, converta com: `ffmpeg -i loop.webm -c:v libx264 -pix_fmt yuv420p -c:a aac loop.mp4`.
- O vídeo de lançamento tem 21 MB — dentro do limite de upload de todas as plataformas citadas.
