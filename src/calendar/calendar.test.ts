import { describe, expect, it } from 'vitest';
import { paraklesisKind } from '../typikon/paraklesis';
import { COVERAGE_FROM, COVERAGE_TO } from '../lib/coverage';
import {
  addDays,
  formatLongGen,
  afterfeastFor,
  dayFeasts,
  eothinonOf,
  fastFor,
  lectionLabel,
  orthodoxPascha,
  periodOf,
  toISODate,
  toneOfDay,
  toneOfWeek,
  ymd,
} from './index';

const EASTER: Record<number, string> = {
  2020: '2020-04-19',
  2021: '2021-05-02',
  2022: '2022-04-24',
  2023: '2023-04-16',
  2024: '2024-05-05',
  2025: '2025-04-20',
  2026: '2026-04-12',
  2027: '2027-05-02',
  2028: '2028-04-16',
  2029: '2029-04-08',
  2030: '2030-04-28',
  2031: '2031-04-13',
  2032: '2032-05-02',
  2033: '2033-04-24',
  2034: '2034-04-09',
  2035: '2035-04-29',
};

describe('Ορθόδοξο Πάσχα', () => {
  for (const [year, iso] of Object.entries(EASTER)) {
    it(`Πάσχα ${year} = ${iso}`, () => {
      const p = orthodoxPascha(Number(year));
      expect(toISODate(p)).toBe(iso);
      expect(p.getDay()).toBe(0);
    });
  }
});

describe('Ήχος της εβδομάδος', () => {
  it('Κυριακή 29/11/2026 = ήχος α΄', () => {
    expect(toneOfWeek(ymd(2026, 11, 29))).toBe(1);
  });
  it('Κυριακή του Θωμά = ήχος α΄', () => {
    for (let y = 2020; y <= 2035; y++) {
      expect(toneOfWeek(addDays(orthodoxPascha(y), 7))).toBe(1);
    }
  });
  it('η εβδομάδα κρατά τον ήχο της Κυριακής', () => {
    const sunday = ymd(2026, 11, 29);
    for (let i = 1; i <= 6; i++) expect(toneOfWeek(addDays(sunday, i))).toBe(1);
    expect(toneOfWeek(addDays(sunday, 7))).toBe(2);
  });
  it('κύκλος 8 εβδομάδων', () => {
    const thomas = addDays(orthodoxPascha(2026), 7);
    for (let w = 0; w < 30; w++) {
      expect(toneOfWeek(addDays(thomas, w * 7))).toBe((w % 8) + 1);
    }
  });
  it('Διακαινήσιμος και Μεγάλη Εβδομάδα χωρίς ήχο', () => {
    const p = orthodoxPascha(2026);
    for (let i = -7; i <= 6; i++) expect(toneOfWeek(addDays(p, i))).toBeNull();
  });
  it('ο κύκλος συνεχίζει στο Τριώδιον από το προηγούμενο έτος', () => {
    // Κυριακή του Τελώνου 2027: 2027-02-21
    const t = toneOfWeek(ymd(2027, 2, 21));
    expect(t).not.toBeNull();
    const thomas2026 = addDays(orthodoxPascha(2026), 7);
    const weeks = Math.round((ymd(2027, 2, 21).getTime() - thomas2026.getTime()) / (7 * 86400000));
    expect(t).toBe((weeks % 8) + 1);
  });
});

