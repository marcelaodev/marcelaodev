import { createRoot } from 'react-dom/client';
import { Play } from './pages/Play';
import './portal.css';

/**
 * Standalone entry point for portal packages (CrazyGames, Poki, etc.).
 * Built with `vite.portal.config.ts` using relative asset paths so the zip can be
 * uploaded and run inside any portal iframe or static host.
 */
const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root was not found');

createRoot(rootElement).render(<Play standalone />);
