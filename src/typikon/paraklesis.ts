import type { Service } from '../data/types';
import { IMPORTED_PARAKLESIS } from '../data/imported';
import { inRangeMMDD } from '../calendar';
import type { DayContext } from './context';

export type ParaklesisKind = 'small' | 'great';

/** Παρακλητικός Κανών (Μικρός ή Μέγας), από το Ωρολόγιο της δικής μας βάσης. */
export function buildParaklesis(ctx: DayContext, kind: ParaklesisKind): Service {
  const src = IMPORTED_PARAKLESIS[kind];
  const notes: string[] = [];
  if (inRangeMMDD(ctx.date, '08-01', '08-14')) {
    notes.push('Δεκαπενταύγουστος: ψάλλεται κάθε απόγευμα ο Μικρός ή ο Μέγας Παρακλητικός Κανών, εναλλάξ κατά την τάξη του Ναού.');
  }
  notes.push('Μικρή ή Μεγάλη Παράκληση: επιλογή στις Ρυθμίσεις.');
  return {
    id: 'paraklisi',
    title: src.title,
    fixedBook: 'Ωρολόγιο',
    // Χωρίς υπότιτλο που επαναλαμβάνει τον τίτλο της ενότητας (π.χ. «Ψαλμός 142»).
    sections: src.sections.map((s) => ({
      ...s,
      blocks: s.blocks.filter((b, i) => !(i === 0 && b.kind === 'rubric' && b.text.trim() === s.title.trim())),
    })),
    notes,
  };
}
