import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Source Sans 3: μία γραμματοσειρά για όλα (μεταβλητή, με ελληνικά).
import '@fontsource-variable/source-sans-3/wght.css';
import '@fontsource-variable/source-sans-3/wght-italic.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
