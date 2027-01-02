import { describe, expect, it } from 'vitest';
import { planGospels, planNotifications } from './notifications';

const on = (list: ReturnType<typeof planNotifications>, y: number, m: number, d: number) =>
  list.find((n) => n.id === y * 10000 + m * 100 + d);

describe('Ειδοποιήσεις (αύριο εορτή / νηστεία)', () => {
  const year = planNotifications(new Date(2027, 0, 1, 12), 'both', 365);

  it('στις 20:00 του προηγούμενου βραδιού', () => {
    const n = on(year, 2027, 3, 25)!;
    expect(n.title).toBe('Αύριο εορτή');
    expect(n.at).toEqual(new Date(2027, 2, 24, 20, 0, 0));
  });

  it('στην ώρα που διάλεξε κανείς, και το πάτημα ανοίγει τη σελίδα της ημέρας', () => {
    const n = on(planNotifications(new Date(2027, 2, 24, 11), 'both', 60, 12), 2027, 3, 25)!;
    expect(n.at).toEqual(new Date(2027, 2, 24, 12, 0, 0));
    expect(n.url).toBe('/2027-03-25/');
    // 15/8/2027: χωρίς κείμενα ακόμη, η αρχική.
    expect(on(year, 2027, 8, 15)?.url).toBe('/');
  });

  it('εορτή με νηστεία: μία ειδοποίηση με την εορτή και τη νηστεία', () => {
    const n = on(year, 2027, 9, 14)!;
    expect(n.title).toBe('Αύριο εορτή');
    expect(n.body).toMatch(/Ύψωσις[\s\S]*\nΎψωση του Τιμίου Σταυρού: Κατάλυση οίνου και ελαίου/);
  });

  it('νηστεία μόνο όταν αρχίζει: Καθαρά Δευτέρα ναι, οι επόμενες ημέρες της Τεσσαρακοστής όχι', () => {
    expect(on(year, 2027, 3, 15)?.title).toBe('Αύριο νηστεία');
    expect(on(year, 2027, 3, 16)).toBeUndefined();
    expect(on(year, 2027, 3, 17)).toBeUndefined();
    expect(on(year, 2027, 11, 15)?.body).toMatch(/^Νηστεία των Χριστουγέννων/);
    expect(on(year, 2027, 11, 17)).toBeUndefined();
  });

  it('Τετάρτη και Παρασκευή εκτός περιόδου, όχι στις ελεύθερες εβδομάδες', () => {
    expect(on(year, 2027, 1, 13)?.title).toBe('Αύριο νηστεία');
    expect(on(year, 2027, 1, 6)?.title).toBe('Αύριο εορτή');
    // Διακαινήσιμος: κατάλυση.
    expect(on(year, 2027, 5, 5)).toBeUndefined();
  });

  it('όχι οι απλές μνήμες', () => {
    expect(on(year, 2027, 1, 11)).toBeUndefined();
  });

  it('οι επιλογές, και τίποτα στο παρελθόν', () => {
    expect(planNotifications(new Date(2027, 0, 1), 'off')).toEqual([]);
    expect(planNotifications(new Date(2027, 0, 1), 'feasts', 365).every((n) => n.title === 'Αύριο εορτή')).toBe(true);
    expect(planNotifications(new Date(2027, 0, 1), 'fasts', 365).every((n) => n.title === 'Αύριο νηστεία')).toBe(true);
    // 24/3 στις 21:00: η ειδοποίηση του Ευαγγελισμού (20:00) πέρασε.
    expect(on(planNotifications(new Date(2027, 2, 24, 21), 'both'), 2027, 3, 25)).toBeUndefined();
    expect(planNotifications(new Date(2027, 0, 1), 'both').length).toBeLessThanOrEqual(60);
  });
});

describe('Web Push: τα κείμενα για τον server', () => {
  it('ανά ημέρα, ίδια με της εφαρμογής, για κάθε επιλογή', async () => {
    const { pushFeed, notificationFor } = await import('./notifications');
    const feed = pushFeed(new Date(2027, 0, 1), 365);
    expect(feed['2027-03-25']?.both).toEqual(notificationFor(new Date(2027, 2, 25), 'both'));
    expect(feed['2027-03-25']?.url).toBe('/2027-03-25/');
    expect(feed['2027-03-15']?.fasts?.title).toBe('Αύριο νηστεία');
    expect(feed['2027-03-15']?.feasts).toBeUndefined();
    // Καθημερινή της Τεσσαρακοστής: ούτε εορτή ούτε Ευαγγέλιο.
    expect(feed['2027-03-16']).toBeUndefined();
    // (Και η ίδια η πρώτη ημέρα: 1/1, Περιτομή.)
    expect(Object.values(feed).filter((e) => e.both)).toHaveLength(107);
  });

  it('το Ευαγγέλιο της ίδιας ημέρας, και σε ημέρα χωρίς άλλη ειδοποίηση', async () => {
    const { pushFeed } = await import('./notifications');
    const feed = pushFeed(new Date(2027, 0, 1), 365);
    expect(feed['2027-01-06']?.gospel).toMatchObject({ title: 'Ευαγγέλιο της ημέρας', url: '/2027-01-06/evangelio/' });
    expect(feed['2027-01-06']?.gospel?.body).toMatch(/^Ματθ\. 3:13 – 17\n.+…$/);
    expect(feed['2027-01-11']).toMatchObject({ gospel: { title: 'Ευαγγέλιο της ημέρας' } });
    expect(feed['2027-01-11']?.both).toBeUndefined();
    // Χωρίς κείμενα ακόμη (μετά τις 30/6/2027).
    expect(feed['2027-08-15']?.gospel).toBeUndefined();
  });
});

describe('Ευαγγέλιο της ημέρας (εφαρμογή κινητού)', () => {
  it('στις 8:00 της ίδιας ημέρας· το σημερινό μόνο πριν από τις 8:00', () => {
    const early = planGospels(new Date(2027, 0, 2, 7));
    expect(early[0]).toMatchObject({ at: new Date(2027, 0, 2, 8), url: '/2027-01-02/evangelio/' });
    expect(planGospels(new Date(2027, 0, 2, 9))[0]!.at).toEqual(new Date(2027, 0, 3, 8));
    expect(planGospels(new Date(2027, 2, 16, 7), 1)).toEqual([]);
  });

  it('μαζί με τις άλλες: ως 64 (όριο του iOS), με διαφορετικά id που χωράνε σε int32', () => {
    for (let m = 0; m < 6; m++) {
      const now = new Date(2027, m, 1, 7);
      const all = [...planNotifications(now, 'both'), ...planGospels(now)];
      expect(all.length).toBeLessThanOrEqual(64);
      expect(new Set(all.map((n) => n.id)).size).toBe(all.length);
      expect(Math.max(...all.map((n) => n.id))).toBeLessThan(2 ** 31);
    }
  });
});
