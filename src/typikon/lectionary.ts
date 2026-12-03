// Αναγνώσματα της Θείας Λειτουργίας (Απόστολος, Ευαγγέλιο) από τα λειτουργικά βιβλία της βάσης.
import { LECTIONARY, type LectionEntry } from '../data/imported';
import { addDays, diffDays, mmdd, orthodoxPascha, RANK_ORDER, rankValue, sundayAfterElevation } from '../calendar';
import type { DayContext } from './context';

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const weeks = (a: Date, b: Date) => Math.round(diffDays(a, b) / 7);

/** Ειδική Κυριακή του Μηνολογίου (κλειδί S:…) από το διάστημα ημερομηνιών της. */
function specialSunday(d: Date): string | null {
  if (d.getDay() !== 0) return null;
  const m = d.getMonth() + 1;
  const n = d.getDate();
  const within = (mm: number, a: number, b: number) => m === mm && n >= a && n <= b;
  if (within(9, 7, 13)) return 'S:before-cross';
  if (within(9, 15, 21)) return 'S:after-cross';
  if (within(10, 11, 17)) return 'S:fathers-10';
  if (within(7, 13, 19)) return 'S:fathers-7';
  if (within(12, 11, 17)) return 'S:forefathers';
  if (within(12, 18, 24)) return 'S:before-nativity';
  if (within(12, 26, 31)) return 'S:after-nativity';
  if (within(1, 1, 5)) return 'S:before-theophany';
  if (within(1, 7, 13)) return 'S:after-theophany';
  return null;
}

/**
 * Κλειδιά του κινητού κύκλου για μια ημέρα (κατά σειρά προτίμησης).
 * Ματθαίος/Απόστολος: από την Πεντηκοστή. Λουκάς: από τη Δευτέρα μετά την Κυριακή μετά την Ύψωση.
 * Πριν από το Τριώδιο οι Κυριακές «αγκυρώνονται» προς τα πίσω: η Κυριακή πριν από τον Τελώνη είναι
 * του Ζακχαίου (ΙΕ΄ Λουκά, ΛΒ΄ Αποστόλου).
 */
export function cycleKeys(date: Date): { gospel: string[]; apostle: string[] } {
  const d = day(date);
  const wd = d.getDay();
  const y = d.getFullYear();
  const p = orthodoxPascha(y);
  const o = diffDays(p, d);
  if (o >= -70 && o <= 49) {
    const k = o < 0 ? `T:${o}` : `P:${o}`;
    return { gospel: [k], apostle: [k] };
  }
  if (o >= 50 && o <= 55) return { gospel: [`M:1:${wd}`, `P:${o}`], apostle: [`P:${o}`, `A:1:${wd}`] };

  // Η περίοδος μετά την Πεντηκοστή (του ίδιου ή του προηγούμενου έτους) έως τον Τελώνη.
  const pent = o > 55 ? addDays(p, 49) : addDays(orthodoxPascha(y - 1), 49);
  const tel = o > 55 ? addDays(orthodoxPascha(y + 1), -70) : addDays(p, -70);
  const sunday = addDays(d, -wd);
  const toTel = weeks(sunday, tel); // 1 = η Κυριακή πριν από τον Τελώνη
  const key = (c: string, n: number) => (wd === 0 ? `${c}:${n}:0` : `${c}:${n + 1}:${wd}`);

  // Αρίθμηση προς τα εμπρός. Η Κυριακή πριν από τον Τελώνη είναι πάντα του Ζακχαίου. Αν το διάστημα είναι
  // σύντομο, η αρίθμηση «πηδά» εκεί. Αν είναι μακρύ, μένει στην τελευταία εβδομάδα πριν από τον Ζακχαίο,
  // και η προπροηγούμενη Κυριακή είναι της Χαναναίας (Ευαγγέλιο). Προσέγγιση: δεν εφαρμόζεται η «ανάδοχη» σειρά.
  const count = (forward: number, zacchaeus: number) =>
    toTel <= 1 ? zacchaeus : forward <= zacchaeus - toTel ? forward : Math.min(forward, zacchaeus - 1);

  // Απόστολος: συνεχής αρίθμηση από την Πεντηκοστή (ΛΒ΄ = Ζακχαίου).
  const nA = count(weeks(pent, sunday), 32);

  // Ευαγγέλιο: Ματθαίος έως το «άλμα» του Λουκά (ΙΕ΄ Λουκά = Ζακχαίου).
  const lukeStart = addDays(sundayAfterElevation(pent.getFullYear()), 1);
  let gospel: string;
  if (diffDays(lukeStart, d) < 0) {
    gospel = key('M', weeks(pent, sunday));
  } else {
    const fL = weeks(addDays(lukeStart, -1), sunday);
    gospel = wd === 0 && toTel === 2 && fL > 14 ? 'M:17:0' : key('L', count(fL, 15));
  }
  const sp = specialSunday(d);
  return { gospel: sp ? [sp, gospel] : [gospel], apostle: sp ? [sp, key('A', nA)] : [key('A', nA)] };
}

const first = (book: Record<string, LectionEntry[]>, keys: string[], service: LectionEntry['service']) => {
  for (const k of keys) {
    const e = book[k]?.find((x) => x.service === service);
    if (e) return e;
  }
  return undefined;
};

export interface Readings {
  apostle?: LectionEntry;
  gospel?: LectionEntry;
  /** Η άλλη επιλογή (της ημέρας ή του Αγίου), για σημείωση. */
  altApostle?: LectionEntry;
  altGospel?: LectionEntry;
  /** Από πού: «της εορτής», «του Αγίου», «της ημέρας». */
  source: 'feast' | 'saint' | 'day';
}

