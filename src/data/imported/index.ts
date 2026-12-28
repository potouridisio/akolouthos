/**
 * Τα κείμενα: GOA Digital Chant Stand (dcs.json, ανά ημέρα) και το Ψαλτήριο του GOA (glt.goarch.org).
 * Τα κείμενα του DCS είναι σε κομμάτια ανά μήνα (όχι από κάποιον server): φορτώνονται όταν χρειαστούν και ο service
 * worker τα αποθηκεύει όλα για χρήση χωρίς σύνδεση (βλ. scripts/data-chunks.mjs). Η ανάγνωση μένει σύγχρονη: ό,τι δεν
 * έχει φορτωθεί ακόμη επιστρέφει undefined και ζητείται, και μόλις έρθει, όσοι ακούν (η εφαρμογή) ξαναχτίζουν.
 */

import { months as DCS_MONTHS } from 'virtual:dcs/index';
import { GLORY_BOTH_NOW } from '../build';
import { type Packed, unpackStrings } from '../../lib/pack-strings';

type Loader = () => Promise<{ default: Packed }>;

/**
 * Λεξικό που διαβάζεται σύγχρονα αλλά τα δεδομένα του είναι σε κομμάτια: κάθε κλειδί ανήκει σε ένα κομμάτι
 * (chunkFor). Αν δεν έχει φορτωθεί, ζητείται και η τιμή είναι undefined (μόλις έρθει, η εφαρμογή ξαναχτίζει).
 * (Proxy: ο υπόλοιπος κώδικας το διαβάζει σαν απλό αντικείμενο, DCS_DAYS['2026-11-01'] κ.λπ.)
 */
function lazyDict<T>(
  chunkFor: (key: string) => string,
  select: (data: unknown, key: string) => T | undefined,
  names: string[],
  keysOf: (name: string, data: unknown) => string[],
): Record<string, T> {
  const value = (key: string) => {
    // (Μόνο κλειδιά με υπαρκτό κομμάτι: όχι π.χ. «toJSON» που ζητά το JSON.stringify.)
    const name = chunkFor(key);
    if (!(name in LOADERS)) return undefined;
    const data = chunk<unknown>(name);
    return data === undefined ? undefined : select(data, key);
  };
  const loadedKeys = () => names.flatMap((n) => (chunks.has(n) ? keysOf(n, chunks.get(n)) : []));
  return new Proxy({} as Record<string, T>, {
    get: (_t, key) => (typeof key === 'string' ? value(key) : undefined),
    has: (_t, key) => typeof key === 'string' && value(key) !== undefined,
    ownKeys: () => loadedKeys(),
    getOwnPropertyDescriptor: (_t, key) => {
      const v = typeof key === 'string' ? value(key) : undefined;
      return v === undefined ? undefined : { value: v, enumerable: true, configurable: true, writable: false };
    },
  });
}

/** Τα κομμάτια: «dcs-YYYY-MM», ένα ανά μήνα του DCS (από το scripts/data-chunks.mjs). */
const LOADERS: Record<string, Loader> = Object.fromEntries(Object.entries(DCS_MONTHS).map(([m, load]) => [`dcs-${m}`, load]));

const chunks = new Map<string, unknown>();
const pending = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;

function loadChunk(name: string): Promise<void> {
  if (chunks.has(name)) return Promise.resolve();
  let p = pending.get(name);
  if (!p) {
    p = LOADERS[name]!()
      .then((m) => {
        chunks.set(name, unpackStrings(m.default));
        version++;
        listeners.forEach((l) => l());
      })
      .catch(() => {
        // (Χωρίς σύνδεση και χωρίς αποθήκευση: θα ξαναζητηθεί την επόμενη φορά.)
        pending.delete(name);
      });
    pending.set(name, p);
  }
  return p;
}

/** Τα δεδομένα ενός κομματιού, αν έχει φορτωθεί. Αλλιώς ζητείται (και επιστρέφει undefined). */
function chunk<T = unknown>(name: string): T | undefined {
  const d = chunks.get(name) as T | undefined;
  if (d === undefined && name in LOADERS) void loadChunk(name);
  return d;
}

/** Φόρτωση κομματιών (π.χ. πριν από την πρώτη εμφάνιση). */
export function ensureData(names: string[]): Promise<void> {
  return Promise.all(names.filter((n) => n in LOADERS).map(loadChunk)).then(() => undefined);
}

/** Όλα τα κομμάτια (tests, στατικές σελίδες). */
export function preloadAllData(): Promise<void> {
  return ensureData(Object.keys(LOADERS));
}