describe('Εωθινόν', () => {
  it('Κυριακή 29/11/2026 = Εωθινόν Δ΄', () => {
    expect(eothinonOf(ymd(2026, 11, 29))).toBe(4);
  });
  it('Αγίων Πάντων = Εωθινόν Α΄', () => {
    for (let y = 2020; y <= 2035; y++) {
      expect(eothinonOf(addDays(orthodoxPascha(y), 56))).toBe(1);
    }
  });
  it('κύκλος 11 εβδομάδων', () => {
    const allSaints = addDays(orthodoxPascha(2026), 56);
    for (let w = 0; w < 33; w++) expect(eothinonOf(addDays(allSaints, w * 7))).toBe((w % 11) + 1);
  });
  it('μόνο Κυριακές', () => {
    expect(eothinonOf(ymd(2026, 11, 30))).toBeNull();
  });
  it('ήχος και εωθινό κάθε Κυριακής, 1/11/2026 έως 27/6/2027', () => {
    // [ήχος, εωθινό] με τη σειρά· 0 = δεν έχει.
    const table = [
      [5, 11], [6, 1], [7, 2], [8, 3], [1, 4], // Νοέμβριος
      [2, 5], [3, 6], [4, 7], [5, 8], // Δεκέμβριος
      [6, 9], [7, 10], [8, 11], [1, 1], [2, 2], // Ιανουάριος
      [3, 3], [4, 4], [5, 5], [6, 6], // Φεβρουάριος
      [7, 7], [8, 8], [1, 9], [2, 10], // Μάρτιος
      [3, 11], [4, 1], [5, 2], [0, 0], // Απρίλιος (Βαΐων)
      [0, 0], [0, 1], [2, 4], [3, 5], [4, 7], // Μάιος (Πάσχα, Θωμά)
      [5, 8], [6, 10], [0, 0], [8, 1], // Ιούνιος (Πεντηκοστή)
    ];
    const sundays = table.map((_, i) => addDays(ymd(2026, 11, 1), i * 7));
    expect(sundays.map((d) => [toneOfDay(d) ?? 0, eothinonOf(d) ?? 0])).toEqual(table);
  });
  it('ήχοι της Διακαινησίμου', () => {
    const p = orthodoxPascha(2027);
    expect([1, 2, 3, 4, 5, 6].map((i) => toneOfDay(addDays(p, i)))).toEqual([2, 3, 4, 5, 6, 8]);
  });
});

