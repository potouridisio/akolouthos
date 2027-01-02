import { expect, it } from 'vitest';
import { addDays } from '../calendar';
import { COVERAGE_FROM, COVERAGE_TO } from '../lib/coverage';
import { isoDate } from '../lib/route';
import { gospelOfDay } from './gospel';

const of = (y: number, m: number, d: number) => gospelOfDay(new Date(y, m - 1, d));

it('Ευαγγέλιο της ημέρας: κάθε ημέρα με παραπομπή, εκτός από τις αλειτούργητες της Τεσσαρακοστής', () => {
  const none: string[] = [];
  for (let date = COVERAGE_FROM; date <= COVERAGE_TO; date = addDays(date, 1)) {
    const g = gospelOfDay(date);
    if (!g) {
      expect([isoDate(date), g]).toEqual([isoDate(date), null]);
      none.push(isoDate(date));
      continue;
    }
    expect([isoDate(date), g.cite]).toEqual([isoDate(date), expect.stringMatching(/^(Ματθ|Μαρκ|Λουκ|Ιωάν)\. \d+:\d+/)]);
    // Το παράθυρο έχει πάντα το κείμενο.
    // (Απλό κείμενο: χωρίς επικεφαλίδες «[[…]]» και συντομογραφίες στίχων.)
    expect([isoDate(date), g.block.text]).toEqual([isoDate(date), expect.not.stringMatching(/\[\[|Στίχ\./)]);
    expect([isoDate(date), (g.block.text ?? '').length > 100]).toEqual([isoDate(date), true]);
  }
  expect(none).toHaveLength(31);
  expect([none[0], none.at(-1)]).toEqual(['2027-03-10', '2027-04-23']);
}, 60_000);

it('παραμονές, Θεοφάνεια και Μεγάλη Εβδομάδα: της Λειτουργίας, της Προηγιασμένης ή της Αποκαθηλώσεως', () => {
  expect(of(2026, 12, 24)).toMatchObject({ cite: 'Λουκ. 2:1 – 20', service: 'liturgy' });
  expect(of(2027, 1, 5)).toMatchObject({ cite: 'Λουκ. 3:1 – 18', service: 'liturgy' });
  expect(of(2027, 1, 6)).toMatchObject({ cite: 'Ματθ. 3:13 – 17', service: 'liturgy' });
  expect(of(2027, 4, 26)).toMatchObject({ cite: 'Ματθ. 24:3 – 35', service: 'vespers' });
  expect(of(2027, 4, 29)?.cite).toMatch(/^Ματθ\. 26:2 – 20, Ιωάν\. 13:3 – 17/);
  expect(of(2027, 4, 30)).toMatchObject({ cite: expect.stringMatching(/^Ματθ\. 27:1 – 38/), service: 'vespers' });
  expect(of(2027, 5, 1)).toMatchObject({ cite: 'Ματθ. 28:1 – 20', service: 'liturgy' });
});
