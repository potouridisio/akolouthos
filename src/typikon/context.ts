import type { Church, Feast, Ref } from '../data/types';
import { localSaintGenitives } from '../data/local-saints';
import { DCS_DAYS, menaionTexts } from '../data/imported';
import { isoDate } from '../lib/route';
import {
  dayFeasts,
  dayMonth,
  diffDays,
  eothinonOf,
  fastFor,
  katavasiaFor,
  lectionLabel,
  menaionBook,
  mmdd,
  MONTHS_GEN,
  orthodoxPascha,
  periodOf,
  rankValue,
  RANK_ORDER,
  seasonalBook,
  toneName,
  toneOfWeek,
  WEEKDAYS,
  type DayFeasts,
  type FastInfo,
  type Period,
  type Tone,
} from '../calendar';
import type { Katavasia } from '../data/katavasias';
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
  katavasia: Katavasia;
  lection: string;
  church: Church | null;
  churchFeast: Feast | null;
  /** Δεύτερος Άγιος του ναού (αν έχει οριστεί). */
  churchFeast2: Feast | null;
  /** Άγιοι κοντινών μονών που μνημονεύονται στην απόλυση (επιλογή του χρήστη για τον ναό του), στη γενική. */
  localSaints: string[];
  /** Δεσποτική εορτή (παραλείπονται τα αναστάσιμα). */
  despotic: boolean;
  /** Εορτή με Μεγάλη Δοξολογία / μεγάλο Εσπερινό. */
  festal: boolean;
  /** Ονόματα των μνημών για την κεφαλίδα. */
  commemorations: string[];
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
  // ακολουθίες του melodos.com, π.χ. 27 Ιαν. του Χρυσοστόμου.)
  const menaionDoxology = periodOf(d) === 'ordinary' && !!menaionTexts(mmdd(d))?.matins?.laudsDoxastikon;
  const festal = top >= RANK_ORDER.doxology || !!feasts.afterfeast?.apodosis || main?.doxology === true || menaionDoxology;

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
  // Χωρίς δική μας εγγραφή: η μνήμη της ημέρας όπως στο DCS.
  if (commemorations.length === 0) commemorations.push(DCS_DAYS[isoDate(d)]?.memory ?? menaionTexts(mmdd(d))?.memory ?? 'Μνήμη των Αγίων της ημέρας (βλ. Μηναίον)');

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
    katavasia: katavasiaFor(d),
    lection: lectionLabel(d),
    church,
    churchFeast,
    churchFeast2: church?.feastId2 ? feastById(church.feastId2) : null,
    localSaints: localSaintGenitives(church),
    despotic,
    festal,
    commemorations,
  };
}

/** Σύντομο όνομα εορτής (πριν από «·»). */
export function shortName(f: Feast): string {
  return f.name.split(' · ')[0] ?? f.name;
}

// ───────────── Παραπομπές ─────────────

export function ref(book: string, ...path: string[]): Ref {
  return { book, path };
}

/** «Μηναίο Νοεμβρίου · 29 Νοεμβρίου · …» για τη λειτουργική ημέρα. */
export function menaionRef(ctx: DayContext, ...path: string[]): Ref {
  return ref(menaionBook(ctx.date), dayMonth(ctx.date), ...path);
}

/** Το εποχικό βιβλίο (Οκτώηχος / Τριώδιο / Πεντηκοστάριο) με ήχο, όπου υπάρχει. */
export function seasonRef(ctx: DayContext, ...path: string[]): Ref {
  const book = seasonalBook(ctx.period);
  if (book === 'Οκτώηχος' && ctx.tone) return ref(book, toneName(ctx.tone), ...path);
  if (book === 'Οκτώηχος') return ref(book, ...path);
  return ref(book, ctx.lection, ...path);
}

export function octoechosRef(tone: Tone, ...path: string[]): Ref {
  return ref('Οκτώηχος', toneName(tone), ...path);
}

/** «Σάββατο εσπέρας» για τον Εσπερινό της λειτουργικής ημέρας. */
export function eveName(ctx: DayContext): string {
  return `${WEEKDAYS[(ctx.weekday + 6) % 7]} εσπέρας`;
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
