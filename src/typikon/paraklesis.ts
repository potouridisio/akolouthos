export type ParaklesisKind = 'small' | 'great';

/**
 * Ποιος Παρακλητικός Κανών ψάλλεται την ημέρα αυτή (το απόγευμα):
 * Δεκαπενταύγουστος (1–13/8): εναλλάξ Μικρός και Μέγας, αρχίζοντας από τον Μικρό (από τον Μέγα αν η 1/8 είναι
 * Κυριακή). Τις Κυριακές και στις 6/8 πάντοτε ο Μέγας, και η εναλλαγή συνεχίζει από αυτόν. Δεν ψάλλεται
 * το Σάββατο εσπέρας και την παραμονή της Μεταμορφώσεως (5/8). Τον υπόλοιπο χρόνο, ο Μικρός.
 * (Τυπικό της Εκκλησίας της Κύπρου, ίδια τάξη στα ελληνικά Τυπικά.)
 */
export function paraklesisKind(date: Date): ParaklesisKind {
  if (date.getMonth() !== 7 || date.getDate() > 13) return 'small';
  let prev: ParaklesisKind | null = null;
  for (let d = 1; d <= date.getDate(); d++) {
    const day = new Date(date.getFullYear(), 7, d);
    const skip = day.getDay() === 6 || d === 5;
    const kind: ParaklesisKind | null = skip ? null : day.getDay() === 0 || d === 6 ? 'great' : prev === null ? 'small' : prev === 'small' ? 'great' : 'small';
    if (d === date.getDate()) return kind ?? 'small';
    if (kind) prev = kind;
  }
  return 'small';
}
