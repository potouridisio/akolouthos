import { describe, expect, it } from 'vitest';
import type { Block, Service, ServiceId } from '../data/types';
import { addDays, orthodoxPascha, ymd } from '../calendar';
import { CHURCHES } from '../data/churches';
import { DAY_TEXTS, type DayTexts } from '../data/days';
import { COVERAGE_FROM, COVERAGE_TO } from '../lib/coverage';
import { loose, looseEquals, looseStarts, unaccented } from '../lib/greek';
import { isoDate } from '../lib/route';
import { PATRON_DAYS } from '../data/patron';
import { splitParts } from './split';
import {
  shortMemory,
  splitMemories,
  SERVICE_ORDER,
  apolytikiaPicks,
  buildDay,
  buildService,
  dismissalText,
  kontakionPick,
  liturgicalDate,
  matchChurchFeast,
  celebratedAt,
  nextService,
  forDisplay,
  nextServiceAt,
  serviceForTime,
  servicesOn,
} from './index';

const nikolaos = CHURCHES.find((c) => c.id === 'saint-nicholas-piraeus')!;

function stichCount(service: Service, sectionId: string): number {
  const s = service.sections.find((x) => x.id === sectionId);
  const blocks = s?.blocks ?? [];
  const end = blocks.findIndex((b) => b.kind === 'text' && loose(/^Δόξα Πατρί/).test(b.text));
  // Τα στιχηρά: οι ύμνοι πριν από το «Δόξα» (οποιαδήποτε ετικέτα: του βιβλίου ή του αρχικού κειμένου).
  return (end < 0 ? blocks : blocks.slice(0, end)).filter((b) => b.kind === 'var').length;
}

describe('Μακάριος ανήρ', () => {
  const kathisma = (y: number, m: number, d: number) => buildService('vespers', buildDay(ymd(y, m, d))).sections.find((s) => s.id === 'kathisma');

  it('κλειστό, με τη μικρή συναπτή ανοιχτή', () => {
    for (const [d, fold] of [[kathisma(2026, 11, 30), 'Ψαλμοί 1 έως 3'], [kathisma(2026, 11, 29), 'Ψαλμοί 1 έως 8']] as const) {
      expect(d?.blocks[0]).toMatchObject({ kind: 'var', fold });
      expect(d?.blocks.slice(1).some((b) => b.kind !== 'choice' && b.fold)).toBe(false);
    }
  });

  it('δε στιχολογείται όπου το ορίζουν τα Δίπτυχα και το Τυπικό', () => {
    const none = [[2026, 12, 26], [2026, 12, 31], [2027, 1, 7], [2027, 1, 14], [2027, 3, 15], [2027, 3, 22], [2027, 3, 25], [2027, 3, 26], [2027, 4, 26], [2027, 5, 26], [2027, 6, 2], [2027, 6, 10], [2027, 6, 11], [2027, 6, 18], [2027, 6, 20], [2027, 6, 21]] as const;
    for (const [y, m, d] of none) expect(kathisma(y, m, d), `${d}/${m}/${y}`).toBeUndefined();
    const some = [[2026, 11, 9], [2026, 12, 9], [2027, 1, 1], [2027, 1, 18], [2027, 2, 2], [2027, 4, 25], [2027, 5, 9], [2027, 6, 29]] as const;
    for (const [y, m, d] of some) expect(kathisma(y, m, d), `${d}/${m}/${y}`).toBeDefined();
  });
});

describe('Στίχοι των αποστίχων', () => {
  it('ολόκληροι, όπως στο Μηναίο: «Εκ γαστρός… κατά την τάξιν Μελχισεδέκ» (26–31/12)', () => {
    for (const d of [26, 28, 29, 30, 31]) {
      const blocks = buildService('vespers', buildDay(ymd(2026, 12, d))).sections.flatMap((s) => s.blocks);
      const verse = blocks.find((b) => b.kind === 'text' && loose(/^Εκ γαστρός προ εωσφόρου/).test(b.text));
      expect(verse?.text, `${d}/12`).toMatch(loose(/κατά την τάξιν Μελχισεδέκ/));
    }
  });
});

describe('Στίχοι Τριωδίου και Πεντηκοσταρίου', () => {
  const verses = (id: 'vespers' | 'matins', m: number, d: number) =>
    buildService(id, buildDay(ymd(2027, m, d))).sections.flatMap((s) => s.blocks).flatMap((b) => (b.kind === 'text' || b.kind === 'var' ? [(b.text ?? '').replaceAll('\n', ' ')] : []));

  it('προκείμενα του Όρθρου ολόκληρα: β΄, δ΄ και πλ. β΄ ήχος', () => {
    expect(verses('matins', 5, 16).some((t) => loose(/επί σοι ήλπισα.*και ρύσαί με/).test(t))).toBe(true);
    expect(verses('matins', 5, 30).some((t) => loose(/εν τοις ωσίν ημών ηκούσαμεν.*εν ημέραις αρχαίαις/).test(t))).toBe(true);
    expect(verses('matins', 6, 13).some((t) => loose(/Ο ποιμαίνων τον Ισραήλ.*τον Ιωσήφ/).test(t))).toBe(true);
  });

  it('εβδομάδα του Θωμά: «Επαίνει, Ιερουσαλήμ» και «Ότι ενίσχυσε» στα απόστιχα των Αίνων (11–14/5)', () => {
    for (const d of [11, 12, 13, 14]) {
      const all = verses('matins', 5, d);
      expect(all.some((t) => loose(/^Επαίνει, Ιερουσαλήμ/).test(t)), `${d}/5`).toBe(true);
      expect(all.some((t) => loose(/^Ότι ενίσχυσε τους μοχλούς/).test(t)), `${d}/5`).toBe(true);
    }
  });
});

