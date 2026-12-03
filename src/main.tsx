import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Inter: μία γραμματοσειρά για όλα (μεταβλητή, με ελληνικά).
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/inter/wght-italic.css';
// Manrope: οι τίτλοι (σύγχρονη, γεωμετρική, με την Inter του κειμένου).
import '@fontsource-variable/manrope/wght.css';
import './styles.css';
import App from './app';
import { dataFor, ensureData, menaionChunk, octoechosChunk } from './data/imported';
import { addDays, toneOfWeek } from './calendar';
import { feastById, feastHome, matchChurchFeast } from './typikon/church';

/**
 * Πριν από την πρώτη εμφάνιση: τα κομμάτια των βιβλίων για σήμερα (και ο μήνας της εορτής του ναού, που χρειάζεται κάθε
 * ημέρα για το απολυτίκιο του Ναού). Τα υπόλοιπα φορτώνονται όταν χρειαστούν.
 */
function initialData(): string[] {
  const now = new Date();
  const names = dataFor(now);
  // Οι ήχοι της Οκτωήχου για σήμερα και αύριο (ο Εσπερινός του Σαββάτου ανήκει ήδη στον ήχο της Κυριακής).
  for (const d of [now, addDays(now, 1)]) {
    const tone = toneOfWeek(d);
    if (tone) names.push(octoechosChunk(tone));
  }
  try {
    const church = JSON.parse(localStorage.getItem('analogion.settings.v1') ?? '{}')?.church;
    const feast = church ? (feastById(church.feastId) ?? matchChurchFeast(church.name ?? '')) : null;
    const home = feast ? feastHome(feast.id) : null;
    if (home?.kind === 'fixed') names.push(menaionChunk(home.key));
  } catch {
    /* χωρίς ρυθμίσεις */
  }
  return names;
}

void ensureData(initialData()).finally(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
