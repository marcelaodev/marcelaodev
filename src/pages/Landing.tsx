import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Nav } from '../components/Nav';
import { Footer } from '../components/Footer';
import { Ticker } from '../components/Ticker';
import { useLoopEngine } from '../hooks/useLoopEngine';
import { HERO_OPTIONS } from '../studio/presets';
import { addOns, faqs, packages, processSteps, specimenNotes, stats } from '../content';
import { siteConfig } from '../config';

const tickerItems = [
  'Three.js + WebGL',
  'Tipografia cinética',
  'Sound design',
  '9:16 · 1:1 · 16:9',
  'Primeiro corte em 48h',
  'Assíncrono por padrão',
  'Zero banco de imagens',
  'B-roll com IA só quando vale',
  'Preço fechado',
  'Sem mensalidade',
];

function HeroPreview() {
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );
  const { canvasRef, ready, error } = useLoopEngine(HERO_OPTIONS, { autoPlay: !reducedMotion });

  return (
    <div className="hero-stage">
      <div className="stage-topline">
        <span>
          <i className="live-dot" aria-hidden="true" /> Ao vivo
        </span>
        <span>Orbit / 06.0s / 30fps</span>
      </div>
      <div className="hero-canvas-wrap">
        <div className="hero-canvas-shell">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Amostra 3D ao vivo: um cristal facetado iridescente com anéis metálicos em órbita e o texto Lança logo. Com estilo."
          />
          {!ready && !error ? (
            <div className="canvas-overlay" role="status">
              <span className="canvas-spinner" aria-hidden="true" />
              Compilando a cena…
            </div>
          ) : null}
          {error ? (
            <div className="canvas-overlay canvas-overlay-error" role="alert">
              {error}
            </div>
          ) : null}
        </div>
        <span className="stage-tag stage-tag-a" aria-hidden="true">
          6.0s
        </span>
        <span className="stage-tag stage-tag-b" aria-hidden="true">
          zero stock
        </span>
      </div>
      <div className="stage-bottomline">
        <span>Renderizado no seu navegador</span>
        <span>Three.js + Web Audio</span>
      </div>
    </div>
  );
}

