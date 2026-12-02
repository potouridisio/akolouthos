import type { Service } from '../data/types';
import { IMPORTED_PARAKLESIS } from '../data/imported';
import { inRangeMMDD } from '../calendar';
import type { DayContext } from './context';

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

/** Παρακλητικός Κανών (Μικρός ή Μέγας), από το Ωρολόγιο της δικής μας βάσης. */
export function buildParaklesis(ctx: DayContext, kind: ParaklesisKind = paraklesisKind(ctx.date)): Service {
  const src = IMPORTED_PARAKLESIS[kind];
  const notes: string[] = [];
  if (noParaklesis(ctx.date)) {
    notes.push('Στον Δεκαπενταύγουστο δεν ψάλλεται Παράκληση το Σάββατο εσπέρας και την παραμονή της Μεταμορφώσεως.');
  } else if (inRangeMMDD(ctx.date, '08-01', '08-13')) {
    notes.push('Δεκαπενταύγουστος: εναλλάξ ο Μικρός και ο Μέγας Παρακλητικός Κανών. Τις Κυριακές και στις 6 Αυγούστου ο Μέγας.');
  }
  return {
    id: 'paraklisi',
    title: src.title,
    fixedBook: 'Ωρολόγιο',
    // Χωρίς υπότιτλο που επαναλαμβάνει τον τίτλο της ενότητας (π.χ. «Ψαλμός 142»).
    // Το Ευαγγέλιο (το κείμενο αμέσως μετά το «Δόξα σοι, Κύριε, δόξα σοι») το διαβάζει ο ιερέας, όπως και του Όρθρου
    // (Wikipedia, «Matins Gospel»). Στο βιβλίο δεν σημειώνεται ρόλος.
    sections: src.sections.map((s) => ({
      ...s,
      blocks: s.blocks
        .filter((b, i) => !(i === 0 && b.kind === 'rubric' && b.text.trim() === s.title.trim()))
        .map((b, i, all) => {
          const prev = all[i - 1];
          if (b.kind === 'text' && !b.role && prev?.kind === 'text' && /^Δόξα σοι, Κύριε, δόξα σοι/.test(prev.text)) return { ...b, role: 'I' as const };
          // «Σοφία. Ορθοί…» και «Πρόσχωμεν» τα λέει ο διάκονος, όπως στον Όρθρο και στη Λειτουργία (το «Ειρήνη πάσι» ο ιερέας).
          if (b.kind === 'text' && b.role === 'I' && /^(Σοφία|Πρόσχωμεν)/.test(b.text)) return { ...b, role: 'D' as const };
          // Ο υπότιτλος όπως σε όλη την εφαρμογή («Ψαλμός 50», όχι «Ν΄ Ψαλμός»).
          if (b.kind === 'rubric' && b.text.trim() === 'Ν΄ Ψαλμός') return { ...b, text: 'Ψαλμός 50' };
          return b;
        }),
    })),
    notes,
  };
}
