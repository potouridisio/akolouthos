import { addDays, diffDays, ymd } from './dates';

/**
 * Ορθόδοξο Πάσχα: αλγόριθμος του Meeus για το Ιουλιανό ημερολόγιο,
 * και μετατροπή στο Γρηγοριανό (+13 ημέρες, ισχύει για 1900–2099).
 */
export function orthodoxPascha(year: number): Date {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31); // 3 = Μάρτιος, 4 = Απρίλιος (Ιουλιανό)
  const day = ((d + e + 114) % 31) + 1;
  const offset = year >= 2100 ? 14 : 13;
  return addDays(ymd(year, month, day), offset);
}

/** Το Πάσχα που καθορίζει τον κύκλο του Τριωδίου/Πεντηκοσταρίου για την ημερομηνία. */
export function paschaFor(d: Date): Date {
  return orthodoxPascha(d.getFullYear());
}

/** Απόσταση σε ημέρες από το Πάσχα του ίδιου έτους (αρνητική πριν από αυτό). */
export function paschaOffset(d: Date): number {
  return diffDays(paschaFor(d), d);
}

/** Σταθερές αποστάσεις από το Πάσχα για τις κινητές εορτές. */
export const P = {
  telonou: -70,
  asotou: -63,
  psychosavvato1: -57,
  apokreo: -56,
  tyrini: -49,
  katharaDeftera: -48,
  orthodoxias: -42,
  palama: -35,
  stavroproskynisi: -28,
  klimakos: -21,
  akathistos: -16,
  mariasAigyptias: -14,
  lazarus: -8,
  vaion: -7,
  megaliDeftera: -6,
  megaliPempti: -3,
  megaliParaskevi: -2,
  megaloSavvato: -1,
  pascha: 0,
  zoodochos: 5,
  thoma: 7,
  myroforon: 14,
  paralytou: 21,
  mesopentikosti: 24,
  samareitidos: 28,
  tyflou: 35,
  apodosiPascha: 38,
  analipsi: 39,
  pateron: 42,
  psychosavvato2: 48,
  pentikosti: 49,
  agiouPnevmatos: 50,
  agionPanton: 56,
} as const;