export function Landing() {
  return (
    <div className="page landing">
      <a className="skip-link" href="#main">
        Pular para o conteúdo
      </a>
      <Nav />
      <main id="main">
        <section className="hero">
          <div className="hero-glow hero-glow-a" aria-hidden="true" />
          <div className="hero-glow hero-glow-b" aria-hidden="true" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow">
                <span className="eyebrow-dot" /> Engenharia criativa · por Marcelão Dev
              </p>
              <h1>
                Lançamentos que <em>param o feed.</em>
              </h1>
              <p className="hero-lead">
                Sou engenheiro de software e faço 3D acontecer. O Marcelão Dev cria{' '}
                <strong>loops de lançamento de 6 segundos</strong> e experiências WebGL ao vivo para dev tools e
                SaaS — para o seu produto parecer tão bom quanto já é.
              </p>
              <div className="hero-actions">
                <Link to="/brief" className="btn btn-accent btn-large">
                  Quero um loop de lançamento <span aria-hidden="true">→</span>
                </Link>
                <Link to="/studio" className="btn btn-ghost btn-large">
                  <span className="btn-play" aria-hidden="true">
                    ▶
                  </span>
                  Criar loop grátis no estúdio
                </Link>
              </div>
              <ul className="hero-proof" aria-label="Promessas do estúdio">
                <li>Preço fechado</li>
                <li>Primeiro corte em 48h</li>
                <li>Sem reunião obrigatória</li>
              </ul>
            </div>
            <div className="hero-visual">
              <HeroPreview />
            </div>
          </div>
        </section>

        <Ticker items={tickerItems} />

        <section className="section statement-section" aria-labelledby="statement-heading">
          <div className="container statement-grid">
            <div className="statement-left">
              <p className="eyebrow">
                <span className="eyebrow-dot" /> O problema
              </p>
              <h2 id="statement-heading">
                Seu produto é visual. Seu post de lançamento é <em>um print.</em>
              </h2>
            </div>
            <div className="statement-right">
              <p className="statement-big">
                Agências cobram de US$ 3 mil a US$ 10 mil e levam um mês. Ferramentas de template deixam tudo com a
                mesma cara. Você precisa de seis segundos que façam alguém parar, entender e clicar.
              </p>
              <p>
                É esse o produto. Eu desenho, animo e componho uma ideia afiada em Three.js — e entrego em todos os
                formatos que você precisa. Como tudo é código, ajuste é re-render, não re-filmagem.
              </p>
            </div>
          </div>
          <div className="container">
            <dl className="stats-row">
              {stats.map((stat) => (
                <div className="stat" key={stat.label}>
                  <dt>{stat.label}</dt>
                  <dd>{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="specimens" className="section specimens" aria-labelledby="specimens-heading">
          <div className="container">
            <header className="section-head">
              <div>
                <p className="eyebrow">
                  <span className="eyebrow-dot" /> Amostras / 01—03
                </p>
                <h2 id="specimens-heading">
                  Feito no estúdio.
                  <br />
                  <em>Seu em um minuto.</em>
                </h2>
              </div>
              <p className="section-head-note">
                Três cenas, um motor. Cada amostra abaixo foi gerada no navegador — sem banco de imagens, sem After
                Effects. Abra uma, troque o texto e faça sua.
              </p>
            </header>
            <div className="specimen-grid">
              {specimenNotes.map((specimen) => (
                <Link
                  key={specimen.id}
                  to={`/studio?preset=${specimen.id}`}
                  className="specimen-card"
                  aria-label={`${specimen.title}: ${specimen.use}. Abrir esta cena no estúdio.`}
                >
                  <div className="specimen-media">
                    <img
                      src={`/demos/${specimen.id}.png`}
                      alt={`Amostra de loop 3D ${specimen.title} para ${specimen.use.toLowerCase()}`}
                      width={1080}
                      height={1080}
                      loading="lazy"
                    />
                    <span className="specimen-index">{specimen.index}</span>
                    <span className="specimen-open">
                      Abrir no estúdio <span aria-hidden="true">↗</span>
                    </span>
                  </div>
                  <div className="specimen-meta">
                    <div>
                      <h3>{specimen.title}</h3>
                      <p>{specimen.note}</p>
                    </div>
                    <span className="specimen-use">{specimen.use}</span>
                  </div>
                </Link>
              ))}
            </div>
            <div className="specimen-foot">
              <span>Quer uma cena que não é template?</span>
              <Link to="/brief" className="text-link">
                Essa é a parte sob medida — me conta o que você está lançando <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="specimen-downloads" aria-label="Baixar amostras em vídeo MP4">
              <span className="specimen-downloads-label">Baixe as amostras em 9:16 (6s, com trilha):</span>
              <span className="specimen-downloads-links">
                <a href="/demos/orbit-9x16.mp4" download>
                  Orbit MP4 <span aria-hidden="true">↓</span>
                </a>
                <a href="/demos/kinetic-9x16.mp4" download>
                  Kinetic Grid MP4 <span aria-hidden="true">↓</span>
                </a>
                <a href="/demos/ribbon-9x16.mp4" download>
                  Ribbon MP4 <span aria-hidden="true">↓</span>
                </a>
                <a href="/demos/launch-video-9x16.mp4" download>
                  Vídeo de lançamento (24s) <span aria-hidden="true">↓</span>
                </a>
              </span>
            </div>
          </div>
        </section>

        <section id="jogo" className="section game-section" aria-labelledby="game-heading">
          <div className="container">
            <div className="game-promo">
              <div className="game-promo-copy">
                <p className="eyebrow">
                  <span className="eyebrow-dot" /> Experimento / jogo grátis
                </p>
                <h3 id="game-heading">
                  Orbit <em>Lock</em>
                </h3>
                <p>
                  Um micro-jogo de 30 segundos feito em Three.js: toque quando o satélite cruzar o arco laranja,
                  acerte o centro para valer 2 e sobreviva enquanto a órbita acelera. Sem download, sem cadastro — e
                  com recorde salvo no seu navegador.
                </p>
                <div className="game-promo-actions">
                  <Link to="/play/" className="btn btn-accent">
                    Jogar agora <span aria-hidden="true">→</span>
                  </Link>
                  <span className="game-promo-meta">Grátis · mobile-first · feito com Three.js</span>
                </div>
              </div>
              <div className="game-promo-visual" aria-hidden="true">
                <div className="game-promo-orbit">
                  <span className="game-promo-ring" />
                  <span className="game-promo-arc" />
                  <span className="game-promo-core" />
                  <span className="game-promo-sat" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section engineered" aria-labelledby="engineered-heading">
          <div className="container engineered-grid">
            <div className="engineered-copy">
              <p className="eyebrow">
                <span className="eyebrow-dot" /> Por que funciona
              </p>
              <h2 id="engineered-heading">
                Design de movimento, <em>engenheirado.</em>
              </h2>
              <p className="engineered-lead">
                A maioria dos estúdios começa numa timeline e torce para o export sobreviver à compressão. Eu começo
                com um grafo de cena, um arquivo de fonte e materiais fisicamente baseados — por isso o trabalho
                continua nítido, consistente e rápido de mudar.
              </p>
              <ul className="check-list">
                <li>
                  <span className="check-num">01</span>
                  <div>
                    <strong>Tipografia nítida de verdade.</strong>
                    <p>Texto SDF renderizado em 3D, ajustado para cada formato. Sem overlay borrado, sem glifo faltando.</p>
                  </div>
                </li>
                <li>
                  <span className="check-num">02</span>
                  <div>
                    <strong>Look-dev que parece caro.</strong>
                    <p>Metais iridescentes, luz de estúdio, shaders próprios e grão de filme — tudo procedural.</p>
                  </div>
                </li>
                <li>
                  <span className="check-num">03</span>
                  <div>
                    <strong>Som e imagem, compostos juntos.</strong>
                    <p>Um pulso sintetizado original a 120 BPM, cortado no movimento. Sem dor de cabeça com licença musical.</p>
                  </div>
                </li>
                <li>
                  <span className="check-num">04</span>
                  <div>
                    <strong>IA só onde ela ganha espaço.</strong>
                    <p>B-roll atmosférico com modelos de vídeo quando deixa o corte melhor — nunca como muleta.</p>
                  </div>
                </li>
              </ul>
            </div>
            <div className="code-card" aria-label="Exemplo de configuração de cena do Marcelão Dev">
              <div className="code-card-bar">
                <span className="code-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span>loop.config.ts</span>
                <span className="code-card-lang">TS</span>
              </div>
              <pre className="code-block">
                <code>
                  <span className="c-comment">// Um briefing. Todos os formatos. Renderizado no navegador.</span>
                  {'\n'}
                  <span className="c-kw">const</span> loop = <span className="c-fn">createLoop</span>({'{'}
                  {'\n'}  scene: <span className="c-str">&apos;orbit&apos;</span>,
                  {'\n'}  palette: <span className="c-str">&apos;marcelao&apos;</span>,
                  {'\n'}  copy: {'{'}
                  {'\n'}    brand: <span className="c-str">&apos;Seu produto&apos;</span>,
                  {'\n'}    headline: <span className="c-str">&apos;Lança logo.\nCom estilo.&apos;</span>,
                  {'\n'}    subline: <span className="c-str">&apos;O que você entrega, em 6 segundos&apos;</span>,
                  {'\n'}  {'}'},
                  {'\n'}  formats: [<span className="c-str">&apos;9:16&apos;</span>, <span className="c-str">&apos;1:1&apos;</span>, <span className="c-str">&apos;16:9&apos;</span>],
                  {'\n'}  soundtrack: <span className="c-str">&apos;pulse&apos;</span>, <span className="c-comment">// 120 BPM · Lá menor → Fá → Sol</span>
                  {'\n'}{'}'});
                  {'\n\n'}
                  <span className="c-comment">// → tipografia sincronizada com Space Grotesk</span>
                  {'\n'}
                  <span className="c-comment">// → env map de estúdio gerado via PMREM</span>
                  {'\n'}
                  <span className="c-comment">// → 6.0s · 30fps · pronto para postar</span>
                </code>
              </pre>
              <div className="code-card-foot">
                <span className="live-dot" aria-hidden="true" /> É este motor rodando agora nesta página.
              </div>
            </div>
          </div>
        </section>

        <section id="process" className="section process" aria-labelledby="process-heading">
          <div className="container">
            <header className="section-head">
              <div>
                <p className="eyebrow">
                  <span className="eyebrow-dot" /> Processo
                </p>
                <h2 id="process-heading">
                  Assíncrono por padrão.
                  <br />
                  <em>Rápido por design.</em>
                </h2>
              </div>
              <p className="section-head-note">
                Sem call de kickoff, sem standup semanal, sem arqueologia de drive compartilhado. Só um ciclo curto
                do briefing ao corte final — feito para quem prefere estar shipando.
              </p>
            </header>
            <ol className="process-grid">
              {processSteps.map((step) => (
                <li className="process-step" key={step.number}>
                  <div className="process-step-top">
                    <span className="process-num">{step.number}</span>
                    <span className="process-meta">{step.meta}</span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
            <div className="process-note">
              <span className="process-note-icon" aria-hidden="true">
                ✳
              </span>
              <p>
                <strong>Chamadas são opcionais, nunca obrigatórias.</strong> Alguns projetos ficam mais rápidos com
                dez minutos de conversa — eu sugiro só se realmente ajudar. O resto acontece por escrito.
              </p>
            </div>
          </div>
        </section>

        <section id="pricing" className="section pricing" aria-labelledby="pricing-heading">
          <div className="container">
            <header className="section-head">
              <div>
                <p className="eyebrow">
                  <span className="eyebrow-dot" /> Preços
                </p>
                <h2 id="pricing-heading">
                  Escopo simples.
                  <br />
                  <em>Craft de verdade.</em>
                </h2>
              </div>
              <div className="section-head-note pricing-head-note">
                <p>
                  Valores de fundador para os cinco primeiros projetos. Preço fechado, 50% para reservar e 50% na
                  entrega. Sem mensalidade, sem surpresa na fatura.
                </p>
                <span className="slots-badge">
                  <i className="live-dot" aria-hidden="true" />
                  {siteConfig.foundingSlots} vagas de fundador abertas neste mês
                </span>
              </div>
            </header>

            <div className="pricing-grid">
              {packages.map((pkg) => (
                <article
                  key={pkg.id}
                  className={`price-card${pkg.featured ? ' is-featured' : ''}`}
                  aria-labelledby={`pkg-${pkg.id}`}
                >
                  <div className="price-card-head">
                    <h3 id={`pkg-${pkg.id}`}>{pkg.name}</h3>
                    {pkg.badge ? <span className="price-badge">{pkg.badge}</span> : null}
                  </div>
                  <div className="price-amount">
                    <span className="price-value">{pkg.price}</span>
                    <span className="price-note">{pkg.priceNote}</span>
                  </div>
                  <p className="price-pitch">{pkg.pitch}</p>
                  <div className="price-turnaround">
                    <span className="price-turnaround-dot" aria-hidden="true" />
                    {pkg.turnaround}
                  </div>
                  <ul className="price-features">
                    {pkg.features.map((feature) => (
                      <li key={feature}>
                        <span className="price-check" aria-hidden="true">
                          ✓
                        </span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={`/brief?package=${pkg.id}`}
                    className={`btn price-cta${pkg.featured ? ' btn-dark' : ' btn-outline'}`}
                  >
                    {pkg.cta} <span aria-hidden="true">→</span>
                  </Link>
                </article>
              ))}
            </div>

            <div className="pricing-foot">
              <div className="addons">
                <h3 className="pricing-foot-title">Extras</h3>
                <ul className="addons-list">
                  {addOns.map((addon) => (
                    <li key={addon.name}>
                      <span className="addon-name">{addon.name}</span>
                      <span className="addon-price">{addon.price}</span>
                      <span className="addon-note">{addon.note}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="promise-card">
                <span className="promise-mark" aria-hidden="true">
                  M
                </span>
                <div>
                  <h3 className="pricing-foot-title">A promessa do primeiro corte</h3>
                  <p>
                    Você recebe um primeiro corte em até 48h após o kickoff. Se ele não corresponder ao briefing, eu
                    refaço a direção do zero uma vez, sem custo extra. Se cancelar antes do primeiro corte, o sinal
                    é devolvido ou vira crédito no estúdio.
                  </p>
                  <span className="promise-small">
                    Direitos comerciais completos no pagamento final · Arquivos-fonte no Launch Kit
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="section faq" aria-labelledby="faq-heading">
          <div className="container faq-grid">
            <div className="faq-intro">
              <p className="eyebrow">
                <span className="eyebrow-dot" /> FAQ
              </p>
              <h2 id="faq-heading">
                Perguntas, <em>respondidas.</em>
              </h2>
              <p>
                Ainda em dúvida? Me chama em{' '}
                <a href={`mailto:${siteConfig.email}`} className="text-link">
                  {siteConfig.email}
                </a>{' '}
                — resposta de verdade, normalmente em um dia útil.
              </p>
              <Link to="/studio" className="faq-studio-link">
                <span className="faq-studio-kicker">Ainda não quer contratar?</span>
                <span className="faq-studio-title">
                  Faça seu próprio loop no estúdio <span aria-hidden="true">↗</span>
                </span>
                <span className="faq-studio-note">Grátis · sem cadastro · exporta em menos de um minuto</span>
              </Link>
            </div>
            <div className="faq-list">
              {faqs.map((faq, index) => (
                <details className="faq-item" key={faq.q} open={index === 0}>
                  <summary>
                    <span className="faq-num">{String(index + 1).padStart(2, '0')}</span>
                    <span className="faq-q">{faq.q}</span>
                    <span className="faq-plus" aria-hidden="true" />
                  </summary>
                  <div className="faq-answer">
                    <p>{faq.a}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="conecte" className="section connect-section" aria-labelledby="connect-heading">
          <div className="container">
            <div className="connect-card">
              <div className="connect-copy">
                <p className="eyebrow">
                  <span className="eyebrow-dot" /> Acompanhe o processo
                </p>
                <h2 id="connect-heading">
                  Construo em público. <em>Vem junto.</em>
                </h2>
                <p>
                  Bastidores de código, animações, experimentos com IA e lançamentos — no YouTube, no Substack e nas
                  redes. Sem rotina fixa e sem promessa de post diário: publico quando tenho algo que vale a pena
                  mostrar.
                </p>
              </div>
              <div className="connect-links" aria-label="Redes e comunidades">
                {siteConfig.socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className="connect-link"
                  >
                    <span>{social.label}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
