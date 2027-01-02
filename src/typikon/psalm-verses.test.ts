import { describe, expect, it } from 'vitest';
import { psalmVerses } from './psalm-verses';
import { DAY_TEXTS } from '../data/days';

describe('ψαλμοί στίχο προς στίχο, όπως στο Ωρολόγιο', () => {
  const items = ['psalm-50', 'lauds'].flatMap((section) => DAY_TEXTS['2026-12-11']!.matins!.full!.find((x) => x.section === section)!.items);
  const psalms = items.flatMap((x, i) => (x.kind === 'read' && items[i - 1]?.kind === 'heading' ? [[items[i - 1]!.text!, x.text!] as const] : []));

  it('χωρίζει τον Ν΄ και τους Αίνους χωρίς να αλλάξει λέξη', () => {
    const counts = Object.fromEntries(psalms.map(([h, text]) => [h, psalmVerses(h, text).length]));
    expect(counts).toEqual({ 'Ψαλμός 50': 20, 'Ψαλμός 148': 14, 'Ψαλμός 149': 5, 'Ψαλμός 150': 6 });
    for (const [h, text] of psalms) expect(psalmVerses(h, text).join(' ').toLowerCase()).toBe(text.replace(/\s+/g, ' ').trim().toLowerCase());
  });

  it('κάθε στίχος με κεφαλαίο, με τόνους και πνεύματα', () => {
    const v148 = psalmVerses('Ψαλμός 148', psalms.find(([h]) => h === 'Ψαλμός 148')![1]);
    expect(v148.some((v) => v.startsWith('Ἔστησεν'))).toBe(true);
    expect(v148.every((v) => /^\P{Ll}/u.test(v))).toBe(true);
  });
});

describe('ο Προοιμιακός παντού ίδιος', () => {
  it('Εσπερινή Λειτουργία, Εσπερινός και Προηγιασμένη: ίδιες ενότητες, ίδιος τίτλος, ίδιοι στίχοι', async () => {
    const { buildDay } = await import('./context');
    const { buildService } = await import('.');
    const prooimiakos = (id: 'liturgy' | 'vespers', d: Date) => buildService(id, buildDay(d)).sections.find((s) => s.id === 'prooimiakos')!;
    const vesperal = buildService('liturgy', buildDay(new Date(2026, 11, 24)));
    expect(vesperal.sections.slice(0, 3).map((s) => s.title)).toEqual(['Αρχή', 'Ο Προοιμιακός Ψαλμός', 'Τα Ειρηνικά']);
    const a = prooimiakos('liturgy', new Date(2026, 11, 24));
    const b = prooimiakos('vespers', new Date(2026, 11, 7));
    const c = prooimiakos('vespers', new Date(2027, 2, 17)); // Προηγιασμένη
    expect(a.blocks).toEqual(b.blocks);
    expect(c.blocks).toEqual(b.blocks);
    expect(a.blocks[0]).toMatchObject({ kind: 'rubric', text: 'Ψαλμός 103 (Προοιμιακός)' });
  });
  it('ψαλμοί σε ένα κείμενο (Μέγα Απόδειπνο, Παράκλησις): στίχο προς στίχο', async () => {
    const { buildDay } = await import('./context');
    const { buildService } = await import('.');
    for (const [id, d] of [['compline', new Date(2027, 2, 15)], ['paraklesis', new Date(2027, 7, 3)]] as const) {
      for (const s of buildService(id, buildDay(d)).sections) {
        s.blocks.forEach((b, i) => {
          const next = s.blocks[i + 1];
          if (b.kind === 'rubric' && /^Ψαλμός (4|6|24|50|69|101|142)$/.test(b.text) && next?.kind === 'text') expect(next.text.length).toBeLessThan(400);
        });
      }
    }
  });
});

