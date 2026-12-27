import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Inter: μία γραμματοσειρά για όλα (μεταβλητή, με ελληνικά).
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/inter/wght-italic.css';
// Manrope: οι τίτλοι (σύγχρονη, γεωμετρική, με την Inter του κειμένου).
import '@fontsource-variable/manrope/wght.css';
import 'lenis/dist/lenis.css';
import './styles.css';
import App from './app';
import { dataFor, ensureData } from './data/imported';

/** Πριν από την πρώτη εμφάνιση: τα κείμενα του DCS για σήμερα (και τους γειτονικούς μήνες). */
function initialData(): string[] {
  return dataFor(new Date());
}

void ensureData(initialData()).finally(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
