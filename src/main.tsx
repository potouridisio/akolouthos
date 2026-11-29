import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Literata (κείμενα) και Inter (UI): μεταβλητές, με πλήρες πολυτονικό (greek-ext).
import '@fontsource-variable/literata/wght.css';
import '@fontsource-variable/literata/wght-italic.css';
import '@fontsource-variable/inter/wght.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
