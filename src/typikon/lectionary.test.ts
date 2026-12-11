import { describe, expect, it } from 'vitest';
import { ymd } from '../calendar';
import { buildDay, buildService } from './index';
import { loose } from '../lib/greek';

// Τα αναγνώσματα της Λειτουργίας όπως στο GOA Digital Chant Stand (ανά ημέρα).
const liturgy = (y: number, m: number, d: number) => JSON.stringify(buildService('liturgy', buildDay(ymd(y, m, d))));

describe('Αναγνώσματα Λειτουργίας (Απόστολος, Ευαγγέλιον) από το DCS', () => {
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
});
