import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Noto Serif (κείμενα) και Commissioner (περιβάλλον): μεταβλητές, με ελληνικά.
import '@fontsource-variable/noto-serif/wght.css';
import '@fontsource-variable/noto-serif/wght-italic.css';
import '@fontsource-variable/commissioner/wght.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
