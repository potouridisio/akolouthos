import { describe, expect, it } from 'vitest';
import type { Block, Service, ServiceId } from '../data/types';
import { addDays, orthodoxPascha, ymd } from '../calendar';
import { CHURCHES } from '../data/churches';
import {
  SERVICE_ORDER,
  apolytikiaPicks,
  buildDay,
  buildService,
  dismissalText,
  lordIHaveCriedPlan,
  kontakionPick,
  liturgicalDate,
  matchChurchFeast,
  serviceForTime,
} from './index';

const nikolaos = CHURCHES.find((c) => c.id === 'saint-nicholas-piraeus')!;

function stichCount(service: Service, sectionId: string): number {
  const s = service.sections.find((x) => x.id === sectionId);
  const blocks = s?.blocks ?? [];
  const end = blocks.findIndex((b) => b.kind === 'text' && /^Δόξα Πατρί/.test(b.text));
  // Τα στιχηρά: οι ύμνοι πριν από το «Δόξα» (οποιαδήποτε ετικέτα: του βιβλίου ή του DCS).
  return (end < 0 ? blocks : blocks.slice(0, end)).filter((b) => b.kind === 'var').length;
}

describe('Σειρά απολυτικίων', () => {
  it('Κυριακή: αναστάσιμο πρώτο, του Ναού τελευταίο, μετά θεοτοκίο', () => {
    const ctx = buildDay(ymd(2026, 11, 29), { church: nikolaos });
    const picks = apolytikiaPicks(ctx, 'vespers');
    expect(picks[0]?.source).toBe('resurrection');
    expect(picks[0]?.hymn.text).toContain('Του λίθου σφραγισθέντος');
    expect(picks[picks.length - 1]?.source).toBe('church');
    const svc = buildService('vespers', ctx);
    const blocks = svc.sections.find((s) => s.id === 'apolytikia')!.blocks;
    const last = blocks[blocks.length - 1];
    expect(last?.kind === 'var' && last.label.startsWith('Θεοτοκίον')).toBe(true);
  });

  it('Κυριακή με Άγιο χωρίς δοξαστικό: μόνο το αναστάσιμο και το θεοτοκίο του (βιβλίο melodos.com, 29 Νοε. 2026)', () => {
    const ctx = buildDay(ymd(2026, 11, 29));
    expect(apolytikiaPicks(ctx, 'matins').map((p) => p.source)).toEqual(['resurrection']);
    const blocks = buildService('matins', ctx).sections.find((s) => s.id === 'god-is-the-lord')!.blocks;
    const th = blocks.find((b) => b.kind === 'var' && b.label.startsWith('Θεοτοκίον'));
    expect(th && th.kind === 'var' && th.text).toContain('Του Γαβριήλ');
  });

  it('Κυριακή με Άγιο που δοξολογείται: αναστάσιμο, «Δόξα» του Αγίου, θεοτοκίο στον ήχο του (8 Νοε. 2026)', () => {
    const ctx = buildDay(ymd(2026, 11, 8));
    const blocks = buildService('vespers', ctx).sections.find((s) => s.id === 'apolytikia')!.blocks;
    const i = blocks.findIndex((b) => b.kind === 'var' && /Αρχιστράτηγοι/.test(b.text ?? ''));
    expect(i).toBeGreaterThan(0);
    expect(blocks[i - 1]?.kind === 'text' ? blocks[i - 1]?.text : '').toMatch(/^Δόξα/);
    const th = blocks.find((b) => b.kind === 'var' && b.label.startsWith('Θεοτοκίον'));
    expect(th && th.kind === 'var' && th.text).toContain('Το απ᾽ αιώνος');
  });

  it('Μεθέορτα: το της εορτής στο «Και νυν», χωρίς θεοτοκίο (22 Νοε. Κυριακή, 25 Νοε. απόδοση)', () => {
    for (const d of [ymd(2026, 11, 22), ymd(2026, 11, 25)]) {
      const blocks = buildService('vespers', buildDay(d)).sections.find((s) => s.id === 'apolytikia')!.blocks;
      expect(blocks.some((b) => b.kind === 'var' && b.label.startsWith('Θεοτοκίον'))).toBe(false);
      const last = blocks[blocks.length - 1];
      expect(last?.kind === 'var' && last.text).toContain('Σήμερον της ευδοκίας');
    }
  });

  it('Κυριακή με μεθέορτα και Άγιο: αναστάσιμο, μεθέορτο, …, του Αγίου', () => {
    const ctx = buildDay(ymd(2026, 12, 27));
    const src = apolytikiaPicks(ctx, 'matins').map((p) => p.source);
    expect(src[0]).toBe('resurrection');
    expect(src[1]).toBe('afterfeast');
    expect(src[src.length - 1]).toBe('saint');
  });

  it('Δεσποτική εορτή σε Κυριακή: παραλείπεται το αναστάσιμο', () => {
    for (const d of [ymd(2025, 9, 14), ymd(2022, 12, 25), ymd(2023, 8, 6)]) {
      expect(d.getDay()).toBe(0);
      const picks = apolytikiaPicks(buildDay(d), 'liturgy');
      expect(picks.some((p) => p.source === 'resurrection')).toBe(false);
      expect(picks[0]?.source).toBe('feast');
    }
  });

  it('Καθημερινή, Άγιος χωρίς δοξαστικό: πρώτα της ημέρας της εβδομάδος, μετά του Αγίου (με τον ήχο του)', () => {
    // (14 Ιουλ. 2026, Τρίτη· ο Ακύλας χωρίς δοξαστικό. Όπως melodos.com, 1 Δεκ. 2026: Προδρόμου, Δόξα, Ναούμ.)
    const picks = apolytikiaPicks(buildDay(ymd(2026, 7, 14)), 'vespers');
    expect(picks.map((p) => p.source)).toEqual(['daily', 'saint']);
    expect(picks[0]?.label).toBe('Απολυτίκιον του Προδρόμου');
    expect(picks[1]?.hymn.text).toContain('Ακύλα');
    expect(picks[1]?.hymn.tone).toBe(3);
  });

  it('Δύο Άγιοι: και τα δύο απολυτίκια, θεοτοκίο των απολυτικίων στον ήχο του τελευταίου (4 Δεκ., melodos.com)', () => {
    const ctx = buildDay(ymd(2026, 12, 4));
    const picks = apolytikiaPicks(ctx, 'vespers');
    expect(picks.map((p) => p.hymn.text?.slice(0, 12))).toEqual(['Βαρβάραν την', 'Ορθοδοξίας ο']);
    const blocks = buildService('vespers', ctx).sections.find((s) => s.id === 'apolytikia')!.blocks;
    const th = blocks.find((b) => b.kind === 'var' && b.label.startsWith('Θεοτοκίον'));
    expect(th && th.kind === 'var' && th.text).toContain('Ο δι᾽ ημάς γεννηθείς');
  });
});

