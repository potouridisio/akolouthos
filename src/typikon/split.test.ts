import { describe, expect, it } from 'vitest';
import { buildDay } from './context';
import { buildService } from './index';
import { addDays } from '../calendar';
import { COVERAGE_FROM, COVERAGE_TO } from '../lib/coverage';
import { refText } from '../lib/format';
import { forDisplay, splitParts } from './split';
import { servicesOn } from './index';

it('τίτλοι, ετικέτες, παραπομπές και καρτέλες χωρίς άνω τελεία', () => {
  const bad = new Set<string>();
  for (let d = COVERAGE_FROM; d <= COVERAGE_TO; d = addDays(d, 3)) {
    for (const id of servicesOn(d)) {
      const s = forDisplay(buildService(id, buildDay(d)));
      const shown = [s.title, ...s.sections.flatMap((x) => [x.title, ...x.blocks.flatMap((b) => (b.kind === 'var' ? [b.label, b.tone ?? '', b.fold ?? '', b.note ?? '', refText(b.ref)] : b.kind === 'choice' ? b.options.map((o) => o.label) : b.kind === 'text' ? [b.tone ?? '', b.fold ?? ''] : [b.fold ?? '']))])];
      // (Μέσα σε «…» είναι λειτουργικό κείμενο: η τελεία του μένει.)
      for (const t of shown) if (/[\u00B7\u0387]/.test(t.replace(/«[^»]*»/g, ''))) bad.add(`${id}: ${t}`);
    }
  }
  expect([...bad]).toEqual([]);
}, 60_000);

describe('ένα chip ανά μέρος', () => {
  const vespers = buildService('vespers', buildDay(new Date(2026, 11, 11)));
  const split = splitParts(vespers);

  it('χωρίζει το «Τρισάγιον · Απολυτίκια · Απόλυσις»', () => {
    const titles = split.sections.map((s) => s.title);
    expect(titles).toEqual(expect.arrayContaining(['Τρισάγιον', 'Απολυτίκια', 'Απόλυσις']));
    expect(titles.some((t) => t.includes('Απολυτίκια ·'))).toBe(false);
  });

  it('δε χάνει ούτε αλλάζει σειρά κειμένων, και τα αναγνωριστικά μένουν μοναδικά', () => {
    // (Μόνο χωρίς τον υπότιτλο που επαναλαμβάνει τον τίτλο της ενότητας.)
    const titles = new Set(split.sections.map((s) => s.title));
    const own = (b: (typeof vespers.sections)[number]['blocks'][number]) => !(b.kind === 'rubric' && titles.has(b.text.trim()));
    expect(split.sections.flatMap((s) => s.blocks).filter(own)).toEqual(vespers.sections.flatMap((s) => s.blocks).filter(own));
    expect(new Set(split.sections.map((s) => s.id)).size).toBe(split.sections.length);
    expect(split.sections.find((s) => s.title === 'Απολυτίκια')!.blocks[0]!.kind).toBe('var');
  });
});
