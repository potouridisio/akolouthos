// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import App from './app';
import { orthodoxPascha, addDays, toISODate } from './calendar';
import { loose } from './lib/greek';

beforeAll(() => {
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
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

  it('οι ενότητες είναι μόνο στη μικρή (sticky) μπάρα, και το πάτημα τονίζει την ενότητα', async () => {
    localStorage.setItem('analogion.settings.v1', JSON.stringify({ testDateTime: '2026-11-29T07:00' }));
    const { container } = render(<App />);
    const bars = [...document.querySelectorAll('nav[aria-label="Ενότητες"]')];
    expect(bars).toHaveLength(1);
    expect(bars[0]!.getAttribute('data-part')).toBe('compact-bar');
    const chips = bars[0]!.querySelectorAll('button');
    expect(chips).toHaveLength(container.querySelectorAll('[data-section]').length);
    await act(async () => {
      fireEvent.click(chips[3]!);
    });
    expect([...bars[0]!.querySelectorAll('[aria-current]')]).toEqual([chips[3]]);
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
    expect(fast).toContain('Κατάλυση ιχθύος');
    expect(fast).toContain('Νηστεία των Χριστουγέννων');
  });

  it('η ημέρα κατά σημασία: Περίοδος, Ευαγγέλιο, Νηστεία, Ήχος· το Ευαγγέλιο ανοίγει σε παράθυρο', async () => {
    window.history.replaceState(null, '', '/2026-12-16/orthros/');
    const { container } = render(<App />);
    const gospel = container.querySelector<HTMLButtonElement>('button[data-part="gospel"]')!;
    expect(gospel.textContent).toContain('Μαρκ. 8:30 – 34');
    expect([...gospel.parentElement!.children].map((x) => x.textContent!.match(/^(Περίοδος|Ευαγγέλιο|Νηστεία|Ήχος)/)?.[0])).toEqual(['Περίοδος', 'Ευαγγέλιο', 'Νηστεία', 'Ήχος']);
    await act(async () => void fireEvent.click(gospel));
    expect(window.location.pathname).toBe('/evangelio/');
    // Σκέτο το κείμενο: χωρίς κάρτα και σήματα ρόλων.
    expect(document.querySelector('[role="dialog"] [data-part="gospel-text"]')!.textContent!.length).toBeGreaterThan(200);
    expect(document.querySelector('[role="dialog"] [data-part="var"]')).toBeNull();
    cleanup();
    // Καθημερινή της Τεσσαρακοστής: δε διαβάζεται, δεν πατιέται.
    window.history.replaceState(null, '', '/2027-03-16/orthros/');
    expect(render(<App />).container.querySelector('[data-part="gospel"]')).toMatchObject({ tagName: 'DIV', textContent: expect.stringContaining('Χωρίς Ευαγγέλιο') });
    cleanup();
    window.history.replaceState(null, '', '/');
  });

  it('από την ειδοποίηση: το Ευαγγέλιο εκείνης της ημέρας, και με το κλείσιμο η ημέρα', async () => {
    window.history.replaceState(null, '', '/2026-12-16/evangelio/');
    const { container } = render(<App />);
    expect(window.location.pathname).toBe('/evangelio/');
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain('Μαρκ. 8:30 – 34');
    expect(container.querySelector('[data-part="date"]')!.textContent).toContain('16');
    await act(async () => void fireEvent.click(document.querySelector('[role="dialog"] button[aria-label="Κλείσιμο"]')!));
    await waitFor(() => expect(window.location.pathname).toBe('/2026-12-16/'));
    window.history.replaceState(null, '', '/');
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
    expect(fastOn('2026-12-28T07:00')).toContain('Κατάλυση εις πάντα');
    expect(fastOn('2026-10-08T07:00')).toContain('Χωρίς νηστεία');
    expect(fastOn('2026-08-10T07:00')).toContain('Θεοτόκου');
  });

  it('η ημέρα αλλάζει από την ημερομηνία της αρχικής, όχι από τις Ρυθμίσεις', async () => {
    window.history.replaceState(null, '', '/2026-12-10/orthros/');
    const { container } = render(<App />);
    await act(async () => {
      fireEvent.click(container.querySelector('[data-part="date"]')!);
    });
    const day = [...document.querySelectorAll('[data-slot="popover-content"] button')].find((b) => b.textContent === '15')!;
    await act(async () => {
      fireEvent.click(day);
    });
    expect(window.location.pathname).toBe('/2026-12-15/orthros/');
    expect(container.querySelector('[data-part="date"]')!.textContent).toContain('15');
    expect(document.querySelector('[data-slot="popover-content"]')).toBeNull();
    // Επιστροφή στη σημερινή ημέρα: μέσα στο ημερολόγιο.
    expect(document.querySelector('[data-part="today"]')).toBeNull();
    await act(async () => {
      fireEvent.click(container.querySelector('[data-part="date"]')!);
    });
    await act(async () => {
      fireEvent.click(document.querySelector('[data-part="today"]')!);
    });
    expect(window.location.pathname).not.toContain('2026-12-15');
    expect(document.querySelector('[data-slot="popover-content"]')).toBeNull();
    cleanup();
    window.history.replaceState(null, '', '/rythmiseis/');
    render(<App />);
    const dialog = document.querySelector('[role="dialog"]')!.textContent;
    expect(dialog).toContain('Εορτή του Ναού');
    expect(dialog).not.toContain('Ημερομηνία');
    window.history.replaceState(null, '', '/');
  });

  it('Ρυθμίσεις: από παντού ανοίγουν στο «Περιεχόμενο»', async () => {
    const tabFrom = async (pick: (c: HTMLElement) => Element) => {
      window.history.replaceState(null, '', '/2026-12-10/orthros/');
      const { container } = render(<App />);
      await act(async () => {
        fireEvent.click(pick(container));
      });
      const tab = document.querySelector('[role="dialog"] [role="tab"][data-state="active"]')!.textContent;
      cleanup();
      return tab;
    };
    const bar = () => [...document.querySelectorAll('[data-part="floating"] button')].find((b) => b.textContent === 'Ρυθμίσεις')!;
    expect(await tabFrom(bar)).toBe('Περιεχόμενο');
    expect(await tabFrom((c) => c.querySelector('button[aria-label="Ρυθμίσεις"]')!)).toBe('Περιεχόμενο');
    window.history.replaceState(null, '', '/');
  });

  it('πάτημα σε πλακίδιο: η σελίδα κυλά στην αρχή του κειμένου, και στην ήδη επιλεγμένη', async () => {
    window.history.replaceState(null, '', '/2026-12-10/orthros/');
    const { container, getAllByRole } = render(<App />);
    const sc = container.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
    const scrollTo = vi.fn();
    sc.scrollTo = scrollTo as typeof sc.scrollTo;
    for (const name of ['Εσπερινός', 'Εσπερινός']) {
      scrollTo.mockClear();
      await act(async () => void fireEvent.click(getAllByRole('tab').find((t) => t.textContent!.includes(name))!));
      await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' }));
    }
    window.history.replaceState(null, '', '/');
  });

  it('Αναζήτηση χωρίς λέξη: όλες οι ενότητες, με την τρέχουσα σημειωμένη, και το πάτημα πηγαίνει εκεί', async () => {
    window.history.replaceState(null, '', '/2026-12-10/orthros/');
    const { container } = render(<App />);
    await act(async () => void fireEvent.keyDown(window, { key: 'f', code: 'KeyF', ctrlKey: true }));
    const items = [...document.querySelectorAll<HTMLElement>('[role="dialog"] [role="option"]')];
    expect(items.map((i) => i.textContent)).toEqual([...container.querySelectorAll('[data-section] h2')].map((h) => h.textContent));
    expect(items.filter((i) => i.hasAttribute('aria-current'))).toHaveLength(1);
    await act(async () => void fireEvent.click(items[3]!));
    expect(document.querySelector('[data-part="compact-bar"] [aria-current]')!.textContent).toBe(items[3]!.textContent);
    // (Το παράθυρο κλείνει με «Πίσω», που ολοκληρώνεται λίγο αργότερα: αλλιώς θα άλλαζε τη σελίδα του επόμενου τεστ.)
    await waitFor(() => expect(window.location.pathname).toBe('/2026-12-10/orthros/'));
    window.history.replaceState(null, '', '/');
  });

  it('το περισσότερο κείμενο ανοίγει παντού στο ίδιο popover, με τίτλο, χωρίς να τονίζεται η γραμμή', async () => {
    window.history.replaceState(null, '', '/2026-11-29/orthros/');
    const { container } = render(<App />);
    const looks = new Set<string>();
    for (const sel of ['[data-part="memory"]', '[data-part="piece"] button[aria-label="Ιερέας"]', 'button[data-part="var-ref"]', '[data-part="piece"] button.underline']) {
      const button = container.querySelector(sel)!;
      expect(button, sel).not.toBeNull();
      await act(async () => void fireEvent.click(button));
      const pop = document.querySelector('[data-slot="popover-content"]')!;
      expect(pop.querySelector('[data-slot="popover-title"]')!.textContent).not.toBe('');
      looks.add(pop.className);
      await act(async () => void fireEvent.click(button));
      expect(document.querySelector('[data-slot="popover-content"]')).toBeNull();
    }
    expect(looks.size).toBe(1);
    // Ένα τη φορά.
    for (const b of [...container.querySelectorAll('[data-part="piece"] button[aria-label="Ιερέας"]')].slice(0, 2)) await act(async () => void fireEvent.click(b));
    expect(document.querySelectorAll('[data-slot="popover-content"]')).toHaveLength(1);
    // Και το ημερολόγιο της ημερομηνίας κλείνει, όταν πατηθεί η μνήμη.
    await act(async () => void fireEvent.click(container.querySelector('[data-part="date"]')!));
    expect(document.querySelector('[data-slot="popover-content"] table')).not.toBeNull();
    await act(async () => void fireEvent.click(container.querySelector('[data-part="memory"]')!));
    expect(document.querySelectorAll('[data-slot="popover-content"]')).toHaveLength(1);
    expect(document.querySelector('[data-slot="popover-title"]')!.textContent).toBe('Μνήμη');
    expect(container.querySelector('.bg-here')).toBeNull();
    window.history.replaceState(null, '', '/');
  });

  it('μέγεθος κειμένου και απόσταση γραμμών: λίγα σταθερά βήματα, και τα παλιά ποσοστά στο πλησιέστερο', () => {
    const size = (raw: object) => {
      localStorage.setItem('analogion.settings.v1', JSON.stringify({ testDateTime: '2026-12-02T20:30', ...raw }));
      render(<App />).unmount();
      const css = document.documentElement.style;
      return [css.getPropertyValue('--text-size'), css.getPropertyValue('--text-leading')];
    };
    expect(size({})).toEqual(['1rem', '1.75']);
    expect(size({ textSize: 'large', lineHeight: 'large' })).toEqual(['1.125rem', '2']);
    expect(size({ fontScale: 0.85 })).toEqual(['0.875rem', '1.75']);
    expect(size({ fontScale: 1.5 })).toEqual(['1.25rem', '1.75']);
    expect(JSON.parse(localStorage.getItem('analogion.settings.v1')!).fontScale).toBeUndefined();
    // Κενή ή άγνωστη τιμή: η προεπιλογή.
    expect(size({ textSize: null, lineHeight: 'x' })).toEqual(['1rem', '1.75']);
  });

  it('ημέρα χωρίς κείμενα: δείχνει εκείνη την ημέρα με μήνυμα, όχι τη σημερινή ακολουθία', () => {
    window.history.replaceState(null, '', '/2027-07-05/orthros/');
    const { container } = render(<App />);
    expect(container.querySelector('[data-part="date"]')!.textContent).toContain('5 Ιουλίου');
    expect(container.querySelector('[data-part="uncovered"]')!.textContent).toContain('έως 30 Ιουνίου 2027');
    expect(container.querySelectorAll('main [data-code]')).toHaveLength(0);
    window.history.replaceState(null, '', '/');
  });

  it('παράθυρο «Ναός»: και η εορτή, για ναό που δεν είναι στη λίστα', async () => {
    window.history.replaceState(null, '', '/naos/');
    render(<App />);
    const field = [...document.querySelectorAll('[role="dialog"] button[role="combobox"]')].find((b) => b.textContent === 'Επιλογή Αγίου')!;
    await act(async () => {
      fireEvent.click(field);
    });
    await act(async () => {
      fireEvent.click(document.querySelector('[role="option"]')!);
    });
    const { church, churchAuto } = JSON.parse(localStorage.getItem('analogion.settings.v1')!);
    expect(church.id).toMatch(/^feast:/);
    expect(churchAuto).toBe(false);
    expect(document.querySelector('[role="dialog"][data-state="open"]')).toBeNull();
    window.history.replaceState(null, '', '/');
  });

  it('Άλλοι Άγιοι του Ναού: όσοι θέλει κανείς, η λίστα μένει ανοιχτή, και ο παλιός δεύτερος Άγιος μένει', async () => {
    localStorage.setItem('analogion.settings.v1', JSON.stringify({ churchAuto: false, church: { id: 'x', name: 'Άγιος Γεώργιος', feastId: '04-23-george', feastId2: '02-10-charalambos' } }));
    window.history.replaceState(null, '', '/rythmiseis/');
    render(<App />);
    const ids = () => JSON.parse(localStorage.getItem('analogion.settings.v1')!).church.otherFeastIds;
    expect(ids()).toEqual(['02-10-charalambos']);
    const field = () => [...document.querySelectorAll('[role="dialog"] button[role="combobox"]')].find((b) => b.textContent!.includes('Χαραλάμπους'))!;
    await act(async () => void fireEvent.click(field()));
    // Ο επιλεγμένος πρώτος στη λίστα. Κάθε πάτημα βάζει ή βγάζει έναν.
    const options = () => document.querySelectorAll('[role="option"]');
    expect(options()[0]!.textContent).toContain('Χαραλάμπους');
    await act(async () => void fireEvent.click(options()[1]!));
    await act(async () => void fireEvent.click(options()[2]!));
    expect(ids()).toHaveLength(3);
    await act(async () => void fireEvent.click(options()[0]!));
    expect(ids()).toHaveLength(2);
    expect(ids()).not.toContain('02-10-charalambos');
    window.history.replaceState(null, '', '/');
  });

  it('οι παλιές ρυθμίσεις (analogio) μεταφέρονται στο νέο κλειδί', () => {
    // (Σταθερή ώρα, Όρθρος με δεήσεις: αλλιώς το τεστ εξαρτάται από την ώρα που τρέχει, π.χ. Μικρό Απόδειπνο χωρίς Επίσκοπο.)
    localStorage.setItem('analogio.settings.v1', JSON.stringify({ place: 'village', testDateTime: '2026-12-02T07:00' }));
    const { container } = render(<App />);
    expect(container.textContent).toMatch(loose(/Υπέρ της πόλεως \(Μονής, Κώμης\) ταύτης/));
    expect(localStorage.getItem('analogio.settings.v1')).toBeNull();
  });
});

