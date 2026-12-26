import { describe, expect, it } from 'vitest';
import type { Block } from '../data/types';
import { findKey, findMatches, findSnippet } from './find';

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
    expect(findMatches(sections, 'δι εγκρατειας')).toEqual([{ si: 1, bi: 0, line: 0, text: 'Δι᾽ ἐγκρατείας τῶν παθῶν' }]);
    expect(findMatches(sections, 'θεου').map((m) => m.line)).toEqual([1]);
    expect(findMatches(sections, 'υπομενουσι')).toEqual([{ si: 0, bi: 2, fold: 1, text: 'Στίχος β΄. Ἐμὲ ὑπομενοῦσι' }]);
    expect(findMatches(sections, 'θεοσ').map((m) => [m.si, m.bi])).toEqual([[0, 0]]);
    expect(findMatches(sections, 'ε')).toEqual([]);
  });
  it('βρίσκει και κλειστό μεταβλητό (Μακάριος ανήρ), για να το ανοίξει', () => {
    const closed = { ...v('Μακάριος ἀνήρ\nὉ δεύτερος'), fold: 'Ψαλμοί 1 έως 3' } as Block;
    expect(findMatches([{ blocks: [closed] }], 'δευτερος')).toEqual([{ si: 0, bi: 0, line: 1, fold: 0, text: 'Ὁ δεύτερος' }]);
  });
});

describe('findSnippet', () => {
  it('τονίζει ακριβώς τη φράση στο αρχικό κείμενο', () => {
    const parts = findSnippet('Δι᾽ ἐγκρατείας τῶν παθῶν, τὰς πυριφλέκτους', 'δι εγκρατειας');
    expect(parts.filter((p) => p.mark).map((p) => p.text)).toEqual(['Δι᾽ ἐγκρατείας']);
    expect(parts.map((p) => p.text).join('')).toBe('Δι᾽ ἐγκρατείας τῶν παθῶν, τὰς πυριφλέκτους');
  });
  it('απόσπασμα από αρχή λέξης σε μεγάλο κείμενο', () => {
    const text = `${'λόγος '.repeat(30)}Χριστὲ ὁ Θεός`;
    const parts = findSnippet(text, 'χριστε');
    expect(parts[0]!.text).toBe('…');
    expect(parts[1]!.text.startsWith('λόγος')).toBe(true);
    expect(parts.find((p) => p.mark)!.text).toBe('Χριστὲ');
  });
});
