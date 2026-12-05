import { describe, expect, it } from 'vitest';
import { KEEP_MS, restorable, snippet, type ReadingPosition } from './reading-position';

const saved: ReadingPosition = { key: 'matins|2026-12-06', code: 'ΟΡ-3.2', text: 'Δόξα σοι', offset: 12, at: 1_000_000 };

describe('θέση ανάγνωσης', () => {
  it('επιστρέφει στην ίδια ακολουθία και ημέρα, για λίγες ώρες', () => {
    expect(restorable(saved, 'matins|2026-12-06', saved.at + 60_000)).toBe(saved);
    expect(restorable(saved, 'matins|2026-12-06', saved.at + KEEP_MS + 1)).toBeNull();
  });
  it('όχι σε άλλη ακολουθία ή ημέρα', () => {
    expect(restorable(saved, 'liturgy|2026-12-06', saved.at + 60_000)).toBeNull();
    expect(restorable(saved, 'matins|2026-12-07', saved.at + 60_000)).toBeNull();
    expect(restorable(null, 'matins|2026-12-06', saved.at)).toBeNull();
  });
  it('η αρχή του κειμένου χωρίς διαφορές στα κενά', () => {
    expect(snippet('  Δόξα\n  σοι,   Κύριε ')).toBe('Δόξα σοι, Κύριε');
  });
});