describe('Αριθμός στιχηρών στον Ψαλμό 140', () => {
  it('Σάββατο εσπέρας: 10 (7 Οκτωήχου + 3 Μηναίου)', () => {
    const ctx = buildDay(ymd(2026, 10, 4));
    const plan = lordIHaveCriedPlan(ctx);
    expect(plan.map((g) => g.count)).toEqual([7, 3]);
    expect(stichCount(buildService('vespers', ctx), 'lord-i-have-cried')).toBe(10);
  });
  it('Εορτή: 8', () => {
    expect(stichCount(buildService('vespers', buildDay(ymd(2026, 9, 8))), 'lord-i-have-cried')).toBe(8);
  });
  it('ο αριθμός στίχων από το Μηναίον: Αγίου Ανδρέα ς΄, τα 3 προσόμοια δευτερούντες', () => {
    const s = buildService('vespers', buildDay(ymd(2026, 11, 30)));
    expect(stichCount(s, 'lord-i-have-cried')).toBe(6);
    const sec = s.sections.find((x) => x.id === 'lord-i-have-cried')!;
    const end = sec.blocks.findIndex((b) => b.kind === 'text' && /^Δόξα Πατρί/.test(b.text));
    const txt = sec.blocks.slice(0, end).filter((b) => b.kind === 'var').map((b) => (b.kind === 'var' ? b.text?.slice(0, 20) : ''));
    expect(txt.every(Boolean)).toBe(true);
    expect(txt[0]).toBe(txt[1]);
    expect(txt[2]).toBe(txt[3]);
  });
  it('Αγίου Ανδρέα: Λιτή, αναγνώσματα με κείμενο, απόστιχα με στίχους', () => {
    const s = buildService('vespers', buildDay(ymd(2026, 11, 30)));
    const sec = (id: string) => s.sections.find((x) => x.id === id);
    expect(sec('lity')?.blocks.some((b) => b.kind === 'var' && b.text?.startsWith('Ο Πρωτόκλητος Μαθητής'))).toBe(true);
    const rd = sec('readings')!.blocks.filter((b) => b.kind === 'var');
    expect(rd).toHaveLength(3);
    expect(rd.every((b) => b.kind === 'var' && (b.text?.length ?? 0) > 200)).toBe(true);
    const ap = sec('aposticha')!.blocks;
    expect(ap.some((b) => b.kind === 'text' && b.text.startsWith('Εις πάσαν την γην'))).toBe(true);
    expect(ap.some((b) => b.kind === 'var' && b.text?.startsWith('Χαίροις ο λογικός ουρανός'))).toBe(true);
  });
  it('Καθημερινή: 6 (3 + 3)', () => {
    const ctx = buildDay(ymd(2026, 10, 13));
    expect(lordIHaveCriedPlan(ctx).map((g) => g.count)).toEqual([3, 3]);
    expect(stichCount(buildService('vespers', ctx), 'lord-i-have-cried')).toBe(6);
  });
  it('οι πρώτοι στίχοι διαβάζονται χωρίς στιχηρό', () => {
    const blocks = buildService('vespers', buildDay(ymd(2026, 10, 13))).sections.find((s) => s.id === 'lord-i-have-cried')!.blocks;
    const verses = blocks.filter((b): b is Extract<Block, { kind: 'text' }> => b.kind === 'text' && b.role === 'St');
    const first = verses[0]!;
    const idx = blocks.indexOf(first);
    expect(first.text.startsWith('ι΄')).toBe(true);
    expect(blocks[idx + 1]?.kind).toBe('text'); // όχι στιχηρό μετά τον ι΄ στίχο
    const sixth = verses.find((b) => b.text.startsWith('ς΄'))!;
    expect(blocks[blocks.indexOf(sixth) + 1]?.kind).toBe('var');
  });
  it('Αίνοι: εις η΄ την Κυριακή', () => {
    expect(stichCount(buildService('matins', buildDay(ymd(2026, 11, 29))), 'lauds')).toBe(8);
  });
});