describe('Περίοδοι και κινητές εορτές', () => {
  const p = orthodoxPascha(2026);
  it('Τριώδιον από Πάσχα−70', () => {
    expect(periodOf(addDays(p, -71))).toBe('ordinary');
    expect(periodOf(addDays(p, -70))).toBe('triodion');
    expect(periodOf(addDays(p, -48))).toBe('lent');
    expect(periodOf(addDays(p, -3))).toBe('holyweek');
  });
  it('Πεντηκοστάριον έως Πάσχα+56', () => {
    expect(periodOf(p)).toBe('bright');
    expect(periodOf(addDays(p, 7))).toBe('pentecostarion');
    expect(periodOf(addDays(p, 56))).toBe('pentecostarion');
    expect(periodOf(addDays(p, 57))).toBe('ordinary');
  });
  it('κινητές εορτές', () => {
    expect(dayFeasts(addDays(p, -7)).main?.id).toBe('m-palm-sunday');
    expect(dayFeasts(p).main?.id).toBe('m-pascha');
    expect(dayFeasts(addDays(p, 39)).main?.id).toBe('m-ascension');
    expect(dayFeasts(addDays(p, 49)).main?.id).toBe('m-pentecost');
    expect(dayFeasts(addDays(p, 56)).main?.id).toBe('m-all-saints');
    expect(toISODate(addDays(p, 39))).toBe('2026-05-21');
  });
  it('ονομασία Κυριακής για τα αναγνώσματα', () => {
    const names: [string, string][] = [
      ['2026-11-01', 'Κυριακή Ε΄ Λουκά'],
      ['2026-11-02', 'Δευτέρα της Ζ΄ εβδομάδος Λουκά'],
      ['2026-11-29', 'Κυριακή ΙΓ΄ Λουκά'],
      ['2026-12-06', 'Κυριακή Ι΄ Λουκά'],
      ['2026-12-16', 'Τετάρτη της ΙΓ΄ εβδομάδος Λουκά'],
      ['2026-12-19', 'Σάββατο προ των Χριστουγέννων'],
      ['2026-12-30', 'Τετάρτη της ΙΕ΄ εβδομάδος Λουκά'],
      ['2027-01-01', 'Παρασκευή της ΙΕ΄ εβδομάδος Λουκά'],
      ['2027-01-02', 'Σάββατο προ των Φώτων'],
      ['2027-01-05', 'Προεόρτια των Φώτων'],
      ['2027-01-09', 'Σάββατο μετά τα Φώτα'],
      ['2027-01-14', 'Απόδοση των Θεοφανείων'],
      ['2027-01-15', 'Παρασκευή της ΙΒ΄ εβδομάδος Ματθαίου'],
      ['2027-01-17', 'Κυριακή ΙΒ΄ Λουκά'],
      ['2027-02-09', 'Τρίτη της ΙϚ΄ εβδομάδος Ματθαίου'],
      ['2027-02-14', 'Κυριακή ΙΖ΄ Ματθαίου'],
      ['2027-02-17', 'Τετάρτη της ΙϚ΄ εβδομάδος Λουκά'],
      ['2027-02-22', 'Δευτέρα της ΙΖ΄ εβδομάδος Λουκά'],
      ['2027-03-03', 'Τετάρτη της Απόκρεω'],
      ['2027-03-06', 'Ψυχοσάββατο'],
      ['2027-03-10', 'Τετάρτη της Τυρινής'],
      ['2027-03-15', 'Καθαρά Δευτέρα'],
      ['2027-03-20', 'Σάββατο Α΄ των Νηστειών'],
      ['2027-03-23', 'Τρίτη της Β΄ εβδομάδος των Νηστειών'],
      ['2027-04-10', 'Σάββατο Δ΄ των Νηστειών'],
      ['2027-04-15', 'Πέμπτη του Μεγάλου Κανόνος'],
      ['2027-04-17', 'Σάββατο του Ακαθίστου Ύμνου'],
      ['2027-04-21', 'Τετάρτη προ των Βαΐων'],
      ['2027-04-24', 'Σάββατο του Λαζάρου'],
      ['2027-05-01', 'Μέγα Σάββατο'],
      ['2027-05-05', 'Τετάρτη της Διακαινησίμου'],
      ['2027-05-11', 'Τρίτη της Β΄ εβδομάδος Ιωάννου'],
      ['2027-05-26', 'Τετάρτη της Μεσοπεντηκοστής'],
      ['2027-06-10', 'Πέμπτη της Αναλήψεως'],
      ['2027-06-17', 'Πέμπτη της Ζ΄ εβδομάδος Ιωάννου'],
      ['2027-06-22', 'Τρίτη της Α΄ εβδομάδος Ματθαίου'],
      ['2027-06-27', 'Κυριακή Α΄ Ματθαίου'],
      ['2027-06-28', 'Δευτέρα της Β΄ εβδομάδος Ματθαίου'],
    ];
    for (const [iso, name] of names) {
      const [y, m, day] = iso.split('-').map(Number);
      expect(lectionLabel(ymd(y!, m!, day!)), iso).toBe(name);
    }
  });
  it('κάθε ημέρα με κείμενα έχει όνομα στην περίοδο', () => {
    const missing: string[] = [];
    for (let d = COVERAGE_FROM; d <= COVERAGE_TO; d = addDays(d, 1)) {
      if (lectionLabel(d).includes('κατά το')) missing.push(toISODate(d));
    }
    expect(missing).toEqual([]);
  });
});

