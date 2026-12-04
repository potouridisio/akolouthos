// Οι ημέρες για τις οποίες έχουμε πηγή: το GOA Digital Chant Stand (dcs.goarch.org) καλύπτει μόνο αυτό το διάστημα.
// Έξω από αυτό η εφαρμογή δεν δείχνει ακολουθίες (το ημερολόγιο τις έχει απενεργοποιημένες).
export const COVERAGE_FROM = new Date(2026, 10, 1);
export const COVERAGE_TO = new Date(2027, 5, 30);

/** Η (λειτουργική) ημέρα έχει πηγή. */
export function isCovered(date: Date): boolean {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return d >= COVERAGE_FROM.getTime() && d <= COVERAGE_TO.getTime();
}
