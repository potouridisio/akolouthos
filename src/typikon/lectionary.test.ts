import { describe, expect, it } from 'vitest';
import { ymd } from '../calendar';
import { buildDay, buildService } from './index';
import { lectionRef, liturgyLections } from './lectionary';

const at = (y: number, m: number, d: number) => {
  const l = liturgyLections(buildDay(ymd(y, m, d)));
  return { apostle: l.apostle && lectionRef(l.apostle), gospel: l.gospel && lectionRef(l.gospel), source: l.source, text: l.gospel?.text ?? '' };
};

describe('Αναγνώσματα Λειτουργίας (Απόστολος, Ευαγγέλιον)', () => {
  it('Πάσχα: Πράξ. 1:1–8, Ιω. α΄ 1–17, με κείμενο', () => {
    const r = at(2027, 5, 2);
    expect(r.apostle).toContain('1:1–8');
    expect(r.gospel).toContain('α΄ 1 – 17');
    expect(r.text.startsWith('Εν αρχή ην ο Λόγος')).toBe(true);
  });
  it('Δευτέρα του Αγίου Πνεύματος: Εφεσ. 5:8–19, Ματθ. ιη΄ 10–20', () => {
    const r = at(2027, 6, 21);
    expect(r.apostle).toContain('5:8–19');
    expect(r.gospel).toContain('ιη΄ 10');
  });
  it('Κυριακή Ι΄ Λουκά (29/11/2026): Λουκ. ιγ΄ 10–17', () => {
    expect(at(2026, 11, 29).gospel).toContain('ιγ΄ 10');
  });
  it('Αγίου Ανδρέα (Δευτέρα): του Αγίου, Α΄ Κορ. 4:9–16, Ιω. α΄ 36–52', () => {
    const r = at(2026, 11, 30);
    expect(r.source).toBe('saint');
    expect(r.apostle).toContain('4:9–16');
    expect(r.gospel).toContain('α΄ 36');
  });
  it('Χριστούγεννα: Γαλ. 4:4–7, Ματθ. β΄ 1–12', () => {
    const r = at(2026, 12, 25);
    expect(r.apostle).toContain('4:4–7');
    expect(r.gospel).toContain('β΄ 1 – 12');
  });
  it('ειδικές Κυριακές: Προπατόρων, προ των Φώτων, Πατέρων (Οκτώβριος)', () => {
    expect(at(2026, 12, 13).apostle).toContain('3:4–11');
    expect(at(2027, 1, 3).gospel).toContain('Μάρκον α΄ 1');
    expect(at(2027, 10, 17).gospel).toContain('η΄ 5');
  });
  it('Ζακχαίου, η Κυριακή πριν από τον Τελώνη: ΛΒ΄ Αποστόλου, ΙΕ΄ Λουκά', () => {
    const r = at(2027, 2, 14);
    expect(r.apostle).toContain('4:9–15');
    expect(r.gospel).toContain('ιθ΄ 1 – 10');
  });
});

describe('Προκείμενα και αλληλουιάρια από τον Απόστολο', () => {
  const liturgyText = (d: Date) =>
    buildService('liturgy', buildDay(d))
      .sections.flatMap((s) => s.blocks)
      .filter((b) => b.kind === 'var' && /Προκείμενον|Αλληλουιάριον/.test(b.label))
      .map((b) => (b.kind === 'var' ? b.text ?? '' : ''))
      .join('\n');
  it('Κυριακή βαρέος ήχου χωρίς εορτή: «Κύριος ισχύν τω λαώ αυτού δώσει» (όχι το της Τρίτης)', () => {
    let d = ymd(2026, 10, 4);
    for (let i = 0; i < 60; i++, d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)) {
      const ctx = buildDay(d);
      if (ctx.tone === 7 && !ctx.feasts.main && !ctx.feasts.saint && ctx.period === 'ordinary') break;
    }
    expect(liturgyText(d)).toContain('Κύριος ισχύν τω λαώ αυτού δώσει');
  });
  it('Τρίτη χωρίς Άγιο: αλληλουιάριο του Προδρόμου («Δίκαιος ως φοίνιξ ανθήσει»)', () => {
    let d = ymd(2026, 10, 6);
    for (let i = 0; i < 40; i++, d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)) {
      const ctx = buildDay(d);
      if (!ctx.feasts.main && !ctx.feasts.saint && liturgyLections(ctx).source === 'day') break;
    }
    expect(liturgyText(d)).toMatch(/Δίκαιος ως φο[ίι]νιξ ανθήσει/);
  });
});