describe('Κοντάκιον κατά προτεραιότητα', () => {
  it('μεγάλη εορτή', () => {
    expect(kontakionPick(buildDay(ymd(2026, 12, 25))).source).toBe('feast');
  });
  it('μεθέορτο', () => {
    expect(kontakionPick(buildDay(ymd(2026, 12, 28))).source).toBe('afterfeast');
  });
  it('προεόρτιο Χριστουγέννων πριν από τον Άγιο', () => {
    const k = kontakionPick(buildDay(ymd(2026, 12, 6)));
    expect(k.source).toBe('forefeast');
    expect(k.hymn.text).toContain('Η Παρθένος σήμερον');
  });
  it('του Αγίου', () => {
    expect(kontakionPick(buildDay(ymd(2026, 10, 26))).source).toBe('saint');
  });
  it('ο Άγιος της ημέρας (από το Μηναίον) προηγείται του Ναού', () => {
    expect(kontakionPick(buildDay(ymd(2026, 7, 14), { church: nikolaos })).source).toBe('saint');
  });
  it('του Αγίου από το Μηναίον, όταν δεν υπάρχει δική μας εγγραφή', () => {
    const k = kontakionPick(buildDay(ymd(2026, 10, 13)));
    expect(k.source).toBe('saint');
    expect(k.hymn.text?.length).toBeGreaterThan(20);
  });
});

