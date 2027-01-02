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
import { dataFor, ensureData, prefetchAround } from './data/days';
import { gospelDayPath, parseRoute } from './lib/route';

/** Η ημέρα που θα φανεί πρώτη: της διεύθυνσης («/2026-11-09/orthros/»), αλλιώς η σημερινή. */
const firstDay = parseRoute(gospelDayPath(window.location.pathname) ?? window.location.pathname)?.date ?? new Date();

/** Όταν ησυχάσει ο browser (το Safari δεν έχει requestIdleCallback). */
const whenIdle = (run: () => void) => ('requestIdleCallback' in window ? window.requestIdleCallback(run) : setTimeout(run, 2000));

// Πριν από την πρώτη εμφάνιση μόνο τα κείμενα της ημέρας· οι γειτονικοί μήνες μετά.
void ensureData(dataFor(firstDay)).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  whenIdle(() => prefetchAround(firstDay));
});
