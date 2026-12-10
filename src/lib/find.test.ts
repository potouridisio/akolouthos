import { describe, expect, it } from 'vitest';
import type { Block } from '../data/types';
import { findKey, findMatches, firstFrom } from './find';

const t = (text: string, fold?: string): Block => ({ kind: 'text', text, fold });
const v = (text: string): Block => ({ kind: 'var', label: 'Απολυτίκιο', ref: { book: 'Μηναίον' }, text } as Block);

describe('findKey', () => {
  it('χωρίς τόνους, πνεύματα και στίξη', () => {
    expect(findKey('Δι᾽ ἐγκρατείας τῶν παθῶν,')).toBe('δι εγκρατειασ των παθων');
  });
});

describe('findMatches', () => {
  const sections = [
    { blocks: [t('Εὐλογητὸς ὁ Θεὸς ἡμῶν.'), t('Στίχος α΄. Ἐξάγαγε ἐκ φυλακῆς', 'στίχοι'), t('Στίχος β΄. Ἐμὲ ὑπομενοῦσι', 'στίχοι')] },
    { blocks: [v('Δι᾽ ἐγκρατείας τῶν παθῶν\nΤὸ θεῖον Θεοῦ')] },
  ];
  it('ταιριάζει φράση χωρίς τόνους, με στροφή και κλειστό κομμάτι', () => {
    expect(findMatches(sections, 'δι εγκρατειας')).toEqual([{ si: 1, bi: 0, line: 0 }]);
    expect(findMatches(sections, 'θεου')).toEqual([{ si: 1, bi: 0, line: 1 }]);
    expect(findMatches(sections, 'υπομενουσι')).toEqual([{ si: 0, bi: 2, fold: 1 }]);
    expect(findMatches(sections, 'θεοσ')).toEqual([{ si: 0, bi: 0 }]);
    expect(findMatches(sections, 'ε')).toEqual([]);
  });
  it('το πρώτο από την ενότητα που διαβάζεται', () => {
    const m = findMatches(sections, 'θε');
    expect(firstFrom(m, 1)).toBe(m.findIndex((x) => x.si === 1));
    expect(firstFrom(m, 5)).toBe(0);
  });
});
