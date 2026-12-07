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

  // Κάθε κανόνας μόνος του: βρίσκει κείμενο (η Λειτουργία Κυριακή και καθημερινή, οι άλλες σε κάποια από τις ημέρες).
  const hits = (r: TipRule, d: Date) => {
    const ctx = buildDay(d);
    return applyTips(buildService(r.service, ctx), ctx, [r]).sections.flatMap((s) => s.blocks).filter((b) => b.tip).length;
  };
  const label = (r: TipRule) => `${r.service}: ${r.starts ?? r.re}`;

  // Ώσπου να έρθουν τα σταθερά κείμενα (Ωρολόγιον, Ιερατικόν) από τις φυλλάδες του uoa: οι οδηγίες δεν βρίσκουν ακόμη τα κείμενά τους.
  it.skip('Θεία Λειτουργία: κάθε οδηγία βρίσκει το κείμενό της (Κυριακή και καθημερινή)', () => {
    for (const d of [new Date(2026, 11, 6), new Date(2026, 11, 2)]) {
      const missing = TIP_RULES.filter((r) => r.service === 'liturgy' && hits(r, d) === 0).map(label);
      expect(missing).toEqual([]);
    }
  });

  // Ώσπου να έρθουν τα σταθερά κείμενα (Ωρολόγιον, Ιερατικόν) από τις φυλλάδες του uoa: οι οδηγίες δεν βρίσκουν ακόμη τα κείμενά τους.
  it.skip('όλες οι ακολουθίες: κάθε οδηγία βρίσκει το κείμενό της σε κάποια ημέρα', () => {
    const days = [new Date(2026, 11, 6), new Date(2026, 11, 2), new Date(2027, 7, 3)];
    const missing = TIP_RULES.filter((r) => !days.some((d) => hits(r, d) > 0)).map(label);
    expect(missing).toEqual([]);
  });

  // Ώσπου να έρθουν τα σταθερά κείμενα (Ωρολόγιον, Ιερατικόν) από τις φυλλάδες του uoa: οι οδηγίες δεν βρίσκουν ακόμη τα κείμενά τους.
  it.skip('επαναλαμβανόμενα: σε κάθε «Δόξα Πατρί», εκτός από τον Εξάψαλμο', () => {
    const s = buildService('matins', buildDay(new Date(2026, 11, 6)));
    const doxa = (id?: string) =>
      s.sections
        .filter((sec) => (id ? sec.id === id : sec.id !== 'six-psalms'))
        .flatMap((sec) => sec.blocks)
        .filter((b) => b.kind === 'text' && b.text.startsWith('Δόξα Πατρί και Υιώ'));
    expect(doxa().length).toBeGreaterThan(3);
    expect(doxa().every((b) => b.tip?.text === 'Κάνουμε το σταυρό μας.')).toBe(true);
    expect(doxa('six-psalms').some((b) => b.tip)).toBe(false);
  });

  // Ώσπου να έρθουν τα σταθερά κείμενα (Ωρολόγιον, Ιερατικόν) από τις φυλλάδες του uoa: οι οδηγίες δεν βρίσκουν ακόμη τα κείμενά τους.
  it.skip('γονυκλισία: όχι Κυριακή και Πεντηκοστάριον', () => {
    const kneel = (d: Date) =>
      buildService('liturgy', buildDay(d))
        .sections.flatMap((s) => s.blocks)
        .find((b) => b.tip && b.kind === 'text' && b.text.startsWith('Τα σα εκ των σων'))!.tip!.text;
    expect(kneel(new Date(2026, 11, 6))).toContain('Κυριακή: δε γονατίζουμε');
    expect(kneel(new Date(2027, 4, 5))).toContain('Πεντηκοσταρίου'); // Τετάρτη μετά το Πάσχα 2027 (2 Μαΐου)
    expect(kneel(new Date(2026, 11, 2))).not.toContain('δεν γονατίζουμε');
  });

  it('δεν αλλάζει τα αρχικά αντικείμενα (τα σταθερά κείμενα μοιράζονται)', () => {
    const s = svc();
    applyTips(s, ctx, [{ service: 'liturgy', starts: 'Σοφία', tip }]);
    expect(s.sections[0]!.blocks[0]!.tip).toBeUndefined();
  });
});
