import type { Feast, FeastRank } from '../data/types';
import { MENAION } from '../data/menaion';
import { MOVABLE, SPECIAL_SUNDAYS } from '../data/movable';
import { addDays, diffDays, inRangeMMDD, mmdd, ymd } from './dates';
import { orthodoxPascha } from './pascha';

export const RANK_ORDER: Record<FeastRank, number> = {
  despotic: 6,
  theometoric: 5,
  great: 4,
  vigil: 3,
  polyeleos: 2,
  doxology: 1,
  simple: 0,
};

export function rankValue(f: Feast | null | undefined): number {
  return f ? RANK_ORDER[f.rank] : -1;
}

export function isGreatFeast(f: Feast | null | undefined): f is Feast {
  return !!f && (f.rank === 'despotic' || f.rank === 'theometoric' || f.rank === 'great');
}

export interface Afterfeast {
  feast: Feast;
  /** Ημέρα της απόδοσης. */
  apodosis: boolean;
}

export interface DayFeasts {
  /** Κινητή εορτή/μνήμη (Τριώδιο, Πεντηκοστάριο). */
  movable: Feast | null;
  /** Κυριακή με σταθερή θέση (Προπατόρων, μετά τα Φώτα κ.λπ.). */
  special: Feast | null;
  /** Ακίνητες μνήμες του Μηναίου. */
  fixed: Feast[];
  /** Μεγάλη εορτή της ημέρας (Δεσποτική, Θεομητορική, Μεγάλη). */
  main: Feast | null;
  /** Ο Άγιος της ημέρας (η κύρια μνήμη του Μηναίου που δεν είναι η μεγάλη εορτή). */
  saint: Feast | null;
  /** Μεθέορτα ή απόδοση μεγάλης εορτής. */
  afterfeast: Afterfeast | null;
  /** 26/11–24/12: προεόρτιο κοντάκιο «Η Παρθένος σήμερον». */
  nativityForefeast: boolean;
  /** 20/12–24/12: προεόρτιο απολυτίκιο Χριστουγέννων. */
  nativityForefeastApolytikion: boolean;
}

/** Ακίνητες μνήμες της ημέρας, με τη μετάθεση του Αγίου Γεωργίου μετά το Πάσχα. */
export function fixedFeastsFor(d: Date): Feast[] {
  const year = d.getFullYear();
  const pascha = orthodoxPascha(year);
  const george = ymd(year, 4, 23);
  const georgeMoved = diffDays(george, pascha) >= 0; // 23/4 πριν ή ανήμερα του Πάσχα
  let list = [...(MENAION[mmdd(d)] ?? [])];
  if (georgeMoved && mmdd(d) === '04-23') list = list.filter((f) => f.id !== '04-23-georgios');
  if (georgeMoved && diffDays(addDays(pascha, 1), d) === 0) {
    const g = (MENAION['04-23'] ?? []).find((f) => f.id === '04-23-georgios');
    if (g) list.push(g);
  }
  return list;
}

function specialSunday(d: Date): Feast | null {
  if (d.getDay() !== 0) return null;
  const s = SPECIAL_SUNDAYS.find((x) => inRangeMMDD(d, x.from, x.to));
  return s ? s.feast : null;
}

const FIXED_WITH_AFTERFEAST: { key: string; feast: Feast }[] = Object.entries(MENAION).flatMap(
  ([key, feasts]) =>
    feasts.filter((f) => typeof f.apodosis === 'string').map((feast) => ({ key, feast })),
);

/** Μεθέορτα: η πιο πρόσφατη μεγάλη εορτή της οποίας δεν έχει γίνει ακόμα η απόδοση. */
export function afterfeastFor(d: Date): Afterfeast | null {
  const year = d.getFullYear();
  const candidates: { start: Date; end: Date; feast: Feast }[] = [];

  for (const { key, feast } of FIXED_WITH_AFTERFEAST) {
    const [m, day] = key.split('-').map(Number);
    const [am, ad] = String(feast.apodosis).split('-').map(Number);
    if (m === undefined || day === undefined || am === undefined || ad === undefined) continue;
    candidates.push({ start: ymd(year, m, day), end: ymd(year, am, ad), feast });
  }
  const pascha = orthodoxPascha(year);
  for (const [offStr, feast] of Object.entries(MOVABLE)) {
    if (typeof feast.apodosis !== 'number') continue;
    const start = addDays(pascha, Number(offStr));
    candidates.push({ start, end: addDays(start, feast.apodosis), feast });
  }

  let best: { start: Date; end: Date; feast: Feast } | null = null;
  for (const c of candidates) {
    const since = diffDays(c.start, d);
    if (since > 0 && diffDays(d, c.end) >= 0) {
      if (!best || diffDays(best.start, c.start) > 0) best = c;
    }
  }
  if (!best) return null;
  return { feast: best.feast, apodosis: diffDays(d, best.end) === 0 };
}

export function dayFeasts(d: Date): DayFeasts {
  const offset = diffDays(orthodoxPascha(d.getFullYear()), d);
  const movable = MOVABLE[offset] ?? null;
  const special = specialSunday(d);
  const fixed = fixedFeastsFor(d);

  let main: Feast | null = null;
  for (const f of [movable, ...fixed]) {
    if (isGreatFeast(f) && rankValue(f) > rankValue(main)) main = f;
  }
  const saint = fixed.find((f) => f !== main) ?? null;
  const afterfeast = main && main.rank !== 'great' ? null : afterfeastFor(d);

  return {
    movable,
    special,
    fixed,
    main,
    saint,
    afterfeast,
    nativityForefeast: inRangeMMDD(d, '11-26', '12-24'),
    nativityForefeastApolytikion: inRangeMMDD(d, '12-20', '12-24'),
  };
}
