import { Link } from 'react-router-dom';
import { siteConfig } from '../config';
import { LogoMark, Wordmark } from './Logo';

interface FooterProps {
  showCta?: boolean;
}

export function Footer({ showCta = true }: FooterProps) {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      {showCta ? (
        <section className="footer-cta">
          <div className="container footer-cta-inner">
            <div className="footer-cta-copy">
              <p className="eyebrow">
                <span className="eyebrow-dot" /> Pronto quando você estiver
              </p>
              <h2 className="footer-cta-title">
                Seu lançamento merece mais que <em>um print.</em>
              </h2>
              <p className="footer-cta-text">
                Manda um briefing de dois minutos. Você recebe orçamento fechado, vaga e primeiro corte em 48h. Sem
                call, sem mensalidade, sem drama.
              </p>
              <div className="footer-cta-actions">
                <Link to="/brief" className="btn btn-accent btn-large">
                  Começar um projeto <span aria-hidden="true">→</span>
                </Link>
                <Link to="/studio" className="btn btn-ghost btn-large">
                  Brincar no estúdio
                </Link>
              </div>
            </div>
            <div className="footer-cta-badge" aria-hidden="true">
              <div className="orbit-badge">
                <div className="orbit-badge-ring orbit-badge-ring-a" />
                <div className="orbit-badge-ring orbit-badge-ring-b" />
                <div className="orbit-badge-core">
                  <span>6s</span>
                  <small>loop de lançamento</small>
                </div>
                <span className="orbit-badge-sat orbit-badge-sat-a" />
                <span className="orbit-badge-sat orbit-badge-sat-b" />
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <div className="container footer-bottom">
        <div className="footer-brand">
          <Link to="/" className="brand" aria-label="Marcelão Dev — início">
            <LogoMark size={28} />
            <Wordmark />
          </Link>
          <p>
            Estúdio independente de engenharia criativa. Loops 3D, WebGL ao vivo e zero banco de imagens — por
            Marcelão Dev.
          </p>
        </div>
        <nav className="footer-links" aria-label="Rodapé">
          <div>
            <span className="footer-col-title">Estúdio</span>
            <Link to="/studio">Loop Studio</Link>
            <Link to="/play/">Orbit Lock (jogo)</Link>
            <Link to="/#specimens">Amostras</Link>
            <Link to="/#pricing">Preços</Link>
          </div>
          <div>
            <span className="footer-col-title">Começar</span>
            <Link to="/brief">Briefing de projeto</Link>
            <a href={`mailto:${siteConfig.email}`}>Email</a>
            <Link to="/#faq">FAQ</Link>
          </div>
          <div>
            <span className="footer-col-title">Conteúdo</span>
            {siteConfig.socials.slice(0, 4).map((social) => (
              <a key={social.label} href={social.url} target="_blank" rel="noreferrer">
                {social.label}
              </a>
            ))}
            <Link to="/#conecte">Todas as redes</Link>
          </div>
        </nav>
      </div>
      <div className="container footer-legal">
        <span>
          © {year} {siteConfig.brand}. Feito com Three.js, Web Audio e café demais.
        </span>
        <span className="footer-legal-mono">SEM BANCO DE IMAGENS · SEM MENSALIDADE · SEM REUNIÃO OBRIGATÓRIA</span>
      </div>
    </footer>
  );
}
