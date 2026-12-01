import { describe, expect, it } from 'vitest';
import { findRepeats, repeatHint, repeatLabel } from './repeats';

describe('σημάδια επανάληψης', () => {
  it('ενοποιεί «(τρις)», «(γ΄)», «(εκ γ΄)» και «(δις)»', () => {
    expect(findRepeats('Άγιος ο Θεός… (τρις)').map((r) => r.times)).toEqual([3]);
    expect(findRepeats('Κύριε, ελέησον (γ΄). Δόξα (εκ γ΄)').map((r) => r.times)).toEqual([3, 3]);
    expect(findRepeats('Τίμιος εναντίον Κυρίου (δις)').map((r) => r.times)).toEqual([2]);
    expect(findRepeats('Ψαλμοί (19, 20)')).toEqual([]);
    expect(repeatLabel(3)).toBe('(τρις)');
    expect(repeatHint(3)).toBe('Λέγεται τρεις φορές.');
  });
});
