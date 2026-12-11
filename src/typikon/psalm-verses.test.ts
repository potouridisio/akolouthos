import { describe, expect, it } from 'vitest';
import { psalmVerses } from './psalm-verses';
import { DCS_DAYS } from '../data/imported';

describe('ψαλμοί στίχο προς στίχο, όπως στο Ωρολόγιο', () => {
  const items = ['08', '11'].flatMap((bk) => DCS_DAYS['2026-12-11']!.matins!.full!.find((x) => x.bk === bk)!.items);
  const psalms = items.flatMap((x, i) => (x.kind === 'read' && items[i - 1]?.kind === 'heading' ? [[items[i - 1]!.text!, x.text!] as const] : []));

  it('χωρίζει τον Ν΄ και τους Αίνους χωρίς να αλλάξει λέξη', () => {
    const counts = Object.fromEntries(psalms.map(([h, text]) => [h, psalmVerses(h, text).length]));
    expect(counts).toEqual({ 'Ψαλμός 50': 20, 'Ψαλμός 148': 14, 'Ψαλμός 149': 5, 'Ψαλμός 150': 6 });
    for (const [h, text] of psalms) expect(psalmVerses(h, text).join(' ').toLowerCase()).toBe(text.replace(/\s+/g, ' ').trim().toLowerCase());
  });

  it('κάθε στίχος με κεφαλαίο, με τόνους και πνεύματα', () => {
    const v148 = psalmVerses('Ψαλμός 148', psalms.find(([h]) => h === 'Ψαλμός 148')![1]);
    expect(v148.some((v) => v.startsWith('Ἔστησεν'))).toBe(true);
    expect(v148.every((v) => /^\P{Ll}/u.test(v))).toBe(true);
  });
});
