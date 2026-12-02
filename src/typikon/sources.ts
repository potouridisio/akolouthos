import type { Feast, Hymn } from '../data/types';
import { joinHymns, menaionTexts, seasonTexts, type DayTexts, type ImportedHymn, type ImportedOde } from '../data/imported';
import { mmdd } from '../calendar';
import { feastHome } from './church';
import type { DayContext } from './context';

/**
 * Από ποιο βιβλίο της δικής μας βάσης έρχονται τα κείμενα:
 * Μηναίο (κατά ημερομηνία), Τριώδιο/Πεντηκοστάριο (κατά απόσταση από το Πάσχα).
 */

/** Τα κείμενα της περιόδου (Τριώδιο ή Πεντηκοστάριο) για τη λειτουργική ημέρα. */
export function seasonDay(ctx: DayContext): DayTexts | null {
  // Ο Άγιος Γεώργιος (μετατεθειμένος) τη Δευτέρα της Διακαινησίμου: η εναλλακτική ακολουθία του Πεντηκοσταρίου.
  if (ctx.offset === 1 && ctx.feasts.saint?.id === '04-23-georgios') return seasonTexts('1-george') ?? seasonTexts(1);
  return seasonTexts(ctx.offset);
}

/** Τα κείμενα του Μηναίου για τη λειτουργική ημέρα. */
export function menaionDay(ctx: DayContext): DayTexts | null {
  return menaionTexts(mmdd(ctx.date));
}

/** Τα κείμενα μιας εορτής: Μηναίο της ημερομηνίας της, ή Τριώδιο/Πεντηκοστάριο για τις κινητές. */
export function feastTexts(f: Feast | null | undefined, ctx: DayContext): DayTexts | null {
  if (!f) return null;
  const home = feastHome(f.id);
  if (home?.kind === 'fixed') return menaionTexts(home.key);
  if (home?.kind === 'movable') return seasonTexts(home.offset);
  return menaionDay(ctx);
}

export const texts = (hs: ImportedHymn[] | undefined, n?: number): string[] | undefined => {
  if (!hs || hs.length === 0) return undefined;
  return (n ? hs.slice(0, n) : hs).map((h) => h.text);
};

/** Όπου το βιβλίο σημειώνει «(δις)» ή «(τρις)» σε ένα στιχηρό, αυτό ψάλλεται δύο ή τρεις φορές. */
export function withRepeats(hs: ImportedHymn[] | undefined): ImportedHymn[] | undefined {
  if (!hs) return hs;
  // «…δευτερούντες το α΄/πρώτον» στη διάταξη: το πρώτο στιχηρό δύο φορές.
  const firstTwice = /δευτερούντες το (α΄|πρώτον)/i.test(hs[0]?.label ?? '');
  return hs.flatMap((h, i) => {
    if (i === 0 && firstTwice && !/(s*δ[ιί]ςs*)/i.test(h.label ?? '')) return [h, h];
    const k = /\(\s*τρ[ιί]ς\s*\)/i.test(h.label ?? '') ? 3 : /\(\s*δ[ιί]ς\s*\)/i.test(h.label ?? '') ? 2 : 1;
    return Array.from({ length: k }, () => h);
  });
}

export const joined =(hs: ImportedHymn[] | undefined): string | undefined => (hs && hs.length ? joinHymns(hs) : undefined);

/** Ωδή n ενός κανόνα (ή undefined). */
export function odeHymns(canon: ImportedOde[] | undefined, n: number): ImportedHymn[] | undefined {
  return canon?.find((o) => o.ode === n)?.hymns;
}

/** Συμπληρώνει το κείμενο ενός απολυτικίου/κοντακίου από τη βάση, αν λείπει. */
export function fillHymn(h: Hymn | undefined, from: ImportedHymn | undefined): Hymn {
  const out: Hymn = { ...(h ?? {}) };
  if (!out.text && from?.text) out.text = from.text;
  return out;
}

/**
 * Απόστιχα της Τεσσαρακοστής: «Ιδιόμελον δις, και το Μαρτυρικόν». Το βιβλίο τυπώνει δύο ύμνους·
 * για τρεις θέσεις επαναλαμβάνεται το πρώτο.
 */
export function apostichaTexts(hs: ImportedHymn[] | undefined, n = 3): string[] | undefined {
  if (!hs || hs.length === 0) return undefined;
  if (hs.length === 2 && n === 3) return [hs[0]!.text, hs[0]!.text, hs[1]!.text];
  return hs.slice(0, n).map((h) => h.text);
}

/** Αίνοι εορτής: τέσσερις στίχοι. Αν το βιβλίο δίνει τρία στιχηρά, το πρώτο ψάλλεται δύο φορές. */
export function ainoiTexts(hs: ImportedHymn[] | undefined): string[] | undefined {
  if (!hs || hs.length === 0) return undefined;
  // Με τα «(δις)» του βιβλίου, αν φτάνουν ακριβώς τα 4 (π.χ. Μ. Δευτέρα: δύο ιδιόμελα, το καθένα δις).
  const rep = withRepeats(hs)!;
  if (rep.length === 4 && hs.length < 4) return rep.map((h) => h.text);
  if (hs.length === 3) return [hs[0]!.text, hs[0]!.text, hs[1]!.text, hs[2]!.text];
  return hs.slice(0, 4).map((h) => h.text);
}
