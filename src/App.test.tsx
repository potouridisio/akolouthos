// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import App from './App';
import { orthodoxPascha, addDays, toISODate } from './calendar';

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

const pascha = toISODate(orthodoxPascha(2026));
const afterfeast = toISODate(addDays(orthodoxPascha(2026), 3));

const DAYS: [string, string][] = [
  ['Κυριακή', '2026-11-29T07:00'],
  ['καθημερινή', '2026-10-13T07:00'],
  ['Σάββατο εσπέρας', '2026-11-28T18:00'],
  ['Χριστούγεννα', '2026-12-25T07:00'],
  ['Θεοφάνεια', '2027-01-06T07:00'],
  ['Πάσχα', `${pascha}T07:00`],
  ['μεθέορτα (Διακαινήσιμος)', `${afterfeast}T07:00`],
  ['μεθέορτα Χριστουγέννων', '2026-12-28T07:00'],
];

describe('UI: ενδεικτικές ημέρες, όλες οι ακολουθίες', () => {
  for (const [name, dt] of DAYS) {
    it(`${name} (${dt}): χωρίς σφάλμα, «undefined» ή κενό`, async () => {
      localStorage.setItem('analogio.settings.v1', JSON.stringify({ testDateTime: dt, royalPsalms: true }));
      const { container, getAllByRole } = render(<App />);
      const tabs = getAllByRole('tab');
      expect(tabs).toHaveLength(4);
      for (const tab of tabs) {
        await act(async () => {
          fireEvent.click(tab);
        });
        const text = container.textContent ?? '';
        expect(text).not.toMatch(/undefined|NaN|\bnull\b|\[object/);
        // Οι Ώρες του Πάσχα (αντί Αποδείπνου) έχουν μία ενότητα· οι άλλες πολλές.
        expect(container.querySelectorAll('.section').length).toBeGreaterThan(0);
        expect(container.querySelectorAll('.piece').length).toBeGreaterThan(5);
        for (const v of container.querySelectorAll('.var')) {
          expect(v.querySelector('.var-ref')?.textContent?.trim().length).toBeGreaterThan(3);
          const hasText = v.querySelectorAll('.var-text').length > 0;
          const hasMissing = !!v.querySelector('.var-missing');
          expect(hasText || hasMissing).toBe(true);
        }
        for (const p of container.querySelectorAll('.piece, .rubric')) {
          expect(p.textContent?.trim().length).toBeGreaterThan(0);
        }
      }
    });
  }

  it('ο {EPISKOPOS} αντικαθίσταται', () => {
    localStorage.setItem(
      'analogio.settings.v1',
      JSON.stringify({ testDateTime: '2026-11-29T07:00', episkoposTitle: 'Αρχιεπισκόπου', episkoposName: 'Ιερωνύμου' }),
    );
    const { container } = render(<App />);
    expect(container.textContent).toContain('Αρχιεπισκόπου ημών Ιερωνύμου');
    expect(container.textContent).not.toContain('{EPISKOPOS}');
  });

  it('η κεφαλίδα δείχνει ήχο, εωθινό και λειτουργική ημέρα στον Εσπερινό', () => {
    localStorage.setItem('analogio.settings.v1', JSON.stringify({ testDateTime: '2026-11-28T18:00' }));
    const { container } = render(<App />);
    const header = container.querySelector('.header')!.textContent ?? '';
    expect(header).toContain('Εσπερινός');
    expect(header).toContain('Λειτουργική ημέρα: Κυριακή 29 Νοεμβρίου 2026');
    expect(header).toContain('Ήχος α΄');
    expect(header).toContain('Εωθινό Δ΄');
  });
});
