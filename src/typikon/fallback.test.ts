import { describe, expect, it, vi } from 'vitest';

// Ημέρα χωρίς κείμενα στο Μηναίο: ελέγχουμε τις εφεδρείες του Τυπικού.
vi.mock('../data/imported', async (orig) => {
  const real = await orig<typeof import('../data/imported')>();
  return { ...real, menaionTexts: (key: string) => (key === '07-14' ? null : real.menaionTexts(key)) };
});

const { ymd } = await import('../calendar');
const { CHURCHES } = await import('../data/churches');
const { apolytikiaPicks, buildDay, kontakionPick } = await import('./index');

const nikolaos = CHURCHES.find((c) => c.id === 'saint-nicholas-piraeus')!;

describe('Εφεδρείες όταν λείπει ο Άγιος από τη βάση', () => {
  it('«Θεοτόκε Παρθένε» στον Εσπερινό', () => {
    const picks = apolytikiaPicks(buildDay(ymd(2026, 7, 14)), 'vespers');
    expect(picks).toHaveLength(1);
    expect(picks[0]?.hymn.text).toContain('Θεοτόκε Παρθένε');
  });
  it('κοντάκιο του Ναού, αλλιώς «Προστασία»', () => {
    expect(kontakionPick(buildDay(ymd(2026, 7, 14), { church: nikolaos })).source).toBe('church');
    expect(kontakionPick(buildDay(ymd(2026, 7, 14))).source).toBe('prostasia');
  });
});
