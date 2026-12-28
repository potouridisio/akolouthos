import { describe, expect, it } from 'vitest';
import { ymd } from '../calendar';
import { CHURCHES } from '../data/churches';
import { apolytikiaPicks, buildDay, kontakionPick } from './index';

// Ημέρα χωρίς δική μας εγγραφή και χωρίς κείμενα: οι εφεδρείες του Τυπικού.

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
