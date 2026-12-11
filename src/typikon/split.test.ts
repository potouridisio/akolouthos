import { describe, expect, it } from 'vitest';
import { buildDay } from './context';
import { buildService } from './index';
import { splitParts } from './split';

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