/**
 * Ποια αναγνώσματα: Δεσποτική/Θεομητορική εορτή (και ειδικές Κυριακές) → της εορτής·
 * καθημερινή με ανάγνωσμα στο Μηνολόγιο → του Αγίου (και της ημέρας ως εναλλακτικό)·
 * Κυριακή → της Κυριακής (και του Αγίου ως εναλλακτικό).
 */
/**
 * Εορτάσιμες μνήμες που ο Απόστολος δεν σημειώνει με προκείμενο, αλλά διαβάζονται στη Λειτουργία κατά την ελληνική πράξη
 * (GOA Digital Chant Stand, Θεία Λειτουργία της ημέρας: 9/12 «Τῆς Ἁγίας», Γαλ. 4:22–27).
 */
const FESTAL_DAYS = new Set(['12-09']);

/**
 * Είναι εορτάσιμη η μνήμη, ώστε τις καθημερινές να διαβάζεται το δικό της ανάγνωσμα αντί του αναγνώσματος της ημέρας;
 * Κατά την ελληνική πράξη (Digital Chant Stand, saint.gr): ναι όταν ο Απόστολος της δίνει προκείμενο (π.χ. Αγ. Βαρβάρα), ή
 * είναι μνήμη Αποστόλου (το προκείμενο είναι το κοινό των Αποστόλων, γι' αυτό ο Απόστολος δεν το τυπώνει), ή ο Άγιος έχει
 * δοξολογία και πάνω. Όχι για απλή μνήμη (π.χ. Προφήτες Αββακούμ, Σοφονίας, Αγ. Αναστασία): τότε της ημέρας, και του
 * Αγίου μόνο ως εναλλακτικό («Ή του Αγίου»).
 */
function festalMemory(ctx: DayContext, a?: LectionEntry, g?: LectionEntry): boolean {
  if (FESTAL_DAYS.has(mmdd(ctx.date))) return true;
  if (a?.prokeimenon) return true;
  if (/Αποστόλου|Αποστόλων|Ευαγγελιστού/.test(a?.memory ?? g?.memory ?? '')) return true;
  const { main, saint } = ctx.feasts;
  if (main && main.rank !== 'simple') return true;
  return !!saint && rankValue(saint) >= RANK_ORDER.doxology;
}

export function liturgyLections(ctx: DayContext): Readings {
  const fixed = [`F:${mmdd(ctx.date)}`];
  const cyc = cycleKeys(ctx.date);
  const fA = first(LECTIONARY.apostle, fixed, 'liturgy');
  const fG = first(LECTIONARY.gospel, fixed, 'liturgy');
  const dA = first(LECTIONARY.apostle, cyc.apostle, 'liturgy');
  const dG = first(LECTIONARY.gospel, cyc.gospel, 'liturgy');
  const greatFeast = !!ctx.feasts.main && (ctx.feasts.main.rank === 'despotic' || ctx.feasts.main.rank === 'theometoric');
  const movable = ctx.offset >= -70 && ctx.offset <= 55;
  // Μεγάλη σταθερή εορτή: τα δικά της αναγνώσματα και μέσα στο Τριώδιο/Πεντηκοστάριο (π.χ. Ευαγγελισμός στη Σαρακοστή).
  const fixedGreat = greatFeast && !/^m-/.test(ctx.feasts.main!.id);
  const saintReads = (fA || fG) && (festalMemory(ctx, fA, fG) || (!dA && !dG));
  if ((greatFeast && !movable) || (fixedGreat && (fA || fG)) || (!ctx.isSunday && !movable && saintReads)) {
    return {
      apostle: fA ?? dA,
      gospel: fG ?? dG,
      altApostle: fA && dA !== fA ? dA : undefined,
      altGospel: fG && dG !== fG ? dG : undefined,
      source: greatFeast ? 'feast' : 'saint',
    };
  }
  return { apostle: dA, gospel: dG, altApostle: fA, altGospel: fG, source: 'day' };
}

/** Ευαγγέλιο του Όρθρου μιας εορτής από το Μηνολόγιο. */
export function orthrosGospel(ctx: DayContext): LectionEntry | undefined {
  // Μηνολόγιο, αλλιώς η ημέρα του κινητού κύκλου (Κυριακές του Πεντηκοσταρίου, Μεγάλη Εβδομάδα).
  return first(LECTIONARY.gospel, [`F:${mmdd(ctx.date)}`, ...cycleKeys(ctx.date).gospel], 'orthros');
}

const TONE_KEYS = ['', 'Α΄', 'Β΄', 'Γ΄', 'Δ΄', 'ΠΛ. Α΄', 'ΠΛ. Β΄', 'ΒΑΡΥΣ', 'ΠΛ. Δ΄'];

/** Προκείμενο/αλληλουιάριο Κυριακής κατά τον ήχο (όταν η ημέρα δεν έχει δικό της). */
export function sundayToneVerses(tone: number | null) {
  return tone ? LECTIONARY.tones[TONE_KEYS[tone] ?? ''] : undefined;
}

/** Προκείμενο/αλληλουιάριο της καθημερινής (Απόστολος, «Των Καθημερινών»). */
export function weekdayVerses(weekday: number) {
  return weekday >= 1 && weekday <= 6 ? LECTIONARY.weekdays[String(weekday)] : undefined;
}

/** «Ιω. α΄ 1 – 17» → σύντομη παραπομπή για ετικέτες. */
export function lectionRef(e: LectionEntry): string {
  const book = e.book
    .replace(/^Εκ του κατά /, '')
    .replace(/ Επιστολής Παύλου το ΄?ανάγνωσμα:?$/i, '')
    .replace(/ (Επιστολή|Επιστολής)$/i, '')
    .replace(/ το ΄?ανάγνωσμα:?$/i, '');
  return `${book} ${e.ref}`.trim();
}
