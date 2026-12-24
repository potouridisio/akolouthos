// Ακολουθία της Θείας Μεταλήψεως και Ευχαριστία: όπως στο Ωρολόγιον.
import { describe, expect, it } from 'vitest';
import { loose } from '../lib/greek';
import { communionAfter, communionBefore } from './communion';
import { buildDay, buildService } from './index';
import { ymd } from '../calendar';
import type { Section } from '../data/types';

const texts = (ss: Section[]): string[] => ss.flatMap((s) => s.blocks).map((b) => ('text' in b ? (b.text ?? '') : ''));
const count = (ss: Section[], re: RegExp) => texts(ss).filter((x) => loose(re).test(x)).length;

describe('Ακολουθία της Θείας Μεταλήψεως', () => {
  const before = communionBefore();
  it('ο Κανόνας με τις οκτώ ωδές, το κοντάκιο και το «Άξιόν εστιν»', () => {
    expect(count(before, /^Ωδή/)).toBe(8);
    expect(count(before, /^Άρτος ζωής αιωνιζούσης/)).toBe(1);
    expect(count(before, /^Τον Άρτον, Χριστέ, λαβείν/)).toBe(1);
    expect(count(before, /^Άξιόν εστιν ως αληθώς/)).toBe(1);
  });
  it('οι Ψαλμοί 22, 23, 115 από το Ψαλτήριο και τα τροπάρια', () => {
    for (const re of [/^Κύριος ποιμαίνει με/, /^Του Κυρίου η γη/, /^Επίστευσα, διο ελάλησα/, /^Τας ανομίας μου πάριδε/, /^Πολλά τα πλήθη/]) expect(count(before, re), String(re)).toBe(1);
  });
  it('οι δέκα Ευχές και οι στίχοι πριν από τη Μετάληψη', () => {
    expect(count(before, /^Ευχή \S+΄ · /)).toBe(10);
    expect(count(before, /^Δέσποτα Κύριε Ιησού Χριστέ, ο Θεός ημών, η πηγή της ζωής/)).toBe(1);
    expect(count(before, /^Πιστεύω, Κύριε, και ομολογώ/)).toBe(1);
    expect(count(before, /^Του Δείπνου σου του μυστικού/)).toBe(2);
  });
  it('πολυτονικά κείμενα, χωρίς την απόστροφο της σελίδας', () => {
    expect(texts(before).some((x) => x.includes('᾿'))).toBe(false);
    expect(texts(communionAfter()).some((x) => x.includes('᾿'))).toBe(false);
  });
});

describe('Ευχαριστία μετά τη Θεία Μετάληψη', () => {
  const after = communionAfter();
  it('οι ευχαριστήριες ευχές, το «Νυν απολύεις», τα απολυτίκια του Μηναίου', () => {
    expect(count(after, /^Ευχαριστώ σοι, Κύριε, ο Θεός μου/)).toBe(1);
    expect(count(after, /^Παναγία Δέσποινα, Θεοτόκε/)).toBe(1);
    expect(count(after, /^Νυν απολύεις/)).toBe(1);
    expect(count(after, /^Η του στόματός σου/)).toBe(1);
    expect(count(after, /^Εις πάσαν την γην εξήλθεν ο φθόγγος σου/)).toBe(1);
  });
});

describe('Θεία Λειτουργία', () => {
  it('η ενότητα της Μεταλήψεως έχει το «Μετά φόβου Θεού», όπου μπαίνει ο σύνδεσμος', () => {
    const l = buildService('liturgy', buildDay(ymd(2026, 12, 27)));
    const s = l.sections.find((x) => x.id === 'communion');
    expect(s?.blocks.some((b) => b.kind === 'text' && loose(/^Μετά φόβου Θεού/).test(b.text))).toBe(true);
  });
});

describe('Η ανάγνωση «Θεία Μετάληψη»', () => {
  it('μία ακολουθία με όλες τις ενότητες, ίδια κάθε ημέρα, όχι στα πλακίδια της ημέρας', async () => {
    const { servicesOn } = await import('./index');
    const s = buildService('communion', buildDay(ymd(2026, 12, 27)));
    expect(s.sections.map((x) => x.id)).toEqual(['canon', 'psalms', 'prayers', 'going', 'thanks', 'ending']);
    expect(texts(buildService('communion', buildDay(ymd(2027, 5, 2))).sections)).toEqual(texts(s.sections));
    expect(servicesOn(ymd(2026, 12, 27))).not.toContain('communion');
  });
});
