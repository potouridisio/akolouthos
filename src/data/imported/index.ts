/**
 * Η δική μας βάση κειμένων, εισαγμένη μία φορά από ψηφιακή πηγή (azbyka.ru, melodos.com, Βικιθήκη)· διορθώνεται πλέον μόνο με το GOA Digital Chant Stand.
 * Τα μεγάλα βιβλία είναι σε κομμάτια της εφαρμογής (όχι από κάποιον server): φορτώνονται όταν χρειαστούν και ο service
 * worker τα αποθηκεύει όλα για χρήση χωρίς σύνδεση (βλ. «Φόρτωση σε κομμάτια» και scripts/data-chunks.mjs).
 */
import octoechosBase from 'virtual:octoechos/base';
import lectionaryBase from 'virtual:lectionary/base';

export interface ImportedHymn {
  text: string;
  /** Κόκκινη επικεφαλίδα πριν από τον ύμνο (π.χ. «Θεοτοκίον», «Ο Ειρμός», προσόμοιο). */
  label?: string;
  /** Στίχος που προηγείται (π.χ. στα Απόστιχα: «Εις πάσαν την γην εξήλθεν…»). */
  verse?: string;
  /** Ήχος του ύμνου, όπως τον τυπώνει το βιβλίο (π.χ. «πλ. β΄»). */
  tone?: string;
}

export interface ImportedOde {
  ode: number;
  hymns: ImportedHymn[];
}

export interface OctoechosSunday {
  vespers: { lordIHaveCried: string[]; dogmatikon: string; aposticha: string[]; apostichaTheotokion: string };
  matins: {
    kathismata: ImportedHymn[][];
    hypakoe: string;
    anavathmoi: ImportedHymn[];
    canon: ImportedOde[];
    kontakion?: string;
    oikos?: string;
    lauds: string[];
  };
  makarismoi: string[];
}

export interface OctoechosWeekday {
  vespers: {
    lordIHaveCried: ImportedHymn[];
    lordIHaveCriedTheotokion?: string;
    aposticha: ImportedHymn[];
    apostichaTheotokion?: string;
  };
  matins: {
    kathismata: ImportedHymn[][];
    canon: ImportedOde[];
    aposticha: ImportedHymn[];
    apostichaTheotokion?: string;
  };
  makarismoi: string[];
}

interface ImportedEothinon {
  n: number;
  letter: string;
  exaposteilarion?: string;
  exaposteilarionTheotokion?: string;
  doxastikon?: string;
  doxastikonTone: string;
  perikope: string;
  gospel: string;
}

interface ImportedOctoechos {
  source: { title: string; url: string; retrieved: string };
  tones: Record<string, { sunday: OctoechosSunday; days: (OctoechosWeekday | null)[] }>;
  eothina: ImportedEothinon[];
}

/** Η Οκτώηχος: οι ήχοι σε χωριστά κομμάτια («octoechos-N»), η πηγή και τα εωθινά στο κύριο bundle. */
export const IMPORTED_OCTOECHOS: ImportedOctoechos = {
  ...(octoechosBase as unknown as Omit<ImportedOctoechos, 'tones'>),
  tones: lazyDict(
    (tone) => `octoechos-${tone}`,
    (data) => data as ImportedOctoechos['tones'][string],
    ['1', '2', '3', '4', '5', '6', '7', '8'].map((t) => `octoechos-${t}`),
    (name) => [name.slice('octoechos-'.length)],
  ),
};

/** Το κομμάτι ενός ήχου της Οκτωήχου (για προφόρτωση). */
export function octoechosChunk(tone: number): string {
  return `octoechos-${tone}`;
}

/** Κυριακή του ήχου (1–8). */
export function octoechosSunday(tone: number): OctoechosSunday | null {
  return IMPORTED_OCTOECHOS.tones[String(tone)]?.sunday ?? null;
}

/** Καθημερινή του ήχου: weekday 1 = Δευτέρα … 6 = Σάββατο (λειτουργική ημέρα). */
export function octoechosWeekday(tone: number, weekday: number): OctoechosWeekday | null {
  if (weekday < 1 || weekday > 6) return null;
  return IMPORTED_OCTOECHOS.tones[String(tone)]?.days[weekday - 1] ?? null;
}

export function importedEothinon(n: number): ImportedEothinon | null {
  return IMPORTED_OCTOECHOS.eothina[n - 1] ?? null;
}

