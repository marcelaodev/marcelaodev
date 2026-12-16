import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SiteNav } from './SiteNav';

const links = [
  { to: '/#specimens', label: 'Amostras' },
  { to: '/#jogo', label: 'Jogo' },
  { to: '/#process', label: 'Processo' },
  { to: '/#pricing', label: 'Preços' },
  { to: '/#conecte', label: 'Conteúdos' },
  { to: '/#faq', label: 'FAQ' },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="site-nav">
      <SiteNav
        onToggleMenu={() => setOpen((value) => !value)}
        menuOpen={open}
        menuId="primary-mobile-menu"
        links={links}
        showStudio
        actions={
          <Link to="/brief" className="btn btn-small btn-accent">
            Começar projeto
          </Link>
        }
      />
      {open ? (
        <div id="primary-mobile-menu" className="mobile-menu">
          <nav aria-label="Mobile">
            {links.map((link) => (
              <Link key={link.to} to={link.to} onClick={() => setOpen(false)}>
                {link.label}
              </Link>
            ))}
            <Link to="/studio" onClick={() => setOpen(false)}>
              Studio <span className="pill-tag">Ferramenta grátis</span>
            </Link>
            <Link to="/brief" className="btn btn-accent mobile-menu-cta" onClick={() => setOpen(false)}>
              Começar projeto
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
