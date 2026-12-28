import { describe, expect, it } from 'vitest';
import { SPEEDS, stepsPerFrame } from './auto-scroll';

describe('ρυθμός αυτόματης κύλισης', () => {
  for (const dpr of [1, 1.25, 1.5, 1.75])
    for (const hz of [60, 90, 120, 144])
      for (const scale of [0.85, 1, 1.5])
        it(`σταθερός και διαφορετικός σε κάθε ταχύτητα (${dpr}x, ${hz}Hz, ${scale})`, () => {
          const rates = stepsPerFrame(1 / dpr, hz, scale);
          expect(rates).toHaveLength(SPEEDS.length);
          rates.forEach((r, i) => {
            const n = r >= 1 ? r : 1 / r;
            expect(Math.abs(n - Math.round(n))).toBeLessThan(1e-9);
            if (i) expect(r).toBeGreaterThan(rates[i - 1]!);
          });
        });

  it('σε πυκνή οθόνη η ταχύτητα είναι ακριβής', () => {
    expect(stepsPerFrame(1 / 3, 60, 1).map((r) => Math.round((r * 60) / 3))).toEqual(SPEEDS);
  });
});
