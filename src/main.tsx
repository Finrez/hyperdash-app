import { createRoot } from 'react-dom/client';
import { App } from './app';
import { boot } from './store';
import './style.css';
boot(); createRoot(document.getElementById('root')!).render(<App />);

// Glass buttons catch the light under the pointer
if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { const b = (e.target as Element).closest?.('.btn') as HTMLElement | null; if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`); }, { passive: true });
