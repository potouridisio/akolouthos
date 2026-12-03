/**
 * Η δική μας βάση κειμένων, εισαγμένη μία φορά από ψηφιακή πηγή (βλ. scripts/import/).
 * Η εφαρμογή ΔΕΝ κάνει ποτέ fetch για κείμενα: όλα είναι μέσα στο bundle και στο offline precache.
 */
import octoechosJson from './octoechos.json';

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
  vespers: { kekragarion: string[]; dogmatikon: string; aposticha: string[]; apostichaTheotokion: string };
  orthros: {
    kathismata: ImportedHymn[][];
    hypakoe: string;
    anavathmoi: ImportedHymn[];
    canon: ImportedOde[];
    kontakion?: string;
    oikos?: string;
    ainoi: string[];
  };
  makarismoi: string[];
}

export interface OctoechosWeekday {
  vespers: {
    kekragarion: ImportedHymn[];
    kekragarionTheotokion?: string;
    aposticha: ImportedHymn[];
    apostichaTheotokion?: string;
  };
  orthros: {
    kathismata: ImportedHymn[][];
    canon: ImportedOde[];
    aposticha: ImportedHymn[];
    apostichaTheotokion?: string;
  };
  makarismoi: string[];
}

export interface ImportedEothinon {
  n: number;
  letter: string;
  exaposteilarion?: string;
  exaposteilarionTheotokion?: string;
  doxastikon?: string;
  doxastikonTone: string;
  perikope: string;
  gospel: string;
}

export interface ImportedOctoechos {
  source: { title: string; url: string; retrieved: string };
  tones: Record<string, { sunday: OctoechosSunday; days: (OctoechosWeekday | null)[] }>;
  eothina: ImportedEothinon[];
}

export const IMPORTED_OCTOECHOS = octoechosJson as unknown as ImportedOctoechos;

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
  liturgy?: { antiphons?: string; eisodikon?: string; axion?: string; koinonikon?: string };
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
    /** Μέγα προκείμενο του Εσπερινού, όπου το τυπώνει το βιβλίο (π.χ. Διακαινήσιμος). */
    prokeimenon?: { tone: string; text: string; verses: string[] };
    /** Λιτή: ιδιόμελα, δοξαστικό, θεοτοκίο. */
    lity?: ImportedHymn[];
    lityDoxastikon?: ImportedHymn;
    lityTheotokion?: ImportedHymn;
    /** Αναγνώσματα: label = τίτλος και κεφάλαια, text = κείμενο (κενό αν λείπει). */
    readings?: ImportedHymn[];
  };
  orthros?: {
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
    ainoi?: ImportedHymn[];
    ainoiDoxastikon?: ImportedHymn;
    ainoiTheotokion?: ImportedHymn;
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
};

const chunks = new Map<string, Days>();
const pending = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;

