// Μεγάλες Ώρες (Μ. Παρασκευή, Παραμονές Χριστουγέννων και Θεοφανείων): όπως στο αρχικό κείμενο, ανά Ώρα.
import type { Service } from '../data/types';
import { r } from '../data/build';
import type { DayContext } from './context';
import { textBlocks, dayTexts } from './day-texts';
import type { TextItem } from '../data/days';
import { loose } from '../lib/greek';

/**
 * Χριστούγεννα και Θεοφάνεια: στην Α΄ Ώρα μετά το «Αμήν» κατευθείαν το Τρισάγιον, όπως σε όλες τις φυλλάδες, χωρίς το
 * «Δόξα σοι, ο Θεός ημών» και το «Βασιλεύ ουράνιε» του αρχικού κειμένου. Τα ετήσια Τυπικά δεν τα έχουν στα Θεοφάνεια· στα
 * Χριστούγεννα τα βάζουν σε αγκύλες (προαιρετικά). Τη Μ. Παρασκευή τα έχουν και οι φυλλάδες, γι' αυτό μένουν.
 */
function withoutHeavenlyKing(items: TextItem[]): TextItem[] {
  const i = items.findIndex((x) => loose(/^Δόξα σοι,? ο Θεός ημών, δόξα σοι/).test(x.text ?? ''));
  if (i < 0 || !loose(/^Βασιλεύ ουράνιε/).test(items[i + 1]?.text ?? '')) return items;
  return [...items.slice(0, i), ...items.slice(i + (items[i + 2]?.text === 'Ἀμήν.' ? 3 : 2))];
}

export function buildRoyalHours(ctx: DayContext): Service {
  const hours = dayTexts(ctx)?.royalHours;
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
    sections: hours.map((h, i) => {
      const items = i === 0 && ctx.offset !== -2 ? withoutHeavenlyKing(h.items) : h.items;
      return { id: `hour-${i + 1}`, title: h.title, blocks: textBlocks(items, h.title, 'Τροπάριον') };
    }),
    notes: [],
  };
}
