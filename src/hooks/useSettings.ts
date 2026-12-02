import { useCallback, useEffect, useState } from 'react';
import type { Church } from '../data/types';

export type EpiskoposTitle = 'Αρχιεπισκόπου' | 'Μητροπολίτου' | 'Επισκόπου';
export type Theme = 'auto' | 'light' | 'dark';
/** Η δέηση για το έθνος: σύντομη (όπως στο Ιερατικό), με τον στρατό, ή και με τα σώματα ασφαλείας (τοπική πρακτική). */
export type Ethnos = 'short' | 'army' | 'security';
/** Ταχύτητα της αυτόματης κύλισης στην ανάγνωση. */
export type ScrollSpeed = 'slow' | 'medium' | 'fast';

export interface Settings {
  /** «YYYY-MM-DDTHH:mm» για δοκιμή (μόνο από τη διεύθυνση «?t=…» ή τα τεστ). Null = πραγματική ώρα. */
  testDateTime: string | null;
  fontScale: number;
  episkoposTitle: EpiskoposTitle;
  episkoposName: string;
  ethnos: Ethnos;
  /** Οι Βασιλικοί ψαλμοί (19, 20) στην αρχή του Όρθρου: συχνά παραλείπονται στις ενορίες, γι' αυτό κρυφοί αρχικά. */
  royalPsalms: boolean;
  scrollSpeed: ScrollSpeed;
  /** Λειτουργία ελέγχου (διορθώσεις κειμένων): μόνο από τη διεύθυνση «?check=1». */
  checkMode: boolean;
  theme: Theme;
  church: Church | null;
  /** Ο ναός ακολουθεί τη θέση: ο κοντινότερος (μέχρι να διαλέξει κάποιος ναό με το χέρι). */
  churchAuto: boolean;
  /** Κλειστές ενότητες: «serviceId:sectionId» */
  collapsed: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  testDateTime: null,
  fontScale: 1,
  episkoposTitle: 'Μητροπολίτου',
  episkoposName: '',
  ethnos: 'short',
  royalPsalms: false,
  scrollSpeed: 'medium',
  checkMode: false,
  theme: 'auto',
  church: null,
  churchAuto: true,
  collapsed: [],
};

const KEY = 'analogion.settings.v1';
/** Παλιό κλειδί (πριν από τη μετονομασία σε «analogion»): μεταφέρεται μία φορά. */
const LEGACY_KEY = 'analogio.settings.v1';

function load(): Settings {
  try {
    if (!localStorage.getItem(KEY)) {
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy) {
        localStorage.setItem(KEY, legacy);
        localStorage.removeItem(LEGACY_KEY);
      }
    }
    const raw = localStorage.getItem(KEY);
    if (!raw) return withUrlOverrides(DEFAULT_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return withUrlOverrides({ ...DEFAULT_SETTINGS, ...parsed });
  } catch {
    return withUrlOverrides(DEFAULT_SETTINGS);
  }
}

/** Δοκιμή από τη γραμμή διευθύνσεων: «?t=2026-12-25T18:00» (ή «?t=now»). */
function withUrlOverrides(s: Settings): Settings {
  try {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('t');
    // Η λειτουργία ελέγχου δεν αποθηκεύεται: μόνο με «?check=1» στη διεύθυνση.
    const out: Settings = { ...s, checkMode: params.get('check') === '1' };
    if (t === 'now') return { ...out, testDateTime: null };
    if (t && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(t)) return { ...out, testDateTime: t };
    return out;
  } catch {
    /* εκτός browser */
  }
  return { ...s, checkMode: false };
}

/** Ρυθμίσεις με αποθήκευση στο localStorage. */
export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const [settings, setSettings] = useState<Settings>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* ιδιωτική περιήγηση ή γεμάτος χώρος: συνεχίζουμε χωρίς αποθήκευση */
    }
  }, [settings]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  return [settings, update];
}

/** Κείμενο που μπαίνει στη θέση του {EPISKOPOS}. */
/** Η προσθήκη στη δέηση για το έθνος, μετά το «…εν αυτώ». */
export function stratosText(s: Settings): string {
  if (s.ethnos === 'short') return '';
  const army = ', και του κατά ξηράν, θάλασσαν και αέρα φιλοχρίστου ημών στρατού';
  return s.ethnos === 'security' ? `${army} και των σωμάτων ασφαλείας` : army;
}

export function episkoposText(s: Settings): string {
  const name = s.episkoposName.trim() || '(του δείνος)';
  return `${s.episkoposTitle} ημών ${name}`;
}
