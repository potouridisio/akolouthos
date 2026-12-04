// Τα μεταβλητά μιας ημέρας όπως στο GOA Digital Chant Stand (dcs.goarch.org): στίχοι, ύμνοι (με ετικέτα, ήχο και
// πηγή) και «Δόξα»/«Και νυν», με τη σειρά τους. Για τις ημέρες που καλύπτει το DCS (src/lib/coverage.ts).
import type { Block } from '../data/types';
import { BOTH_NOW, GLORY, GLORY_BOTH_NOW, t, v } from '../data/build';
import { DCS_DAYS, type DcsDay, type DcsItem } from '../data/imported';
import { isoDate } from '../lib/route';
import { ref, type DayContext } from './context';

export function dcsDay(ctx: DayContext): DcsDay | undefined {
  return DCS_DAYS[isoDate(ctx.date)];
}

/** Τα στοιχεία του DCS ως μπλοκ. `place`: η θέση στην ακολουθία (για την παραπομπή και την προεπιλεγμένη ετικέτα). */
export function dcsBlocks(items: DcsItem[], place: string, fallbackLabel: string): Block[] {
  const out: Block[] = [];
  let after: 'glory' | 'bothnow' | null = null;
  for (const x of items) {
    if (x.kind === 'verse') out.push(t(x.text ?? '', 'St'));
    else if (x.kind === 'glory') (out.push(t(GLORY, 'X')), (after = 'glory'));
    else if (x.kind === 'bothnow') (out.push(t(BOTH_NOW, 'X')), (after = 'bothnow'));
    else if (x.kind === 'glorybothnow') (out.push(t(GLORY_BOTH_NOW, 'X')), (after = 'bothnow'));
    else {
      const label = (x.label ?? (after === 'glory' ? 'Δοξαστικόν' : after === 'bothnow' ? 'Θεοτοκίον' : fallbackLabel)).replace(/\. /g, ' · ');
      out.push(
        v(label, ref(x.book ?? 'Μηναίον', place), x.text, {
          ...(x.tone ? { tone: `Ήχος ${x.tone}` } : {}),
          ...(x.melody ? { note: x.melody } : {}),
        }),
      );
    }
  }
  return out;
}