describe('Απόλυσις', () => {
  it('Κυριακή: «Ο αναστάς εκ νεκρών», Ναός, Χρυσόστομος στη Λειτουργία', () => {
    const txt = dismissalText(buildDay(ymd(2026, 11, 29), { church: nikolaos }), 'liturgy');
    expect(txt.startsWith('Ο αναστάς εκ νεκρών')).toBe(true);
    expect(txt).toContain('Νικολάου');
    expect(txt).toContain('Χρυσοστόμου');
  });
  it('Άγιοι κοντινών μονών (επιλογή για τον ναό): μετά τον Άγιο του ναού, μόνο όσοι επιλέχθηκαν', () => {
    // Άγιος Γεώργιος, Βασιλικά: κοντά η Μονή Αγίας Αναστασίας και η Μονή Αγίου Ιωάννου Θεολόγου (Σουρωτή).
    const church = { id: 'vasilika', name: 'Ι.Ν. Αγίου Γεωργίου', lat: 40.4812, lon: 23.1355, saints: ['anastasia-deliverer-from-potions', 'arsenius-of-cappadocia', 'paisius-the-athonite'] };
    const txt = dismissalText(buildDay(ymd(2026, 12, 3), { church }), 'liturgy');
    const georgios = txt.indexOf('Γεωργίου');
    expect(georgios).toBeGreaterThan(0);
    expect(txt.indexOf('Αναστασίας της Φαρμακολυτρίας')).toBeGreaterThan(georgios);
    // Σειρά της απόλυσης: Μάρτυρες πριν από Οσίους (Αναστασία, Αρσένιος, Παΐσιος), όχι κατά απόσταση της μονής.
    expect(txt.indexOf('Αρσενίου του Καππαδόκου')).toBeGreaterThan(txt.indexOf('Αναστασίας της Φαρμακολυτρίας'));
    expect(txt.indexOf('Παϊσίου του Αγιορείτου')).toBeGreaterThan(txt.indexOf('Αρσενίου του Καππαδόκου'));
    expect(txt).not.toContain('Ιωάννου του Θεολόγου');
    // Χωρίς επιλογή: κανένας.
    expect(dismissalText(buildDay(ymd(2026, 12, 3), { church: { ...church, saints: [] } }), 'liturgy')).not.toContain('Αρσενίου');
  });
  it('Ναός με δύο Αγίους: απολυτίκια και απόλυση και για τον δεύτερο, μετά τον πρώτο', () => {
    const church = { id: 'two', name: 'Ι.Ν. Αγίου Γεωργίου', feastId: '04-23-george', feastId2: '02-10-charalambos' };
    const ctx = buildDay(ymd(2026, 12, 3), { church });
    const labels = apolytikiaPicks(ctx, 'vespers').map((p) => p.label);
    expect(labels.indexOf('Απολυτίκιον του Ναού (β΄ Αγίου)')).toBeGreaterThan(labels.indexOf('Απολυτίκιον του Ναού'));
    const txt = dismissalText(ctx, 'vespers');
    expect(txt.indexOf('Χαραλάμπους')).toBeGreaterThan(txt.indexOf('Γεωργίου'));
  });
  it('Χριστούγεννα: ειδική αρχή', () => {
    expect(dismissalText(buildDay(ymd(2026, 12, 25)), 'vespers').startsWith('Ο εν σπηλαίω γεννηθείς')).toBe(true);
  });
  it('Άγιος της ημέρας', () => {
    expect(dismissalText(buildDay(ymd(2026, 11, 30)), 'matins')).toContain('Ανδρέου του Πρωτοκλήτου, ου και την μνήμην');
  });
});

describe('Ώρα και λειτουργική ημέρα', () => {
  it('αυτόματη ακολουθία', () => {
    expect(serviceForTime(new Date(2026, 10, 30, 6, 0))).toBe('matins');
    expect(serviceForTime(new Date(2026, 10, 30, 8, 45))).toBe('liturgy');
    expect(serviceForTime(new Date(2026, 10, 29, 8, 45))).toBe('matins'); // Κυριακή έως 09:00
    expect(serviceForTime(new Date(2026, 10, 30, 12, 59))).toBe('liturgy');
    expect(serviceForTime(new Date(2026, 10, 30, 17, 0))).toBe('vespers');
    expect(serviceForTime(new Date(2026, 10, 30, 21, 0))).toBe('compline');
    expect(serviceForTime(new Date(2026, 10, 30, 2, 0))).toBe('compline');
  });
  it('Εσπερινός και Απόδειπνο ανήκουν στην επόμενη ημέρα', () => {
    expect(liturgicalDate('vespers', new Date(2026, 10, 28, 18, 0)).getDate()).toBe(29);
    expect(liturgicalDate('compline', new Date(2026, 10, 28, 21, 0)).getDate()).toBe(29);
    expect(liturgicalDate('compline', new Date(2026, 10, 29, 1, 0)).getDate()).toBe(29);
    expect(liturgicalDate('matins', new Date(2026, 10, 29, 6, 0)).getDate()).toBe(29);
  });
});

describe('Ναός', () => {
  it('αναγνώριση εορτής από το όνομα', () => {
    expect(matchChurchFeast('Ιερός Ναός Αγίου Νικολάου')?.id).toBe('12-06-nicholas');
    expect(matchChurchFeast('Άγιος Ιωάννης ο Θεολόγος')?.id).toBe('09-26-john-theologian');
    expect(matchChurchFeast('Άγιος Ιωάννης Πρόδρομος')?.id).toBe('06-24-nativity-of-forerunner');
    expect(matchChurchFeast('Ιερός Ναός Κοιμήσεως της Θεοτόκου')?.id).toBe('08-15-dormition');
    expect(matchChurchFeast('Ευαγγελίστρια')?.id).toBe('03-25-annunciation');
    expect(matchChurchFeast('Αγία Τριάδα')?.id).toBe('m-holy-spirit');
    expect(matchChurchFeast('Παναγία Φανερωμένη')?.id).toBe('08-15-dormition');
    expect(matchChurchFeast('Saint George')?.id).toBe('04-23-george');
  });
});

