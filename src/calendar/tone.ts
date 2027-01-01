import { addDays, diffDays, sundayOnOrBefore } from './dates';
import { orthodoxPascha } from './pascha';

export type Tone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

const TONE_LABELS: Record<Tone, string> = {
  1: 'α΄', 2: 'β΄', 3: 'γ΄', 4: 'δ΄', 5: 'πλ. α΄', 6: 'πλ. β΄', 7: 'βαρύς', 8: 'πλ. δ΄',
};

/** «Ήχος α΄» */
export function toneName(t: Tone): string {
  return `Ήχος ${TONE_LABELS[t]}`;
}

/** Δίπλα στην ετικέτα «Ήχος», χωρίς να ξαναγράφεται η λέξη: «α΄», «Πλάγιος του α΄», «Βαρύς». */
export function toneValue(t: Tone): string {
  return t === 7 ? 'Βαρύς' : TONE_LABELS[t].replace('πλ. ', 'Πλάγιος του ');
}

export function asTone(n: number): Tone {
  const t = ((((n - 1) % 8) + 8) % 8) + 1;
  return t as Tone;
}

/**
 * Ήχος της εβδομάδος για τη λειτουργική ημέρα.
 * Η Κυριακή του Θωμά είναι ήχος α΄ και ο κύκλος είναι 8 εβδομάδων.
 * Η εβδομάδα παίρνει τον ήχο της Κυριακής που προηγείται (ή είναι η ίδια).
 * Από το Πάσχα έως το Σάββατο της Διακαινησίμου δεν υπάρχει ήχος.
 */
export function toneOfWeek(d: Date): Tone | null {
  const sunday = sundayOnOrBefore(d);
  const year = sunday.getFullYear();
  const pascha = orthodoxPascha(year);
  const sinceP = diffDays(pascha, d);
  // Βαΐων, Μεγάλη Εβδομάδα και Διακαινήσιμος: χωρίς ήχο της Οκτωήχου.
  if (sinceP >= -7 && sinceP <= 6) return null;
  let thomas = addDays(pascha, 7);
  if (diffDays(thomas, sunday) < 0) thomas = addDays(orthodoxPascha(year - 1), 7);
  const weeks = Math.floor(diffDays(thomas, sunday) / 7);
  return asTone(weeks + 1);
}

/** Οι ήχοι της Διακαινησίμου, Δευτέρα έως Σάββατο (ο βαρύς παραλείπεται). */
const BRIGHT_WEEK_TONES: Tone[] = [2, 3, 4, 5, 6, 8];

/**
 * Ο ήχος όπως αναγράφεται στην ημέρα. Διαφέρει από τον ήχο της Οκτωήχου (toneOfWeek) σε δύο σημεία: η Διακαινήσιμος έχει
 * δικό της ήχο κάθε ημέρα, ενώ οι Κυριακές του Θωμά και της Πεντηκοστής δεν έχουν, γιατί ψάλλεται μόνο η εορτή.
 */
export function toneOfDay(d: Date): Tone | null {
  const sinceP = diffDays(orthodoxPascha(d.getFullYear()), d);
  if (sinceP >= 1 && sinceP <= 6) return BRIGHT_WEEK_TONES[sinceP - 1]!;
  if (sinceP === 7 || sinceP === 49) return null;
  return toneOfWeek(d);
}

/** Τα εωθινά από την Κυριακή του Θωμά ως των Αγίων Πατέρων: έχουν δική τους σειρά, έξω από τον κύκλο των 11. */
const PENTECOSTARION_EOTHINA = [1, 4, 5, 7, 8, 10];

/**
 * Εωθινό Ευαγγέλιο της Κυριακής (1–11).
 * Η Κυριακή των Αγίων Πάντων είναι Εωθινό Α΄ και ο κύκλος είναι 11 εβδομάδων.
 * Βαΐων, Πάσχα και Πεντηκοστή: null (έχουν Ευαγγέλιο της εορτής).
 */
export function eothinonOf(d: Date): number | null {
  if (d.getDay() !== 0) return null;
  const year = d.getFullYear();
  const pascha = orthodoxPascha(year);
  const sinceP = diffDays(pascha, d);
  if (sinceP === -7) return null;
  if (sinceP >= 0 && sinceP < 56) return PENTECOSTARION_EOTHINA[sinceP / 7 - 1] ?? null;
  let allSaints = addDays(pascha, 56);
  if (diffDays(allSaints, d) < 0) allSaints = addDays(orthodoxPascha(year - 1), 56);
  const weeks = Math.floor(diffDays(allSaints, d) / 7);
  return (weeks % 11) + 1;
}

const EOTHINA_LETTERS = ['Α΄', 'Β΄', 'Γ΄', 'Δ΄', 'Ε΄', 'Ϛ΄', 'Ζ΄', 'Η΄', 'Θ΄', 'Ι΄', 'ΙΑ΄'];

/** «Εωθινό Δ΄» */
export function eothinonName(n: number): string {
  return `Εωθινόν ${EOTHINA_LETTERS[n - 1] ?? String(n)}`;
}