describe('ίδια εμφάνιση παντού', () => {
  it('ο Ν΄ σε στίχους και οι στίχοι με το σήμα «Σ» (όχι «Στίχ.»), και ο ήχος στην κάρτα, σε όλες τις ακολουθίες του έτους', async () => {
    const { buildDay } = await import('./context');
    const { buildService, servicesOn } = await import('.');
    const bad = new Set<string>();
    for (let i = 0; i < 366; i++) {
      const d = new Date(2026, 11, 1 + i);
      const ctx = buildDay(d);
      for (const id of new Set([...servicesOn(d), 'paraklesis' as const]))
        for (const s of buildService(id, ctx).sections)
          for (const b of s.blocks)
            if (b.kind === 'text' && (b.text.startsWith('Στίχ. ') || /^Ἐλέησόν με, ὁ Θεός, κατὰ[\s\S]*Ῥαντιεῖς/.test(b.text))) bad.add(`${id} ${s.id} ${b.text.slice(0, 40)}`);
            // Ο ήχος στην κάρτα του ύμνου (ή δίπλα στο κείμενο), ποτέ ως οδηγία πριν από αυτόν.
            else if (b.kind === 'rubric' && b.text.includes('Ήχος')) bad.add(`${id} ${s.id} ${b.text}`);
    }
    expect([...bad]).toEqual([]);
  }, 60_000);

  it('Παράκλησις: μόνο ό,τι ψάλλεται την ημέρα αυτή', async () => {
    const { buildDay } = await import('./context');
    const { buildService } = await import('.');
    const text = (d: Date) => JSON.stringify(buildService('paraklesis', buildDay(d)).sections);
    const has = (d: Date) => ['Πάντων προστατεύεις', 'Ἀπόστολοι ἐκ περάτων', 'Θέλων ἐπιδεῖξαι'].map((x) => text(d).includes(x));
    expect(has(new Date(2026, 11, 28))).toEqual([true, false, false]);
    expect(has(new Date(2027, 7, 2))).toEqual([false, true, false]); // Μικρός
    expect(has(new Date(2027, 7, 3))).toEqual([false, true, false]); // Μέγας
    expect(has(new Date(2027, 7, 6))).toEqual([false, true, true]);
    expect(text(new Date(2026, 11, 28))).not.toContain('Αυγούστου');
  });

  it('Παράκλησις: το Μεγαλυνάριον του Ναού από τον επιλεγμένο Ναό', async () => {
    const { buildDay } = await import('./context');
    const { buildService } = await import('.');
    const { feastById, patronFeasts } = await import('./church');
    const { MENAION } = await import('../data/menaion');
    const { MOVABLE } = await import('../data/movable');
    const { MEGALYNARIA } = await import('../data/megalynaria');
    const RUBRIC = 'Το Μεγαλυνάριον του Ναού.';
    const text = (d: Date, feastId?: string, ...otherFeastIds: string[]) =>
      JSON.stringify(buildService('paraklesis', buildDay(d, { church: feastId ? { id: 'x', name: 'Ναός', feastId, otherFeastIds } : null })).sections);
    const winter = new Date(2027, 0, 4);
    expect(text(winter)).toContain(RUBRIC);
    for (const d of [winter, new Date(2027, 7, 2), new Date(2027, 7, 3)]) {
      expect(text(d, '12-06-nicholas')).toContain('Ὀρφανῶν προστάτην σε');
      expect(text(d, '12-06-nicholas')).not.toContain(RUBRIC);
    }
    const two = text(winter, '07-27-panteleimon', '11-09-nectarius', '12-06-nicholas');
    expect(two.indexOf('Ῥεῖθρα ἰαμάτων')).toBeGreaterThan(0);
    expect(two.indexOf('Ὤφθης Ἐκκλησίας')).toBeGreaterThan(two.indexOf('Ῥεῖθρα ἰαμάτων'));
    expect(two.indexOf('Ὀρφανῶν προστάτην σε')).toBeGreaterThan(two.indexOf('Ὤφθης Ἐκκλησίας'));
    // Ναός της Μεταμορφώσεως στις 6/8: μία φορά.
    expect(text(new Date(2027, 7, 6), '08-06-transfiguration').split('Θέλων ἐπιδεῖξαι').length).toBe(2);
    // Κάθε κλειδί είναι εορτή, και κάθε εορτή που μπορεί να έχει ένας Ναός έχει κείμενο, εκτός από όσες δε βρέθηκαν.
    expect(Object.keys(MEGALYNARIA).filter((id) => !feastById(id))).toEqual([]);
    const all = [...Object.values(MENAION).flat(), ...Object.values(MOVABLE)].filter((f) => f.keywords).concat(patronFeasts().map((p) => p.feast));
    expect([...new Set(all.map((f) => f.id))].filter((id) => !MEGALYNARIA[id]).sort()).toEqual(['m-lazarus-saturday', 'm-pascha']);
  });
});

describe('Μεγάλες Ώρες, Α΄ Ώρα', () => {
  it('Χριστούγεννα και Θεοφάνεια: Τρισάγιον μετά το «Αμήν», όπως στις φυλλάδες· Μ. Παρασκευή με «Βασιλεύ ουράνιε»', async () => {
    const { buildDay } = await import('./context');
    const { buildService } = await import('.');
    const first = (d: Date) => buildService('hours', buildDay(d)).sections[0]!.blocks.slice(0, 4).map((b) => (b.kind === 'text' ? b.text.slice(0, 12) : b.kind));
    expect(first(new Date(2026, 11, 24))[2]).toMatch(/^Ἅγιος ὁ Θεός/);
    expect(first(new Date(2027, 0, 5))[2]).toMatch(/^Ἅγιος ὁ Θεός/);
    expect(first(new Date(2027, 3, 30))[2]).toMatch(/^Δόξα σοι/);
  });
});

describe('Μεγάλες Ώρες, τίτλοι ψαλμών', () => {
  it('αραβικοί αριθμοί σε όλες τις Ώρες', async () => {
    const { buildDay } = await import('./context');
    const { buildService } = await import('.');
    for (const d of [new Date(2026, 11, 24), new Date(2027, 0, 5), new Date(2027, 3, 30)]) {
      const titles = buildService('hours', buildDay(d)).sections.flatMap((s) => s.blocks.flatMap((b) => (b.kind === 'rubric' && b.text.startsWith('Ψαλμός') ? [b.text] : [])));
      expect(titles).toHaveLength(12);
      for (const t of titles) expect(t).toMatch(/^Ψαλμός \d+$/);
    }
  });
});