describe('Σειρά απολυτικίων', () => {
  it('Κυριακή: αναστάσιμο πρώτο, του Ναού τελευταίο στη Λειτουργία· στον Εσπερινό χωρίς του Ναού (όπως στο αρχικό κείμενο)', () => {
    const ctx = buildDay(ymd(2026, 11, 29), { church: nikolaos });
    const labels = apolytikiaPicks(ctx, 'liturgy').map((p) => p.label);
    expect(apolytikiaPicks(ctx, 'liturgy')[0]?.hymn.text).toMatch(loose(/Του λίθου σφραγισθέντος/));
    expect(labels.at(-1)).toBe('Απολυτίκιον του Ναού');
    // Το αρχικό κείμενο γράφει «Ψάλλεται το Απολυτίκιον του Ναού» μόνο στη Λειτουργία, ποτέ στον Εσπερινό και τον Όρθρο.
    for (const id of ['vespers', 'matins'] as const) {
      expect(apolytikiaPicks(ctx, id).some((p) => p.source === 'church')).toBe(false);
      expect(buildService(id, ctx).sections.flatMap((s) => s.blocks).some((b) => b.kind === 'var' && loose(/του Ναού/).test(b.label))).toBe(false);
    }
  });

  it('Κυριακή με Άγιο χωρίς δοξαστικό: μόνο το αναστάσιμο και το θεοτοκίο του (φυλλάδα 29 Νοε. 2026)', () => {
    const ctx = buildDay(ymd(2026, 11, 29));
    expect(apolytikiaPicks(ctx, 'matins').map((p) => p.source)).toEqual(['resurrection']);
    const blocks = buildService('matins', ctx).sections.find((s) => s.id === 'god-is-the-lord')!.blocks;
    const th = blocks.find((b) => b.kind === 'var' && b.label.startsWith('Θεοτοκίον'));
    expect(th && th.kind === 'var' && th.text).toMatch(loose(/Του Γαβριήλ/));
  });

  it('Κυριακή με Άγιο που δοξολογείται: αναστάσιμο, «Δόξα» του Αγίου, θεοτοκίο στον ήχο του (8 Νοε. 2026)', () => {
    const ctx = buildDay(ymd(2026, 11, 8));
    const blocks = buildService('vespers', ctx).sections.find((s) => s.id === 'apolytikia')!.blocks;
    const i = blocks.findIndex((b) => b.kind === 'var' && loose(/Αρχιστράτηγοι/).test(b.text ?? ''));
    expect(i).toBeGreaterThan(0);
    expect(blocks[i - 1]?.kind === 'text' ? blocks[i - 1]?.text : '').toMatch(loose(/^Δόξα/));
    const th = blocks.find((b) => b.kind === 'var' && b.label.startsWith('Θεοτοκίον'));
    expect(th && th.kind === 'var' && th.text).toMatch(loose(/Το απ᾽ αιώνος/));
  });

  it('Μεθέορτα: το της εορτής στο «Και νυν», χωρίς θεοτοκίο (22 Νοε. Κυριακή, 25 Νοε. απόδοση)', () => {
    for (const d of [ymd(2026, 11, 22), ymd(2026, 11, 25)]) {
      const blocks = buildService('vespers', buildDay(d)).sections.find((s) => s.id === 'apolytikia')!.blocks.filter((b) => b.kind === 'var');
      expect(blocks.some((b) => b.kind === 'var' && b.label.startsWith('Θεοτοκίον'))).toBe(false);
      expect(blocks.some((b) => b.kind === 'var' && looseStarts(b.text, 'Σήμερον της ευδοκίας'))).toBe(true);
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


  it('Δύο Άγιοι: και τα δύο απολυτίκια, θεοτοκίο των απολυτικίων στον ήχο του τελευταίου (4 Δεκ., του Μηναίου)', () => {
    const ctx = buildDay(ymd(2026, 12, 4));
    const picks = apolytikiaPicks(ctx, 'vespers');
    expect(picks.map((p) => unaccented(p.hymn.text ?? '').slice(0, 12))).toEqual(['Βαρβάραν την', 'Ορθοδοξίας ο'].map(unaccented));
    const blocks = buildService('vespers', ctx, { variant: 'menaion' }).sections.find((s) => s.id === 'apolytikia')!.blocks;
    const th = blocks.find((b) => b.kind === 'var' && b.label.startsWith('Θεοτοκίον'));
    expect(th && th.kind === 'var' && th.text).toMatch(loose(/Ο δι᾽ ημάς γεννηθείς/));
  });
});

describe('Αριθμός στιχηρών στον Ψαλμό 140 (όπως στο αρχικό κείμενο)', () => {
  it('Σάββατο εσπέρας: 10', () => {
    expect(stichCount(buildService('vespers', buildDay(ymd(2026, 11, 29))), 'lord-i-have-cried')).toBe(10);
  });
  it('Εορτή (Εισόδια): 6 όπως στο αρχικό κείμενο', () => {
    expect(stichCount(buildService('vespers', buildDay(ymd(2026, 11, 21))), 'lord-i-have-cried')).toBe(6);
  });
  it('Αγίου Ανδρέα: αναγνώσματα με κείμενο (όπως στο αρχικό κείμενο), απόστιχα με στίχους', () => {
    const s = buildService('vespers', buildDay(ymd(2026, 11, 30)));
    const sec = (id: string) => s.sections.find((x) => x.id === id);
    // Τα αναγνώσματα: κάρτες (μεταβλητά), με τον αναγνώστη.
    const rd = sec('readings')!.blocks.filter((b) => b.kind === 'var' && loose(/^Ανάγνωσμα/).test(b.label) && b.role === 'An' && (b.text ?? '').length > 200);
    expect(rd).toHaveLength(3);
    const ap = sec('aposticha')!.blocks;
    expect(ap.some((b) => b.kind === 'text' && looseStarts(b.text, 'Εις πάσαν την γην'))).toBe(true);
    expect(ap.some((b) => b.kind === 'var' && looseStarts(b.text, 'Χαίροις ο λογικός ουρανός'))).toBe(true);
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
    expect(k.hymn.text).toMatch(loose(/Η Παρθένος σήμερον/));
  });
  it('του Αγίου', () => {
    expect(kontakionPick(buildDay(ymd(2026, 10, 26))).source).toBe('saint');
  });
});

describe('Εσπερινός μετά από Εσπερινή Λειτουργία', () => {
  it('Χριστούγεννα, Θεοφάνεια, Μ. Παρασκευή, Πάσχα: χωρίς χωριστό Εσπερινό· η Σύναξη της Θεοτόκου με Εσπερινό', () => {
    for (const d of ['2026-12-25', '2027-01-06', '2027-04-30', '2027-05-02']) {
      const v = buildService('vespers', buildDay(new Date(`${d}T12:00:00`)));
      expect(v.sections.map((s) => s.id), d).toEqual(['no-vespers']);
    }
    const synaxis = buildService('vespers', buildDay(new Date('2026-12-26T12:00:00')));
    expect(synaxis.sections.length).toBeGreaterThan(3);
  });
});

describe('Απόλυσις', () => {
  it('Κυριακή: «Ο αναστάς εκ νεκρών», Ναός, Χρυσόστομος στη Λειτουργία', () => {
    const txt = dismissalText(buildDay(ymd(2026, 11, 29), { church: nikolaos }), 'liturgy');
    expect(looseStarts(txt, 'Ο αναστάς εκ νεκρών')).toBe(true);
    expect(txt).toMatch(loose(/Νικολάου/));
    expect(txt).toMatch(loose(/Χρυσοστόμου/));
  });
  it('Ναός με τρεις Αγίους: απολυτίκια και απόλυση για όλους, με τη σειρά τους', () => {
    const church = { id: 'two', name: 'Ι.Ν. Αγίου Γεωργίου', feastId: '04-23-george', otherFeastIds: ['02-10-charalambos', '12-06-nicholas'] };
    const ctx = buildDay(ymd(2026, 12, 3), { church });
    const labels = apolytikiaPicks(ctx, 'liturgy').map((p) => p.label).filter((l) => l.includes('του Ναού'));
    expect(labels).toEqual(['Απολυτίκιον του Ναού', 'Απολυτίκιον του Ναού (β΄ Αγίου)', 'Απολυτίκιον του Ναού (γ΄ Αγίου)']);
    const txt = dismissalText(ctx, 'vespers');
    expect(txt.search(loose(/Χαραλάμπους/))).toBeGreaterThan(txt.search(loose(/Γεωργίου/)));
    expect(txt.search(loose(/Νικολάου/))).toBeGreaterThan(txt.search(loose(/Χαραλάμπους/)));
  });
  it('Χριστούγεννα: ειδική αρχή', () => {
    expect(looseStarts(dismissalText(buildDay(ymd(2026, 12, 25)), 'vespers'), 'Ο εν σπηλαίω γεννηθείς')).toBe(true);
    // Κυριακή μέσα στην εορτή: και το αναστάσιμο· όχι όταν η ίδια η Δεσποτική εορτή πέφτει Κυριακή, ούτε τις καθημερινές.
    const start = (y: number, m: number, d: number) => dismissalText(buildDay(ymd(y, m, d)), 'vespers').split(loose(/, ταις πρεσβείαις/))[0]!;
    expect(start(2026, 12, 27)).toMatch(loose(/^Ο εν σπηλαίω .* σωτηρίαν, και αναστάς εκ νεκρών, Χριστός ο αληθινός Θεός ημών$/));
    for (const [y, m, d] of [[2026, 1, 11], [2026, 2, 8], [2026, 8, 9], [2027, 1, 10], [2027, 2, 7], [2027, 8, 8]] as const) {
      expect(start(y, m, d)).toMatch(loose(/^Ο εν .*, και αναστάς εκ νεκρών, Χριστός/));
    }
    for (const [y, m, d] of [[2026, 12, 28], [2027, 3, 25], [2022, 12, 25], [2026, 4, 5], [2026, 5, 31]] as const) {
      expect(start(y, m, d)).not.toMatch(loose(/αναστάς/));
    }
    expect(start(2026, 5, 24)).toMatch(loose(/^Ο αναστάς εκ νεκρών και εν δόξη αναληφθείς/));
    expect(start(2027, 3, 25)).toMatch(loose(/^Ο δι᾽ ημάς τους ανθρώπους/));
  });
  it('Άγιος της ημέρας', () => {
    expect(dismissalText(buildDay(ymd(2026, 11, 30)), 'matins')).toMatch(loose(/Ανδρέου του Πρωτοκλήτου, ου και την μνήμην/));
  });
  it('Θεοφάνεια: ο Μέγας Αγιασμός μετά την Οπισθάμβωνο, πριν από το «Είη το όνομα»', () => {
    const s = buildService('liturgy', buildDay(ymd(2027, 1, 6))).sections;
    const i = s.findIndex((x) => x.id === 'great-blessing');
    expect(i).toBeGreaterThan(0);
    expect(s[i - 1]!.id).toBe('ambo-prayer');
    const txt = s[i]!.blocks.map((b) => ('text' in b ? b.text : '')).join('\n');
    expect(txt).toMatch(loose(/Μέγας ει, Κύριε/));
    expect(txt).not.toContain('Προεόρτιον');
    expect(s[i + 1]!.blocks[0]).toMatchObject({ text: expect.stringMatching(loose(/^Είη το όνομα/)) });
    expect(buildService('liturgy', buildDay(ymd(2027, 1, 7))).sections.some((x) => x.id === 'great-blessing')).toBe(false);
  });
  it('Εσπερινή Λειτουργία των Παραμονών: η αρχή της εορτής (Δίπτυχα 2026, 24 Δεκ.)', () => {
    const last = (d: Date) => buildService('liturgy', buildDay(d)).sections.flatMap((s) => s.blocks).filter((b) => b.kind === 'var' && b.label === 'Απόλυσις').at(-1);
    expect(looseStarts(last(ymd(2026, 12, 24))?.text, 'Ο εν σπηλαίω γεννηθείς')).toBe(true);
    expect(looseStarts(last(ymd(2027, 1, 5))?.text, 'Ο εν Ιορδάνη')).toBe(true);
  });
});

describe('Ώρα και λειτουργική ημέρα', () => {
  it('αυτόματη ακολουθία', () => {
    expect(serviceForTime(new Date(2026, 10, 30, 6, 0))).toBe('matins');
    expect(serviceForTime(new Date(2026, 10, 30, 8, 45))).toBe('liturgy');
    expect(serviceForTime(new Date(2026, 10, 29, 8, 45))).toBe('matins'); // Κυριακή έως 09:00
    expect(serviceForTime(new Date(2026, 10, 30, 12, 59))).toBe('liturgy');
    expect(serviceForTime(new Date(2026, 10, 30, 17, 0))).toBe('vespers');
    expect(serviceForTime(new Date(2026, 10, 30, 21, 0))).toBe('vespers');
    expect(serviceForTime(new Date(2026, 10, 30, 2, 0))).toBe('matins');
  });
  it('το «Τώρα» στο Απόδειπνο μόνο τα βράδια που τελείται στην ενορία', () => {
    const at = (m: number, d: number, h = 21) => celebratedAt(new Date(2027, m - 1, d, h, 0));
    // Εκτός Σαρακοστής, και τη νύχτα: τίποτα. Το απόγευμα ο Εσπερινός, όπως πάντα.
    expect(at(1, 20)).toBeNull();
    expect(at(1, 21, 2)).toBeNull();
    expect(at(1, 20, 18)).toBe('vespers');
    // Καθαρά Δευτέρα 15/3, Χαιρετισμοί 19/3 (και μετά τα μεσάνυχτα), Μέγας Κανών 14/4, παραμονή Λαζάρου 23/4.
    for (const [m, d] of [[3, 15], [3, 18], [3, 19], [3, 25], [4, 14], [4, 23]] as const) expect(at(m, d)).toBe('compline');
    expect(at(3, 20, 1)).toBe('compline');
    // Κυριακή της Τυρινής, Σάββατο, Κυριακή, παραμονή Ευαγγελισμού, Μ. Εβδομάδα, Διακαινήσιμος.
    for (const [m, d] of [[3, 14], [3, 20], [3, 21], [3, 24], [4, 24], [4, 26], [4, 28], [5, 3]] as const) expect(at(m, d)).toBeNull();
  });
  it('25/3 εσπέρας: Μικρό Απόδειπνο λόγω της εορτής, με το κοντάκιό της (Δίπτυχα 2027, σ. 141)', () => {
    const c = buildService('compline', buildDay(ymd(2027, 3, 26)));
    expect(c.title).toBe('Μικρό Απόδειπνο');
    const k = c.sections.flatMap((s) => s.blocks).find((b) => b.kind === 'var' && b.label.startsWith('Κοντάκιον'));
    expect(looseStarts(k?.kind === 'var' ? k.text : undefined, 'Τη υπερμάχω')).toBe(true);
    expect(buildService('compline', buildDay(ymd(2027, 3, 24))).title).toBe('Μέγα Απόδειπνο');
  });
  it('συνέχειες: μόνο όσες συνάπτει το Τυπικό', () => {
    const next = (id: 'matins' | 'hours' | 'liturgy' | 'vespers' | 'compline', m: number, d: number, y = 2027) => nextService(id, buildDay(ymd(y, m, d)));
    // Παραμονή Χριστουγέννων.
    expect(next('matins', 12, 24, 2026)).toBe('hours');
    expect(next('hours', 12, 24, 2026)).toBe('liturgy');
    // Μ. Παρασκευή: ο Όρθρος (το προηγούμενο βράδυ) χωρίς συνέχεια, οι Ώρες στην Αποκαθήλωση.
    expect(next('matins', 4, 30)).toBeNull();
    expect(next('hours', 4, 30)).toBe('vespers');
    // Πεντηκοστή: η Γονυκλισία. Άλλη Κυριακή: τίποτα.
    expect(next('liturgy', 6, 20)).toBe('vespers');
    expect(next('liturgy', 6, 13)).toBeNull();
    // Παράκληση: 1, 4, 13/8 το βράδυ, όχι 31/7, 5/8, Σάββατο 7/8, 14/8. (Λειτουργική ημέρα: η επόμενη.)
    for (const d of [2, 5, 14]) expect(next('vespers', 8, d)).toBe('paraklesis');
    for (const d of [1, 6, 8, 15]) expect(next('vespers', 8, d)).toBeNull();
    expect(next('vespers', 3, 16)).toBeNull();
    expect(next('compline', 3, 16)).toBeNull();
  });
  it('η Παράκληση αρχίζει αμέσως μετά το «Νυν απολύεις»', () => {
    // (28/6: το «Νυν απολύεις» μόνο του σε ενότητα. 3/8: μαζί με το Τρισάγιο.)
    for (const [m, d] of [[6, 28], [8, 3]] as const) {
      const s = forDisplay(buildService('vespers', buildDay(ymd(2027, m, d))));
      const at = nextServiceAt(s, 'paraklesis')!;
      const before = s.sections[at.si]!.blocks[at.bi - 1]!;
      expect(before.kind === 'text' && looseStarts(before.text, 'Νυν απολύεις')).toBe(true);
    }
  });
  it('το «Τώρα» στην Παράκληση 1–13 Αυγούστου, όχι Σάββατο ούτε 5/8', () => {
    const at = (d: number) => celebratedAt(new Date(2027, 7, d, 19, 0));
    for (const d of [1, 4, 6, 13]) expect(at(d)).toBe('paraklesis');
    for (const d of [5, 7, 14, 15]) expect(at(d)).toBe('vespers');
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
      if (b.kind === 'text' || b.kind === 'rubric' || b.kind === 'choice') {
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
    it('όλες οι ημέρες της κάλυψης του αρχικού κειμένου: χωρίς σφάλμα, «undefined» ή κενό', () => {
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
    }, 60_000);
  }

  it('Πάσχα: Όρθρος του Πάσχα, «Όσοι εις Χριστόν», «Ο Άγγελος εβόα»', () => {
    const ctx = buildDay(orthodoxPascha(2027));
    expect(JSON.stringify(buildService('matins', ctx))).toMatch(loose(/Χριστός ανέστη/));
    const lit = buildService('liturgy', ctx);
    expect(lit.sections.find((s) => s.id === 'trisagion')!.title).toContain('Όσοι εις Χριστόν');
    const ana = lit.sections.find((s) => s.id === 'anaphora')!.blocks;
    expect(JSON.stringify(ana)).toMatch(loose(/Ο [ΑΆ]γγελος εβόα/));
    expect(buildService('compline', buildDay(addDays(orthodoxPascha(2027), 2))).title).toBe('Απόδειπνο του Πάσχα');
  });
  it('Εσπερινός του Πεντηκοσταρίου (όπως στο αρχικό κείμενο): Διακαινήσιμος με το «Δόξα τη αγία», μετά «Χριστός ανέστη» αντί του «Δεύτε προσκυνήσωμεν»', () => {
    const start = (d: Date) => buildService('vespers', buildDay(d)).sections;
    const bright = start(ymd(2027, 5, 4));
    expect(JSON.stringify(bright[0])).toMatch(loose(/Δόξα τη αγία και ομοουσίω/));
    expect(bright.some((s) => s.id === 'kathisma')).toBe(false);
    const after = JSON.stringify(start(ymd(2027, 5, 12))[0]);
    expect(after).toMatch(loose(/Χριστός ανέστη εκ νεκρών/));
    expect(after).not.toMatch(loose(/Δεύτε προσκυνήσωμεν/));
    expect(JSON.stringify(start(ymd(2026, 12, 6))[0])).toMatch(loose(/Δεύτε προσκυνήσωμεν/));
  });
  it('Λειτουργία του Μ. Βασιλείου: οι λόγοι της Συστάσεως, όπως στο αρχικό κείμενο', () => {
    const ana = (d: Date) => JSON.stringify(buildService('liturgy', buildDay(d)).sections.find((s) => s.id === 'anaphora'));
    expect(ana(ymd(2027, 3, 21))).toMatch(loose(/Έδωκε τοις αγίοις αυτού μαθηταίς και αποστόλοις, ειπών· Λάβετε, φάγετε/));
    expect(ana(ymd(2027, 3, 14))).not.toMatch(loose(/Έδωκε τοις αγίοις αυτού μαθηταίς/));
  });
  it('Προηγιασμένη: οι δεήσεις των φωτιζομένων από την Τετάρτη της Μεσονηστίμου', () => {
    const cat = (d: Date) => JSON.stringify(buildService('vespers', buildDay(d)).sections.find((s) => s.id === 'catechumens') ?? null);
    expect(cat(ymd(2027, 4, 1))).not.toMatch(loose(/προς το φώτισμα/));
    expect(cat(ymd(2027, 4, 8))).toMatch(loose(/Οι προς το φώτισμα, τας κεφαλάς υμών/));
  });
  it('Όσιος Αλέξιος (17/3 εσπέρας): στον Ναό του, Είσοδος με το Ευαγγέλιο, Απόστολος και Ευαγγέλιο στην Προηγιασμένη', () => {
    const day = ymd(2027, 3, 18);
    const build = (o: Parameters<typeof buildService>[2], church?: string) =>
      buildService('vespers', church ? buildDay(day, { church: { ...nikolaos, name: church } }) : buildDay(day), o);
    const [men, own] = [build({}), build({ variant: 'panegyric' })];
    const all = (sv: typeof men) => JSON.stringify(sv.sections);
    expect(men.title).toBe('Εσπερινός (Προηγιασμένη)');
    expect(all(men)).not.toMatch(/δευτεροπρώτ/);
    expect(all(own)).toMatch(/Ἐγένετο δὲ ἐν σαββάτῳ δευτεροπρώτῳ/);
    expect(all(own)).toMatch(/Ἀδελφοί, πείθεσθε τοῖς ἡγουμένοις/);
    expect(all(own)).toMatch(/Είσοδος μετά του Ευαγγελίου/);
    const choice = (sv: typeof men) => sv.sections.flatMap((s) => s.blocks).find((b) => b.kind === 'choice');
    expect(choice(men)).toMatchObject({ value: 'menaion', options: [{ label: 'Της ημέρας' }, { label: 'Ναός Οσίου Αλεξίου' }] });
    // Στον Ναό του προεπιλεγμένο.
    expect(choice(build({}, 'Όσιος Αλέξιος'))).toMatchObject({ value: 'panegyric' });
    // Η επόμενη Προηγιασμένη χωρίς επιλογή.
    expect(choice(buildService('vespers', buildDay(ymd(2027, 3, 20))))).toBeUndefined();
  });
  it('Προηγιασμένη στη Λειτουργία: όπου ο Εσπερινός της ημέρας είναι με Προηγιασμένη (Τυπικόν 2021)', () => {
    const note = (d: Date) => buildService('liturgy', buildDay(d)).sections[0]!.blocks[0]!.text ?? '';
    // Τετάρτη 17/3: ναι· Τετάρτη 24/3, παραμονή του Ευαγγελισμού: «σήμερον δὲν τελεῖται προηγιασμένη».
    expect(note(ymd(2027, 3, 17))).toMatch(/Λειτουργία των Προηγιασμένων/);
    expect(note(ymd(2027, 3, 24))).not.toMatch(/Προηγιασμένων/);
    // Πέμπτη του Μεγάλου Κανόνος (15/4): και τότε.
    expect(note(ymd(2027, 4, 15))).toMatch(/Λειτουργία των Προηγιασμένων/);
    expect(buildService('vespers', buildDay(ymd(2027, 4, 16))).title).toBe('Εσπερινός (Προηγιασμένη)');
  });
  it('Απόδειπνο: Μέγα και τη Μ. Δευτέρα εσπέρας (με τα τριώδια), Ευαγγέλιο την Καθαρά Εβδομάδα, όπως στο αρχικό κείμενο', () => {
    const holy = buildService('compline', buildDay(ymd(2027, 4, 27)));
    expect(holy.title).toBe('Μέγα Απόδειπνο');
    expect(holy.sections.some((s) => s.id === 'canon')).toBe(true);
    const clean = buildService('compline', buildDay(ymd(2027, 3, 16)));
    expect(JSON.stringify(clean.sections.find((s) => s.id === 'gospel') ?? null)).toMatch(loose(/Εκ του κατά Λουκάν/));
  });
  it('Χαιρετισμοί: μία απόλυση και στο τέλος «Την ωραιότητα», ήχος γ΄ (φυλλάδες)', () => {
    for (const [m, d] of [[3, 20], [3, 27], [4, 3], [4, 10], [4, 17]] as const) {
      const b = buildService('compline', buildDay(ymd(2027, m, d))).sections.flatMap((s) => s.blocks);
      const texts = b.map((x) => (x.kind === 'choice' ? '' : (x.text ?? '')));
      expect(texts.filter((x) => loose(/^Χριστός ο αληθινός Θεός ημών/).test(x))).toHaveLength(1);
      expect(texts.filter((x) => loose(/^Ευλόγησον\.$/).test(x))).toHaveLength(1);
      expect(b.at(-3)).toMatchObject({ role: 'X', tone: 'Ήχος γ΄', text: expect.stringMatching(loose(/^Την ωραιότητα/)) });
    }
  });

  it('Μικρό Απόδειπνο Κυριακής εσπέρας της Σαρακοστής: η Ευχή του Αγίου Εφραίμ, όπως στο αρχικό κείμενο', () => {
    const end = (d: Date) => JSON.stringify(buildService('compline', buildDay(d)).sections.find((s) => s.id === 'end') ?? null);
    expect(end(ymd(2027, 3, 22))).toMatch(loose(/Κύριε και Δέσποτα της ζωής μου/));
    expect(end(ymd(2026, 12, 7))).not.toMatch(loose(/Κύριε και Δέσποτα της ζωής μου/));
    // Όπως στο αρχικό κείμενο: τότε χωρίς το «Άγιε Άγγελε», ενώ το Σάββατο εσπέρας με αυτό.
    expect(end(ymd(2027, 3, 22))).not.toMatch(loose(/Άγιε Άγγελε/));
    expect(end(ymd(2027, 3, 21))).toMatch(loose(/Άγιε Άγγελε/));
  });
});

describe('Μνήμη της ημέρας από το Μηναίον', () => {
  it('όταν δεν υπάρχει δική μας εγγραφή, η κεφαλίδα δείχνει τη μνήμη της ημέρας όπως στο αρχικό κείμενο', () => {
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

describe('Μεγάλες Ώρες (όπως στο αρχικό κείμενο)', () => {
  it('Μ. Παρασκευή: οι τέσσερις Ώρες· μόνο τις ημέρες που τις έχει το αρχικό κείμενο', () => {
    const s = buildService('hours', buildDay(ymd(2027, 4, 30)));
    expect(s.sections.map((x) => x.title)).toEqual(['Ώρα Α΄', 'Ώρα Γ΄', 'Ώρα Ϛ΄', 'Ώρα Θ΄']);
    expect(servicesOn(ymd(2026, 12, 24))).toContain('hours');
    expect(servicesOn(ymd(2026, 12, 23))).not.toContain('hours');
  });
  it('Μ. Παρασκευή: δεν τελείται Θεία Λειτουργία', () => {
    expect(buildService('liturgy', buildDay(ymd(2027, 4, 30))).sections.map((x) => x.id)).toEqual(['no-liturgy']);
  });
});

describe('ρόλοι από τις πηγές', () => {
  it('η Μεγάλη Δοξολογία: σταθερό κείμενο του Ωρολογίου (όχι κάρτα), ψάλλεται (χορός) σε όλες τις παραγράφους', () => {
    const blocks = buildService('matins', buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks);
    expect(blocks.some((b) => b.kind === 'var' && loose(/Δόξα σοι τω δείξαντι/).test(b.text ?? ''))).toBe(false);
    const i = blocks.findIndex((b) => b.kind === 'text' && loose(/^Δόξα σοι τω δείξαντι/).test(b.text));
    expect(i).toBeGreaterThan(0);
    const next = blocks.slice(i, i + 6);
    expect(next.every((b) => b.kind === 'text' && b.role === 'X')).toBe(true);
  });
  it('σταθερά κείμενα όχι κάρτες· οι κάρτες με βιβλίο από τις πηγές (όχι το βιβλίο προηγούμενου κειμένου)', () => {
    const day = buildDay(ymd(2026, 12, 9));
    const all = (['vespers', 'matins', 'liturgy'] as const).flatMap((id) => buildService(id, day).sections.flatMap((s) => s.blocks));
    for (const re of [loose(/^Φως ιλαρόν/), loose(/^Καταξίωσον, Κύριε/), loose(/^Νυν απολύεις/), loose(/^Την τιμιωτέραν/), loose(/^Άξιόν εστιν/)])
      expect(all.some((b) => b.kind === 'var' && re.test(b.text ?? '')), String(re)).toBe(false);
    // Τα αναβαθμοί της Κυριακής: της Οκτωήχου (όχι «Μηναίον» από την πηγή του προηγούμενου ύμνου).
    const sunday = buildService('matins', buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks);
    const ant = sunday.find((b) => b.kind === 'var' && loose(/^Αντίφωνον Α΄/).test(b.label));
    expect(ant).toMatchObject({ ref: { book: 'Οκτώηχος' } });
    // Το απολυτίκιο του Αγίου Νικολάου: του Μηναίου.
    const nik = sunday.find((b) => b.kind === 'var' && loose(/^Κανόνα πίστεως/).test(b.text ?? ''));
    expect(nik).toMatchObject({ ref: { book: 'Μηναίον' } });
    // Τα αναστάσιμα στιχηρά του Σαββάτου εσπέρας: της Οκτωήχου (κλειδί του αρχικού κειμένου), όχι Πεντηκοστάριον.
    const vesp = buildService('vespers', buildDay(ymd(2026, 12, 6)));
    for (const b of vesp.sections.find((x) => x.id === 'lord-i-have-cried')!.blocks)
      if (b.kind === 'var' && loose(/^Στιχηρόν [ΑΒΓΔ]΄/).test(b.label)) expect(b.ref.book, b.label).toBe('Οκτώηχος');
    // Σάββατο εσπέρας: «το πρώτον Κάθισμα του Ψαλτηρίου» (όπως στα φυλλάδια των ενοριών), από τον χορό.
    expect(vesp.sections.find((x) => x.id === 'kathisma')?.blocks[0]).toMatchObject({ kind: 'var', role: 'X' });
    // Απλός Εσπερινός: χωρίς κάθισμα.
    expect(buildService('vespers', buildDay(ymd(2026, 11, 24))).sections.some((x) => x.id === 'kathisma')).toBe(false);
    // Η Λιτή (από το Μηναίο) πριν από τα απόστιχα, και το Θεοτοκίον των αποστίχων του Μηναίου (5/12, Άγιος Σάββας).
    const sabbas = buildService('vespers', buildDay(ymd(2026, 12, 5))).sections;
    const ids = sabbas.map((x) => x.id);
    // (Ανάμεσα η Αρτοκλασία.)
    expect(ids.slice(ids.indexOf('lite'), ids.indexOf('aposticha') + 1)).toEqual(['lite', 'artoklasia', 'aposticha']);
    expect(sabbas.find((x) => x.id === 'aposticha')!.blocks.some((b) => b.kind === 'var' && b.label === 'Θεοτοκίον' && loose(/^Ανύμφευτε Παρθένε/).test(b.text ?? ''))).toBe(true);
  });
  it('το Ευαγγέλιο: κάρτα με την παραπομπή, ο ρόλος που γράφει το αρχικό κείμενο (Όρθρος: ιερέας, Λειτουργία: διάκονος)', () => {
    const gospel = (id: 'matins' | 'liturgy') =>
      buildService(id, buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks).find((b) => b.kind === 'var' && loose(/^Ευαγγέλιον · /).test(b.label));
    expect(gospel('matins')).toMatchObject({ role: 'I', ref: { book: 'Ευαγγέλιον' }, text: expect.stringMatching(loose(/^Τω καιρώ εκείνω/)) });
    expect(gospel('liturgy')).toMatchObject({ role: 'D', label: 'Ευαγγέλιον · Λουκ. 13:10 – 17' });
  });
  it('το προκείμενο: κάρτα με τους στίχους του, από το βιβλίο που γράφει το αρχικό κείμενο', () => {
    const p = buildService('matins', buildDay(ymd(2026, 12, 5))).sections.flatMap((s) => s.blocks).find((b) => b.kind === 'var' && loose(/^Προκείμενον/).test(b.label));
    expect(p).toMatchObject({ role: 'X', ref: { book: 'Μηναίον' }, text: expect.stringContaining('Στίχ. ') });
  });
  it('καμία γραμμή χωρίς ρόλο (Κυριακή: Όρθρος, Λειτουργία, Εσπερινός)', () => {
    for (const id of ['matins', 'liturgy', 'vespers'] as const)
      for (const b of buildService(id, buildDay(ymd(2026, 12, 6))).sections.flatMap((s) => s.blocks))
        if ((b.kind === 'text' || (b.kind === 'var' && b.text)) && !b.role) throw new Error(`${id}: χωρίς ρόλο: ${b.kind === 'var' ? b.label : b.text.slice(0, 50)}`);
  });
});

describe('μυστικές ευχές', () => {
  it('δεν υπάρχουν στις ακολουθίες· η ευχή της κεκλιμένης κεφαλής του Εσπερινού λέγεται (όπως στα βιβλία των ενοριών)', () => {
    const day = buildDay(ymd(2026, 12, 6));
    const all = (id: 'vespers' | 'matins' | 'liturgy') => buildService(id, day).sections.flatMap((s) => s.blocks);
    const has = (blocks: Block[], re: RegExp) => blocks.some((b) => b.kind === 'text' && re.test(b.text));
    const vesp = all('vespers');
    expect(has(vesp, loose(/^Κύριε, οικτίρμον και ελεήμον/))).toBe(false);
    expect(has(vesp, loose(/^Ευλογημένη η είσοδος/))).toBe(false);
    expect(vesp.find((b) => b.kind === 'text' && loose(/^Κύριε ο Θεός ημών, ο κλίνας ουρανούς/).test(b.text))).toMatchObject({ role: 'I' });
    expect(has(all('matins'), loose(/^Ευχαριστούμεν σοι, Κύριε, ο Θεός ημών, τω εξαναστήσαντι/))).toBe(false);
    expect(has(all('liturgy'), loose(/^Κύριε ο Θεός ημών, ου το κράτος/))).toBe(false);
  });

  it('τέλος του Εσπερινού (όπως στην ενορία): «Υπεραγία Θεοτόκε», «Την τιμιωτέραν», ο αναγνώστης, μετά το «Δόξα σοι, ο Θεός, η ελπίς ημών»', () => {
    const end = buildService('vespers', buildDay(ymd(2026, 12, 6))).sections.at(-1)!.blocks.map((b) => (b.kind === 'var' ? b.label : b.text));
    const i = end.findIndex((t) => loose(/^Υπεραγία Θεοτόκε/).test(t));
    expect(looseEquals(end[i - 1], 'Αμήν.')).toBe(true);
    expect(end[i + 1]).toMatch(loose(/^Την τιμιωτέραν/));
    expect(end[i + 2]).toMatch(loose(/^Δόξα Πατρί.*Πάτερ άγιε, ευλόγησον\.$/));
    expect(looseEquals(end[i + 3], 'Δόξα σοι, ο Θεός, η ελπίς ημών, δόξα σοι.')).toBe(true);
  });

  it('Κύριε εκέκραξα όπως στη Σύνοψη: επικεφαλίδες ψαλμών, «Στίχοι» στο «Ρύσαί με» (όπως στην ενορία), όλοι οι στίχοι', () => {
    const kekr = (y: number, m: number, d: number) =>
      buildService('vespers', buildDay(ymd(y, m, d))).sections.find((s) => s.id === 'lord-i-have-cried')!.blocks.map((b) => (b.kind === 'var' ? '*' : b.text));
    const a = kekr(2026, 12, 6);
    expect(a[a.indexOf('Στίχοι') + 1]).toMatch(loose(/^Ρύσαί με/));
    for (const h of ['Ψαλμός 140', 'Ψαλμός 141', 'Ψαλμός 129', 'Ψαλμός 116']) expect(a).toContain(h);
    // Έξι στιχηρά (το αρχικό κείμενο από το «Εάν ανομίας»): οι ενδιάμεσοι στίχοι χωρίς στιχηρό.
    const b = kekr(2027, 5, 10);
    const i = b.findIndex((t) => loose(/^Ρύσαί με/).test(t));
    expect(b[i - 1]).toBe('Στίχοι');
    expect(b.slice(i + 1, i + 7).map((t) => unaccented(t).slice(0, 8))).toEqual(['Εξάγαγε ', 'Εμέ υπομ', 'Ψαλμός 1', 'Εκ βαθέω', 'Γενηθήτω', 'Εάν ανομ'].map(unaccented));
  });

  it('Κύριε εκέκραξα: οι στίχοι πριν από τα στιχηρά κλειστοί, οι Βασιλικοί ψαλμοί κλειστοί', () => {
    const lic = (d: number) => buildService('vespers', buildDay(ymd(2026, 12, d))).sections.find((s) => s.id === 'lord-i-have-cried')!.blocks;
    for (const [d, first] of [[6, loose(/^Ρύσαί με/)], [7, loose(/^Ρύσαί με/)]] as const) {
      const b = lic(d);
      const i = b.findIndex((x) => x.kind === 'rubric' && x.text === 'Στίχοι');
      expect(b[i + 1]!.kind === 'text' && b[i + 1]!.text).toMatch(first);
      // Κλειστό: από το «Θου, Κύριε» ώς πριν από το «Στίχοι» (και την επικεφαλίδα του ψαλμού του, αν είναι ακριβώς πριν).
      const f = b.filter((x) => x.kind !== 'var' && x.fold);
      expect(f[0]!.kind === 'text' && f[0]!.text).toMatch(loose(/^Θου, Κύριε/));
      expect(b.slice(0, 3).some((x) => x.kind !== 'var' && x.fold)).toBe(false);
      expect(b.slice(i).some((x) => x.kind !== 'var' && x.fold)).toBe(false);
    }
    const royal = buildService('matins', buildDay(ymd(2026, 12, 8))).sections.find((s) => s.id === 'royal-psalms')!.blocks;
    expect(royal.every((x) => x.kind !== 'var' && x.fold)).toBe(true);
  });


  it('επαναλήψεις μία φορά με «(n)»· ό,τι δε γίνεται δε φαίνεται', () => {
    const texts = (id: 'vespers' | 'matins' | 'compline', y: number, m: number, d: number) =>
      buildService(id, buildDay(ymd(y, m, d))).sections.flatMap((s) => s.blocks).map((b) => b.text ?? '');
    const all = [...texts('vespers', 2026, 11, 2), ...texts('matins', 2026, 12, 6), ...texts('compline', 2026, 12, 7)];
    expect(all.some((t) => loose(/Κύριε, ελέησον\. Κύριε, ελέησον\./).test(t))).toBe(false);
    expect(all.some((t) => loose(/\((τρις|δις|ιβ΄|μ΄|γ΄)\)/).test(t))).toBe(false);
    // Χωρίς το μουσικό αστεράκι των βιβλίων.
    expect(all.some((t) => t.includes(' * '))).toBe(false);
    // Το προκείμενο: δύο φορές (μία με «(2)»), ο πρώτος στίχος, και πάλι (ενορία, 9/12/2026: και στον Μεγάλο Εσπερινό).
    const v = texts('vespers', 2026, 11, 2);
    expect(unaccented(v.find((t) => looseStarts(t, 'Ιδού δη ευλογείτε τον Κύριον')) ?? '')).toBe(
      unaccented('Ιδού δη ευλογείτε τον Κύριον, πάντες οι δούλοι Κυρίου. (2)\nΣτίχ. Οι εστώτες εν οίκω Κυρίου, εν αυλαίς οίκου Θεού ημών.\nΙδού δη ευλογείτε τον Κύριον, πάντες οι δούλοι Κυρίου.'),
    );
    // Στίχοι: Σάββατο εσπέρας και μεγάλα προκείμενα όλοι, κάθε άλλη ημέρα ένας (και σε Μέγα Εσπερινό, π.χ. 12/12).
    const verses = (y: number, m: number, d: number) => {
      const p = buildService('vespers', buildDay(ymd(y, m, d))).sections.flatMap((x) => x.blocks).find((b) => b.kind === 'var' && loose(/^Προκείμενον/).test(b.label));
      return (p?.text?.match(/^Στίχ\. /gmu) ?? []).length;
    };
    expect([verses(2026, 12, 13), verses(2026, 12, 20), verses(2027, 6, 6)]).toEqual([2, 2, 2]);
    expect([verses(2026, 12, 12), verses(2026, 12, 15), verses(2026, 12, 14)]).toEqual([1, 1, 1]);
    // (26/12: δύο στίχοι, όπως στο Μηναίο.)
    expect([verses(2026, 12, 26), verses(2027, 1, 7), verses(2027, 3, 15), verses(2027, 3, 22), verses(2027, 6, 11), verses(2027, 6, 21)]).toEqual([2, 3, 2, 3, 3, 3]);
    // Κυριακή εσπέρας: καμία ενότητα «Κάθισμα» μόνο για να πει ότι δε στιχολογείται.
    expect(buildService('vespers', buildDay(ymd(2026, 12, 7))).sections.some((s) => s.id === 'kathisma')).toBe(false);
    // Η Ευχή του Αγίου Εφραίμ: η οδηγία των 12 μετανοιών ανάμεσα στα δύο «Ναι, Κύριε βασιλεύ».
    const e = buildService('compline', buildDay(ymd(2027, 3, 16))).sections.flatMap((s) => s.blocks);
    const i = e.findIndex((b) => b.kind === 'text' && loose(/^Ναι, Κύριε βασιλεύ/).test(b.text));
    expect(e[i + 1]).toMatchObject({ kind: 'rubric', text: expect.stringMatching(loose(/12 μετανοίας/)) });
  });

  it('Αρτοκλασία: επιλογή στον Μέγα Εσπερινό, ή η Αρτοκλασία ή το «Σοφία… Ο ων ευλογητός», ποτέ και τα δύο', () => {
    const vespers = (d: number, artoklasia?: boolean) => buildService('vespers', buildDay(ymd(2026, 12, d)), { artoklasia });
    const texts = (sv: ReturnType<typeof vespers>) => sv.sections.flatMap((s) => s.blocks);
    // Με αρτοκλασία (προεπιλογή): μετά την Ευλογία κατευθείαν το «Στερεώσαι», χωρίς το «Σοφία».
    const choice = (sv: ReturnType<typeof vespers>) => texts(sv).find((x) => x.kind === 'choice');
    const withA = vespers(6);
    expect(choice(withA)).toMatchObject({ value: 'with', text: 'Με αρτοκλασία' });
    const a = texts(withA);
    // Δική της ενότητα πριν από τα απόστιχα (ενορία, 14 και 28/11/2026), με τις καρτέλες στην αρχή.
    const ids = withA.sections.map((s) => s.id);
    expect(ids.indexOf('artoklasia')).toBe(ids.indexOf('aposticha') - 1);
    expect(a[a.findIndex((x) => x.kind === 'choice') + 1]!.text).toMatch(loose(/^Ελέησον ημάς, ο Θεός/));
    expect(a.some((x) => x.kind === 'text' && loose(/^Δέσποτα πολυέλεε/).test(x.text))).toBe(true);
    expect(a.some((x) => x.kind === 'text' && loose(/^Είη το όνομα/).test(x.text))).toBe(false);
    const i = a.findIndex((x) => x.kind === 'rubric' && loose(/^Ο ιερεύς θυμιάζει/).test(x.text));
    expect(i).toBeGreaterThan(0);
    expect(a.slice(i).some((x) => x.kind === 'text' && loose(/^Πλούσιοι επτώχευσαν/).test(x.text))).toBe(true);
    expect(a.some((x) => x.kind === 'text' && looseEquals(x.text, 'Σοφία.'))).toBe(false);
    const amen = a.findIndex((x, k) => k > i && x.kind === 'text' && loose(/^Ευλογία Κυρίου/).test(x.text));
    expect(a[amen + 2]!.kind === 'text' && a[amen + 2]!.text).toMatch(loose(/^Στερεώσαι/));
    // Οδηγία για τους πιστούς: στο θυμίαμα.
    expect(a[i]!.kind !== 'var' && a[i]!.tip?.text).toMatch(loose(/θυμιάζει/));
    // Χωρίς αρτοκλασία: το «Σοφία», «Ο ων ευλογητός», καμία Αρτοκλασία.
    const withoutA = vespers(6, false);
    expect(choice(withoutA)).toMatchObject({ value: 'without', text: 'Χωρίς αρτοκλασία' });
    const b = texts(withoutA);
    expect(withoutA.sections.find((s) => s.id === 'artoklasia')!.blocks).toHaveLength(1);
    expect(b.some((x) => x.kind === 'rubric' && loose(/θυμιάζει/).test(x.text))).toBe(false);
    expect(b.some((x) => x.kind === 'text' && looseEquals(x.text, 'Σοφία.'))).toBe(true);
    // Καθημερινή: χωρίς επιλογή και χωρίς Αρτοκλασία.
    expect(choice(vespers(10))).toBeUndefined();
    expect(texts(vespers(7)).some((x) => x.kind === 'rubric' && loose(/θυμιάζει/).test(x.text))).toBe(false);
  });

  it('Αίνοι όπως στη Σύνοψη: «Πάσα πνοή», «Στίχοι» και μόνο οι στίχοι των στιχηρών (και τη Μεγάλη Εβδομάδα)', () => {
    const lauds = (y: number, m: number, d: number) =>
      buildService('matins', buildDay(ymd(y, m, d))).sections.find((s) => s.id === 'lauds')!.blocks.map((b) => (b.kind === 'var' ? '*' : b.text));
    const a = lauds(2026, 12, 6);
    expect(a.some((t) => loose(/^Ψαλμός 14/).test(t))).toBe(false);
    expect(a[a.indexOf('Στίχοι') + 1]).toMatch(loose(/^Του ποιήσαι εν αυτοίς/));
    // Οι υπόλοιποι στίχοι κλειστοί, ανάμεσα στο «Αινείτε αυτόν, πάντες οι άγγελοι» και το «Στίχοι».
    const blocks = buildService('matins', buildDay(ymd(2026, 12, 6))).sections.find((s) => s.id === 'lauds')!.blocks;
    const folded = blocks.filter((b) => b.kind !== 'var' && b.fold);
    expect(folded).toHaveLength(20);
    expect(folded[0]!.kind === 'text' && folded[0]!.text).toMatch(loose(/^Αινείτε αυτόν ήλιος/));
    expect(blocks.findIndex((b) => b.kind !== 'var' && !!b.fold)).toBe(2);
    // Μεγάλη Δευτέρα: εις δ΄, από το «Αινείτε αυτόν επί ταις δυναστείαις».
    const b = lauds(2027, 4, 26);
    expect(b[b.indexOf('Στίχοι') + 1]).toMatch(loose(/^Αινείτε αυτόν επί ταις δυναστείαις/));
    expect(b.some((t) => loose(/^Άσατε τω Κυρίω/).test(t))).toBe(false);
    // Κανένας στίχος δύο φορές (και όπου οι ψαλμοί είναι ολόκληροι σε ένα κείμενο).
    for (const [m, d] of [[12, 8], [12, 9], [12, 6]] as const) {
      const ps = lauds(2026, m, d).filter((t) => t !== '*' && !loose(/^(Ψαλμός|Στίχοι|Δόξα|Και νυν)/).test(t));
      expect(new Set(ps).size).toBe(ps.length);
    }
  });

  it('ελληνικά κείμενα: Εκτενής, «Βασιλεύ ουράνιε» όπως στη Σύνοψη, χωρίς μνημόσυνα της Αμερικής', () => {
    const day = buildDay(ymd(2026, 12, 6));
    const all = (id: 'vespers' | 'matins' | 'liturgy') => buildService(id, day).sections.flatMap((s) => s.blocks);
    const mat = all('matins');
    // Όπως στην ενορία (8/12/2026) και στις φυλλάδες: ο Όρθρος με «Βασιλεύ ουράνιε» (μετά το «Δόξα σοι, ο Θεός ημών»),
    // το Απόδειπνο με· τέλος του Εξαψάλμου «Η ελπίς ημών…».
    const k = mat.findIndex((b) => b.kind === 'text' && loose(/^Βασιλεύ ουράνιε/).test(b.text));
    expect(k).toBeGreaterThan(0);
    expect(mat[k - 1]!.kind === 'text' && looseEquals(mat[k - 1]!.text, 'Δόξα σοι, ο Θεός ημών, δόξα σοι.')).toBe(true);
    expect(mat.some((b) => b.kind === 'text' && looseEquals(b.text, 'Η ελπίς ημών, Κύριε, δόξα σοι.'))).toBe(true);
    const com = buildService('compline', buildDay(ymd(2026, 12, 7))).sections.flatMap((s) => s.blocks);
    expect(com.some((b) => b.kind === 'text' && loose(/^Βασιλεύ ουράνιε/).test(b.text))).toBe(true);
    // Η Εκτενής μία φορά (το αρχικό κείμενο την αρχίζει με «Είπωμεν πάντες»).
    expect(all('vespers').filter((b) => b.kind === 'text' && loose(/^Είπωμεν πάντες/).test(b.text)).length).toBeLessThanOrEqual(1);
    expect(buildService('vespers', buildDay(ymd(2026, 12, 5))).sections.flatMap((s) => s.blocks).filter((b) => b.kind === 'text' && loose(/^Είπωμεν πάντες/).test(b.text))).toHaveLength(1);
    const lit = all('liturgy').map((b) => (b.kind === 'text' ? b.text : ''));
    expect(lit.some((t) => looseEquals(t, 'Έτι δεόμεθα υπέρ των αδελφών ημών των ιερέων, ιερομονάχων, ιεροδιακόνων και μοναχών και πάσης της εν Χριστώ ημών αδελφότητος.'))).toBe(true);
    expect(lit.some((t) => loose(/ευσεβούς ημών έθνους/).test(t) && loose(/^Έτι/).test(t))).toBe(false);
    expect(lit.some((t) => loose(/Κωνσταντινουπόλεως|Αρχιεπισκοπής|Προέδρου/).test(t))).toBe(false);
    // Πασχαλινή περίοδος: χωρίς «Βασιλεύ ουράνιε» και στο Απόδειπνο.
    const pasch = buildService('compline', buildDay(ymd(2027, 5, 17))).sections.flatMap((s) => s.blocks);
    expect(pasch.some((b) => b.kind === 'text' && loose(/^Βασιλεύ ουράνιε/).test(b.text))).toBe(false);
  });
});

describe('Στον Ναό του Αγίου (Τυπικόν)', () => {
  it.each([
    [2027, 5, 3, 'Ιερός Ναός Αγίου Γεωργίου', 'Ναός Αγίου Γεωργίου', /^Εις μνημόσυνον αιώνιον/],
    [2027, 5, 4, 'Ιερός Ναός Αγίου Μάρκου', 'Ναός Αγίου Μάρκου', /^Εις πάσαν την γην/],
    [2027, 5, 8, 'Ιερός Ναός Αγίου Ιωάννου Θεολόγου', 'Ναός Αγίου Ιωάννου Θεολόγου', /^Εις πάσαν την γην/],
  ] as const)('%i-%i-%i: κοινωνικό του Αγίου στον Ναό του, αλλού «Σώμα Χριστού»', (y, m, d, name, label, hymn) => {
    const communion = (o: Parameters<typeof buildService>[2], church?: typeof nikolaos) =>
      buildService('liturgy', buildDay(ymd(y, m, d), church ? { church } : {}), o).sections.find((s) => s.id === 'communion-hymn')!.blocks;
    const sung = (b: ReturnType<typeof communion>) => b.flatMap((x) => (x.kind === 'var' && x.label.startsWith('Κοινωνικόν') ? [x.text ?? ''] : []));
    const plain = communion({});
    expect(plain.find((b) => b.kind === 'choice')).toMatchObject({ value: 'menaion', options: [{ label: 'Της ημέρας' }, { label }] });
    expect(sung(plain).some((t) => loose(/^Σώμα Χριστού/).test(t))).toBe(true);
    const own = communion({}, { ...nikolaos, name, feastId: undefined });
    expect(own.find((b) => b.kind === 'choice')).toMatchObject({ value: 'panegyric' });
    expect(sung(own).some((t) => loose(hymn).test(t))).toBe(true);
    expect(sung(communion({ variant: 'panegyric' })).some((t) => loose(hymn).test(t))).toBe(true);
    // Ο Όρθρος δεν αλλάζει: χωρίς καρτέλες.
    expect(buildService('matins', buildDay(ymd(y, m, d))).sections.flatMap((s) => s.blocks).some((b) => b.kind === 'choice' && b.name === 'apolytikion')).toBe(false);
  });
});

describe('Στον Ναό του Αγίου: απολυτίκιο στη Λειτουργία (Τυπικόν)', () => {
  it.each([
    [2027, 4, 10, 'Ιερός Ναός Αγίου Γρηγορίου Ε΄', /^Δημητσάνης τον γόνον/, /^Απόστολοι, Μάρτυρες/],
    [2027, 5, 5, 'Ιερός Ναός Αγίας Ειρήνης', /^Ο Χριστός η ειρήνη/, /^Στύλος γέγονας/],
  ] as const)('%i-%i-%i', (y, m, d, name, hymn, replaced) => {
    const sung = (o: Parameters<typeof buildService>[2], church?: typeof nikolaos) =>
      buildService('liturgy', buildDay(ymd(y, m, d), church ? { church } : {}), o).sections.flatMap((s) => s.blocks).flatMap((b) => (b.kind === 'var' ? [b.text ?? ''] : []));
    const has = (a: string[], re: RegExp) => a.some((t) => loose(re).test(t));
    const [plain, own] = [sung({}), sung({}, { ...nikolaos, name, feastId: undefined })];
    expect(has(plain, hymn)).toBe(false);
    expect(has(own, hymn)).toBe(true);
    expect(has(sung({ variant: 'panegyric' }), hymn)).toBe(true);
    // Στη θέση των απολυτικίων της ημέρας.
    expect(has(plain, replaced)).toBe(true);
    expect(has(own, replaced)).toBe(false);
  });
  it('10/4, Άγιος Γρηγόριος Ε΄: μόνη η ακολουθία του σε Όρθρο και Λειτουργία, χωρίς τίποτα του Τριωδίου ή της 13ης Νοεμβρίου', () => {
    const day = buildDay(ymd(2027, 4, 10));
    const of = (id: 'matins' | 'liturgy', variant?: 'panegyric') => buildService(id, day, { variant }).sections;
    const said = (sections: ReturnType<typeof of>) => sections.flatMap((s) => s.blocks).flatMap((b) => (b.kind === 'choice' ? [] : [b.text ?? '']));
    const has = (texts: string[], re: RegExp) => texts.some((t) => loose(re).test(t));
    const matins = said(of('matins', 'panegyric'));
    for (const re of [/^Θεός Κύριος/, /^Οσίως ιέρευσας/, /^Ως έαρ νοητόν/, /^Το στόμα μου λαλήσει/, /^Είπεν ο Κύριος προς τους εληλυθότας/, /^Της ευσεβείας την οδόν/, /^Υπερούσιε Θεότης/, /^Ιεράρχης ένθεος/, /^Σώμά σου Πάτερ/, /^Πάτερ Γρηγόριε σοφέ/, /^Της εν Χριστώ ελευθερίας/, /^Οι ωδές δ΄ ως θ΄/])
      expect([re, has(matins, re)]).toEqual([re, true]);
    for (const re of [/^Αλληλούϊα\. Αλληλούϊα/, /^Απόστολοι, Μάρτυρες/, /Χρυσοστόμου, ου/, /Εισόδω σου/]) expect([re, has(matins, re)]).toEqual([re, false]);
    const liturgy = said(of('liturgy', 'panegyric'));
    for (const re of [/^Αδελφοί, τοιούτος ημίν/, /^Είπεν ο Κύριος· εγώ ειμι η θύρα/, /^Εις μνημόσυνον/, /Γρηγορίου του Ε΄, .* ου και την μνήμην/]) expect([re, has(liturgy, re)]).toEqual([re, true]);
    // Προεπιλογή της ημέρας, με τις ίδιες καρτέλες μία φορά σε κάθε ενότητα που αλλάζει.
    expect(has(said(of('matins')), /^Απόστολοι, Μάρτυρες/)).toBe(true);
    for (const sections of [of('matins'), of('matins', 'panegyric'), of('liturgy'), of('liturgy', 'panegyric')]) {
      const counts = sections.map((s) => s.blocks.filter((b) => b.kind === 'choice').length);
      expect(Math.max(...counts)).toBe(1);
    }
  });
  it('16/12, Άγιος Μόδεστος: τρίτη καρτέλα με μόνη την ακολουθία του σε Όρθρο και Λειτουργία, χωρίς τίποτα της 10ης Φεβρουαρίου', () => {
    const sv = (id: 'matins' | 'liturgy', o: Parameters<typeof buildService>[2] = {}, church?: string) =>
      buildService(id, buildDay(ymd(2026, 12, 16), church ? { church: { ...nikolaos, name: church, feastId: undefined } } : {}), o);
    const texts = (s: Service) => s.sections.flatMap((x) => x.blocks).map((b) => b.text ?? '');
    const has = (s: Service, re: RegExp) => texts(s).some((t) => loose(re).test(t));
    const choice = (s: Service) => s.sections.flatMap((x) => x.blocks).find((b) => b.kind === 'choice');
    for (const id of ['matins', 'liturgy'] as const) {
      const own = sv(id, { variant: 'common' });
      expect(choice(sv(id))).toMatchObject({ value: 'menaion', options: [{ label: 'Του Μηναίου' }, { label: 'Προφήτου Αγγαίου' }, { label: 'Αγίου Μοδέστου' }] });
      expect(choice(sv(id, {}, 'Άγιος Μόδεστος'))).toMatchObject({ value: 'common' });
      expect([id, has(own, /^Οσίως τον βίον σου/), has(own, /Χαραλάμπ|Χαράλαμπ|Ελευθέριε|Αθλοφόρου πρεσβ/)]).toEqual([id, true, false]);
      for (const variant of ['menaion', 'panegyric'] as const) expect([id, variant, has(sv(id, { variant }), /^Οσίως τον βίον σου/)]).toEqual([id, variant, false]);
    }
    const matins = sv('matins', { variant: 'common' });
    for (const re of [/^Ευφραίνου η Σιών/, /^Στόματι πηλίνω/, /^Ιακώβου μάκαρ σε/, /^Τις λαλήσει/, /^Χριστός γεννάται/, /^Το εξαποστειλάριο του Αγίου δεν υπάρχει/, /Μοδέστου, αρχιεπισκόπου Ιεροσολύμων/])
      expect([String(re), has(matins, re)]).toEqual([String(re), true]);
    const liturgy = sv('liturgy', { variant: 'common' });
    // Τα αναγνώσματά του από το Ευαγγέλιον και τον Απόστολο.
    const gospel = (x: Service) => x.sections.flatMap((y) => y.blocks).flatMap((b) => (b.kind === 'var' && /^Ευαγγέλιο/.test(b.label) ? [b.label] : []));
    expect([gospel(matins)[0], gospel(liturgy)[0]]).toEqual([expect.stringContaining('Ιωάν. 10:1 – 9'), expect.stringContaining('Ιωάν. 10:9 – 16')]);
    for (const re of [/^Αδελφοί, τοιούτος ημίν έπρεπεν αρχιερεύς/, /^Η Παρθένος σήμερον/, /Εις μνημόσυνον αιώνιον/]) expect([String(re), has(liturgy, re)]).toEqual([String(re), true]);
  });
  it('1/2: τρίτη καρτέλα για τον Ναό του Αγίου Αναστασίου, με του Μηναίου του Τρύφωνος', () => {
    const day = ymd(2027, 2, 1);
    const lit = (o: Parameters<typeof buildService>[2], church?: string) =>
      buildService('liturgy', buildDay(day, church ? { church: { ...nikolaos, name: church, feastId: undefined } } : {}), o);
    const sung = (sv: Service) => sv.sections.flatMap((s) => s.blocks).flatMap((b) => (b.kind === 'var' ? [b.text ?? ''] : []));
    const choice = (sv: Service) => sv.sections.flatMap((s) => s.blocks).find((b) => b.kind === 'choice');
    const has = (sv: Service, re: RegExp) => sung(sv).some((t) => loose(re).test(t));
    expect(choice(lit({}))).toMatchObject({ value: 'menaion', options: [{ value: 'menaion' }, { value: 'panegyric' }, { value: 'common', label: 'Αγίου Αναστασίου' }] });
    expect(has(lit({}), /^Τοις ξίφεσιν/)).toBe(false);
    const ana = lit({ variant: 'common' });
    expect(has(ana, /^Τοις ξίφεσιν ετμήθη/)).toBe(true);
    expect(has(ana, /^Ο Μάρτυς σου Κύριε/)).toBe(true);
    expect(choice(lit({}, 'Άγιος Αναστάσιος ο Ναυπλιεύς'))).toMatchObject({ value: 'common' });
    expect(choice(lit({}, 'Άγιος Τρύφων'))).toMatchObject({ value: 'panegyric' });
    // Το Ευαγγέλιο του Αγίου Τρύφωνος μόνο στη δική του καρτέλα.
    const gospel = (sv: Service) => sv.sections.find((s) => s.id === 'gospel')!.blocks.flatMap((b) => (b.kind === 'var' ? [b.label] : []));
    expect(gospel(lit({}))).toEqual(['Ευαγγέλιον · Μαρκ. 5:24 – 34']);
    expect(gospel(lit({ variant: 'panegyric' }))).toEqual(['Ευαγγέλιον · Λουκ. 10:19 – 21']);
    expect(gospel(ana)).toEqual(['Ευαγγέλιον · Μαρκ. 5:24 – 34']);
    // Ο Όρθρος δεν αλλάζει για τον Άγιο Αναστάσιο: δύο καρτέλες.
    const matins = buildService('matins', buildDay(day));
    expect((choice(matins) as { options: unknown[] }).options).toHaveLength(2);
  });
});

describe('Μνήμη της ημέρας', () => {
  it('κάθε ημέρα με τους Αγίους της, ποτέ το «βλ. Μηναίον»', () => {
    const missing: string[] = [];
    for (let date = COVERAGE_FROM; date <= COVERAGE_TO; date = addDays(date, 1))
      if (buildDay(date).commemorations.some((c) => /βλ\. Μηναίον/.test(c))) missing.push(isoDate(date));
    expect(missing).toEqual([]);
    expect(buildDay(ymd(2026, 12, 19)).commemorations).toEqual(['Μνήμη Βονιφατίου μάρτυρος', 'Άρεως, Ευτυχίου και Θεσσαλονίκης μαρτύρων']);
  }, 60_000);
});

describe('Επιλογή απολυτικίων στον Εσπερινό', () => {
  const texts = (s: Service) => s.sections.flatMap((x) => x.blocks).map((b) => b.text ?? '');
  it.each([
    [2026, 12, 16, ['Προφήτου Αγγαίου', 'Αγίου Μοδέστου'], /^Θείων έργων σου/, /^Ράβδον δυνάμεως/, true, 'Άγιος Μόδεστος', 'Του Μηναίου'],
    [2027, 2, 19, ['Αποστόλου Αρχίππου', 'Αγίας Φιλοθέης'], /^Αθηναίων η πόλις/, /^Χαίρε,? πύλη Κυρίου/, true, 'Αγία Φιλοθέη', 'Της ημέρας'],
    // Μεθέορτα της Μεσοπεντηκοστής: «Μεσούσης», Δόξα του Αγίου, Και νυν «Μεσούσης».
    [2027, 5, 27, ['Της ημέρας', 'Με Άγιο Ιωάννη'], /^Εκ γης ο καλέσας σε/, /^Μεσούσης της εορτής/, false, 'Όσιος Ιωάννης ο Ρώσος', undefined],
    [2027, 6, 11, ['Των Αποστόλων', 'Με Άγιο Λουκά'], /^Ιατρόν και ποιμένα/, /^Ανελήφθης εν δόξη/, false, 'Άγιος Λουκάς ο Ιατρός', 'Του Μηναίου'],
    [2027, 6, 29, ['Των Αποστόλων', 'Με τον Απόστολο Παύλο'], /^Εθνών σε κήρυκα/, /^Το απ. αιώνος απόκρυφον/, false, 'Απόστολος Παύλος', undefined],
  ] as const)('%i-%i-%i: επιλογή %j στα απολυτίκια', (y, m, d, labels, hymn, last, replaces, name, third) => {
    const day = ymd(y, m, d);
    const build = (o: Parameters<typeof buildService>[2], b?: Parameters<typeof buildDay>[1]) => splitParts(buildService('vespers', buildDay(day, b), o));
    const [men, sec] = [build({ variant: 'menaion' }), build({ variant: 'panegyric' })];
    // Καρτέλες στην αρχή της ενότητας των απολυτικίων, χωρίς σημείωση στην ακολουθία.
    expect(sec.notes).toEqual(men.notes);
    const part = (sv: typeof men) => sv.sections.find((s) => s.title === 'Απολυτίκια')!.blocks;
    const hymns = (sv: typeof men) => part(sv).flatMap((b) => (b.kind === 'var' ? [b.text!] : []));
    // Προεπιλογή του Μηναίου (ή της ημέρας), όπως στα Δίπτυχα: πρώτη καρτέλα.
    const options = [...(third ? [third] : []), ...labels].map((label) => ({ label }));
    expect(part(men)[0]).toMatchObject({ kind: 'choice', name: 'apolytikion', value: 'menaion', options });
    expect(part(build({}))[0]).toMatchObject({ value: third ? 'common' : 'menaion', options });
    if (third) {
      const common = build({});
      expect(part(common)[0]).toMatchObject({ value: 'common', text: third });
      expect(hymns(common)[0]).toMatch(/^(Τοῦ Προφήτου σου|Σῶσον, Κύριε|Ἀπόστολοι Ἅγιοι)/);
    }
    expect(part(sec)[0]).toMatchObject({ kind: 'choice', value: 'panegyric' });
    const [a, b] = [hymns(men), hymns(sec)];
    expect(a).toHaveLength(m === 5 ? 1 : 2);
    expect(b).toHaveLength(replaces ? 2 : 3);
    if (!replaces) expect(b[0]!.replace(/ \(3\)$/, '')).toBe(a[0]!.replace(/ \(3\)$/, ''));
    expect(b.at(-2)).toMatch(loose(hymn));
    expect(b.at(-1)).toMatch(loose(last));
    // Όλα τα άλλα ίδια (και τα στιχηρά, εκτός αν ο Άγιος έχει δική του ακολουθία: 19/2, 27/5).
    const ownStichera = !!DAY_TEXTS[isoDate(day)]?.vespers?.sticheraChoice;
    const rest = (sv: typeof men) => sv.sections.filter((s) => s.title !== 'Απολυτίκια' && !(ownStichera && s.id === 'lord-i-have-cried'));
    expect(rest(sec)).toEqual(rest(men));
    // Στον Ναό του Αγίου προεπιλεγμένος.
    expect(part(build({}, { church: { ...nikolaos, name } }))[0]).toMatchObject({ value: 'panegyric' });
  });
  it('Εσπερινός της 27/11 (Στέφανος ο Νέος, Ειρήναρχος): πρώτα του Μηναίου, τα δικά τους στη δεύτερη καρτέλα', () => {
    const build = (o: Parameters<typeof buildService>[2]) => splitParts(buildService('vespers', buildDay(ymd(2026, 11, 28)), o));
    const part = (sv: ReturnType<typeof build>) => sv.sections.find((s) => s.title === 'Απολυτίκια')!.blocks;
    const hymns = (sv: ReturnType<typeof build>) => part(sv).flatMap((b) => (b.kind === 'var' ? [b.text!] : []));
    const [own, men] = [build({ variant: 'panegyric' }), build({})];
    expect(part(men)[0]).toMatchObject({ kind: 'choice', value: 'menaion', options: [{ label: 'Του Μηναίου' }, { label: 'Έτερον' }] });
    expect(part(own)[0]).toMatchObject({ kind: 'choice', value: 'panegyric' });
    // Οι κάρτες λένε από πού είναι το καθένα, όχι και οι δύο «Του Αγίου».
    const labels = (sv: ReturnType<typeof build>) => part(sv).flatMap((b) => (b.kind === 'var' ? [b.label] : []));
    expect(labels(men)[0]).toBe('Απολυτίκιον · Του Μηναίου');
    expect(labels(own).slice(0, 2)).toEqual(['Απολυτίκιον · Έτερον', 'Απολυτίκιον · Έτερον']);
    const [a, b] = [hymns(men), hymns(own)];
    expect(a).toHaveLength(3);
    expect(b).toHaveLength(3);
    expect(a[0]).toMatch(loose(/^Ασκητικώς προγυμνασθείς/));
    expect(b[0]).toMatch(loose(/^Θείαν άσκησιν/));
    expect(b[1]).toMatch(loose(/^Ειρήνης τον πρύτανιν/));
    expect(b[2]).toBe(a[2]);
    const rest = (sv: ReturnType<typeof build>) => sv.sections.filter((s) => s.title !== 'Απολυτίκια');
    expect(rest(own)).toEqual(rest(men));
  });
  it('28/11 εσπέρας: της ημέρας, χωρίς επιλογή του Αγίου Φιλουμένου (τα Δίπτυχα δεν του δίνουν ακολουθία)', () => {
    const own = buildService('vespers', buildDay(ymd(2026, 11, 29))).sections;
    const texts = (sv: typeof own, id: string) => sv.find((s) => s.id === id)!.blocks.map((b) => b.text ?? '');
    expect(own.flatMap((s) => s.blocks).some((b) => b.kind === 'choice' && b.name === 'apolytikion')).toBe(false);
    expect(own.flatMap((s) => s.blocks).some((b) => loose(/Φιλουμεν/).test(b.text ?? ''))).toBe(false);
    // Κάθισμα: «Κύριε, ελέησον» (3) και «Δόξα» ανάμεσα στις τρεις στάσεις.
    expect(texts(own, 'kathisma')[0]!.split('\n').filter((x) => loose(/^Κύριε, ελέησον\. \(3\) Δόξα Πατρί/).test(x))).toHaveLength(2);
  });
  it('του Μηναίου και στον Όρθρο και τη Λειτουργία: καρτέλες όπου αλλάζει το απολυτίκιο, τα άλλα ίδια', () => {
    for (let date = COVERAGE_FROM; date <= COVERAGE_TO; date = addDays(date, 1)) {
      const choice = DAY_TEXTS[isoDate(date)]?.menaionApolytikia;
      if (!choice) continue;
      for (const id of ['matins', 'liturgy'] as const) {
        const [own, men, def] = (['panegyric', 'menaion', undefined] as const).map((variant) => splitParts(buildService(id, buildDay(date), { variant })));
        // Προεπιλογή του Μηναίου, όπως στα Δίπτυχα.
        expect([date, id, def]).toEqual([date, id, men]);
        const at = own!.sections.flatMap((s, i) => (s.blocks.some((b) => b.kind === 'choice') ? [i] : []));
        expect([date, id, at.length > 0]).toEqual([date, id, true]);
        // (Όπου ο δεύτερος Άγιος έχει ολόκληρη δική του ακολουθία, π.χ. 16/12, καρτέλες και εκεί που αλλάζει μόνο εκείνη.)
        const also = PATRON_DAYS[isoDate(date)]?.also;
        const bare = (s: Service['sections'][number]) => s.blocks.filter((b) => b.kind !== 'choice');
        own!.sections.forEach((s, i) => {
          const other = men!.sections[i]!;
          if (also?.genitive && JSON.stringify(bare(s)) === JSON.stringify(bare(other))) return;
          if (!at.includes(i)) return expect([date, id, other]).toEqual([date, id, s]);
          // (Όπου το Τυπικό το προβλέπει, στον Ναό του Αγίου και το Ευαγγέλιο ή το κοινωνικό: src/data/patron.ts.)
          const his = PATRON_DAYS[isoDate(date)];
          const patron = (!!his?.communion && s.title === 'Κοινωνικόν') || (!!his?.gospelFrom && s.title === 'Ευαγγέλιον');
          expect([date, s.title, s.title.includes('Απολυτίκι') || s.title === 'Αντίφωνον Γ΄' || patron]).toEqual([date, s.title, true]);
          // Στην αρχή της ενότητας, πριν από τα απολυτίκια· στο Ευαγγέλιο μετά το κοινό «Σοφία. Ορθοί», εκεί που αλλάζει.
          const k = s.title === 'Ευαγγέλιον' ? s.blocks.findIndex((b) => b.kind === 'choice') : 0;
          expect(other.blocks.slice(0, k)).toEqual(s.blocks.slice(0, k));
          expect([date, id, s.title, s.blocks[k]]).toMatchObject([date, id, s.title, { kind: 'choice', value: 'panegyric' }]);
          // (Τρίτη καρτέλα όπου ο Ναός του δεύτερου Αγίου έχει δικά του, π.χ. 1/2: src/data/patron.ts, also.)
          const options = (s.blocks[k] as { options?: { label: string }[] }).options ?? [];
          expect([date, id, options[0]?.label, options.length]).toEqual([date, id, choice.labels[0], also && (id === 'liturgy' || also.genitive) ? 3 : 2]);
          expect(other.blocks[k]).toMatchObject({ kind: 'choice', value: 'menaion' });
          expect(other.blocks.slice(k + 1)).not.toEqual(s.blocks.slice(k + 1));
        });
      }
    }
  }, 60_000);
  it('το δικό του απολυτίκιο στην καρτέλα του Αγίου: Εσπερινός, Όρθρος, Λειτουργία· θεοτοκίο στον ήχο του', () => {
    const days: { date: Date; data: DayTexts }[] = [];
    for (let date = COVERAGE_FROM; date <= COVERAGE_TO; date = addDays(date, 1)) {
      const data = DAY_TEXTS[isoDate(date)];
      if (data?.vespers?.apolytikionChoice?.own) days.push({ date, data });
    }
    expect(days.length).toBeGreaterThan(60);
    const common = /^(Ο Μάρτυς σου Κύριε, εν τη|Οι Μάρτυρές σου Κύριε, εν τη|Ταις των δακρύων σου ροαίς|Η αμνάς σου|Και τρόπων|Ο Θεός των πατέρων|Του Προφήτου σου)/;
    for (const { date, data } of days) {
      const items = data.vespers!.apolytikionChoice!.items.filter((x) => x.kind === 'hymn');
      const last = items.at(-1)!;
      if (last.label === 'Θεοτοκίον') expect([date, last.tone]).toEqual([date, items.at(-2)!.tone]);
      const sung = (id: ServiceId, variant?: 'panegyric' | 'menaion') =>
        buildService(id, buildDay(date), { variant }).sections.flatMap((s) => s.blocks).flatMap((b) => (b.kind === 'var' && !/Κάθισμα|Μαρτυρικ/.test(b.label) ? [b.text ?? ''] : []));
      // Τα δικά του (όσα δεν είναι και στο Μηναίο).
      const menaion = sung('vespers', 'menaion');
      const own = items.filter((x) => x.label !== 'Θεοτοκίον' && !menaion.includes(x.text ?? '')).map((x) => (x.text ?? '').slice(0, 30));
      expect([date, own.length > 0]).toEqual([date, true]);
      for (const id of ['vespers', 'matins', 'liturgy'] as const) {
        expect([date, id, sung(id, 'panegyric').filter((t) => loose(common).test(t)).map((t) => t.slice(0, 30))]).toEqual([date, id, []]);
        // Προεπιλογή του Μηναίου, όπως στα Δίπτυχα: χωρίς το δικό του.
        expect([date, id, sung(id).filter((t) => own.some((o) => t.startsWith(o)))]).toEqual([date, id, []]);
      }
    }
  }, 60_000);
  it('στιχηρά του Αγίου ως επιλογή, μόνο όπου τα Δίπτυχα ή το Τυπικό τού δίνουν δική του ακολουθία: 1/2, 19/2, 27/5', () => {
    const days = { '2027-02-01': /^Νόμοις τεθραμμέν/, '2027-02-19': /^Το πανάριστον σκήνωμα/, '2027-05-27': /^Ήστραψεν ως ήλιος/ };
    const where: Record<string, RegExp> = { '2027-02-01': /^Εκ βαθέων/, '2027-02-19': /^Εάν ανομίας/, '2027-05-27': /^Ότι παρά τω Κυρίω/ };
    const found: string[] = [];
    for (let date = COVERAGE_FROM; date <= COVERAGE_TO; date = addDays(date, 1)) if (DAY_TEXTS[isoDate(date)]?.vespers?.sticheraChoice?.items.every((x) => x.kind !== 'notice')) found.push(isoDate(date));
    expect(found).toEqual(Object.keys(days));
    for (const [iso, first] of Object.entries(days)) {
      const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
      const part = (variant?: 'panegyric' | 'menaion' | 'common') => buildService('vespers', buildDay(ymd(y, m, d)), { variant }).sections.find((s) => s.id === 'lord-i-have-cried')!.blocks;
      const sung = (blocks: ReturnType<typeof part>) => blocks.flatMap((b) => (b.kind === 'var' ? [b.text ?? ''] : []));
      // Προεπιλογή της ημέρας· μία φορά οι καρτέλες, στον στίχο του Ψαλμού 129 όπου αλλάζουν τα στιχηρά.
      const day = part();
      const own = part('panegyric');
      for (const blocks of [day, own]) {
        expect([iso, blocks.filter((b) => b.kind === 'choice').length]).toEqual([iso, 1]);
        const at = blocks.findIndex((b) => b.kind === 'choice');
        expect([iso, blocks[at + 1]!.text]).toEqual([iso, expect.stringMatching(loose(where[iso]!))]);
      }
      const upTo = (blocks: ReturnType<typeof part>) => blocks.slice(0, blocks.findIndex((b) => b.kind === 'choice'));
      expect(upTo(own)).toEqual(upTo(day));
      const option = day.find((b) => b.kind === 'choice') as { value: string; options: { value: string }[] };
      expect(option.value).toBe(option.options[0]!.value);
      expect(part(option.value as 'menaion')).toEqual(day);
      expect(own.find((b) => b.kind === 'choice')).toMatchObject({ value: 'panegyric' });
      expect([iso, sung(day).some((t) => loose(first).test(t)), sung(own).some((t) => loose(first).test(t))]).toEqual([iso, false, true]);
      // Ίδιοι στίχοι του ψαλμού, με ένα στιχηρό στον καθένα.
      const verses = (blocks: ReturnType<typeof part>) => blocks.flatMap((b) => (b.kind === 'text' && b.role === 'St' ? [b.text] : []));
      expect([iso, verses(own)]).toEqual([iso, verses(day)]);
    }
  });
  it('κάθε επιλογή με το ίδιο όνομα και τις ίδιες καρτέλες σε όλο τον Εσπερινό, και του Αγίου ίδια σε Όρθρο και Λειτουργία', () => {
    const choices = (id: 'vespers' | 'matins' | 'liturgy', date: Date) =>
      buildService(id, buildDay(date)).sections.flatMap((s) => s.blocks).flatMap((b) => (b.kind === 'choice' && b.name === 'apolytikion' ? [b.options] : []));
    for (let date = COVERAGE_FROM; date <= COVERAGE_TO; date = addDays(date, 1)) {
      const d = DAY_TEXTS[isoDate(date)];
      if (!d?.vespers?.apolytikionChoice && !PATRON_DAYS[isoDate(date)]) continue;
      const [first, ...rest] = choices('vespers', date);
      if (!first) continue;
      if (DAY_TEXTS[isoDate(date)]?.vespers?.sticheraChoice) expect([isoDate(date), rest.length]).toEqual([isoDate(date), 1]);
      for (const other of rest) expect(other).toEqual(first);
      const names = first!.map((o) => o.label);
      for (const id of ['matins', 'liturgy'] as const) for (const options of choices(id, date)) for (const o of options) expect([isoDate(date), id, names]).toEqual([isoDate(date), id, expect.arrayContaining([o.label])]);
    }
  }, 60_000);
  it('Άγιοι με δική τους ακολουθία: οι ύμνοι τους στη θέση της ημέρας, ή η ένδειξη ότι λείπουν, με τους ίδιους στίχους', () => {
    const cried = (date: Date, variant: 'menaion' | 'panegyric' | 'common') => buildService('vespers', buildDay(date), { variant }).sections.find((s) => s.id === 'lord-i-have-cried')!.blocks;
    const verses = (b: Block[]) => b.flatMap((x) => (x.kind === 'text' && x.role === 'St' ? [`${x.fold ?? ''}|${x.text}`] : []));
    const notices = (b: Block[]) => b.flatMap((x) => (x.kind === 'rubric' && /δεν υπάρχουν ακόμη/.test(x.text) ? [x.text] : []));
    for (const [date, pronoun] of [[ymd(2026, 11, 9), 'της'], [ymd(2026, 12, 16), 'του'], [ymd(2027, 4, 10), 'του']] as const) {
      const own = cried(date, 'panegyric');
      const day = cried(date, 'menaion');
      expect([isoDate(date), notices(own)]).toEqual([isoDate(date), [expect.stringMatching(new RegExp(`^Τα στιχηρά .* Ψάλλονται από τη φυλλάδα ${pronoun}\\.$`))]]);
      expect([isoDate(date), verses(own)]).toEqual([isoDate(date), verses(day)]);
      expect(notices(day)).toEqual([]);
    }
    // Της Αγίας Ειρήνης (Μηναίον): 3 εις 4, χωρίς δικό της Δοξαστικό· το απολυτίκιό της στα Απόστιχα.
    const sung = (variant: 'menaion' | 'panegyric') =>
      buildService('vespers', buildDay(ymd(2027, 5, 5)), { variant }).sections.filter((s) => /^(lord-i-have-cried|aposticha)/.test(s.id)).flatMap((s) => s.blocks).flatMap((b) => (b.kind === 'var' ? [b.text ?? ''] : []));
    const irene = [/^Πορφύραν εξ αίματος/, /^Πορφύραν εξ αίματος/, /^Πυρός καταφλέγοντος/, /^Εθέλχθης τω έρωτι/, /^Ο διά σε θεοπάτωρ/];
    expect(sung('panegyric').slice(4, 9)).toEqual(irene.map((re) => expect.stringMatching(loose(re))));
    expect(sung('panegyric').some((t) => loose(/^Ο Χριστός η ειρήνη/).test(t))).toBe(true);
    expect(sung('panegyric').some((t) => loose(/^(Πάλιν ημίν|Στύλος γέγονας|Χριστού τον Ιεράρχην)/).test(t))).toBe(false);
    expect(sung('menaion').some((t) => loose(/^Διωγμούς εκαρτέρησας/).test(t))).toBe(true);
  });
  it('31/1 εσπέρας: τρίτη καρτέλα του Αγίου Αναστασίου του Ναυπλιέως, στιχηρά και απολυτίκιο, προεπιλεγμένη στον Ναό του', () => {
    const build = (o: Parameters<typeof buildService>[2], church?: string) =>
      buildService('vespers', buildDay(ymd(2027, 2, 1), church ? { church: { ...nikolaos, name: church, feastId: undefined } } : {}), o);
    const part = (sv: Service, id: string) => sv.sections.find((s) => s.id === id)!.blocks;
    const sung = (sv: Service, id: string) => part(sv, id).flatMap((b) => (b.kind === 'var' ? [b.text ?? ''] : []));
    const values = (sv: Service) => sv.sections.flatMap((s) => s.blocks).flatMap((b) => (b.kind === 'choice' && b.name === 'apolytikion' ? [[b.value, b.options.length]] : []));
    const ana = build({ variant: 'common' });
    // Προεόρτια 3, του Αγίου 3, Δόξα του Αγίου, Και νυν προεόρτιον.
    const hymns = [/^Η σεπτή ευτρεπίζεται/, /^Η παστάς/, /^Συμεών ιερώτατε/, /^Τον σοφόν Αναστάσιον/, /^Ου βασάνων/, /^Τον Χριστόν ωμολόγησας/, /^Δεύτε φιλεόρτων/, /^Σήμερον Συμεών/];
    expect(sung(ana, 'lord-i-have-cried')).toEqual(hymns.map((re) => expect.stringMatching(loose(re))));
    expect(sung(ana, 'apolytikia').slice(0, 3)).toEqual([/^Ο Μάρτυς σου,? Κύριε/, /^Τοις ξίφεσιν ετμήθη/, /^Ουράνιος χορός/].map((re) => expect.stringMatching(loose(re))));
    // Μία επιλογή σε στιχηρά και απολυτίκια· κάθε Άγιος στον Ναό του.
    expect(values(build({}))).toEqual([['menaion', 3], ['menaion', 3]]);
    expect(values(build({}, 'Άγιος Αναστάσιος ο Ναυπλιεύς'))).toEqual([['common', 3], ['common', 3]]);
    expect(values(build({}, 'Άγιος Τρύφων'))).toEqual([['panegyric', 3], ['panegyric', 3]]);
  });
  it('17/12 εσπέρας, Άγιοι Σεβαστιανός και συν αυτώ: πρώτα του Μηναίου, όπως στα Δίπτυχα· το δικό τους στη δεύτερη καρτέλα', () => {
    const sv = buildService('vespers', buildDay(ymd(2026, 12, 18)));
    const apol = sv.sections.find((s) => s.id === 'apolytikia')!.blocks;
    expect(apol.find((b) => b.kind === 'choice')).toMatchObject({ value: 'menaion', options: [{ label: 'Του Μηναίου' }, { label: 'Έτερον' }] });
    const sung = apol.flatMap((b) => (b.kind === 'var' ? [b.text ?? ''] : []));
    expect(sung.some((t) => loose(/^Οι Μάρτυρές σου,? Κύριε/).test(t))).toBe(true);
    expect(sung.some((t) => loose(/^Συγκλήτου σφαλλομένης/).test(t))).toBe(false);
  });
  it('17/12: του Μηναίου με Προφήτη, Παίδες και Άγιο (και το απολυτίκιο του Αγίου Διονυσίου)', () => {
    const men = texts(buildService('vespers', buildDay(ymd(2026, 12, 17))));
    expect(men.some((t) => loose(/^Μεγάλα τα της πίστεως/).test(t))).toBe(true);
    expect(men.some((t) => loose(/^Της Ζακύνθου τον γόνον/).test(t))).toBe(true);
    // Μία φορά η Εκτενής (μετά τα αναγνώσματα, όχι ξανά μετά τα απολυτίκια).
    expect(men.filter((t) => loose(/^Είπωμεν πάντες/).test(t))).toHaveLength(1);
    // Το «Αμήν» της Εκτενούς ο αναγνώστης, που συνεχίζει με το «Καταξίωσον».
    const ek = buildService('vespers', buildDay(ymd(2026, 12, 17))).sections.find((x) => x.id === 'fervent-litany')!.blocks;
    const m = ek.findIndex((b) => b.kind === 'text' && loose(/^Ότι ελεήμων/).test(b.text));
    expect(ek[m + 1]).toMatchObject({ text: expect.stringMatching(loose(/^Αμήν\.$/)), role: 'An' });
  });
});

describe('Απόλυση: ο Άγιος της ημέρας', () => {
  const saints = (y: number, m: number, d: number) => dismissalText(buildDay(ymd(y, m, d)), 'vespers').split(loose(/Άννης, /))[1]!;
  it('όπου το αρχικό κείμενο δεν ονομάζει Άγιο: από τη μνήμη της ημέρας ή τη δική μας βάση', () => {
    expect(saints(2026, 12, 16)).toMatch(loose(/^του Αγίου Προφήτου Αγγαίου, ου και την μνήμην επιτελούμεν· /));
    expect(saints(2026, 11, 5)).toMatch(loose(/^των Αγίων Μαρτύρων Γαλακτίωνος και Επιστήμης, ων και την μνήμην/));
    expect(saints(2026, 12, 17)).toMatch(loose(/^του Αγίου Προφήτου Δανιήλ και των αγίων τριών Παίδων, και του εν αγίοις πατρός ημών Διονυσίου, .*, ων και την μνήμην/));
    expect(saints(2026, 12, 15)).toMatch(loose(/^του αγίου Ιερομάρτυρος Ελευθερίου, ου/));
    // Χωρίς Ναό: «του αγίου (του ναού)», όπως στα βιβλία· με Ναό ο Άγιός του.
    expect(dismissalText(buildDay(ymd(2026, 12, 15)), 'vespers')).toMatch(loose(/πατέρων ημών· του αγίου \(του ναού\)· των αγίων και δικαίων/));
    expect(dismissalText(buildDay(ymd(2026, 12, 15), { church: nikolaos }), 'vespers')).not.toMatch(loose(/\(του ναού\)/));
  });
});

describe('Σύντομη μνήμη', () => {
  it('η κύρια μνήμη, χωρίς μεθέορτα, δεύτερες μνήμες και προσφωνήσεις', () => {
    const nativity = 'Μεθέορτα: Η κατά σάρκα Γέννησις του Κυρίου και Θεού και Σωτήρος ημών Ιησού Χριστού';
    expect(shortMemory([nativity])).toBe('Μεθέορτα: Η κατά σάρκα Γέννησις του Κυρίου');
    expect(shortMemory([nativity, 'Η Σύναξις της Υπεραγίας Θεοτόκου'])).toBe('Η Σύναξις της Υπεραγίας Θεοτόκου');
    expect(shortMemory(['Μνήμη του Αγίου Ιερομάρτυρος Κλήμεντος Αγκύρας, και του Αγίου Μάρτυρος Αγαθαγγέλου'])).toBe('Του Αγίου Ιερομάρτυρος Κλήμεντος Αγκύρας');
    expect(shortMemory(['Κυριακή του Τελώνου και του Φαρισαίου · Αρχή του Τριωδίου'])).toBe('Κυριακή του Τελώνου και του Φαρισαίου');
  });

  it('μνήμες: μία σε κάθε γραμμή, χωρίς άνω τελεία και χωρίς διπλές, όλο τον χρόνο', () => {
    expect(splitMemories('Μνήμη του Αγίου Ιωάννου του Ελεήμονος· και του Οσίου Νείλου.')).toEqual(['Μνήμη του Αγίου Ιωάννου του Ελεήμονος', 'Του Οσίου Νείλου']);
    for (let d = COVERAGE_FROM; d <= COVERAGE_TO; d = addDays(d, 1)) {
      const { commemorations } = buildDay(d);
      expect(commemorations.length).toBeGreaterThan(0);
      // Καμία μνήμη δεύτερη φορά με πιο πλήρες όνομα (π.χ. «Γρηγορίου του Παλαμά», 14/11).
      expect(commemorations.filter((a) => commemorations.some((b) => b !== a && b.startsWith(a))), d.toDateString()).toEqual([]);
      for (const c of commemorations) expect(c, d.toDateString()).not.toMatch(/[\u00B7\u0387]|^\s*$/);
    }
  });
});

describe('Κυριακή μετά τη Χριστού Γέννηση και τροπάριο μετά τη Δοξολογία', () => {
  const texts = (id: ServiceId, y: number, m: number, d: number) =>
    buildService(id, buildDay(ymd(y, m, d))).sections.flatMap((s) => s.blocks).map((b) => ('text' in b ? (b.text ?? '') : '')).join('\n');

  it('«Σήμερον σωτηρία» σε α΄ ως δ΄ ήχο, «Αναστάς εκ του μνήματος» σε βαρύ και πλαγίους', () => {
    const last = (y: number, m: number, d: number) => buildService('matins', buildDay(ymd(y, m, d))).sections.find((s) => s.id === 'doxology')!.blocks.at(-1);
    for (const [y, m, d] of [[2026, 11, 29], [2026, 12, 20], [2027, 1, 24], [2027, 5, 30]] as const)
      expect(last(y, m, d), `${d}/${m}`).toMatchObject({ text: expect.stringMatching(loose(/^Σήμερον σωτηρία/)) });
    for (const [y, m, d] of [[2026, 11, 15], [2026, 12, 27], [2027, 1, 3], [2027, 4, 18], [2027, 6, 27]] as const)
      expect(last(y, m, d), `${d}/${m}`).toMatchObject({ text: expect.stringMatching(loose(/^Αναστάς εκ του μνήματος/)) });
  });

  it('27/12/2026: στίχοι Ιακώβου και Δαυίδ στο συναξάρι, ειδικό αλληλουιάριο', () => {
    expect(texts('matins', 2026, 12, 27)).toMatch(loose(/Συ τέκτονος παις[^]*Τον Δαυΐδ εύρον/));
    expect(texts('liturgy', 2026, 12, 27)).toMatch(loose(/Μνήσθητι, Κύριε, του Δαυΐδ/));
  });
});

describe('Αλληλουιάριο της Λειτουργίας', () => {
  const readings = (iso: string) => DAY_TEXTS[iso]!.liturgy!.readings!;

  it('με τους στίχους του κάθε ημέρα που έχει αναγνώσματα', () => {
    const missing = Object.entries(DAY_TEXTS).flatMap(([iso, d]) => {
      const rd = d?.liturgy?.readings ?? [];
      const i = rd.findIndex((x) => x.kind === 'refrain' && looseStarts(x.text ?? '', 'Αλληλούϊα'));
      return i >= 0 && rd[i + 1]?.kind !== 'verse' ? [iso] : [];
    });
    expect(missing).toEqual([]);
  });

  it('Τετάρτη «Ανάστηθι, Κύριε»· Κυριακή με εορτή του ήχου· απόδοση Μεσοπεντηκοστής της εορτής', () => {
    const has = (iso: string, re: RegExp) => expect(readings(iso).map((x) => x.text ?? '').join('\n'), iso).toMatch(loose(re));
    has('2026-11-04', /Ανάστηθι, Κύριε, εις την ανάπαυσίν σου/);
    has('2026-11-08', /Ο κατοικών εν βοηθεία του Υψίστου/);
    has('2026-12-06', /Επακούσαι σου Κύριος εν ημέρα θλίψεως/);
    has('2027-06-02', /Μέγας ο Κύριος ημών/);
    has('2027-06-02', /Ινατί, ο Θεός, απώσω εις τέλος/);
  });
});
