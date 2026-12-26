// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import App from './app';
import { orthodoxPascha, addDays, toISODate } from './calendar';
import { loose } from './lib/greek';

beforeAll(() => {
  window.scrollTo = () => {};
  if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = (cb: FrameRequestCallback) => window.setTimeout(() => cb(0), 0);
    window.cancelAnimationFrame = (id: number) => window.clearTimeout(id);
  }
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const pascha = toISODate(orthodoxPascha(2027));
const afterfeast = toISODate(addDays(orthodoxPascha(2027), 3));

const DAYS: [string, string][] = [
  ['Κυριακή', '2026-11-29T07:00'],
  ['καθημερινή', '2026-11-17T07:00'],
  ['Σάββατο εσπέρας', '2026-11-28T18:00'],
  ['Χριστούγεννα', '2026-12-25T07:00'],
  ['Θεοφάνεια', '2027-01-06T07:00'],
  ['Πάσχα', `${pascha}T07:00`],
  ['μεθέορτα (Διακαινήσιμος)', `${afterfeast}T07:00`],
  ['μεθέορτα Χριστουγέννων', '2026-12-28T07:00'],
];

// Κάθε τεστ αποδίδει ολόκληρες ακολουθίες (χιλιάδες κόμβοι): πάνω από τα 5″ σε φορτωμένο μηχάνημα.
describe('UI: ενδεικτικές ημέρες, όλες οι ακολουθίες', { timeout: 30_000 }, () => {
  for (const [name, dt] of DAYS) {
    it(`${name} (${dt}): χωρίς σφάλμα, «undefined» ή κενό`, async () => {
      localStorage.setItem('analogion.settings.v1', JSON.stringify({ testDateTime: dt }));
      const { container, getAllByRole } = render(<App />);
      const tabs = getAllByRole('tab');
      expect(tabs).toHaveLength(5);
      for (const tab of tabs) {
        await act(async () => {
          fireEvent.click(tab);
        });
        const text = container.textContent ?? '';
        expect(text).not.toMatch(/undefined|NaN|\bnull\b|\[object/);
        // Οι Ώρες του Πάσχα (αντί Αποδείπνου) έχουν μία ενότητα. Οι άλλες πολλές.
        expect(container.querySelectorAll('[data-part="section"]').length).toBeGreaterThan(0);
        expect(container.querySelectorAll('[data-part="piece"]').length).toBeGreaterThan(5);
        for (const v of container.querySelectorAll('[data-part="var"]')) {
          // (Χωρίς βιβλίο μόνο όταν δεν το γράφουν οι πηγές: data-book «-».)
          if ((v as HTMLElement).dataset.book !== '-') expect(v.querySelector('[data-part="var-ref"]')?.textContent?.trim().length).toBeGreaterThan(3);
          const hasText = v.querySelectorAll('[data-part="var-text"]').length > 0;
          const hasMissing = !!v.querySelector('[data-part="var-missing"]');
          expect(hasText || hasMissing).toBe(true);
        }
        for (const p of container.querySelectorAll('[data-part="piece"], [data-part="rubric"]')) {
          expect(p.textContent?.trim().length).toBeGreaterThan(0);
        }
      }
    });
  }

  it('οι ενότητες είναι ίδιες στη μεγάλη και στη μικρή μπάρα, και το πάτημα τονίζει την ίδια και στις δύο', async () => {
    localStorage.setItem('analogion.settings.v1', JSON.stringify({ testDateTime: '2026-11-29T07:00' }));
    const { container } = render(<App />);
    const bars = [...document.querySelectorAll('nav[aria-label="Ενότητες"]')];
    expect(bars).toHaveLength(2);
    const active = () => bars.map((n) => [...n.querySelectorAll('[aria-current]')].map((x) => x.textContent));
    const first = bars[0]!.querySelectorAll('button');
    expect(first).toHaveLength(container.querySelectorAll('[data-section]').length);
    expect(bars[1]!.textContent).toBe(bars[0]!.textContent);
    await act(async () => {
      fireEvent.click(first[3]!);
    });
    expect(active()).toEqual([[first[3]!.textContent], [first[3]!.textContent]]);
  });

  it('ο {BISHOP} αντικαθίσταται (με κενό για το όνομα)', () => {
    localStorage.setItem('analogion.settings.v1', JSON.stringify({ testDateTime: '2026-11-29T07:00' }));
    const { container } = render(<App />);
    expect(container.textContent).toMatch(loose(/Υπέρ του Αρχιεπισκόπου \(Μητροπολίτου, Επισκόπου\) ημών \(…\)/));
    expect(container.textContent).not.toContain('{BISHOP}');
  });

  it('η κεφαλίδα μένει στη σημερινή ημέρα· ο Εσπερινός σημειώνει τη λειτουργική του ημέρα', () => {
    // Σάββατο βράδυ: ο Εσπερινός ανήκει στην Κυριακή, αλλά η κεφαλίδα δείχνει το Σάββατο.
    localStorage.setItem('analogion.settings.v1', JSON.stringify({ testDateTime: '2026-11-28T18:00' }));
    const { container } = render(<App />);
    const header = container.querySelector('[data-part="header"]')!.textContent ?? '';
    expect(header).toContain('Σάββατο');
    expect(header).toContain('28 Νοεμβρίου');
    expect(header).toContain('Εσπερινός');
    expect(container.textContent).not.toContain('ανήκει λειτουργικά');
    expect(header).toContain('Ήχος');
  });

  it('η νηστεία στην κεφαλίδα είναι της σημερινής (πολιτικής) ημέρας, και στον Εσπερινό', () => {
    // Κυριακή 29/11/2026 βράδυ: ο Εσπερινός ανήκει στη Δευτέρα, αλλά η νηστεία είναι της Κυριακής.
    localStorage.setItem('analogion.settings.v1', JSON.stringify({ testDateTime: '2026-11-29T18:00' }));
    const { container } = render(<App />);
    const fast = container.querySelector('[data-part="fast"]')!.textContent ?? '';
    expect(fast).toContain('Ψάρι, λάδι και κρασί');
    expect(fast).toContain('Νηστεία των Χριστουγέννων');
  });

  it('η νηστεία ακολουθεί την ημερομηνία που διαλέγεται', () => {
    const fastOn = (dt: string) => {
      localStorage.setItem('analogion.settings.v1', JSON.stringify({ testDateTime: dt }));
      const { container, unmount } = render(<App />);
      const s = container.querySelector('[data-part="fast"]')!.textContent ?? '';
      unmount();
      return s;
    };
    expect(fastOn('2027-03-17T07:00')).toContain('Μεγάλη Τεσσαρακοστή');
    expect(fastOn('2026-12-28T07:00')).toContain('Επιτρέπονται όλα');
    expect(fastOn('2026-10-08T07:00')).toContain('Χωρίς νηστεία');
    expect(fastOn('2026-08-10T07:00')).toContain('Θεοτόκου');
  });

  it('οι παλιές ρυθμίσεις (analogio) μεταφέρονται στο νέο κλειδί', () => {
    // (Σταθερή ώρα, Όρθρος με δεήσεις: αλλιώς το τεστ εξαρτάται από την ώρα που τρέχει, π.χ. Μικρό Απόδειπνο χωρίς Επίσκοπο.)
    localStorage.setItem('analogio.settings.v1', JSON.stringify({ place: 'village', testDateTime: '2026-12-02T07:00' }));
    const { container } = render(<App />);
    expect(container.textContent).toMatch(loose(/Υπέρ της πόλεως \(Μονής, Κώμης\) ταύτης/));
    expect(localStorage.getItem('analogio.settings.v1')).toBeNull();
  });
});
