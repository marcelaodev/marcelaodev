import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LogoMark, Wordmark } from './Logo';

interface NavLink {
  to: string;
  label: string;
}

interface SiteNavProps {
  links: NavLink[];
  actions?: ReactNode;
  showStudio?: boolean;
  menuOpen?: boolean;
  onToggleMenu?: () => void;
  menuId?: string;
  className?: string;
}

export function SiteNav({
  links,
  actions,
  showStudio = false,
  menuOpen = false,
  onToggleMenu,
  menuId,
  className = '',
}: SiteNavProps) {
  return (
    <div className={`nav-inner ${className}`.trim()}>
      <Link to="/" className="brand" aria-label="Marcelão Dev — início">
        <LogoMark size={30} />
        <Wordmark />
      </Link>

      <nav className="nav-links" aria-label="Principal">
        {links.map((link) => (
          <Link key={link.to} to={link.to}>
            {link.label}
          </Link>
        ))}
        {showStudio ? (
          <Link to="/studio" className="nav-studio-link">
            Studio <span className="pill-tag">Grátis</span>
          </Link>
        ) : null}
      </nav>

      <div className="nav-actions">
        {actions}
        {onToggleMenu ? (
          <button
            type="button"
            className="nav-menu-btn"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={onToggleMenu}
          >
            <span className="nav-menu-icon" aria-hidden="true">
              <span />
              <span />
            </span>
            {menuOpen ? 'Fechar' : 'Menu'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
