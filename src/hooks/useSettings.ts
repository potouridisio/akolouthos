import { useCallback, useEffect, useState } from 'react';
import type { Church } from '../data/types';

export type EpiskoposTitle = 'Αρχιεπισκόπου' | 'Μητροπολίτου' | 'Επισκόπου';
export type Theme = 'auto' | 'light' | 'dark';

export interface Settings {
  /** «YYYY-MM-DDTHH:mm» για δοκιμή (μόνο από τη διεύθυνση «?t=…» ή τα τεστ)· null = πραγματική ώρα. */
  testDateTime: string | null;
  fontScale: number;
  episkoposTitle: EpiskoposTitle;
  episkoposName: string;
  /** Λειτουργία ελέγχου (διορθώσεις κειμένων): μόνο από τη διεύθυνση «?check=1». */
  checkMode: boolean;
  theme: Theme;
  church: Church | null;
  /** Ο ναός ακολουθεί τη θέση: ο κοντινότερος (μέχρι να διαλέξει κάποιος ναό με το χέρι). */
  churchAuto: boolean;
  /** Κλειστές ενότητες: «serviceId:sectionId» */
  collapsed: string[];
  /** Οδηγίες για τους πιστούς (όρθιοι, σταυρός…) μέσα στο κείμενο. */
  tips: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  testDateTime: null,
  fontScale: 1,
  episkoposTitle: 'Μητροπολίτου',
  episkoposName: '',
  checkMode: false,
  theme: 'auto',
  church: null,
  churchAuto: true,
  collapsed: [],
  tips: true,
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
export function episkoposText(s: Settings): string {
  const name = s.episkoposName.trim() || '(του δείνος)';
  return `${s.episkoposTitle} ημών ${name}`;
}
