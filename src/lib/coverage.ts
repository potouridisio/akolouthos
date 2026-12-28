import { from, to } from 'virtual:days/index';

// Οι ημέρες για τις οποίες έχουμε κείμενα: όσες υπάρχουν στο src/data/days. Έξω από αυτό η εφαρμογή δεν δείχνει ακολουθίες (το ημερολόγιο τις έχει απενεργοποιημένες).
const day = (iso: string) => new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const COVERAGE_FROM = day(from);
export const COVERAGE_TO = day(to);

/** Η (λειτουργική) ημέρα έχει πηγή. */
export function isCovered(date: Date): boolean {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return d >= COVERAGE_FROM.getTime() && d <= COVERAGE_TO.getTime();
}