describe('Μεθέορτα και αποδόσεις', () => {
  it('Χριστούγεννα: μεθέορτα έως 31/12', () => {
    expect(afterfeastFor(ymd(2026, 12, 25))).toBeNull();
    expect(afterfeastFor(ymd(2026, 12, 27))?.feast.id).toBe('12-25-nativity');
    const apod = afterfeastFor(ymd(2026, 12, 31));
    expect(apod?.feast.id).toBe('12-25-nativity');
    expect(apod?.apodosis).toBe(true);
    expect(afterfeastFor(ymd(2027, 1, 1))).toBeNull();
  });
  it('Θεοφάνεια: απόδοση 14/1', () => {
    expect(afterfeastFor(ymd(2027, 1, 14))?.apodosis).toBe(true);
  });
  it('Κοίμηση: απόδοση 23/8', () => {
    expect(afterfeastFor(ymd(2026, 8, 20))?.feast.id).toBe('08-15-dormition');
    expect(afterfeastFor(ymd(2026, 8, 24))).toBeNull();
  });
  it('Πάσχα: απόδοση Πάσχα+38, μετά Ανάληψη', () => {
    const p = orthodoxPascha(2026);
    expect(afterfeastFor(addDays(p, 10))?.feast.id).toBe('m-pascha');
    expect(afterfeastFor(addDays(p, 26))?.feast.id).toBe('m-mid-pentecost');
    expect(afterfeastFor(addDays(p, 38))?.apodosis).toBe(true);
    expect(afterfeastFor(addDays(p, 40))?.feast.id).toBe('m-ascension');
  });
  it('προεόρτιο κοντάκιο Χριστουγέννων 26/11–24/12', () => {
    expect(dayFeasts(ymd(2026, 11, 25)).nativityForefeast).toBe(false);
    expect(dayFeasts(ymd(2026, 11, 26)).nativityForefeast).toBe(true);
    expect(dayFeasts(ymd(2026, 12, 24)).nativityForefeast).toBe(true);
    expect(dayFeasts(ymd(2026, 12, 25)).nativityForefeast).toBe(false);
  });
  it('Άγιος Γεώργιος μετατίθεται στη Δευτέρα της Διακαινησίμου όταν πέφτει πριν από το Πάσχα', () => {
    // 2027: Πάσχα 2/5, άρα 23/4 πριν από το Πάσχα
    expect(dayFeasts(ymd(2027, 4, 23)).fixed.some((f) => f.id === '04-23-george')).toBe(false);
    expect(dayFeasts(ymd(2027, 5, 3)).fixed.some((f) => f.id === '04-23-george')).toBe(true);
    // 2026: Πάσχα 12/4, άρα 23/4 κανονικά
    expect(dayFeasts(ymd(2026, 4, 23)).fixed.some((f) => f.id === '04-23-george')).toBe(true);
  });
});

