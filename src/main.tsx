import { createRoot } from 'react-dom/client';
import { App } from './app';
import { boot } from './store';
import './style.css';
boot(); createRoot(document.getElementById('root')!).render(<App />);
