import { Link } from 'react-router-dom';
import { Nav } from '../components/Nav';
import { Footer } from '../components/Footer';

export function NotFound() {
  return (
    <div className="page">
      <Nav />
      <main className="not-found container" id="main">
        <p className="eyebrow">
          <span className="eyebrow-dot" /> Erro 404
        </p>
        <h1>
          Esse loop não existe. <em>Ainda.</em>
        </h1>
        <p>A página que você procurou mudou de lugar, foi lançada ou nem passou do storyboard.</p>
        <div className="not-found-actions">
          <Link to="/" className="btn btn-accent btn-large">
            Voltar para o início <span aria-hidden="true">→</span>
          </Link>
          <Link to="/studio" className="btn btn-ghost btn-large">
            Abrir o Loop Studio
          </Link>
        </div>
      </main>
      <Footer showCta={false} />
    </div>
  );
}
