import type { Church, Feast, Ref } from '../data/types';
import { DAY_TEXTS } from '../data/days';
import { isoDate } from '../lib/route';
import {
  dayFeasts,
  dayMonth,
  diffDays,
  eothinonOf,
  fastFor,
  lectionLabel,
  menaionBook,
  MONTHS_GEN,
  orthodoxPascha,
  periodOf,
  rankValue,
  RANK_ORDER,
  toneName,
  toneOfWeek,
  type DayFeasts,
  type FastInfo,
  type Period,
  type Tone,
} from '../calendar';
import { feastById, feastHome, matchChurchFeast } from './church';

export interface DayContext {
  /** Λειτουργική ημέρα (μεσάνυχτα). */
  date: Date;
  weekday: number;
  isSunday: boolean;
  /** Απόσταση από το Πάσχα. */
  offset: number;
  period: Period;
  tone: Tone | null;
  eothinon: number | null;
  feasts: DayFeasts;
  fast: FastInfo;
  lection: string;
  church: Church | null;
  churchFeast: Feast | null;
  /** Οι άλλοι Άγιοι του ναού, με τη σειρά που ορίστηκαν (χωρίς τον πρώτο). */
  otherChurchFeasts: Feast[];
  /** Δεσποτική εορτή (παραλείπονται τα αναστάσιμα). */
  despotic: boolean;
  /** Εορτή με Μεγάλη Δοξολογία / μεγάλο Εσπερινό. */
  festal: boolean;
  /** Ονόματα των μνημών για την κεφαλίδα. */
  commemorations: string[];
  /** Απολυτίκια του Μηναίου σε Όρθρο και Λειτουργία, αντί για το δικό του του Αγίου (επιλογή του χρήστη). */
  menaionApolytikia?: boolean;
  /** Όπως στον Ναό του Αγίου, όπου το Τυπικό το προβλέπει (src/data/patron.ts)· 'second': του δεύτερου Αγίου (also). */
  patron?: boolean | 'second';
}

export interface BuildOptions {
  church?: Church | null;
}

export function buildDay(date: Date, opts: BuildOptions = {}): DayContext {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const feasts = dayFeasts(d);
  const offset = diffDays(orthodoxPascha(d.getFullYear()), d);
  const church = opts.church ?? null;
  const churchFeast = church ? (feastById(church.feastId) ?? matchChurchFeast(church.name)) : null;
  const main = feasts.main;
  const despotic = main?.rank === 'despotic';
  const top = Math.max(rankValue(main), rankValue(feasts.saint), rankValue(feasts.movable));
  // (Και όταν το Μηναίο της ημέρας έχει Αίνους με δοξαστικό, δηλαδή Μεγάλη Δοξολογία: «εορτάσιμη», με Είσοδο, όπως στις
  // ακολουθίες των ενοριών, π.χ. 27 Ιαν. του Χρυσοστόμου.)
  const festal = top >= RANK_ORDER.doxology || !!feasts.afterfeast?.apodosis;

  const commemorations: string[] = [];
  const push = (f: Feast | null | undefined) => {
    if (f && !commemorations.includes(f.name)) commemorations.push(f.name);
  };
  push(main);
  push(feasts.movable);
  push(feasts.special);
  if (feasts.afterfeast) {
    const af = feasts.afterfeast;
    commemorations.push(af.apodosis ? `Απόδοση της εορτής: ${shortName(af.feast)}` : `Μεθέορτα: ${shortName(af.feast)}`);
  }
  for (const f of feasts.fixed) push(f);
  // Χωρίς δική μας εγγραφή: η μνήμη της ημέρας όπως στο αρχικό κείμενο.
  if (commemorations.length === 0) commemorations.push(DAY_TEXTS[isoDate(d)]?.memory ?? 'Μνήμη των Αγίων της ημέρας (βλ. Μηναίον)');

  return {
    date: d,
    weekday: d.getDay(),
    isSunday: d.getDay() === 0,
    offset,
    period: periodOf(d),
    tone: toneOfWeek(d),
    eothinon: despotic ? null : eothinonOf(d),
    feasts,
    fast: fastFor(d),
    lection: lectionLabel(d),
    church,
    churchFeast,
    otherChurchFeasts: [...new Set(church?.otherFeastIds ?? [])].flatMap((id) => feastById(id) ?? []).filter((x) => x !== churchFeast),
    despotic,
    festal,
    commemorations: [...new Set(commemorations.flatMap(splitMemories))],
  };
}

/** Κάθε μνήμη χωριστά, χωρίς άνω τελεία (γράφεται μόνο στα λειτουργικά κείμενα): «Μνήμη του Α· και του Β.» → «Μνήμη του Α», «Του Β». */
export function splitMemories(name: string): string[] {
  return name
    .split(/\s*[\u00B7\u0387]\s*/)
    .map((s, i) => (i ? s.replace(/^και (?:μνήμη )?/i, '') : s).trim().replace(/\.$/, ''))
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1));
}

/** Σύντομο όνομα εορτής (πριν από «·»). */
export function shortName(f: Feast): string {
  return f.name.split(' · ')[0] ?? f.name;
}

/** Η κύρια μνήμη της ημέρας, σύντομα: η πρώτη εκτός από τα μεθέορτα (αν υπάρχει άλλη), χωρίς τις επόμενες μνήμες και τις
 *  τυπικές προσφωνήσεις («Μεθέορτα: Η κατά σάρκα Γέννησις του Κυρίου»). */
export function shortMemory(commemorations: string[]): string {
  const main = commemorations.find((c) => !/^(Μεθέορτα|Απόδοση)/.test(c)) ?? commemorations[0] ?? '';
  const short = main
    .replace(/\s*(·|, και (?=(του|της|των|η|μνήμη) )).*$/i, '')
    .replace(' και Θεού και Σωτήρος ημών Ιησού Χριστού', '')
    .replace(/^Μνήμη /, '')
    .replace(/\.$/, '');
  return short.charAt(0).toUpperCase() + short.slice(1);
}

// ───────────── Παραπομπές ─────────────

export function ref(book: string, ...path: string[]): Ref {
  return { book, path };
}

/** «Μηναίο Νοεμβρίου · 29 Νοεμβρίου · …» για τη λειτουργική ημέρα. */
export function menaionRef(ctx: DayContext, ...path: string[]): Ref {
  return ref(menaionBook(ctx.date), dayMonth(ctx.date), ...path);
}

export function octoechosRef(tone: Tone, ...path: string[]): Ref {
  return ref('Οκτώηχος', toneName(tone), ...path);
}

/** Παραπομπή στο βιβλίο όπου βρίσκεται η εορτή. */
export function feastRef(f: Feast, ctx: DayContext, ...path: string[]): Ref {
  const home = feastHome(f.id);
  if (home?.kind === 'fixed') {
    const [m, d] = home.key.split('-').map(Number);
    const month = MONTHS_GEN[(m ?? 1) - 1] ?? '';
    return ref(`Μηναίον ${month}`, `${d} ${month}`, ...path);
  }
  if (home?.kind === 'movable') {
    const book = home.offset < 0 ? 'Τριώδιον' : 'Πεντηκοστάριον';
    return ref(book, shortName(f), ...path);
  }
  return menaionRef(ctx, ...path);
}