describe('Νηστείες', () => {
  it('βασικές περίοδοι', () => {
    expect(fastFor(ymd(2026, 12, 1)).label).toContain('Χριστουγέννων');
    expect(fastFor(ymd(2026, 12, 28)).level).toBe('free');
    expect(fastFor(ymd(2026, 8, 10)).label).toContain('Θεοτόκου');
    const p = orthodoxPascha(2026);
    expect(fastFor(addDays(p, -48)).label).toContain('Τεσσαρακοστή');
    expect(fastFor(addDays(p, 2)).level).toBe('free');
    expect(fastFor(addDays(p, 58)).label).toContain('Αποστόλων');
  });
  it('Θεοφάνεια: κατάλυση εις πάντα όποια ημέρα κι αν πέσουν', () => {
    for (let y = 2026; y <= 2032; y++) expect(fastFor(ymd(y, 1, 6)).level).toBe('free');
    expect(fastFor(ymd(2027, 1, 5)).level).toBe('strict');
    expect(fastFor(ymd(2027, 1, 8)).level).toBe('strict');
  });
  it('Πεντηκοστάριο: οίνου και ελαίου, ιχθύς μόνο στη Μεσοπεντηκοστή και στην απόδοση του Πάσχα', () => {
    const p = orthodoxPascha(2027);
    const fish: string[] = [];
    for (let i = 7; i < 49; i++) {
      const d = addDays(p, i);
      const { level } = fastFor(d);
      if (d.getDay() !== 3 && d.getDay() !== 5) expect(level, toISODate(d)).toBe('none');
      else if (level === 'fish') fish.push(toISODate(d));
      else expect(level, toISODate(d)).toBe('oil');
    }
    expect(fish).toEqual(['2027-05-26', '2027-06-09']);
  });
  it('νηστεία Χριστουγέννων κατά το Τυπικό: ιχθύς μόνο Σ/Κ και στα Εισόδια', () => {
    expect(fastFor(ymd(2026, 11, 29)).level).toBe('fish'); // Κυριακή
    expect(fastFor(ymd(2026, 11, 30)).level).toBe('oil'); // Δευτέρα, Αγ. Ανδρέας
    expect(fastFor(ymd(2026, 11, 15)).level).toBe('oil'); // Κυριακή, πρώτη ημέρα
    expect(fastFor(ymd(2027, 11, 15)).level).toBe('strict'); // Δευτέρα, πρώτη ημέρα
    expect(fastFor(ymd(2027, 11, 24)).level).toBe('strict'); // Τετάρτη
    expect(fastFor(ymd(2027, 11, 21)).level).toBe('fish'); // Κυριακή, Εισόδια
    expect(fastFor(ymd(2028, 11, 21)).level).toBe('fish'); // Τρίτη, Εισόδια
    expect(fastFor(ymd(2026, 12, 18)).level).toBe('strict'); // Παρασκευή 18/12
    expect(fastFor(ymd(2026, 12, 23)).level).toBe('strict'); // Τετάρτη 23/12
    expect(fastFor(ymd(2026, 12, 19)).level).toBe('oil'); // Σάββατο 19/12
    expect(fastFor(ymd(2026, 12, 7)).level).toBe('oil'); // Δευτέρα
    expect(fastFor(ymd(2026, 12, 8)).level).toBe('oil'); // Τρίτη
    expect(fastFor(ymd(2026, 12, 2)).level).toBe('strict'); // Τετάρτη
    expect(fastFor(ymd(2026, 12, 5)).level).toBe('fish'); // Σάββατο
  });
  it('νηστεία Χριστουγέννων: εορτές αγίων χωρίς ψάρι σε καθημερινή, 18–23/12 λάδι', () => {
    expect(fastFor(ymd(2027, 12, 6)).level).toBe('oil'); // Δευτέρα, Αγ. Νικόλαος
    expect(fastFor(ymd(2026, 12, 20)).level).toBe('oil'); // 18–23/12
  });
  it('Παράκληση: Μικρός/Μέγας εναλλάξ 1–13/8, Μέγας Κυριακή και 6/8, χωρίς Σάββατο και 5/8', () => {
    // Αύγουστος 2027: 1/8 Κυριακή → αρχή από τον Μέγα.
    const k = (d: number) => paraklesisKind(ymd(2027, 8, d));
    expect([1, 2, 3, 4].map(k)).toEqual(['great', 'small', 'great', 'small']);
    expect(k(6)).toBe('great'); // Μεταμόρφωση
    expect(k(8)).toBe('great'); // Κυριακή
    expect(k(20)).toBe('small'); // εκτός Δεκαπενταυγούστου
    // Αύγουστος 2026: 1/8 Σάββατο (όχι Παράκληση) → 2/8 Κυριακή ο Μέγας, 3/8 ο Μικρός.
    expect(paraklesisKind(ymd(2026, 8, 2))).toBe('great');
    expect(paraklesisKind(ymd(2026, 8, 3))).toBe('small');
  });
  it('Τετάρτη/Παρασκευή εκτός περιόδων', () => {
    expect(fastFor(ymd(2026, 10, 7)).label).toContain('Τετάρτη');
    expect(fastFor(ymd(2026, 10, 9)).label).toContain('Παρασκευή');
    expect(fastFor(ymd(2026, 10, 8)).level).toBe('none');
  });
});

describe('ημερομηνία σε γενική', () => {
  it('«του Σαββάτου», «της Παρασκευής», με έτος', () => {
    expect(formatLongGen(new Date(2026, 11, 5))).toBe('του Σαββάτου 5 Δεκεμβρίου 2026');
    expect(formatLongGen(new Date(2026, 11, 4))).toBe('της Παρασκευής 4 Δεκεμβρίου 2026');
  });
});
