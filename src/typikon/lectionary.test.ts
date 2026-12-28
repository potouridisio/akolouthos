import { describe, expect, it } from 'vitest';
import { ymd } from '../calendar';
import { buildDay, buildService } from './index';
import { loose } from '../lib/greek';

// Τα αναγνώσματα της Λειτουργίας όπως στο αρχικό κείμενο (ανά ημέρα).
const liturgy = (y: number, m: number, d: number) => JSON.stringify(buildService('liturgy', buildDay(ymd(y, m, d))));

describe('Αναγνώσματα Λειτουργίας (Απόστολος, Ευαγγέλιον) από το αρχικό κείμενο', () => {
  it('Πάσχα: Πράξ. 1:1–8, Ιω. 1:1–17, με κείμενο', () => {
    const s = liturgy(2027, 5, 2);
    expect(s).toContain('Πραξ. 1:1 – 8');
    expect(s).toContain('Ιωάν. 1:1 – 17');
    expect(s).toMatch(loose(/Εν αρχή ην ο Λόγος/));
  });
  it('Δευτέρα του Αγίου Πνεύματος: Εφεσ. 5:8–19, Ματθ. 18:10–20', () => {
    const s = liturgy(2027, 6, 21);
    expect(s).toContain('Εφ. 5:8 – 19');
    expect(s).toContain('Ματθ. 18:10 – 20');
  });
  it('Αγίου Ανδρέα: Α΄ Κορ. 4:9–16, Ιω. 1:35–52', () => {
    const s = liturgy(2026, 11, 30);
    expect(s).toContain('Α΄ Κορ. 4:9 – 16');
    expect(s).toContain('Ιωάν. 1:35 – 52');
  });
  it('Χριστούγεννα: Γαλ. 4:4–7, Ματθ. 2:1–12', () => {
    const s = liturgy(2026, 12, 25);
    expect(s).toContain('Γαλ. 4:4 – 7');
    expect(s).toContain('Ματθ. 2:1 – 12');
    expect(s).toMatch(loose(/Του Ιησού γεννηθέντος εν Βηθλεέμ/));
  });
  it('Κυριακή προ των Φώτων: Μάρκ. 1:1–8', () => {
    expect(liturgy(2027, 1, 3)).toContain('Μαρκ. 1:1 – 8');
  });
  it.each([
    [2026, 11, 12, 'Α΄ Θεσ. 4:18 – 5:10', 'Λουκ. 13:1 – 9'],
    [2026, 12, 28, 'Εβρ. 11:17 – 31', 'Μαρκ. 10:46 – 52'],
    [2026, 12, 31, 'Ιακ. 1:19 – 27', 'Μαρκ. 11:27 – 33'],
    [2027, 1, 12, 'Ιακ. 3:1 – 10', undefined],
    [2027, 2, 20, 'Β΄ Τιμ. 2:11 – 19', 'Λουκ. 18:2 – 8'],
    [2027, 5, 4, 'Α΄ Πετρ. 5:6 – 14', 'Λουκ. 24:12 – 35'],
  ])('Αναγνώσματα των Διπτύχων %i-%i-%i', (y, m, d, apostle, gospel) => {
    const s = liturgy(y, m, d);
    expect(s).toContain(apostle);
    if (gospel) expect(s).toContain(gospel);
  });
  it('Σάββατο με Θεός Κύριος: «Ως απαρχάς» και «Αγαλλιάσθε» και στα προεόρτια (19/12)', () => {
    const s = liturgy(2026, 12, 19);
    expect(s).toMatch(loose(/Ως απαρχάς της φύσεως/));
    expect(s).toMatch(loose(/Αγαλλιάσθε, δίκαιοι/));
    expect(s).not.toMatch(loose(/Η Παρθένος σήμερον/));
  });
  it('27/12: Δόξα του Αγίου Στεφάνου, Και νυν της εορτής', () => {
    const sung = buildService('vespers', buildDay(ymd(2026, 12, 27))).sections.flatMap((x) => x.blocks).flatMap((b) => (b.kind === 'var' ? [b.text ?? ''] : []));
    const first = sung.findIndex((x) => loose(/^Τον συνάναρχον/).test(x));
    [/^Ευαγγελίζου Ιωσήφ/, /^Βασίλειον διάδημα/, /^Η Γέννησίς σου/].forEach((r, i) => expect(sung[first + 1 + i]).toMatch(loose(r)));
  });
});