describe('η ακολουθία όσο διαβάζεται', { timeout: 30_000 }, () => {
  const title = (c: HTMLElement) => c.querySelector('[role="tab"][aria-selected="true"]')!.textContent;
  const start = (at: string) => {
    window.history.replaceState(null, '', '/');
    vi.useFakeTimers();
    vi.setSystemTime(new Date(at));
  };
  const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
  const read = async (c: HTMLElement) => {
    const sc = c.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
    sc.scrollTop = 500;
    fireEvent.wheel(sc);
    fireEvent.scroll(sc);
    await pass(1000);
  };
  afterEach(() => {
    vi.useRealTimers();
    window.history.replaceState(null, '', '/');
  });

  it('χωρίς ανάγνωση αλλάζει με την ώρα', async () => {
    start('2026-12-02T08:29:00');
    const { container } = render(<App />);
    expect(title(container)).toContain('Όρθρος');
    await pass(120_000);
    expect(title(container)).toContain('Λειτουργία');
  });

  it('μέσα στην ανάγνωση μένει, το «Τώρα» προχωρά, και αφήνεται μία ώρα μετά', async () => {
    start('2026-12-02T08:29:00');
    const { container } = render(<App />);
    await read(container);
    await pass(120_000);
    expect(title(container)).toBe('Όρθρος');
    expect([...container.querySelectorAll('[role="tab"]')].find((t) => t.textContent!.includes('Τώρα'))!.textContent).toContain('Λειτουργία');
    await pass(3_660_000);
    expect(title(container)).toContain('Λειτουργία');
  });

  it('ξανανοίγει στην ακολουθία που διαβαζόταν, και αν πέρασε η ώρα της', async () => {
    start('2026-12-02T08:25:00');
    const first = render(<App />);
    await read(first.container);
    first.unmount();
    vi.setSystemTime(new Date('2026-12-02T08:35:00'));
    const { container } = render(<App />);
    expect(title(container)).toBe('Όρθρος');
  });

  it('μετά τον Όρθρο συνεχίζει στη Λειτουργία της ίδιας ημέρας', async () => {
    window.history.replaceState(null, '', '/2026-12-06/orthros/');
    const { container } = render(<App />);
    await act(async () => void fireEvent.click(container.querySelector('[data-part="next-service"]')!));
    expect(window.location.pathname).toBe('/2026-12-06/leitourgia/');
    expect(container.querySelector('[data-part="next-service"]')).toBeNull();
  });

  it('την καθημερινή η Λειτουργία αρχίζει πριν από την Εκτενή του Όρθρου, χωρίς απόλυση', () => {
    window.history.replaceState(null, '', '/2026-11-04/orthros/');
    const { container } = render(<App />);
    const buttons = container.querySelectorAll('[data-part="next-service"]');
    expect(buttons).toHaveLength(1);
    const li = buttons[0]!.closest('li')!;
    expect(li.nextElementSibling!.textContent).toMatch(loose(/Ελέησον ημάς, ο Θεός, κατά το μέγα έλεός σου/));
  });

  it('Πεντηκοστή και Μ. Παρασκευή: συνέχεια στον Εσπερινό της ίδιας ημέρας', async () => {
    for (const [day, from] of [['2027-06-20', 'leitourgia'], ['2027-04-30', 'megales-ores']]) {
      window.history.replaceState(null, '', `/${day}/${from}/`);
      const { container } = render(<App />);
      const button = container.querySelector('[data-part="next-service"]')!;
      expect(button.textContent).toBe('Συνέχεια στον Εσπερινό');
      await act(async () => void fireEvent.click(button));
      expect(window.location.pathname).toBe(`/${day}/esperinos/`);
      cleanup();
    }
  });

  it('χωρίς συνέχεια όπου δεν τελείται Λειτουργία, και τη Μ. Εβδομάδα', () => {
    // Τρίτη της Σαρακοστής, Μ. Πέμπτη.
    for (const day of ['2027-03-23', '2027-04-29']) {
      window.history.replaceState(null, '', `/${day}/orthros/`);
      const { container } = render(<App />);
      expect(container.querySelector('[data-part="next-service"]')).toBeNull();
      cleanup();
    }
    // Παραμονή Χριστουγέννων: πρώτα οι Μεγάλες Ώρες.
    window.history.replaceState(null, '', '/2026-12-24/orthros/');
    const { container } = render(<App />);
    expect(container.querySelector('[data-part="next-service"]')!.textContent).toBe('Συνέχεια στις Μεγάλες Ώρες');
  });
});
