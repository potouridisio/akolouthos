import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/gfs-didot/greek-400.css';
import '@fontsource/gfs-didot/latin-400.css';
import '@fontsource/commissioner/greek-400.css';
import '@fontsource/commissioner/greek-600.css';
import '@fontsource/commissioner/latin-400.css';
import '@fontsource/commissioner/latin-600.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
