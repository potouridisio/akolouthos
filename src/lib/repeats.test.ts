import { describe, expect, it } from 'vitest';
import { findRepeats, normalizeRepeats, repeatHint, repeatLabel } from './repeats';

describe('σημάδια επανάληψης', () => {
  it('ενοποιεί «(τρις)», «(γ΄)», «(εκ γ΄)», «(δις)» και «(3)» με αριθμό', () => {
    expect(findRepeats('Άγιος ο Θεός… (τρις)').map((r) => r.times)).toEqual([3]);
    expect(findRepeats('Κύριε, ελέησον (γ΄). Δόξα (εκ γ΄)').map((r) => r.times)).toEqual([3, 3]);
    expect(findRepeats('Τίμιος εναντίον Κυρίου (δις)').map((r) => r.times)).toEqual([2]);
    expect(findRepeats('Άγιος ο Θεός… (3)').map((r) => r.times)).toEqual([3]);
    expect(findRepeats('Ψαλμοί (19, 20)')).toEqual([]);
    expect(findRepeats('Άγιος Νικόδημος († 1809) (1809)')).toEqual([]);
    expect(repeatLabel(3)).toBe('(3)');
    expect(repeatHint(3)).toBe('Λέγεται 3 φορές.');
    expect(normalizeRepeats('Κύριε, ελέησον. (ιβ΄) Δόξα (τρις)')).toBe('Κύριε, ελέησον. (12) Δόξα (3)');
  });
});
