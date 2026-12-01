import { describe, expect, it } from 'vitest';
import type { Service } from '../data/types';
import { buildDay } from './context';
import { applyTips, norm, TIP_RULES, type TipRule } from './tips';
import { buildService } from './index';

const svc = (): Service => ({
  id: 'liturgy',
  title: 'Θεία Λειτουργία',
  fixedBook: 'Ιερατικόν',
  notes: [],
  sections: [
    { id: 'a', title: 'Α', blocks: [{ kind: 'text', text: 'Σοφία. Ορθοί.', role: 'D' }, { kind: 'text', text: 'Αμήν.', role: 'X' }] },
    { id: 'b', title: 'Β', blocks: [{ kind: 'text', text: 'Σοφία· ορθοί!', role: 'D' }] },
  ],
});
const ctx = buildDay(new Date(2026, 11, 6)); // Κυριακή
const tip = { text: 'Όρθιοι.', source: 'Πηγή' };

describe('Οδηγίες για τους πιστούς', () => {
  it('κανονικοποίηση: χωρίς τόνους, στίξη, κεφαλαία', () => {
    expect(norm('Σοφία· Ορθοί!')).toBe(norm('σοφια ορθοι'));
  });

  it('μόνο στην πρώτη εμφάνιση, εκτός αν every', () => {
    const once: TipRule[] = [{ service: 'liturgy', starts: 'Σοφία ορθοί', tip }];
    const s1 = applyTips(svc(), ctx, once);
    expect(s1.sections[0]!.blocks[0]!.tip).toEqual(tip);
    expect(s1.sections[1]!.blocks[0]!.tip).toBeUndefined();
    const all = applyTips(svc(), ctx, [{ ...once[0]!, every: true }]);
    expect(all.sections[1]!.blocks[0]!.tip).toEqual(tip);
  });

  it('ενότητα, ακολουθία και οδηγία που εξαρτάται από την ημέρα', () => {
    expect(applyTips(svc(), ctx, [{ service: 'liturgy', section: 'b', starts: 'Σοφία', tip }]).sections[0]!.blocks[0]!.tip).toBeUndefined();
    expect(applyTips(svc(), ctx, [{ service: 'vespers', starts: 'Σοφία', tip }]).sections[0]!.blocks[0]!.tip).toBeUndefined();
    const notSunday: TipRule = { service: 'liturgy', starts: 'Αμήν', tip: (c) => (c.isSunday ? null : tip) };
    expect(applyTips(svc(), ctx, [notSunday]).sections[0]!.blocks[1]!.tip).toBeUndefined();
  });

  it('Θεία Λειτουργία: κάθε οδηγία βρίσκει το κείμενό της (Κυριακή και καθημερινή)', () => {
    const rules = TIP_RULES.filter((r) => r.service === 'liturgy');
    for (const d of [new Date(2026, 11, 6), new Date(2026, 11, 2)]) {
      const s = buildService('liturgy', buildDay(d));
      const tips = s.sections.flatMap((sec) => sec.blocks.filter((b) => b.tip));
      expect(tips.length).toBe(rules.length);
    }
  });

  it('όλες οι ακολουθίες: κάθε οδηγία βρίσκει το κείμενό της σε κάποια ημέρα', () => {
    const days = [new Date(2026, 11, 6), new Date(2026, 11, 2), new Date(2027, 7, 3)].map((d) => buildDay(d));
    const found = new Set<string>();
    for (const ctx of days)
      for (const id of ['liturgy', 'vespers', 'orthros', 'compline', 'paraklisi'] as const)
        for (const sec of buildService(id, ctx).sections) for (const b of sec.blocks) if (b.tip) found.add(`${id}|${b.tip.text}`);
    const missing = TIP_RULES.filter((r) => typeof r.tip !== 'function' && !found.has(`${r.service}|${r.tip.text}`)).map((r) => `${r.service}: ${r.starts}`);
    expect(missing).toEqual([]);
  });

  it('γονυκλισία: όχι Κυριακή και Πεντηκοστάριο', () => {
    const kneel = (d: Date) =>
      buildService('liturgy', buildDay(d))
        .sections.flatMap((s) => s.blocks)
        .find((b) => b.tip && b.kind === 'text' && b.text.startsWith('Τα σα εκ των σων'))!.tip!.text;
    expect(kneel(new Date(2026, 11, 6))).toContain('Κυριακή: δεν γονατίζουμε');
    expect(kneel(new Date(2027, 4, 5))).toContain('Πεντηκοσταρίου'); // Τετάρτη μετά το Πάσχα 2027 (2 Μαΐου)
    expect(kneel(new Date(2026, 11, 2))).not.toContain('δεν γονατίζουμε');
  });

  it('δεν αλλάζει τα αρχικά αντικείμενα (τα σταθερά κείμενα μοιράζονται)', () => {
    const s = svc();
    applyTips(s, ctx, [{ service: 'liturgy', starts: 'Σοφία', tip }]);
    expect(s.sections[0]!.blocks[0]!.tip).toBeUndefined();
  });
});
