import { describe, expect, it } from 'vitest';
import type { Service, ServiceId } from '../data/types';
import { addDays, orthodoxPascha, ymd } from '../calendar';
import { CHURCHES } from '../data/churches';
import { COVERAGE_FROM, COVERAGE_TO } from '../lib/coverage';
import { SECRET_TEXTS } from '../data/imported';
import { cleanText } from '../lib/repeats';
import { dcsDay } from './dcs';
import {
  SERVICE_ORDER,
  apolytikiaPicks,
  buildDay,
  buildService,
  dismissalText,
  kontakionPick,
  liturgicalDate,
  matchChurchFeast,
  serviceForTime,
  servicesOn,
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
  it('Κυριακή: αναστάσιμο πρώτο, του Ναού τελευταίο στη Λειτουργία· στον Εσπερινό χωρίς του Ναού (όπως στο DCS)', () => {
    const ctx = buildDay(ymd(2026, 11, 29), { church: nikolaos });
    const labels = apolytikiaPicks(ctx, 'liturgy').map((p) => p.label);
    expect(apolytikiaPicks(ctx, 'liturgy')[0]?.hymn.text).toContain('Του λίθου σφραγισθέντος');
    expect(labels.at(-1)).toBe('Απολυτίκιον του Ναού');
    // Το DCS γράφει «Ψάλλεται το Απολυτίκιον του Ναού» μόνο στη Λειτουργία, ποτέ στον Εσπερινό και τον Όρθρο.
    for (const id of ['vespers', 'matins'] as const) {
      expect(apolytikiaPicks(ctx, id).some((p) => p.source === 'church')).toBe(false);
      expect(buildService(id, ctx).sections.flatMap((s) => s.blocks).some((b) => b.kind === 'var' && /του Ναού/.test(b.label))).toBe(false);
    }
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
      const blocks = buildService('vespers', buildDay(d)).sections.find((s) => s.id === 'apolytikia')!.blocks.filter((b) => b.kind === 'var');
      expect(blocks.some((b) => b.kind === 'var' && b.label.startsWith('Θεοτοκίον'))).toBe(false);
      expect(blocks.some((b) => b.kind === 'var' && b.text?.startsWith('Σήμερον της ευδοκίας'))).toBe(true);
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


  it('Δύο Άγιοι: και τα δύο απολυτίκια, θεοτοκίο των απολυτικίων στον ήχο του τελευταίου (4 Δεκ., melodos.com)', () => {
    const ctx = buildDay(ymd(2026, 12, 4));
    const picks = apolytikiaPicks(ctx, 'vespers');
    expect(picks.map((p) => p.hymn.text?.slice(0, 12))).toEqual(['Βαρβάραν την', 'Ορθοδοξίας ο']);
    const blocks = buildService('vespers', ctx).sections.find((s) => s.id === 'apolytikia')!.blocks;
    const th = blocks.find((b) => b.kind === 'var' && b.label.startsWith('Θεοτοκίον'));
    expect(th && th.kind === 'var' && th.text).toContain('Ο δι᾽ ημάς γεννηθείς');
  });
});

describe('Αριθμός στιχηρών στον Ψαλμό 140 (όπως στο DCS)', () => {
  it('Σάββατο εσπέρας: 10', () => {
    expect(stichCount(buildService('vespers', buildDay(ymd(2026, 11, 29))), 'lord-i-have-cried')).toBe(10);
  });
  it('Εορτή (Εισόδια): 6 όπως στο DCS', () => {
    expect(stichCount(buildService('vespers', buildDay(ymd(2026, 11, 21))), 'lord-i-have-cried')).toBe(6);
  });
  it('Αγίου Ανδρέα: αναγνώσματα με κείμενο (όπως στο DCS), απόστιχα με στίχους', () => {
    const s = buildService('vespers', buildDay(ymd(2026, 11, 30)));
    const sec = (id: string) => s.sections.find((x) => x.id === id);
    // Τα αναγνώσματα: κάρτες (μεταβλητά), με τον αναγνώστη.
    const rd = sec('readings')!.blocks.filter((b) => b.kind === 'var' && /^Ανάγνωσμα/.test(b.label) && b.role === 'An' && (b.text ?? '').length > 200);
    expect(rd).toHaveLength(3);
    const ap = sec('aposticha')!.blocks;
    expect(ap.some((b) => b.kind === 'text' && b.text.startsWith('Εις πάσαν την γην'))).toBe(true);
    expect(ap.some((b) => b.kind === 'var' && b.text?.startsWith('Χαίροις ο λογικός ουρανός'))).toBe(true);
  });
  it('Καθημερινή: 6', () => {
    expect(stichCount(buildService('vespers', buildDay(ymd(2026, 11, 17))), 'lord-i-have-cried')).toBe(6);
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
    const labels = apolytikiaPicks(ctx, 'liturgy').map((p) => p.label);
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
    // Μετά τα μεσάνυχτα: ο αποψινός Εσπερινός (της επόμενης), όχι ο χθεσινός που τελέστηκε.
    expect(liturgicalDate('vespers', new Date(2026, 11, 5, 1, 38)).getDate()).toBe(6);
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
        // (Το βιβλίο κενό μόνο όταν δεν το γράφουν οι πηγές: τότε η κάρτα δε δείχνει βιβλίο. Η θέση πάντα.)
        if (b.ref.path.length === 0 || b.ref.path.some((p) => !p.trim())) {
          out.push(`${where}: κενή παραπομπή`);
        }
        if (b.text !== undefined && !b.text.trim()) out.push(`${where}: κενό μεταβλητό`);
      }
    });
  }
  return out;
}

