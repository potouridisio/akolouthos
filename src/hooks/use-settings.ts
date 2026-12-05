import { useCallback, useEffect, useState } from 'react';
import type { Church } from '../data/types';
import type { Place } from '../lib/format';

export type BishopTitle = 'Αρχιεπισκόπου' | 'Μητροπολίτου' | 'Επισκόπου';
export type Theme = 'auto' | 'light' | 'dark';
/** Η δέηση για το έθνος: σύντομη (όπως στο Ιερατικό), με τον στρατό, ή και με τα σώματα ασφαλείας (τοπική πρακτική). */
export type Nation = 'short' | 'army' | 'security';

export interface Settings {
  /** «YYYY-MM-DDTHH:mm» για δοκιμή (μόνο από τη διεύθυνση «?t=…» ή τα τεστ). Null = πραγματική ώρα. */
  testDateTime: string | null;
  fontScale: number;
  bishopTitle: BishopTitle;
  bishopName: string;
  nation: Nation;
  /** Ο τόπος στις δεήσεις («Υπέρ της πόλεως ταύτης»…): πόλη, κώμη, νήσος ή μονή, όπως στο Ιερατικόν. */
  place: Place;
  /** Οι μυστικές ευχές (ό,τι λέγεται χαμηλοφώνως): φαίνονται αρχικά, με την ένδειξη «Μυστικώς». */
  secretPrayers: boolean;
  /** Οι Βασιλικοί ψαλμοί (19, 20) στην αρχή του Όρθρου: συχνά παραλείπονται στις ενορίες, γι' αυτό κρυφοί αρχικά. */
  royalPsalms: boolean;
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
  bishopTitle: 'Μητροπολίτου',
  bishopName: '',
  nation: 'short',
  place: 'city',
  secretPrayers: true,
  royalPsalms: false,
  checkMode: false,
  theme: 'auto',
  church: null,
  churchAuto: true,
  collapsed: [],
};

import { OLD_IDS } from '../lib/old-ids';

const KEY = 'analogion.settings.v1';
/** Παλιό κλειδί (πριν από τη μετονομασία σε «analogion»): μεταφέρεται μία φορά. */
const LEGACY_KEY = 'analogio.settings.v1';

// Παλιά ονόματα (ελληνικά με λατινικούς χαρακτήρες) → τα σημερινά, ώστε να μη χαθούν οι αποθηκευμένες ρυθμίσεις.
const OLD_KEYS: Record<string, keyof Settings> = { episkoposTitle: 'bishopTitle', episkoposName: 'bishopName', ethnos: 'nation' };
const OLD_SERVICES: Record<string, string> = { orthros: 'matins', paraklisi: 'paraklesis' };
const OLD_SECTIONS: Record<string, string> = {
  arxi: 'start', eirinika: 'peace-litany', kekragarion: 'lord-i-have-cried', eisodos: 'entrance', anagnosmata: 'readings',
  ektenis: 'fervent-litany', apolysi: 'dismissal', vasilikoi: 'royal-psalms', exapsalmos: 'six-psalms', 'theos-kyrios': 'god-is-the-lord',
  stichologia: 'psalter-reading', 'psalmos-50': 'psalm-50', kanones: 'canons', kanon: 'canon', ainoi: 'lauds', doxologia: 'doxology',
  'antifono-a': 'antiphon-1', 'antifono-b': 'antiphon-2', 'antifono-g': 'antiphon-3', antifona: 'antiphons', trisagio: 'trisagion',
  apostolos: 'epistle', evangelio: 'gospel', cherouvikos: 'cherubic-hymn', symvolo: 'creed', anafora: 'anaphora', koinoniko: 'communion-hymn',
  koinonia: 'communion', 'o-en-panti': 'at-all-times', 'ores-pascha': 'paschal-hours', katichitikos: 'catechetical-homily',
};

function migrate(raw: Partial<Settings> & Record<string, unknown>): Partial<Settings> {
  const out: Record<string, unknown> = { ...raw };
  for (const [oldKey, newKey] of Object.entries(OLD_KEYS)) {
    if (oldKey in out) {
      if (!(newKey in out)) out[newKey] = out[oldKey];
      delete out[oldKey];
    }
  }
  const church = out.church as Settings['church'];
  if (church) {
    const id = (x: string | undefined) => (x ? (OLD_IDS[x] ?? x) : x);
    out.church = { ...church, id: id(church.id)!, feastId: id(church.feastId), feastId2: id(church.feastId2), saints: church.saints?.map((x) => id(x)!) };
  }
  if (Array.isArray(out.collapsed))
    out.collapsed = (out.collapsed as string[]).map((c) => {
      const [service = '', section = ''] = c.split(':');
      return `${OLD_SERVICES[service] ?? service}:${OLD_SECTIONS[section] ?? section}`;
    });
  return out as Partial<Settings>;
}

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
    const parsed = migrate(JSON.parse(raw) as Partial<Settings> & Record<string, unknown>);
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

/** Κείμενο που μπαίνει στη θέση του {BISHOP}. */
/** Η προσθήκη στη δέηση για το έθνος, μετά το «…εν αυτώ». */
export function armedForcesText(s: Settings): string {
  if (s.nation === 'short') return '';
  const army = ', και του κατά ξηράν, θάλασσαν και αέρα φιλοχρίστου ημών στρατού';
  return s.nation === 'security' ? `${army} και των σωμάτων ασφαλείας` : army;
}

export function bishopText(s: Settings): string {
  const name = s.bishopName.trim() || '(του δείνος)';
  return `${s.bishopTitle} ημών ${name}`;
}
