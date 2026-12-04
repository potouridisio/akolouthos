// Εγκατάσταση του ιστότοπου ως εφαρμογή (PWA): η συσκευή, αν είναι ήδη εγκατεστημένος, και το κουμπί «Εγκατάσταση» όπου
// το επιτρέπει ο browser (Chrome/Edge σε Android και υπολογιστή, μέσω του beforeinstallprompt). Στο iPhone δεν υπάρχει
// τέτοιο κουμπί: μόνο Κοινοποίηση → «Προσθήκη στην οθόνη Αφετηρίας» στον Safari.

/** Το συμβάν του Chrome (δεν είναι ακόμη στους τύπους του TypeScript). */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
/** iPhone/iPad (και iPad που δηλώνεται ως Mac, με οθόνη αφής). */
export const isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);
export const isAndroid = /Android/.test(ua);

/** Ανοιχτό ήδη ως εγκατεστημένη εφαρμογή (από το εικονίδιο της αρχικής οθόνης). */
export const isInstalled = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

const INSTALLED_KEY = 'analogion.installed';

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

// (Νωρίς, με το φόρτωμα του module: ο Chrome στέλνει το συμβάν μία φορά, λίγο μετά το άνοιγμα της σελίδας.)
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    try {
      localStorage.setItem(INSTALLED_KEY, '1');
    } catch {
      /* χωρίς αποθήκευση */
    }
    notify();
  });
  // Ο browser προσφέρει ξανά εγκατάσταση: δεν είναι πια εγκατεστημένο (π.χ. απεγκαταστάθηκε).
  window.addEventListener('beforeinstallprompt', () => {
    try {
      localStorage.removeItem(INSTALLED_KEY);
    } catch {
      /* χωρίς αποθήκευση */
    }
  });
}

/**
 * Εγκαταστάθηκε από αυτόν τον browser (το συμβάν appinstalled), για να λέει το ανενεργό κουμπί «Ήδη εγκατεστημένο»
 * αντί για «Δεν υποστηρίζεται». (Σε απλή καρτέλα ο browser δεν λέει αλλιώς αν η εφαρμογή είναι εγκατεστημένη.)
 */
export const wasInstalled = () => {
  try {
    return localStorage.getItem(INSTALLED_KEY) === '1';
  } catch {
    return false;
  }
};

/** Υπάρχει κουμπί «Εγκατάσταση» (ο browser το επιτρέπει και δεν έχει εγκατασταθεί ήδη). */
export const canInstall = () => deferred !== null;

export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Ανοίγει το παράθυρο εγκατάστασης του browser. */
export async function promptInstall(): Promise<void> {
  const e = deferred;
  if (!e) return;
  await e.prompt();
  await e.userChoice;
  // (Το συμβάν χρησιμοποιείται μία φορά.)
  deferred = null;
  notify();
}
