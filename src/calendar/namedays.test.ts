import { describe, expect, it } from 'vitest';
import { nameDaysOn, whenCelebrates } from './namedays';

const names = (d: Date) => nameDaysOn(d).flatMap((e) => e.names);

describe('ονομαστικές εορτές', () => {
  it('σταθερές', () => {
    expect(names(new Date(2026, 11, 12))).toContain('Σπύρος');
    expect(names(new Date(2027, 7, 15))).toContain('Παναγιώτης');
  });

  it('κινητές από το Πάσχα (2027: 2 Μαΐου)', () => {
    expect(names(new Date(2027, 4, 2))).toContain('Αναστασία');
    expect(names(new Date(2027, 4, 9))).toContain('Θωμάς');
    expect(names(new Date(2027, 3, 24))).toContain('Λάζαρος');
  });

  it('Αγίου Γεωργίου: 23/4, ή Δευτέρα της Διακαινησίμου όταν πέφτει ώς το Πάσχα', () => {
    // 2027: Πάσχα 2/5 → Δευτέρα 3/5.
    expect(names(new Date(2027, 3, 23))).not.toContain('Γιώργος');
    expect(names(new Date(2027, 4, 3))).toContain('Γιώργος');
    // 2028: Πάσχα 16/4 → 23/4.
    expect(names(new Date(2028, 3, 23))).toContain('Γιώργος');
  });

  it('πότε γιορτάζει: χωρίς τόνους, η επόμενη γιορτή', () => {
    const m = whenCelebrates('σπυρος', new Date(2026, 11, 12));
    expect(m.map((x) => x.name)).toEqual(['Σπύρος']);
    expect(m[0]!.date).toEqual(new Date(2026, 11, 12));
    expect(whenCelebrates('νικ', new Date(2026, 11, 7))[0]!.date).toEqual(new Date(2027, 11, 6));
  });
});
