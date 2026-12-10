import type { Service } from '../data/types';
import { PARAKLESIS_GREAT, PARAKLESIS_GREAT_END, PARAKLESIS_SMALL, PARAKLESIS_SMALL_END } from '../data/paraklesis';
import { v } from '../data/build';
import { dismissalText } from './hymns';
import { inRangeMMDD } from '../calendar';
import { ref, type DayContext } from './context';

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

/** Δεν ψάλλεται Παράκληση στον Δεκαπενταύγουστο: Σάββατο εσπέρας και παραμονή της Μεταμορφώσεως. */
function noParaklesis(date: Date): boolean {
  return date.getMonth() === 7 && date.getDate() <= 13 && (date.getDay() === 6 || date.getDate() === 5);
}

/**
 * Ψάλλεται Παράκληση μετά τον Εσπερινό του απογεύματος αυτού κατά το Τυπικό: στον Δεκαπενταύγουστο (1–13/8), εκτός
 * από το Σάββατο εσπέρας και την παραμονή της Μεταμορφώσεως. Τον υπόλοιπο χρόνο «εν πάση περιστάσει» (φυλλάδες): κατά
 * περίσταση.
 */
export function paraklesisByTypikon(date: Date): boolean {
  return inRangeMMDD(date, '08-01', '08-13') && !noParaklesis(date);
}

/** Παρακλητικός Κανών (Μικρός ή Μέγας), όπως στο DCS (Ωρολόγιον). Η απόλυση συντίθεται κατά την ημέρα. */
export function buildParaklesis(ctx: DayContext, kind: ParaklesisKind = paraklesisKind(ctx.date)): Service {
  const notes: string[] = [];
  if (noParaklesis(ctx.date)) {
    notes.push('Στον Δεκαπενταύγουστο δεν ψάλλεται Παράκληση το Σάββατο εσπέρας και την παραμονή της Μεταμορφώσεως.');
  } else if (inRangeMMDD(ctx.date, '08-01', '08-13')) {
    notes.push('Δεκαπενταύγουστος: εναλλάξ ο Μικρός και ο Μέγας Παρακλητικός Κανών. Τις Κυριακές και στις 6 Αυγούστου ο Μέγας.');
  }
  const src = kind === 'great' ? PARAKLESIS_GREAT : PARAKLESIS_SMALL;
  const end = kind === 'great' ? PARAKLESIS_GREAT_END : PARAKLESIS_SMALL_END;
  const last = src[src.length - 1]!;
  return {
    id: 'paraklesis',
    title: kind === 'great' ? 'Μέγας Παρακλητικός Κανών' : 'Μικρός Παρακλητικός Κανών',
    fixedBook: 'Ωρολόγιον',
    // (Χωρίς υπότιτλο που επαναλαμβάνει τον τίτλο της ενότητας, π.χ. «Ψαλμός 142».)
    sections: [
      ...src.slice(0, -1).map((sec) => ({ ...sec, blocks: sec.blocks.filter((b, i) => !(i === 0 && b.kind === 'rubric' && b.text.trim() === sec.title.trim())) })),
      { ...last, blocks: [...last.blocks, v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(ctx, 'vespers'), { role: 'I' }), ...end] },
    ],
    notes,
  };
}