describe('Όλες οι ακολουθίες όλων των ημερών', () => {
  {
    it('όλες οι ημέρες της κάλυψης του DCS: χωρίς σφάλμα, «undefined» ή κενό', () => {
      const errors: string[] = [];
      let day = COVERAGE_FROM;
      while (day <= COVERAGE_TO) {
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
    const ctx = buildDay(orthodoxPascha(2027));
    expect(JSON.stringify(buildService('matins', ctx))).toContain('Χριστός ανέστη');
    const lit = buildService('liturgy', ctx);
    expect(lit.sections.find((s) => s.id === 'trisagion')!.title).toContain('Όσοι εις Χριστόν');
    const ana = lit.sections.find((s) => s.id === 'anaphora')!.blocks;
    expect(JSON.stringify(ana)).toMatch(/Ο [ΑΆ]γγελος εβόα/);
    expect(buildService('compline', buildDay(addDays(orthodoxPascha(2027), 2))).title).toBe('Απόδειπνο του Πάσχα');
  });
  it('Εσπερινός του Πεντηκοσταρίου (όπως στο DCS): Διακαινήσιμος με το «Δόξα τη αγία», μετά «Χριστός ανέστη» αντί του «Δεύτε προσκυνήσωμεν»', () => {
    const start = (d: Date) => buildService('vespers', buildDay(d)).sections;
    const bright = start(ymd(2027, 5, 4));
    expect(JSON.stringify(bright[0])).toContain('Δόξα τη αγία και ομοουσίω');
    expect(bright.some((s) => s.id === 'kathisma')).toBe(false);
    const after = JSON.stringify(start(ymd(2027, 5, 12))[0]);
    expect(after).toContain('Χριστός ανέστη εκ νεκρών');
    expect(after).not.toContain('Δεύτε προσκυνήσωμεν');
    expect(JSON.stringify(start(ymd(2026, 12, 6))[0])).toContain('Δεύτε προσκυνήσωμεν');
  });
  it('Λειτουργία του Μ. Βασιλείου: οι λόγοι της Συστάσεως, όπως στο DCS', () => {
    const ana = (d: Date) => JSON.stringify(buildService('liturgy', buildDay(d)).sections.find((s) => s.id === 'anaphora'));
    expect(ana(ymd(2027, 3, 21))).toContain('Έδωκε τοις αγίοις αυτού μαθηταίς και αποστόλοις, ειπών· Λάβετε, φάγετε');
    expect(ana(ymd(2027, 3, 14))).not.toContain('Έδωκε τοις αγίοις αυτού μαθηταίς');
  });
  it('Προηγιασμένη: οι δεήσεις των φωτιζομένων από την Τετάρτη της Μεσονηστίμου', () => {
    const cat = (d: Date) => JSON.stringify(buildService('vespers', buildDay(d)).sections.find((s) => s.id === 'catechumens') ?? null);
    expect(cat(ymd(2027, 4, 1))).not.toContain('προς το φώτισμα');
    expect(cat(ymd(2027, 4, 8))).toContain('Οι προς το φώτισμα, τας κεφαλάς υμών');
  });
  it('Απόδειπνο: Μέγα και τη Μ. Δευτέρα εσπέρας (με τα τριώδια), Ευαγγέλιο την Καθαρά Εβδομάδα, όπως στο DCS', () => {
    const holy = buildService('compline', buildDay(ymd(2027, 4, 27)));
    expect(holy.title).toBe('Μέγα Απόδειπνο');
    expect(holy.sections.some((s) => s.id === 'canon')).toBe(true);
    const clean = buildService('compline', buildDay(ymd(2027, 3, 16)));
    expect(JSON.stringify(clean.sections.find((s) => s.id === 'gospel') ?? null)).toContain('Εκ του κατά Λουκάν');
  });
  it('Μικρό Απόδειπνο Κυριακής εσπέρας της Σαρακοστής: η Ευχή του Αγίου Εφραίμ, όπως στο DCS', () => {
    const end = (d: Date) => JSON.stringify(buildService('compline', buildDay(d)).sections.find((s) => s.id === 'end') ?? null);
    expect(end(ymd(2027, 3, 22))).toContain('Κύριε και Δέσποτα της ζωής μου');
    expect(end(ymd(2026, 12, 7))).not.toContain('Κύριε και Δέσποτα της ζωής μου');
    // Όπως στο DCS: τότε χωρίς το «Άγιε Άγγελε», ενώ το Σάββατο εσπέρας με αυτό.
    expect(end(ymd(2027, 3, 22))).not.toContain('Άγιε Άγγελε');
    expect(end(ymd(2027, 3, 21))).toContain('Άγιε Άγγελε');
  });
});

describe('Μνήμη της ημέρας από το Μηναίον', () => {
  it('όταν δεν υπάρχει δική μας εγγραφή, η κεφαλίδα δείχνει τη μνήμη της ημέρας όπως στο DCS', () => {
    // 4 Νοεμβρίου: ο Όσιος Ιωαννίκιος (δεν έχουμε δική μας εγγραφή).
    expect(buildDay(ymd(2026, 11, 4)).commemorations[0]).toContain('Ιωαννικίου');
  });
  it('η Παράκληση δεν επαναλαμβάνει τον τίτλο της ενότητας', () => {
    const s = buildService('paraklesis', buildDay(ymd(2026, 8, 5)));
    for (const sec of s.sections) {
      const first = sec.blocks[0];
      expect(first?.kind === 'rubric' && first.text.trim() === sec.title.trim()).toBe(false);
    }
  });
});

describe('Μεγάλες Ώρες (όπως στο DCS)', () => {
  it('Μ. Παρασκευή: οι τέσσερις Ώρες· μόνο τις ημέρες που τις έχει το DCS', () => {
    const s = buildService('hours', buildDay(ymd(2027, 4, 30)));
    expect(s.sections.map((x) => x.title)).toEqual(['Ώρα Α΄', 'Ώρα Γ΄', 'Ώρα Ϛ΄', 'Ώρα Θ΄']);
    expect(servicesOn(ymd(2026, 12, 24))).toContain('hours');
    expect(servicesOn(ymd(2026, 12, 23))).not.toContain('hours');
  });
});

describe('ρόλοι από τις πηγές', () => {
  it('η Μεγάλη Δοξολογία: σταθερό κείμενο του Ωρολογίου (όχι κάρτα), ψάλλεται (χορός) σε όλες τις παραγράφους', () => {
    const blocks = buildService('matins', buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks);
    expect(blocks.some((b) => b.kind === 'var' && /Δόξα σοι τω δείξαντι/.test(b.text ?? ''))).toBe(false);
    const i = blocks.findIndex((b) => b.kind === 'text' && /^Δόξα σοι τω δείξαντι/.test(b.text));
    expect(i).toBeGreaterThan(0);
    const next = blocks.slice(i, i + 6);
    expect(next.every((b) => b.kind === 'text' && b.role === 'X')).toBe(true);
  });
  it('σταθερά κείμενα όχι κάρτες· οι κάρτες με βιβλίο από τις πηγές (όχι το βιβλίο προηγούμενου κειμένου)', () => {
    const day = buildDay(ymd(2026, 12, 9));
    const all = (['vespers', 'matins', 'liturgy'] as const).flatMap((id) => buildService(id, day).sections.flatMap((s) => s.blocks));
    for (const re of [/^Φως ιλαρόν/, /^Καταξίωσον, Κύριε/, /^Νυν απολύεις/, /^Την τιμιωτέραν/, /^Άξιόν εστιν/])
      expect(all.some((b) => b.kind === 'var' && re.test(b.text ?? '')), String(re)).toBe(false);
    // Τα αναβαθμοί της Κυριακής: της Οκτωήχου (όχι «Μηναίον» από την πηγή του προηγούμενου ύμνου).
    const sunday = buildService('matins', buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks);
    const ant = sunday.find((b) => b.kind === 'var' && /^Αντίφωνον Α΄/.test(b.label));
    expect(ant).toMatchObject({ ref: { book: 'Οκτώηχος' } });
    // Το απολυτίκιο του Αγίου Νικολάου: του Μηναίου.
    const nik = sunday.find((b) => b.kind === 'var' && /^Κανόνα πίστεως/.test(b.text ?? ''));
    expect(nik).toMatchObject({ ref: { book: 'Μηναίον' } });
    // Τα αναστάσιμα στιχηρά του Σαββάτου εσπέρας: της Οκτωήχου (κλειδί του DCS), όχι Πεντηκοστάριον.
    const vesp = buildService('vespers', buildDay(ymd(2026, 12, 6)));
    for (const b of vesp.sections.find((x) => x.id === 'lord-i-have-cried')!.blocks)
      if (b.kind === 'var' && /^Στιχηρόν [ΑΒΓΔ]΄/.test(b.label)) expect(b.ref.book, b.label).toBe('Οκτώηχος');
    // Σάββατο εσπέρας: χωρίς «Μακάριος ανήρ» (όπως στο DCS).
    expect(vesp.sections.some((x) => x.id === 'kathisma')).toBe(false);
  });
  it('το Ευαγγέλιο: κάρτα με την παραπομπή, ο ρόλος που γράφει το DCS (Όρθρος: ιερέας, Λειτουργία: διάκονος)', () => {
    const gospel = (id: 'matins' | 'liturgy') =>
      buildService(id, buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks).find((b) => b.kind === 'var' && /^Ευαγγέλιον · /.test(b.label));
    expect(gospel('matins')).toMatchObject({ role: 'I', ref: { book: 'Ευαγγέλιον' }, text: expect.stringMatching(/^Τω καιρώ εκείνω/) });
    expect(gospel('liturgy')).toMatchObject({ role: 'D', label: 'Ευαγγέλιον · Λουκ. 13:10 – 17' });
  });
  it('το προκείμενο: κάρτα με τους στίχους του, από το βιβλίο που γράφει το DCS', () => {
    const p = buildService('matins', buildDay(ymd(2026, 12, 5))).sections.flatMap((s) => s.blocks).find((b) => b.kind === 'var' && /^Προκείμενον/.test(b.label));
    expect(p).toMatchObject({ role: 'X', ref: { book: 'Μηναίον' }, text: expect.stringContaining('Στίχ. ') });
  });
  it('καμία γραμμή χωρίς ρόλο (Κυριακή: Όρθρος, Λειτουργία, Εσπερινός)', () => {
    for (const id of ['matins', 'liturgy', 'vespers'] as const)
      for (const b of buildService(id, buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks))
        if ((b.kind === 'text' || (b.kind === 'var' && b.text)) && !b.role) throw new Error(`${id}: χωρίς ρόλο: ${b.kind === 'var' ? b.label : b.text.slice(0, 50)}`);
  });
});

describe('μυστικές ευχές (όπως στο DCS)', () => {
  it('Λειτουργία: κάθε μυστική ευχή του DCS στη θέση της, μία φορά, σε όλες τις ημέρες', () => {
    const errors: string[] = [];
    for (let day = COVERAGE_FROM; day <= COVERAGE_TO; day = addDays(day, 1)) {
      const ctx = buildDay(day);
      const runs = dcsDay(ctx)?.liturgy?.secret;
      if (!runs) continue;
      const svc = buildService('liturgy', ctx);
      const got = new Map<string, number>();
      for (const b of svc.sections.flatMap((s) => s.blocks)) if (b.kind === 'text' && b.secret) got.set(b.text, (got.get(b.text) ?? 0) + 1);
      for (const r of runs)
        for (const x of r.items) {
          const text = cleanText(SECRET_TEXTS[x.p]!);
          // (Η ευχή του Αγιασμού των Θεοφανείων: η εφαρμογή δεν έχει τον Αγιασμό.)
          if (!got.has(text) && !/^Κύριε Ιησού Χριστέ, ο μονογενής Υιός/.test(text)) errors.push(`${day.toDateString()}: λείπει «${text.slice(0, 40)}»`);
        }
      for (const [text, n] of got) if (n > runs.flatMap((r) => r.items).filter((x) => cleanText(SECRET_TEXTS[x.p]!) === text).length) errors.push(`${day.toDateString()}: διπλό «${text.slice(0, 40)}»`);
    }
    expect(errors.slice(0, 20)).toEqual([]);
  }, 30_000);

  it('6 Δεκ.: η Ευχή του Α΄ Αντιφώνου πριν από το «Ότι πρέπει σοι», η κεκλιμένη κεφαλή στον Εσπερινό, όλες με ρόλο', () => {
    const lit = buildService('liturgy', buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks);
    const i = lit.findIndex((b) => b.kind === 'text' && b.secret && /^Κύριε ο Θεός ημών, ου το κράτος/.test(b.text));
    expect(lit[i + 1]).toMatchObject({ kind: 'text', text: expect.stringMatching(/^Ότι πρέπει σοι/) });
    const vesp = buildService('vespers', buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks);
    expect(vesp.find((b) => b.kind === 'text' && /^Κύριε ο Θεός ημών, ο κλίνας ουρανούς/.test(b.text))).toMatchObject({ role: 'I', secret: true });
    // Η Είσοδος: «Του Κυρίου δεηθώμεν», η Ευχή της Εισόδου, «Ευλόγησον, δέσποτα», «Ευλογημένη η είσοδος» μυστικώς (μία φορά).
    expect(vesp.filter((b) => b.kind === 'text' && b.secret && /^Του Κυρίου δεηθώμεν/.test(b.text))).toHaveLength(1);
    expect(vesp.find((b) => b.kind === 'text' && /^Ευλογημένη η είσοδος/.test(b.text))).toMatchObject({ role: 'I', secret: true });
    for (const b of [...lit, ...vesp]) if (b.kind === 'text' && b.secret) expect(b.role, b.text.slice(0, 40)).toBeTruthy();
  });

  it('τέλος του Εσπερινού (Ωρολόγιον): «Υπεραγία Θεοτόκε», «Την τιμιωτέραν», ο αναγνώστης μετά το «Δόξα σοι, Χριστέ ο Θεός»', () => {
    const end = buildService('vespers', buildDay(ymd(2026, 12, 6))).sections.at(-1)!.blocks.map((b) => (b.kind === 'var' ? b.label : b.text));
    const i = end.findIndex((t) => /^Υπεραγία Θεοτόκε/.test(t));
    expect(end[i - 1]).toBe('Αμήν.');
    expect(end[i + 1]).toMatch(/^Την τιμιωτέραν/);
    expect(end[i + 2]).toBe('Δόξα σοι, Χριστέ ο Θεός, η ελπίς ημών, δόξα σοι.');
    expect(end[i + 3]).toMatch(/^Δόξα Πατρί.*Κύριε, ευλόγησον\.$/);
  });

  it('Κύριε εκέκραξα όπως στη Σύνοψη: επικεφαλίδες ψαλμών, «Στίχοι» στον πρώτο στίχο με στιχηρό, όλοι οι στίχοι', () => {
    const kekr = (y: number, m: number, d: number) =>
      buildService('vespers', buildDay(ymd(y, m, d))).sections.find((s) => s.id === 'lord-i-have-cried')!.blocks.map((b) => (b.kind === 'var' ? '*' : b.text));
    const a = kekr(2026, 12, 6);
    expect(a[a.indexOf('Στίχοι') + 1]).toMatch(/^Εξάγαγε/);
    for (const h of ['Ψαλμός 140', 'Ψαλμός 141', 'Ψαλμός 129', 'Ψαλμός 116']) expect(a).toContain(h);
    // Έξι στιχηρά (το DCS από το «Εάν ανομίας»): οι ενδιάμεσοι στίχοι χωρίς στιχηρό.
    const b = kekr(2027, 5, 10);
    const i = b.findIndex((t) => /^Ρύσαί με/.test(t));
    expect(b.slice(i + 1, i + 8).map((t) => t.slice(0, 8))).toEqual(['Εξάγαγε ', 'Εμέ υπομ', 'Ψαλμός 1', 'Εκ βαθέω', 'Γενηθήτω', 'Στίχοι', 'Εάν ανομ']);
  });

  it('Κύριε εκέκραξα: οι στίχοι πριν από τα στιχηρά κλειστοί, οι Βασιλικοί ψαλμοί κλειστοί', () => {
    const lic = (d: number) => buildService('vespers', buildDay(ymd(2026, 12, d))).sections.find((s) => s.id === 'lord-i-have-cried')!.blocks;
    for (const [d, first] of [[6, /^Εξάγαγε/], [7, /^Εάν ανομίας/]] as const) {
      const b = lic(d);
      const i = b.findIndex((x) => x.kind === 'rubric' && x.text === 'Στίχοι');
      expect(b[i + 1]!.kind === 'text' && b[i + 1]!.text).toMatch(first);
      // Κλειστό: από το «Θου, Κύριε» ώς πριν από το «Στίχοι» (και την επικεφαλίδα του ψαλμού του, αν είναι ακριβώς πριν).
      const f = b.filter((x) => x.kind !== 'var' && x.fold);
      expect(f[0]!.kind === 'text' && f[0]!.text).toMatch(/^Θου, Κύριε/);
      expect(b.slice(0, 3).some((x) => x.kind !== 'var' && x.fold)).toBe(false);
      expect(b.slice(i).some((x) => x.kind !== 'var' && x.fold)).toBe(false);
    }
    const royal = buildService('matins', buildDay(ymd(2026, 12, 8))).sections.find((s) => s.id === 'royal-psalms')!.blocks;
    expect(royal.every((x) => x.kind !== 'var' && x.fold)).toBe(true);
  });

  it('μυστικές ευχές: κλειστές μέσα στην ακολουθία («Μυστικώς»)', () => {
    for (const id of ['vespers', 'matins', 'liturgy'] as const) {
      const b = buildService(id, buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks);
      const secret = b.filter((x) => x.kind === 'text' && x.secret);
      expect(secret.length).toBeGreaterThan(0);
      expect(secret.every((x) => x.kind === 'text' && /^Μυστικώς/.test(x.fold ?? ''))).toBe(true);
    }
  });

  it('επαναλήψεις μία φορά με «(n)»· ό,τι δε γίνεται δε φαίνεται', () => {
    const texts = (id: 'vespers' | 'matins' | 'compline', y: number, m: number, d: number) =>
      buildService(id, buildDay(ymd(y, m, d))).sections.flatMap((s) => s.blocks).map((b) => b.text ?? '');
    const all = [...texts('vespers', 2026, 11, 2), ...texts('matins', 2026, 12, 6), ...texts('compline', 2026, 12, 7)];
    expect(all.some((t) => /Κύριε, ελέησον\. Κύριε, ελέησον\./.test(t))).toBe(false);
    expect(all.some((t) => /\((τρις|δις|ιβ΄|μ΄|γ΄)\)/.test(t))).toBe(false);
    // Χωρίς το μουσικό αστεράκι των βιβλίων.
    expect(all.some((t) => t.includes(' * '))).toBe(false);
    // Το προκείμενο: μία φορά με «(2)», όχι γραμμένο δύο φορές.
    const v = texts('vespers', 2026, 11, 2);
    expect(v.find((t) => t.startsWith('Ιδού δη ευλογείτε τον Κύριον'))).toBe(
      'Ιδού δη ευλογείτε τον Κύριον, πάντες οι δούλοι Κυρίου. (2)\nΣτίχ. Οι εστώτες εν οίκω Κυρίου, εν αυλαίς οίκου Θεού ημών.\nΙδού δη ευλογείτε τον Κύριον, πάντες οι δούλοι Κυρίου.',
    );
    // Κυριακή εσπέρας: καμία ενότητα «Κάθισμα» μόνο για να πει ότι δε στιχολογείται.
    expect(buildService('vespers', buildDay(ymd(2026, 12, 7))).sections.some((s) => s.id === 'kathisma')).toBe(false);
    // Η Ευχή του Αγίου Εφραίμ: η οδηγία των 12 μετανοιών ανάμεσα στα δύο «Ναι, Κύριε βασιλεύ».
    const e = buildService('compline', buildDay(ymd(2027, 3, 16))).sections.flatMap((s) => s.blocks);
    const i = e.findIndex((b) => b.kind === 'text' && /^Ναι, Κύριε βασιλεύ/.test(b.text));
    expect(e[i + 1]).toMatchObject({ kind: 'rubric', text: expect.stringMatching(/12 μετανοίας/) });
  });

  it('Αρτοκλασία: κλειστή στον Μέγα Εσπερινό, μετά τα απολυτίκια, πριν από το «Σοφία»', () => {
    const all = (d: number) => buildService('vespers', buildDay(ymd(2026, 12, d))).sections.flatMap((s) => s.blocks);
    const b = all(6);
    const i = b.findIndex((x) => x.kind !== 'var' && x.fold === 'Αρτοκλασία');
    expect(i).toBeGreaterThan(0);
    const end = b.findIndex((x, k) => k > i && !(x.kind !== 'var' && x.fold));
    expect(b[end]!.kind === 'text' && b[end]!.text).toBe('Σοφία.');
    expect(b.slice(i, end).some((x) => x.kind === 'text' && /^Πλούσιοι επτώχευσαν/.test(x.text))).toBe(true);
    // Οδηγίες για τους πιστούς: στο θυμίαμα και στην ευλογία.
    expect(b[i]!.kind !== 'var' && b[i]!.tip?.text).toMatch(/θυμιάζει/);
    expect(b.slice(i, end).some((x) => x.kind === 'text' && /^Ευλογία Κυρίου/.test(x.text) && /σκύβουμε/.test(x.tip?.text ?? ''))).toBe(true);
    // Καθημερινή: χωρίς Αρτοκλασία.
    expect(all(7).some((x) => x.kind !== 'var' && x.fold === 'Αρτοκλασία')).toBe(false);
  });

  it('Αίνοι όπως στη Σύνοψη: «Πάσα πνοή», «Στίχοι» και μόνο οι στίχοι των στιχηρών (και τη Μεγάλη Εβδομάδα)', () => {
    const lauds = (y: number, m: number, d: number) =>
      buildService('matins', buildDay(ymd(y, m, d))).sections.find((s) => s.id === 'lauds')!.blocks.map((b) => (b.kind === 'var' ? '*' : b.text));
    const a = lauds(2026, 12, 6);
    expect(a.some((t) => /^Ψαλμός 14/.test(t))).toBe(false);
    expect(a[a.indexOf('Στίχοι') + 1]).toMatch(/^Του ποιήσαι εν αυτοίς/);
    // Οι υπόλοιποι στίχοι κλειστοί, ανάμεσα στο «Αινείτε αυτόν, πάντες οι άγγελοι» και το «Στίχοι».
    const blocks = buildService('matins', buildDay(ymd(2026, 12, 6))).sections.find((s) => s.id === 'lauds')!.blocks;
    const folded = blocks.filter((b) => b.kind !== 'var' && b.fold);
    expect(folded).toHaveLength(20);
    expect(folded[0]!.kind === 'text' && folded[0]!.text).toMatch(/^Αινείτε αυτόν ήλιος/);
    expect(blocks.findIndex((b) => b.kind !== 'var' && !!b.fold)).toBe(2);
    // Μεγάλη Δευτέρα: εις δ΄, από το «Αινείτε αυτόν επί ταις δυναστείαις».
    const b = lauds(2027, 4, 26);
    expect(b[b.indexOf('Στίχοι') + 1]).toMatch(/^Αινείτε αυτόν επί ταις δυναστείαις/);
    expect(b.some((t) => /^Άσατε τω Κυρίω/.test(t))).toBe(false);
    // Κανένας στίχος δύο φορές (και όπου οι ψαλμοί είναι ολόκληροι σε ένα κείμενο).
    for (const [m, d] of [[12, 8], [12, 9], [12, 6]] as const) {
      const ps = lauds(2026, m, d).filter((t) => t !== '*' && !/^(Ψαλμός|Στίχοι|Δόξα|Και νυν)/.test(t));
      expect(new Set(ps).size).toBe(ps.length);
    }
  });

  it('ελληνικά κείμενα: ευχές λυχνικού και εωθινές μυστικώς, Εκτενής, «Βασιλεύ ουράνιε» όπως στη Σύνοψη, χωρίς μνημόσυνα της Αμερικής', () => {
    const day = buildDay(ymd(2026, 12, 6));
    const all = (id: 'vespers' | 'matins' | 'liturgy') => buildService(id, day).sections.flatMap((s) => s.blocks);
    const ves = all('vespers');
    const ps103 = ves.findIndex((b) => b.kind === 'rubric' && /Ψαλμός 103/.test(b.text));
    expect(ves.slice(ps103 - 7, ps103).every((b) => b.kind === 'text' && b.secret && b.role === 'I')).toBe(true);
    const mat = all('matins');
    expect(mat.filter((b) => b.kind === 'text' && b.secret && /^(Ευχαριστούμεν σοι, Κύριε, ο Θεός ημών, τω εξαναστήσαντι|Αινούμεν, υμνούμεν)/.test(b.text))).toHaveLength(2);
    // Όπως στη Σύνοψη: ο Όρθρος χωρίς «Βασιλεύ ουράνιε», το Απόδειπνο με· τέλος του Εξαψάλμου «Η ελπίς ημών…».
    expect(mat.some((b) => b.kind === 'text' && /^Βασιλεύ ουράνιε/.test(b.text))).toBe(false);
    expect(mat.some((b) => b.kind === 'text' && b.text === 'Η ελπίς ημών, Κύριε, δόξα σοι.')).toBe(true);
    const com = buildService('compline', buildDay(ymd(2026, 12, 7))).sections.flatMap((s) => s.blocks);
    expect(com.some((b) => b.kind === 'text' && /^Βασιλεύ ουράνιε/.test(b.text))).toBe(true);
    // Η Εκτενής μία φορά (το DCS την αρχίζει με «Είπωμεν πάντες»).
    expect(all('vespers').filter((b) => b.kind === 'text' && /^Είπωμεν πάντες/.test(b.text)).length).toBeLessThanOrEqual(1);
    expect(buildService('vespers', buildDay(ymd(2026, 12, 5))).sections.flatMap((s) => s.blocks).filter((b) => b.kind === 'text' && /^Είπωμεν πάντες/.test(b.text))).toHaveLength(1);
    const lit = all('liturgy').map((b) => (b.kind === 'text' ? b.text : ''));
    expect(lit).toContain('Έτι δεόμεθα υπέρ των αδελφών ημών των ιερέων, ιερομονάχων, ιεροδιακόνων και μοναχών και πάσης της εν Χριστώ ημών αδελφότητος.');
    expect(lit.some((t) => /ευσεβούς ημών έθνους/.test(t) && /^Έτι/.test(t))).toBe(false);
    expect(lit.some((t) => /Κωνσταντινουπόλεως|Αρχιεπισκοπής|Προέδρου/.test(t))).toBe(false);
    // Πασχαλινή περίοδος: χωρίς «Βασιλεύ ουράνιε» και στο Απόδειπνο.
    const pasch = buildService('compline', buildDay(ymd(2027, 5, 17))).sections.flatMap((s) => s.blocks);
    expect(pasch.some((b) => b.kind === 'text' && /^Βασιλεύ ουράνιε/.test(b.text))).toBe(false);
  });
});
