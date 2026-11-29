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

/** Κείμενα Οκτωήχου της καθημερινής: μόνο στην κοινή περίοδο (εκτός Τριωδίου/Πεντηκοσταρίου). */
export function weekdayOctoechos(ctx: DayContext): OctoechosWeekday | null {
  if (ctx.isSunday || !ctx.tone || ctx.period !== 'ordinary') return null;
  return octoechosWeekday(ctx.tone, ctx.weekday);
}
