import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Inter: μία γραμματοσειρά για όλα (μεταβλητή, με ελληνικά).
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/inter/wght-italic.css';
// Source Serif 4: οι τίτλοι (συνδυασμός με την Inter του κειμένου).
import '@fontsource-variable/source-serif-4/opsz.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