// ───────────── Όλες οι ημέρες ─────────────

function problems(service: Service): string[] {
  const out: string[] = [];
  if (service.sections.length === 0) out.push('χωρίς ενότητες');
  for (const s of service.sections) {
    if (!s.title.trim()) out.push(`κενός τίτλος ενότητας ${s.id}`);
    if (s.blocks.length === 0) out.push(`κενή ενότητα ${s.id}`);
    s.blocks.forEach((b, i) => {
      const where = `${s.id}#${i}`;
      const all = JSON.stringify(b);
      if (all.includes('undefined') || all.includes('null') || all.includes('NaN')) out.push(`${where}: undefined/null`);
      if (b.kind === 'text' || b.kind === 'rubric') {
        if (!b.text.trim()) out.push(`${where}: κενό κείμενο`);
      } else {
        if (!b.label.trim()) out.push(`${where}: κενή ετικέτα`);
        if (!b.ref.book.trim() || b.ref.path.length === 0 || b.ref.path.some((p) => !p.trim())) {
          out.push(`${where}: κενή παραπομπή`);
        }
        if (b.text !== undefined && !b.text.trim()) out.push(`${where}: κενό μεταβλητό`);
      }
    });
  }
  return out;
}

describe('Όλες οι ακολουθίες όλων των ημερών', () => {
  for (const year of [2026, 2027]) {
    it(`έτος ${year}: χωρίς σφάλμα, «undefined» ή κενό`, () => {
      const errors: string[] = [];
      let day = ymd(year, 1, 1);
      while (day.getFullYear() === year) {
        for (const church of [null, nikolaos]) {
          const ctx = buildDay(day, { church });
          for (const id of SERVICE_ORDER as ServiceId[]) {
            try {
              const svc = buildService(id, ctx);
              for (const p of problems(svc)) errors.push(`${day.toDateString()} ${id}: ${p}`);
            } catch (e) {
              errors.push(`${day.toDateString()} ${id}: ΣΦΑΛΜΑ ${(e as Error).message}`);
            }
          }
          if (ctx.commemorations.length === 0) errors.push(`${day.toDateString()}: χωρίς μνήμη`);
        }
        day = addDays(day, 1);
      }
      expect(errors.slice(0, 20)).toEqual([]);
      // (Βαρύ: όλες οι ακολουθίες όλου του έτους, με όλα τα τεστ μαζί ξεπερνά τα 5 δευτερόλεπτα.)
    }, 30_000);
  }

  it('Πάσχα: Όρθρος του Πάσχα, «Όσοι εις Χριστόν», «Ο Άγγελος εβόα»', () => {
    const ctx = buildDay(orthodoxPascha(2026));
    expect(buildService('matins', ctx).title).toBe('Όρθρος του Πάσχα');
    const lit = buildService('liturgy', ctx);
    expect(lit.sections.find((s) => s.id === 'trisagion')!.title).toContain('Όσοι εις Χριστόν');
    const ana = lit.sections.find((s) => s.id === 'anaphora')!.blocks;
    expect(JSON.stringify(ana)).toContain('Ο Άγγελος εβόα');
    expect(buildService('compline', buildDay(addDays(orthodoxPascha(2026), 2))).title).toBe('Απόδειπνο του Πάσχα');
  });
});

describe('Μνήμη της ημέρας από το Μηναίον', () => {
  it('όταν δεν υπάρχει δική μας εγγραφή, η κεφαλίδα δείχνει τη μνήμη του Μηναίου', () => {
    expect(buildDay(ymd(2026, 7, 14)).commemorations).toEqual(['Μνήμη του Αγίου Αποστόλου Ακύλα, ενός των εβδομήκοντα']);
  });
  it('η Παράκληση δεν επαναλαμβάνει τον τίτλο της ενότητας', () => {
    const s = buildService('paraklesis', buildDay(ymd(2026, 8, 5)));
    for (const sec of s.sections) {
      const first = sec.blocks[0];
      expect(first?.kind === 'rubric' && first.text.trim() === sec.title.trim()).toBe(false);
    }
  });
});