/**
 * Ένωση ύμνων σε κείμενο για ένα μεταβλητό: κάθε ύμνος σε δική του γραμμή,
 * με την ετικέτα του σε μορφή «[[ετικέτα]]» (το UI τη δείχνει κόκκινη).
 */
export function joinHymns(hymns: ImportedHymn[]): string {
  return hymns.map((h) => (h.label ? `[[${h.label}]] ${h.text}` : h.text)).join('\n');
}

// ───────────── Τριώδιο, Πεντηκοστάριο, Μηναίο (κοινή μορφή «ημέρας») ─────────────

import greekMenaionJson from './greek-menaion.json';
import feastKaiNyn from 'virtual:feast-kai-nyn';

export interface DayTexts {
  title: string;
  /** Λειτουργία της εορτής: αντίφωνα, εισοδικό, «Εξαιρέτως», κοινωνικό. */
  liturgy?: { antiphons?: string; entranceHymn?: string; itIsTrulyRight?: string; communionHymn?: string };
  /** Μνήμη της ημέρας (Μηναίο), π.χ. «Μνήμη του Αγίου Αποστόλου Ακύλα». */
  memory?: string;
  vespers?: {
    stichera?: ImportedHymn[];
    sticheraDoxastikon?: ImportedHymn;
    sticheraTheotokion?: ImportedHymn;
    aposticha?: ImportedHymn[];
    apostichaDoxastikon?: ImportedHymn;
    apostichaTheotokion?: ImportedHymn;
    apolytikion?: ImportedHymn;
    /** Όλα τα απολυτίκια της ημέρας (π.χ. της Αγίας ΚΑΙ του Οσίου), με τον ήχο τους, χωρίς τα «Έτερον». */
    apolytikia?: { label?: string; tone?: number; text: string }[];
    /** Μέγα προκείμενο του Εσπερινού, όπου το τυπώνει το βιβλίο (π.χ. Διακαινήσιμος). */
    prokeimenon?: { tone: string; text: string; verses: string[] };
    /** Λιτή: ιδιόμελα, δοξαστικό, θεοτοκίο. */
    lity?: ImportedHymn[];
    lityDoxastikon?: ImportedHymn;
    lityTheotokion?: ImportedHymn;
    /** Αναγνώσματα: label = τίτλος και κεφάλαια, text = κείμενο (κενό αν λείπει). */
    readings?: ImportedHymn[];
  };
  matins?: {
    kathismata?: ImportedHymn[][];
    canon?: ImportedOde[];
    kontakion?: ImportedHymn;
    oikos?: ImportedHymn;
    /** Κατηχητικός λόγος (Πάσχα). */
    catechetical?: string;
    /** Προκείμενο του Όρθρου (εορτές). */
    prokeimenon?: { tone: string; text: string; verses: string[] };
    /** Ιδιόμελο μετά τον Ψαλμό 50. */
    idiomelon50?: ImportedHymn;
    /** Κάθισμα μετά την γ΄ ωδή (με δοξαστικό/θεοτοκίο). */
    kathisma3?: ImportedHymn[];
    /** Συναξάριο (μετά την ς΄ ωδή): μνήμη, στίχοι, αναφορές των Αγίων της ημέρας. */
    synaxarion?: string;
    exaposteilaria?: ImportedHymn[];
    lauds?: ImportedHymn[];
    laudsDoxastikon?: ImportedHymn;
    laudsTheotokion?: ImportedHymn;
    aposticha?: ImportedHymn[];
    apostichaDoxastikon?: ImportedHymn;
    apostichaTheotokion?: ImportedHymn;
  };
}

interface DayBook {
  source: { title: string; url: string; retrieved: string };
  days: Record<string, DayTexts>;
}

// ───────────── Φόρτωση σε κομμάτια ─────────────
// Το Μηναίο (ανά μήνα), το Τριώδιο και το Πεντηκοστάριο δεν είναι στο κύριο bundle: φορτώνονται όταν χρειαστούν (και ο
// service worker τα αποθηκεύει όλα για χρήση χωρίς σύνδεση). Η ανάγνωση μένει σύγχρονη: ό,τι δεν έχει φορτωθεί ακόμη
// επιστρέφει null και ζητείται, και μόλις έρθει, όσοι ακούν (η εφαρμογή) ξαναχτίζουν την ακολουθία.

type Days = Record<string, DayTexts>;
type Loader = () => Promise<{ default: unknown }>;