function loadChunk(name: string): Promise<void> {
  if (chunks.has(name)) return Promise.resolve();
  let p = pending.get(name);
  if (!p) {
    p = LOADERS[name]!()
      .then((m) => {
        const data = m.default as Days | DayBook;
        // (Τριώδιο/Πεντηκοστάριο: ολόκληρο το βιβλίο, με τις ημέρες στο «days».)
        chunks.set(name, 'days' in data && typeof data.days === 'object' ? (data as DayBook).days : (data as Days));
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

/** Οι ημέρες ενός κομματιού, αν έχει φορτωθεί. Αλλιώς ζητείται (και επιστρέφει undefined). */
function chunk(name: string): Days | undefined {
  const d = chunks.get(name);
  if (!d) void loadChunk(name);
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
 * Τα κομμάτια που χρειάζεται μια ημέρα: ο μήνας της και οι γειτονικοί (Εσπερινός της επομένης, προεόρτια και μεθέορτα),
 * και από Ιανουάριο ως Ιούλιο το Τριώδιο και το Πεντηκοστάριο.
 */
export function dataFor(date: Date): string[] {
  const out = [-1, 0, 1].map((d) => menaionChunk(new Date(date.getFullYear(), date.getMonth() + d, 1)));
  if (date.getMonth() <= 6) out.push('triodion', 'pentecostarion');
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
export const FEAST_KAI_NYN: ReadonlySet<string> = new Set(feastKaiNyn);

/** Συμπλήρωμα για Αγίους του ελληνικού εορτολογίου (Όρθρος, melodos.com). */
export const IMPORTED_GREEK_MENAION = greekMenaionJson as unknown as DayBook;

/** Κείμενο κομμένο στην πηγή (τελειώνει σε κόμμα ή αποσιωπητικά). */
const truncated = (h?: ImportedHymn) => !!h && /[,…]\s*$/.test(h.text);

/**
 * Το συμπλήρωμα γεμίζει μόνο ό,τι λείπει από το Μηναίο (ή είναι κομμένο), χωρίς να αλλάζει τα υπόλοιπα.
 */
function withSupplement(day: DayTexts | null, extra: Partial<DayTexts> | undefined): DayTexts | null {
  if (!extra?.orthros) return day;
  const base = day ?? { title: '' };
  const orthros: Record<string, unknown> = { ...(base.orthros ?? {}) };
  for (const [k, v] of Object.entries(extra.orthros)) {
    const cur = orthros[k];
    const empty = cur === undefined || (Array.isArray(cur) && !cur.length);
    if (empty || (k === 'kontakion' && truncated(cur as ImportedHymn))) orthros[k] = v;
  }
  return { ...base, orthros: orthros as DayTexts['orthros'] };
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

export interface ImportedService {
  title: string;
  sections: Section[];
}

export const IMPORTED_PARAKLESIS = paraklesisJson as unknown as {
  source: { title: string; url: string; retrieved: string };
  small: ImportedService;
  great: ImportedService;
};

// ───────────── Ευαγγέλιο και Απόστολος (λειτουργικά βιβλία) ─────────────

import lectionaryJson from './lectionary.json';

export interface VerseBlock {
  tone: string;
  text: string;
  verses: string[];
}

export interface LectionEntry {
  service: 'liturgy' | 'orthros' | 'vespers';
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
export const LECTIONARY = lectionaryJson as unknown as {
  gospel: Record<string, LectionEntry[]>;
  apostle: Record<string, LectionEntry[]>;
  /** Προκείμενο και αλληλουιάριο των Κυριακών ανά ήχο («Α΄», «ΠΛ. Δ΄», «ΒΑΡΥΣ»). */
  tones: Record<string, { prokeimenon?: VerseBlock; alleluia?: VerseBlock }>;
  /** Των καθημερινών (1 = Δευτέρα των Ασωμάτων … 6 = Σάββατο νεκρώσιμον). */
  weekdays: Record<string, { name: string; prokeimenon?: VerseBlock; alleluia?: VerseBlock; koinonikon?: string }>;
  /** Τα δώδεκα Ευαγγέλια των Παθών (Όρθρος της Μ. Παρασκευής), με τη σειρά τους. */
  passion?: { n: number; book: string; ref: string; text: string }[];
};

// ───────────── Ψαλτήριο (λειτουργικό) ─────────────

import psalterJson from './psalter.json';

interface PsalmText {
  psalm: number;
  verses: string[];
}

export const PSALTER = psalterJson as unknown as { kathismata: Record<string, PsalmText[][]> };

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
    lines.push('[[Δόξα… Και νυν…]] Αλληλούια, αλληλούια, αλληλούια. Δόξα σοι, ο Θεός. (τρις)');
  }
  return lines.join('\n');
}

// ───────────── Θεοτοκία των απολυτικίων (Οκτώηχος) ─────────────

import theotokiaJson from './theotokia.json';

/** tones[ήχος][λειτουργική ημέρα 1…6] = { theosKyrios, endOrthros }. */
export const THEOTOKIA = theotokiaJson as unknown as {
  tones: Record<string, Record<string, { theosKyrios?: string; endOrthros?: string }>>;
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

import katavasiaiTriodionJson from './katavasiai-triodion.json';

export const KATAVASIAI_TRIODION = katavasiaiTriodionJson as unknown as { odes: Record<string, string> };
