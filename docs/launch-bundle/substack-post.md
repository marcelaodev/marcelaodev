# Eu construí um estúdio de animação 3D que roda no navegador (e agora ele é grátis)

**Subtítulo:** O Loop Studio transforma algumas linhas de texto em um loop de 6 segundos com trilha sonora e exporta em MP4 — sem cadastro, sem upload, sem After Effects. E é só o começo do novo marcelao.dev.

> _Publicar em: Substack (`marcelaodev.substack.com`). Imagem de capa sugerida: `docs/launch-bundle/cover.png`. Vídeo para anexar/embutir: `launch-video-9x16.mp4` (24s) ou o link `https://marcelao.dev/demos/launch-video-9x16.mp4`._

---

Oi, eu sou o Marcelão. Sou engenheiro de software, gosto de fazer máquinas se moverem na tela e, de tempos em tempos, sumo para construir coisas novas. Desta vez voltei com algo que eu queria ter há muito tempo.

**O problema:** vídeo de lançamento bom é caro e lento. Agências cobram de US$ 3 mil a US$ 10 mil e levam de três a seis semanas. Ferramentas de template são rápidas, mas todo mundo reconhece o mesmo visual. E, para quem está lançando uma dev tool ou um SaaS, a primeira impressão no feed costuma ser... um print da tela.

**A aposta:** e se o vídeo de lançamento fosse tratado como software?

## O que eu construí

O novo [marcelao.dev](https://marcelao.dev) é o meu estúdio de engenharia criativa. E a peça central é o **Loop Studio** — uma ferramenta grátis que roda inteira no seu navegador:

1. Você digita a marca, uma headline curta, uma linha de apoio e o seu handle.
2. Escolhe uma das três cenas — **Orbit** (lançamento), **Kinetic Grid** (atualização/feature) ou **Ribbon** (marca/infra) — e uma das seis paletas.
3. Escolhe o formato: **9:16**, **1:1** ou **16:9**.
4. Clica em gravar. Em 6 segundos, o navegador exporta um **MP4 em H.264/AAC**, com trilha sonora sintetizada, e um pôster em PNG.

Sem cadastro. Sem upload. Sem marca d'água. Tudo acontece na sua máquina.

👉 **[Criar meu loop grátis em marcelao.dev/studio](https://marcelao.dev/studio/)**

## Como isso funciona por baixo

Não tem mágica — tem bastante código interessante:

- **Three.js + WebGL** para a cena 3D: cristal facetado com material físico iridescente, anéis metálicos, luz de estúdio gerada por PMREM e um background em GLSL com grão de filme e grade de pontos.
- **Tipografia SDF** (via `troika-three-text`) para o texto continuar nítido em qualquer resolução. Cada cena mede o bloco de texto e ajusta o tamanho para caber no formato escolhido.
- **Trilha sonora generativa** com Web Audio API: 120 BPM, três compassos (Lá menor → Fá → Sol), kick, baixo, arpejo com delay e um pad. Nenhum sample, nenhum licenciamento — tudo osciladores e ruído filtrado.
- **Exportação no navegador:** `canvas.captureStream()` + `MediaRecorder` + `MediaStreamDestination` para misturar o áudio gerado direto na gravação. O Chrome exporta MP4 (H.264 + AAC); navegadores sem suporte caem para WebM.
- **Um motor de cenas reutilizável:** as mesmas cenas são a base dos meus loops sob medida. O que você vê no estúdio é o mesmo motor que eu uso para clientes.

Uma coisa que aprendi: o tempo todo alguém pergunta se IA generativa substitui motion design. Para atmosfera, modelos de vídeo são ótimos. Mas para **tipografia exata, cor de marca, timing e produto**, código determinístico ganha de longe. E o melhor: como é código, um ajuste é um re-render, não uma re-filmagem.

## O que dá para fazer com isso

- **Para o seu próprio lançamento:** use o Loop Studio de graça. Exporte em 9:16 para Reels/TikTok/Shorts, 1:1 para o feed e 16:9 para o site.
- **Se quiser algo sob medida:** eu transformo um briefing em um loop feito só para o seu produto. Preço fechado, processo assíncrono, **primeiro corte em 48 horas**, sem reunião obrigatória e sem mensalidade.
  - **Spec Loop — US$ 450:** um loop de 6s para testar uma mensagem.
  - **Launch Loop — US$ 950:** o pacote completo do lançamento (todos os formatos, pôsteres, dois ganchos, trilha e legendas).
  - **Launch Kit — US$ 1.900:** três loops (gancho, feature, CTA) + roteiro/storyboard + arquivos-fonte.
  - **WebGL Hero — a partir de US$ 2.800:** uma versão viva do loop, interativa, dentro da sua landing page.
- **Para brincar:** também coloquei um micro-jogo grátis no ar, o **[Orbit Lock](https://marcelao.dev/play/)**. É um jogo de timing em Three.js: toque quando o satélite cruzar o arco laranja. Simples, viciante e um ótimo jeito de mostrar que dá para misturar animação, jogos e software no mesmo lugar.

Quer ver exemplos? Os três loops que abrem este post foram exportados pelo próprio estúdio. Dá para baixar os MP4s em [marcelao.dev](https://marcelao.dev/#specimens) e assistir ao vídeo de lançamento de 24s.

## O que vem agora

Estou abrindo **3 vagas de fundador** para projetos de lançamento neste mês. Se você está construindo uma dev tool, API, produto de IA ou SaaS e quer chegar no dia do lançamento com um vídeo que parece de time grande — sem contratar um time grande —, me conta o que está lançando:

👉 **[Enviar um briefing (2 minutos, sem reunião)](https://marcelao.dev/brief/)**

Se você só quer testar a ferramenta, ela é sua: **[marcelao.dev/studio](https://marcelao.dev/studio/)**. E se fizer algo legal, me marca — eu adoraria ver.

Valeu por ler. Até a próxima atualização (sem promessa de rotina fixa, você já me conhece).

— Marcelo, o Marcelão Dev

---

### Sugestões de edição antes de publicar

- Ajuste o tom da introdução se quiser algo mais curto/direto.
- Se tiver algum número real de audiência ou projeto anterior, pode acrescentar — não inventei métricas aqui de propósito.
- Publique com o vídeo de 24s embutido ou como link; anexe `cover.png` como capa.
- Envie uma nota para os assinantes com 1–2 frases + o link do estúdio (não precisa repetir o post inteiro).