/**
 * Λεξικό που διαβάζεται σύγχρονα αλλά τα δεδομένα του είναι σε κομμάτια: κάθε κλειδί ανήκει σε ένα κομμάτι
 * (chunkFor). Αν δεν έχει φορτωθεί, ζητείται και η τιμή είναι undefined (μόλις έρθει, η εφαρμογή ξαναχτίζει).
 * (Proxy: ο υπόλοιπος κώδικας το διαβάζει σαν απλό αντικείμενο, LECTIONARY.gospel['F:12-03'] κ.λπ.)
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

/** Τα κομμάτια: «menaion-MM», «triodion», «pentecostarion». (Ρητά imports, για να τα βρίσκει το Vite.) */
const LOADERS: Record<string, Loader> = {
  'menaion-01': () => import('virtual:menaion/01'),
  'menaion-02': () => import('virtual:menaion/02'),
  'menaion-03': () => import('virtual:menaion/03'),
  'menaion-04': () => import('virtual:menaion/04'),
  'menaion-05': () => import('virtual:menaion/05'),
  'menaion-06': () => import('virtual:menaion/06'),
  'menaion-07': () => import('virtual:menaion/07'),
  'menaion-08': () => import('virtual:menaion/08'),
  'menaion-09': () => import('virtual:menaion/09'),
  'menaion-10': () => import('virtual:menaion/10'),
  'menaion-11': () => import('virtual:menaion/11'),
  'menaion-12': () => import('virtual:menaion/12'),
  triodion: () => import('./triodion.json'),
  pentecostarion: () => import('./pentecostarion.json'),
  'octoechos-1': () => import('virtual:octoechos/1'),
  'octoechos-2': () => import('virtual:octoechos/2'),
  'octoechos-3': () => import('virtual:octoechos/3'),
  'octoechos-4': () => import('virtual:octoechos/4'),
  'octoechos-5': () => import('virtual:octoechos/5'),
  'octoechos-6': () => import('virtual:octoechos/6'),
  'octoechos-7': () => import('virtual:octoechos/7'),
  'octoechos-8': () => import('virtual:octoechos/8'),
  'lectionary-cycle': () => import('virtual:lectionary/cycle'),
  'dcs-2026-11': () => import('virtual:dcs/2026-11'),
  'dcs-2026-12': () => import('virtual:dcs/2026-12'),
  'dcs-2027-01': () => import('virtual:dcs/2027-01'),
  'dcs-2027-02': () => import('virtual:dcs/2027-02'),
  'dcs-2027-03': () => import('virtual:dcs/2027-03'),
  'dcs-2027-04': () => import('virtual:dcs/2027-04'),
  'dcs-2027-05': () => import('virtual:dcs/2027-05'),
  'dcs-2027-06': () => import('virtual:dcs/2027-06'),
  'lectionary-01': () => import('virtual:lectionary/01'),
  'lectionary-02': () => import('virtual:lectionary/02'),
  'lectionary-03': () => import('virtual:lectionary/03'),
  'lectionary-04': () => import('virtual:lectionary/04'),
  'lectionary-05': () => import('virtual:lectionary/05'),
  'lectionary-06': () => import('virtual:lectionary/06'),
  'lectionary-07': () => import('virtual:lectionary/07'),
  'lectionary-08': () => import('virtual:lectionary/08'),
  'lectionary-09': () => import('virtual:lectionary/09'),
  'lectionary-10': () => import('virtual:lectionary/10'),
  'lectionary-11': () => import('virtual:lectionary/11'),
  'lectionary-12': () => import('virtual:lectionary/12'),
};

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
        // (Τριώδιο/Πεντηκοστάριο: ολόκληρο το βιβλίο, κρατιούνται οι ημέρες του.)
        chunks.set(name, name === 'triodion' || name === 'pentecostarion' ? (m.default as DayBook).days : m.default);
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
function chunk<T = Days>(name: string): T | undefined {
  const d = chunks.get(name) as T | undefined;
  if (d === undefined) void loadChunk(name);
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

/** Ο μήνας του Μηναίου («menaion-MM») για μια ημερομηνία ή ένα κλειδί «MM-DD». */
export function menaionChunk(key: string | Date): string {
  const mm = typeof key === 'string' ? key.slice(0, 2) : String(key.getMonth() + 1).padStart(2, '0');
  return `menaion-${mm}`;
}

/**
 * Τα κομμάτια που χρειάζεται μια ημέρα: Μηναίο και αναγνώσματα του Μηνολογίου για τον μήνα της και τους γειτονικούς
 * (Εσπερινός της επομένης, προεόρτια και μεθέορτα), ο κύκλος των αναγνωσμάτων, και από Ιανουάριο ως Ιούλιο το Τριώδιο
 * και το Πεντηκοστάριο. (Οι ήχοι της Οκτωήχου: octoechosChunk, κατά τον ήχο της εβδομάδας.)
 */
export function dataFor(date: Date): string[] {
  const months = [-1, 0, 1].map((d) => String(new Date(date.getFullYear(), date.getMonth() + d, 1).getMonth() + 1).padStart(2, '0'));
  const out = [...months.map((m) => `menaion-${m}`), 'lectionary-cycle', ...months.map((m) => `lectionary-${m}`)];
  if (date.getMonth() <= 6) out.push('triodion', 'pentecostarion');
  for (const d of [-1, 0, 1]) {
    const m = new Date(date.getFullYear(), date.getMonth() + d, 1);
    const name = `dcs-${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
    if (name in LOADERS) out.push(name);
  }
  return out;
}

/** Τριώδιο (Πάσχα −70 … −1) ή Πεντηκοστάριο (Πάσχα 0 … +56), κατά την απόσταση από το Πάσχα. */
export function seasonTexts(offset: number | '1-george'): DayTexts | null {
  if (offset === '1-george') return chunk('pentecostarion')?.[offset] ?? null;
  if (offset >= -70 && offset < 0) return chunk('triodion')?.[String(offset)] ?? null;
  // Κυριακή του Πάσχα: ο Εσπερινός της (Μ. Σάββατο πρωί) είναι στο Τριώδιο.
  if (offset === 0) {
    const p = chunk('pentecostarion')?.['0'] ?? null;
    const sat = chunk('triodion')?.['0']?.vespers;
    return p && sat && !p.vespers?.stichera?.length ? { ...p, vespers: sat } : p;
  }
  if (offset >= 0 && offset <= 56) return chunk('pentecostarion')?.[String(offset)] ?? null;
  return null;
}

/**
 * «Και νυν» που στο βιβλίο είναι «Της εορτής» (μεθέορτα/προεόρτια) και όχι θεοτοκίο: τα κείμενά τους,
 * ώστε η ετικέτα του μέρους να λέει «Της εορτής». (Υπολογίζονται στο build, από όλα τα βιβλία.)
 */
export const FEAST_BOTH_NOW: ReadonlySet<string> = new Set(feastKaiNyn);

/** Συμπλήρωμα για Αγίους του ελληνικού εορτολογίου (Όρθρος, melodos.com). */
const IMPORTED_GREEK_MENAION = greekMenaionJson as unknown as DayBook;

/** Κείμενο κομμένο στην πηγή (τελειώνει σε κόμμα ή αποσιωπητικά). */
const truncated = (h?: ImportedHymn) => !!h && /[,…]\s*$/.test(h.text);

/**
 * Το συμπλήρωμα γεμίζει μόνο ό,τι λείπει από το Μηναίο (ή είναι κομμένο), χωρίς να αλλάζει τα υπόλοιπα.
 */
function withSupplement(day: DayTexts | null, extra: Partial<DayTexts> | undefined): DayTexts | null {
  if (!extra?.matins) return day;
  const base = day ?? { title: '' };
  const matins: Record<string, unknown> = { ...(base.matins ?? {}) };
  for (const [k, v] of Object.entries(extra.matins)) {
    const cur = matins[k];
    const empty = cur === undefined || (Array.isArray(cur) && !cur.length);
    if (empty || (k === 'kontakion' && truncated(cur as ImportedHymn))) matins[k] = v;
  }
  return { ...base, matins: matins as DayTexts['matins'] };
}

const MENAION_CACHE = new Map<string, DayTexts | null>();

/** Μηναίο κατά «MM-DD». (Null και όσο ο μήνας δεν έχει φορτωθεί: τότε δεν αποθηκεύεται.) */
export function menaionTexts(key: string): DayTexts | null {
  if (MENAION_CACHE.has(key)) return MENAION_CACHE.get(key)!;
  const month = chunk(menaionChunk(key));
  if (!month) return null;
  const day = withSupplement(month[key] ?? null, IMPORTED_GREEK_MENAION.days[key]);
  MENAION_CACHE.set(key, day);
  return day;
}

// ───────────── Παρακλητικοί Κανόνες (Ωρολόγιο) ─────────────

import paraklesisJson from './paraklesis.json';
import type { Section } from '../types';

interface ImportedService {
  title: string;
  sections: Section[];
}

export const IMPORTED_PARAKLESIS = paraklesisJson as unknown as {
  source: { title: string; url: string; retrieved: string };
  small: ImportedService;
  great: ImportedService;
};

// ───────────── Ευαγγέλιο και Απόστολος (λειτουργικά βιβλία) ─────────────


export interface VerseBlock {
  tone: string;
  text: string;
  verses: string[];
}

export interface LectionEntry {
  service: 'liturgy' | 'matins' | 'vespers';
  /** π.χ. «Του Οσίου» (όταν η ημέρα έχει πολλά αναγνώσματα). */
  label?: string;
  /** «Εκ του κατά Ιωάννην» ή «Προς Ρωμαίους Επιστολής Παύλου το Ανάγνωσμα». */
  book: string;
  /** «α΄ 1 – 17» ή «2:28–29; 3:1–18». */
  ref: string;
  text: string;
  prokeimenon?: VerseBlock;
  alleluia?: VerseBlock;
  /** Μηνολόγιο: ο τίτλος της μνήμης στον Απόστολο/στο Ευαγγέλιο («Μνήμη του Αγίου Προφήτου Σοφονίου»). */
  memory?: string;
}

/**
 * Κλειδιά: P:<απόσταση από Πάσχα>, T:<απόσταση>, M/L:<εβδομάδα>:<ημέρα> (Ευαγγέλιο),
 * A:<εβδομάδα>:<ημέρα> (Απόστολος), F:<ΜΜ-ΗΗ> (Μηνολόγιο), S:<ειδική Κυριακή>.
 */
type LectionChunk = { gospel: Record<string, LectionEntry[]>; apostle: Record<string, LectionEntry[]> };
const LECTION_CHUNKS = ['cycle', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((p) => `lectionary-${p}`);
/** Το κομμάτι ενός κλειδιού: του Μηνολογίου («F:MM-DD») ανά μήνα, όλα τα άλλα στον κύκλο. */
const lectionChunk = (key: string) => (key.startsWith('F:') ? `lectionary-${key.slice(2, 4)}` : 'lectionary-cycle');
const lectionDict = (kind: 'gospel' | 'apostle') =>
  lazyDict<LectionEntry[]>(lectionChunk, (data, key) => (data as LectionChunk)[kind][key], LECTION_CHUNKS, (_n, data) =>
    Object.keys((data as LectionChunk)[kind]),
  );

export const LECTIONARY = {
  ...(lectionaryBase as object),
  gospel: lectionDict('gospel'),
  apostle: lectionDict('apostle'),
} as unknown as {
  gospel: Record<string, LectionEntry[]>;
  apostle: Record<string, LectionEntry[]>;
  /** Προκείμενο και αλληλουιάριο των Κυριακών ανά ήχο («Α΄», «ΠΛ. Δ΄», «ΒΑΡΥΣ»). */
  tones: Record<string, { prokeimenon?: VerseBlock; alleluia?: VerseBlock }>;
  /** Των καθημερινών (1 = Δευτέρα των Ασωμάτων … 6 = Σάββατο νεκρώσιμον). */
  weekdays: Record<string, { name: string; prokeimenon?: VerseBlock; alleluia?: VerseBlock; communionHymn?: string }>;
  /** Τα δώδεκα Ευαγγέλια των Παθών (Όρθρος της Μ. Παρασκευής), με τη σειρά τους. */
  passion?: { n: number; book: string; ref: string; text: string }[];
};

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
 * Το κείμενο ενός καθίσματος («Κάθισμα ζ΄»), με επικεφαλίδα ανά ψαλμό και το «Δόξα… Και νυν…» στο τέλος
 * κάθε στάσης· στη μορφή «[[ετικέτα]] κείμενο» που δείχνει το μεταβλητό μπλοκ.
 */
export function kathismaText(name: string): string | undefined {
  const m = /Κάθισμα (\S+?)΄/.exec(name);
  const stases = m ? PSALTER.kathismata[String(KATHISMA_NUM[m[1]!] ?? '')] : undefined;
  if (!stases) return undefined;
  const lines: string[] = [];
  for (const stasis of stases) {
    for (const p of stasis) {
      lines.push(`[[Ψαλμός ${p.psalm}]] ${p.verses[0] ?? ''}`, ...p.verses.slice(1));
    }
    lines.push('[[Δόξα… Και νυν…]] Αλληλούϊα. Αλληλούϊα. Αλληλούϊα. Δόξα σοι, ο Θεός. (τρις)');
  }
  return lines.join('\n');
}

// ───────────── Θεοτοκία των απολυτικίων (Οκτώηχος) ─────────────

import theotokiaJson from './theotokia.json';

/** tones[ήχος][λειτουργική ημέρα 1…6] = { theosKyrios, endOrthros }. */
export const THEOTOKIA = theotokiaJson as unknown as {
  tones: Record<string, Record<string, { godIsTheLord?: string; endMatins?: string }>>;
};

/** Το κείμενο συγκεκριμένων ψαλμών από το Ψαλτήριο (π.χ. [134, 135] για τον Πολυέλεο). */
export function psalmsText(nums: number[]): string | undefined {
  const all = Object.values(PSALTER.kathismata).flat(2);
  const lines: string[] = [];
  for (const n of nums) {
    const p = all.find((x) => x.psalm === n);
    if (p) lines.push(`[[Ψαλμός ${n}]] ${p.verses[0] ?? ''}`, ...p.verses.slice(1));
  }
  return lines.length ? lines.join('\n') : undefined;
}

// ───────────── Παράρτημα Οκτωήχου: Φωταγωγικά, Εξαποστειλάρια της εβδομάδος ─────────────

import appendixJson from './octoechos-appendix.json';

export const OCTOECHOS_APPENDIX = appendixJson as unknown as {
  photagogika: Record<string, string>;
  exaposteilaria: Record<string, { text?: string; text2?: string; theotokion?: string }>;
};

// ───────────── Καταβασίες του Τριωδίου («Υγράν διοδεύσας») ─────────────

import katavasiasTriodionJson from './katavasias-triodion.json';

export const KATAVASIAS_TRIODION = katavasiasTriodionJson as unknown as { odes: Record<string, string> };

// ───────────── GOA Digital Chant Stand ─────────────

/** Ένα μεταβλητό του DCS: στίχος, ύμνος (με ετικέτα, ήχο, πηγή) ή «Δόξα»/«Και νυν». */
export interface DcsItem {
  kind: 'verse' | 'hymn' | 'glory' | 'bothnow' | 'glorybothnow' | 'church' | 'refrain' | 'heading' | 'read' | 'say';
  /** Για το «say»: ποιος το λέει (D, I, X, L, An). */
  role?: string;
  text?: string;
  label?: string;
  tone?: string;
  melody?: string;
  book?: string;
}
export interface DcsDay {
  vespers?: { lordIHaveCried?: DcsItem[]; aposticha?: DcsItem[]; apolytikia?: DcsItem[] };
  matins?: {
    godIsTheLord?: DcsItem[];
    kathismata?: DcsItem[][];
    prokeimenon?: { text: string; verse?: string };
    kontakia?: DcsItem[];
    gospel?: { announce: string; text: string };
    feastGospel?: DcsItem[];
    psalm50?: DcsItem[];
    katavasia?: Record<string, string>;
    exaposteilaria?: DcsItem[];
    lauds?: DcsItem[];
    aposticha?: DcsItem[];
    apolytikia?: DcsItem[];
  };
  compline?: { middle?: DcsItem[]; canon?: DcsItem[] };
  liturgy?: {
    antiphons?: DcsItem[][];
    eisodikon?: string;
    entrance?: DcsItem[];
    prokeimenon?: { tone?: string; text: string; verses: string[] };
    apostle?: { announce: string; ref?: string; text?: string };
    gospel?: { announce: string; ref?: string; text?: string };
    communionHymn?: string;
  };
}
/** Τα μεταβλητά κάθε (λειτουργικής) ημέρας από το DCS, κλειδί «YYYY-MM-DD» (κομμάτια ανά μήνα). */
export const DCS_DAYS = lazyDict<DcsDay>(
  (key) => `dcs-${key.slice(0, 7)}`,
  (data, key) => (data as Record<string, DcsDay>)[key],
  Object.keys(LOADERS).filter((n) => n.startsWith('dcs-')),
  (_n, data) => Object.keys(data as object),
);
