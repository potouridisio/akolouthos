import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Manrope: μία γραμματοσειρά για όλα (μεταβλητή, με ελληνικά).
import '@fontsource-variable/manrope/wght.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
