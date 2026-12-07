import { describe, expect, it } from 'vitest';
import { findAbbreviations } from './abbrev';

describe('συντομογραφίες στα κείμενα', () => {
  it('βρίσκει «Δόξα… Και νυν…» με το πλήρες κείμενο', () => {
    const r = findAbbreviations('Δόξα… Και νυν… Θεοτοκίον');
    expect(r.map((x) => x.full)).toEqual(['Δόξα Πατρί και Υιώ και Αγίω Πνεύματι.', 'Και νυν και αεί και εις τους αιώνας των αιώνων. Αμήν.']);
  });
  it('προτιμά τη μεγαλύτερη φράση και δεν πιάνει λέξεις χωρίς «…»', () => {
    expect(findAbbreviations('Ταις πρεσβείαις της Θεοτόκου…')[0]?.full).toBe('Ταις πρεσβείαις της Θεοτόκου, Σώτερ, σώσον ημάς.');
    expect(findAbbreviations('Δόξα Πατρί και Υιώ')).toEqual([]);
    expect(findAbbreviations('Δοξάσω σε…')).toEqual([]);
  });
});
