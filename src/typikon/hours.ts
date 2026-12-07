// Μεγάλες Ώρες (Μ. Παρασκευή, Παραμονές Χριστουγέννων και Θεοφανείων): όπως στο GOA Digital Chant Stand, ανά Ώρα.
import type { Service } from '../data/types';
import { r } from '../data/build';
import type { DayContext } from './context';
import { dcsBlocks, dcsDay } from './dcs';

export function buildRoyalHours(ctx: DayContext): Service {
  const hours = dcsDay(ctx)?.royalHours;
  if (!hours?.length) {
    return {
      id: 'hours',
      title: 'Μεγάλες Ώρες',
      fixedBook: 'Ωρολόγιον',
      sections: [{ id: 'no-hours', title: 'Δεν τελούνται Μεγάλες Ώρες', blocks: [r('Οι Μεγάλες Ώρες τελούνται τη Μ. Παρασκευή και τις Παραμονές των Χριστουγέννων και των Θεοφανείων.')] }],
      notes: [],
    };
  }
  return {
    id: 'hours',
    title: 'Μεγάλες Ώρες',
    fixedBook: 'Ωρολόγιον',
    sections: hours.map((h, i) => ({ id: `hour-${i + 1}`, title: h.title, blocks: dcsBlocks(h.items, h.title, 'Τροπάριον') })),
    notes: [],
  };
}