/** Ειδοποίηση όταν φορτωθεί νέο κομμάτι (για useSyncExternalStore). */
export function subscribeData(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Αυξάνει με κάθε κομμάτι που φορτώνεται. */
export function dataVersion(): number {
  return version;
}

const chunkOf = (d: Date) => `dcs-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/**
 * Τα κομμάτια που χρειάζεται μια ημέρα: ο μήνας της, και ο γειτονικός μόνο στην αρχή ή στο τέλος του μήνα (Εσπερινός της
 * επομένης κ.λπ.). Ό,τι άλλο χρειαστεί (π.χ. προεόρτια) ζητείται μόνο του.
 */
export function dataFor(date: Date): string[] {
  const names = [-1, 0, 1].map((n) => chunkOf(new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)));
  return [...new Set(names)].filter((n) => n in LOADERS);
}

/**
 * Κατεβάζει από πριν τους γειτονικούς μήνες, ώστε η αλλαγή ημέρας να είναι άμεση. Δεν ειδοποιεί κανέναν: η ακολουθία που
 * φαίνεται δεν ξαναχτίζεται.
 */
export function prefetchAround(date: Date): void {
  for (const n of [-1, 1]) {
    const name = chunkOf(new Date(date.getFullYear(), date.getMonth() + n, 1));
    if (name in LOADERS && !chunks.has(name)) void LOADERS[name]!().catch(() => undefined);
  }
}

// ───────────── Ψαλτήριο (λειτουργικό) ─────────────

import psalterJson from './psalter.json';

interface PsalmText {
  psalm: number;
  verses: string[];
}

const PSALTER = psalterJson as unknown as { kathismata: Record<string, PsalmText[][]> };

const KATHISMA_NUM: Record<string, number> = {
  α: 1, β: 2, γ: 3, δ: 4, ε: 5, ς: 6, ζ: 7, η: 8, θ: 9, ι: 10, ια: 11, ιβ: 12, ιγ: 13, ιδ: 14, ιε: 15, ις: 16, ιζ: 17, ιη: 18, ιθ: 19, κ: 20,
};

/**
 * Το κείμενο ενός καθίσματος («Κάθισμα ζ΄»), με επικεφαλίδα ανά ψαλμό και το «Δόξα Πατρί… Και νυν…» στο τέλος
 * κάθε στάσης· στη μορφή «[[ετικέτα]] κείμενο» που δείχνει το μεταβλητό μπλοκ.
 */
export function kathismaText(name: string | number, stasesCount?: number): string | undefined {
  const m = typeof name === 'number' ? null : /Κάθισμα (\S+?)΄/.exec(name);
  const stases = PSALTER.kathismata[String(typeof name === 'number' ? name : (m ? KATHISMA_NUM[m[1]!] ?? '' : ''))];
  if (!stases) return undefined;
  const lines: string[] = [];
  const chosen = stases.slice(0, stasesCount ?? stases.length);
  const last = chosen.at(-1);
  for (const stasis of chosen) {
    for (const p of stasis) {
      lines.push(`[[Ψαλμός ${p.psalm}]] ${p.verses[0] ?? ''}`, ...p.verses.slice(1));
    }
    // (Ολόκληρο, όπως παντού: όχι «Δόξα… Και νυν…».)
    lines.push(`${GLORY_BOTH_NOW} Ἀλληλούϊα. Ἀλληλούϊα. Ἀλληλούϊα. Δόξα σοι ὁ Θεός. (3)`);
    // Ανάμεσα στις στάσεις, και στο τέλος, όπως λέγονται στις ενορίες (28/11, 11 και 12/12/2026).
    lines.push(stasis === last ? 'Ἡ ἐλπὶς ἡμῶν, Κύριε, δόξα σοι.' : `Κύριε, ἐλέησον. (3) ${GLORY_BOTH_NOW}`);
  }
  return lines.join('\n');
}

/** Οι στίχοι ενός ψαλμού όπως στο Ψαλτήριο (π.χ. 4 → «Ἐν τῷ ἐπικαλεῖσθαί με…», …). */
export function psalterVerses(psalm: number): string[] | undefined {
  for (const stases of Object.values(PSALTER.kathismata))
    for (const stasis of stases) for (const p of stasis) if (p.psalm === psalm) return p.verses;
  return undefined;
}

// ───────────── GOA Digital Chant Stand ─────────────

/** Ένα μεταβλητό του DCS: στίχος, ύμνος (με ετικέτα, ήχο, πηγή) ή «Δόξα»/«Και νυν». */
export interface DcsItem {
  kind: 'verse' | 'hymn' | 'glory' | 'bothnow' | 'glorybothnow' | 'church' | 'refrain' | 'heading' | 'read' | 'say' | 'kathisma' | 'ektenia' | 'stereosai' | 'dismissal' | 'greatLitany';
  /** Για το «say»: ποιος το λέει (D, I, X, L, An). */
  role?: string;
  text?: string;
  label?: string;
  tone?: string;
  melody?: string;
  book?: string;
  /** Από ποιο βιβλίο του DCS (για τις κάρτες): «le.go» Ευαγγέλιον, «prokeimenon», «sy.me» Συναξάριον κ.λπ. */
  src?: string;
}
export interface DcsDay {
  /**
   * Τα απολυτίκια του Μηναίου (ή της ημέρας) σε Όρθρο και Λειτουργία, όπου στη θέση τους είναι γραμμένο το δικό του
   * απολυτίκιο του Αγίου (scripts/dcs/own-apolytikia): ετικέτες [του Μηναίου, του Αγίου]. Προεπιλογή του Μηναίου, όπως στα
   * Δίπτυχα. Όρθρος: στο κομμάτι part, από τη θέση at, count
   * στοιχεία → items· Λειτουργία: το Γ΄ αντίφωνο και η Είσοδος ολόκληρα.
   */
  menaionApolytikia?: {
    labels: [string, string];
    /** (dcs, entranceDcs: όπως ήταν πριν από τις διορθώσεις των Διπτύχων, για το scripts/dcs/own-apolytikia.) */
    matins: { part: number; at: number; count: number; items: DcsItem[]; dcs?: DcsItem[] }[];
    liturgy: { antiphon3?: DcsItem[]; entrance?: DcsItem[]; entranceDcs?: DcsItem[] };
  };
  /** Η μνήμη της ημέρας όπως στο εξώφυλλο του Όρθρου στο DCS (Μηναίον). */
  memory?: string;
  vespers?: {
    full?: { bk: string; items: DcsItem[] }[];
    /**
     * Επιλογή μόνο στα απολυτίκια: ετικέτες [της ημέρας, του Αγίου] και τα απολυτίκια του Αγίου. Δεύτερος Άγιος της ημέρας
     * (scripts/dcs/alt-apolytikia), ή δικό του απολυτίκιο αντί κοινού (own, scripts/dcs/own-apolytikia). Προεπιλογή η ακολουθία της ημέρας, όπως στα
     * Δίπτυχα.
     */
    apolytikionChoice?: { labels: [string, string]; keywords: string[][]; items: DcsItem[]; own?: boolean;
      /** Τρίτη καρτέλα: του Μηναίου (ή της ημέρας), όταν η δεύτερη είναι άλλου Αγίου. */
      common?: { label: string; items: DcsItem[] } };
    lordIHaveCried?: DcsItem[]; prokeimenon?: DcsItem[]; aposticha?: DcsItem[]; apolytikia?: DcsItem[]; readings?: DcsItem[] };
  matins?: {
    /** Ολόκληρος ο Όρθρος του DCS, ανά σελιδοδείκτη (με σημάδια για όσα συνθέτει η εφαρμογή). */
    full?: { bk: string; items: DcsItem[] }[];
  };
  /** Μικρό: middle (τα της ημέρας) και ephrem (Σαρακοστή: λέγεται η Ευχή του Αγίου Εφραίμ), guardian (λέγονται «Επί σοι χαίρει», «Άγιε Άγγελε», «Θεοτόκε Παρθένε»). Μέγα (great): canon. gospel: Καθαρά Εβδομάδα, πριν από την απόλυση. */
  compline?: { middle?: DcsItem[]; ephrem?: boolean; guardian?: boolean; great?: boolean; canon?: DcsItem[]; gospel?: DcsItem[] };
  /** Οι Μεγάλες Ώρες (Μ. Παρασκευή, Παραμονές Χριστουγέννων και Θεοφανείων), ανά Ώρα. */
  royalHours?: { title: string; items: DcsItem[] }[];
  presanctified?: { readings?: DcsItem[] };
  liturgy?: {
    /** Ολόκληρη η Εσπερινή Λειτουργία (Παραμονές, Μ. Πέμπτη, Μ. Σάββατο). */
    full?: { bk: string; items: DcsItem[] }[];
    antiphons?: DcsItem[][];
    eisodikon?: string;
    entrance?: DcsItem[];
    communionHymn?: string;
    /** Απόστολος και Ευαγγέλιο ολόκληρα (προκείμενο, αναγνώσματα, αλληλουιάριο). */
    readings?: DcsItem[];
    /** «Ύμνος εις την Θεοτόκον»: το «Άξιόν εστιν» ή ό,τι ψάλλεται αντί αυτού. */
    axion?: DcsItem[];
    /** Λειτουργία του Μ. Βασιλείου: οι λόγοι της Συστάσεως (του Άρτου, του Ποτηρίου), όπως ακούγονται. */
    institution?: string[];
  };
}
/** Τα μεταβλητά κάθε (λειτουργικής) ημέρας από το DCS, κλειδί «YYYY-MM-DD» (κομμάτια ανά μήνα). */
export const DCS_DAYS = lazyDict<DcsDay>(
  (key) => `dcs-${key.slice(0, 7)}`,
  (data, key) => (data as Record<string, DcsDay>)[key],
  Object.keys(LOADERS).filter((n) => n.startsWith('dcs-')),
  (_n, data) => Object.keys(data as object),
);
