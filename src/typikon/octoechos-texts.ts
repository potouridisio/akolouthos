import { octoechosSunday, octoechosWeekday, type OctoechosSunday, type OctoechosWeekday } from '../data/imported';
import type { DayContext } from './context';

/**
 * Κείμενα Οκτωήχου της Κυριακής, όταν ψάλλονται: όχι στο Πεντηκοστάριο,
 * στη Μεγάλη Εβδομάδα ή σε Δεσποτική εορτή (τότε υπερισχύει η εορτή).
 */
export function sundayOctoechos(ctx: DayContext): OctoechosSunday | null {
  if (!ctx.isSunday || !ctx.tone || ctx.despotic) return null;
  if (ctx.period === 'pentecostarion' || ctx.period === 'bright' || ctx.period === 'holyweek') return null;
  return octoechosSunday(ctx.tone);
}

/**
 * Οι καθημερινές των εβδομάδων του Τελώνου και του Ασώτου: το Τριώδιο δεν έχει δική τους ακολουθία,
 * ψάλλονται Οκτώηχος και Μηναίο όπως στην κοινή περίοδο.
 */
export function triodionWithOctoechos(ctx: DayContext): boolean {
  return ctx.period === 'triodion' && !ctx.isSunday && ctx.offset > -70 && ctx.offset < -56 && ctx.offset !== -57;
}

/** Κείμενα Οκτωήχου της καθημερινής: στην κοινή περίοδο και στις πρώτες εβδομάδες του Τριωδίου. */
export function weekdayOctoechos(ctx: DayContext): OctoechosWeekday | null {
  if (ctx.isSunday || !ctx.tone) return null;
  if (ctx.period !== 'ordinary' && !triodionWithOctoechos(ctx)) return null;
  return octoechosWeekday(ctx.tone, ctx.weekday);
}
