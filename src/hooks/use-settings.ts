import { useCallback, useEffect, useState } from 'react';
import type { Church } from '../data/types';
import { NOTIFY_HOUR, type NotifyMode } from '../lib/notifications';

export type Theme = 'auto' | 'light' | 'dark';

export interface Settings {
  /** «YYYY-MM-DDTHH:mm» για δοκιμή (μόνο από τη διεύθυνση «?t=…» ή τα τεστ). Null = πραγματική ώρα. */
  testDateTime: string | null;
  fontScale: number;
  /** Λειτουργία ελέγχου (διορθώσεις κειμένων): μόνο από τη διεύθυνση «?check=1». */
  checkMode: boolean;
  theme: Theme;
  church: Church | null;
  /** Ο ναός ακολουθεί τη θέση: ο κοντινότερος (μέχρι να διαλέξει κάποιος ναό με το χέρι). */
  churchAuto: boolean;
  /** Κλειστές ενότητες: «serviceId:sectionId» */
  collapsed: string[];
  /** Ειδοποιήσεις (αύριο εορτή / νηστεία). */
  notify: NotifyMode;
  /** Η ώρα τους, την προηγούμενη ημέρα (12–22). */
  notifyHour: number;
}

export const DEFAULT_SETTINGS: Settings = {
  testDateTime: null,
  fontScale: 1,
  checkMode: false,
  theme: 'auto',
  church: null,
  churchAuto: true,
  collapsed: [],
  notify: 'off',
  notifyHour: NOTIFY_HOUR,
};

import { OLD_IDS } from '../lib/old-ids';

const KEY = 'analogion.settings.v1';
/** Παλιό κλειδί (πριν από τη μετονομασία σε «analogion»): μεταφέρεται μία φορά. */
const LEGACY_KEY = 'analogio.settings.v1';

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
  // Παλιές ρυθμίσεις που δεν υπάρχουν πια: ο επίσκοπος (το κείμενο έχει κενό για το όνομα) και η δέηση για το έθνος (πάντα με
  // τον στρατό).
  for (const k of ['bishopTitle', 'bishopName', 'episkoposTitle', 'episkoposName', 'nation', 'ethnos', 'place']) delete out[k];
  const church = out.church as Settings['church'];
  if (church) {
    const id = (x: string | undefined) => (x ? (OLD_IDS[x] ?? x) : x);
    // Χωρίς τους Αγίους των κοντινών μονών (δεν υπάρχουν πια).
    const { saints: _s, ...rest } = church as typeof church & { saints?: string[] };
    out.church = { ...rest, id: id(church.id)!, feastId: id(church.feastId), feastId2: id(church.feastId2) };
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

