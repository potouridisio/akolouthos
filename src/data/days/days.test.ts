import { describe, expect, it } from 'vitest';
import { DAY_TEXTS, kathismaText, type TextItem } from './index';
import { buildDay, buildService } from '../../typikon';
import { addDays, ymd } from '../../calendar';
import { COVERAGE_FROM, COVERAGE_TO } from '../../lib/coverage';
import { isoDate } from '../../lib/route';
import { loose } from '../../lib/greek';

const allText = (id: 'vespers' | 'matins' | 'liturgy', d: Date, variant?: 'panegyric') => JSON.stringify(buildService(id, buildDay(d), { variant }));
const firstHymn = (items?: TextItem[]) => items?.find((x) => x.kind === 'hymn')?.text;

describe('Κάλυψη', () => {
  it('κάθε ημέρα της κάλυψης έχει κείμενα του αρχικού κειμένου', () => {
    const missing: string[] = [];
    for (let d = COVERAGE_FROM; d <= COVERAGE_TO; d = addDays(d, 1)) if (!DAY_TEXTS[isoDate(d)]) missing.push(isoDate(d));
    // (Μ. Παρασκευή: ο Όρθρος της, από τη σελίδα της Μ. Πέμπτης εσπέρας.)
    expect(missing).toEqual([]);
  });
});

describe('Κείμενα του αρχικού κειμένου στις ακολουθίες', () => {
  it('Σάββατο εσπέρας (ήχος α΄): τα αναστάσιμα και το Δογματικό', () => {
    const txt = allText('vespers', ymd(2026, 11, 29));
    expect(txt).toMatch(loose(/Κυκλώσατε λαοί Σιών/));
    expect(txt).toMatch(loose(/Την παγκόσμιον δόξαν/));
  });

  it('Κυριακή Όρθρος: Εωθινό Ευαγγέλιο και το δοξαστικό των Αίνων', () => {
    const txt = allText('matins', ymd(2026, 11, 29));
    expect(txt).toMatch(loose(/Τη μιά των σαββάτων/));
    expect(txt).toMatch(loose(/Όρθρος ην βαθύς, και αι γυναίκες ήλθον/));
  });

  it('κάθε εβδομάδα: τα στιχηρά του Εσπερινού, ο πρώτος ύμνος του Όρθρου και ο Απόστολος της ημέρας', () => {
    for (let d = COVERAGE_FROM; d <= COVERAGE_TO; d = addDays(d, 9)) {
      const day = DAY_TEXTS[isoDate(d)];
      if (!day) continue;
      const k = firstHymn(day.vespers?.lordIHaveCried);
      if (k && !day.presanctified) expect(allText('vespers', d), `${isoDate(d)} Εσπερινός`).toContain(k.slice(0, 40));
      const ap = firstHymn(day.matins?.full?.flatMap((p) => p.items));
      // (Όπου είναι γραμμένο το δικό του απολυτίκιο του Αγίου, στη δεύτερη καρτέλα.)
      if (ap) expect(allText('matins', d, day.menaionApolytikia && 'panegyric'), `${isoDate(d)} Όρθρος`).toContain(ap.slice(0, 40));
      const apostle = day.liturgy?.readings?.find((x) => x.kind === 'read')?.text;
      if (apostle) expect(allText('liturgy', d), `${isoDate(d)} Λειτουργία`).toContain(apostle.slice(0, 40));
    }
  }, 30_000);

  it('Μηναίο: απολυτίκιο του Αγίου Ανδρέα', () => {
    expect(allText('vespers', ymd(2026, 11, 30))).toMatch(loose(/Ως των Αποστόλων Πρωτόκλητος/));
  });
});

describe('Ψαλτήριο', () => {
  it('όλοι οι ψαλμοί, ο 118ος ολόκληρος', () => {
    expect(kathismaText('Κάθισμα ιζ΄')!.split('\n').length).toBeGreaterThanOrEqual(176);
    // Κάθε Κάθισμα τρεις στάσεις (δύο φορές ανάμεσά τους το «Κύριε, ελέησον»).
    for (let n = 1; n <= 20; n++) expect(kathismaText(n)!.split('(3) Δόξα').length).toBe(3);
    for (const k of ['α', 'ε', 'ι', 'ιε', 'κ']) expect(kathismaText(`Κάθισμα ${k}΄`)).toBeTruthy();
  });
  it('πολυτονικό: με πνεύματα και περισπωμένες (όπως όλα τα λειτουργικά κείμενα)', () => {
    expect(kathismaText('Κάθισμα α΄')!.normalize('NFD')).toMatch(/[̓̔]/);
    expect(kathismaText('Κάθισμα α΄')!.normalize('NFD')).toMatch(/͂/);
  });
});

describe('Κανόνες του Όρθρου', () => {
  const ODES = ['α', 'γ', 'δ', 'ε', 'ς', 'ζ', 'η', 'θ'];
  // Οι μόνες ημέρες που τα βιβλία δίνουν σκέτα τριώδια: όσες ωδές έχουν.
  const TRIODIA: Record<string, string> = {
    '2027-04-23': 'εηθ', // Παρασκευή προ των Βαΐων (ο Άγιος Γεώργιος μετατίθεται)
    '2027-04-26': 'αηθ',
    '2027-04-27': 'ηθ',
    '2027-04-28': 'γηθ',
    '2027-04-30': 'εηθ',
  };
  const days = Object.entries(DAY_TEXTS).flatMap(([date, day]) => (day.matins?.full ? [{ date, parts: day.matins.full }] : []));

  /** Οι ωδές του Όρθρου: ωδή → οι ύμνοι της (ο ειρμός και τα τροπάρια). */
  const odesOf = (parts: (typeof days)[number]['parts']) => {
    const out: Record<string, TextItem[]> = {};
    for (const p of parts) {
      if (!['canon-1', 'canon-2', 'ninth-ode'].includes(p.section)) continue;
      let ode = p.section === 'ninth-ode' ? 'θ' : '';
      for (const x of p.items) {
        if (x.kind === 'heading') ode = p.section === 'ninth-ode' ? 'θ' : '';
        if (x.kind !== 'hymn') continue;
        ode = /^Ωδή (.)΄/.exec(x.label ?? '')?.[1] ?? ode;
        if (ode && !/Καταβασία|^Ο Ειρμός\. Ήχος/.test(x.label ?? '')) (out[ode] ??= []).push(x);
      }
    }
    return out;
  };

  it('κάθε Όρθρος έχει όλες τις ωδές, με ειρμό και τροπάρια', () => {
    expect(days.length).toBeGreaterThan(235);
    const bad: string[] = [];
    for (const { date, parts } of days) {
      const odes = odesOf(parts);
      for (const o of TRIODIA[date] ? [...TRIODIA[date]] : ODES) {
        const hymns = odes[o] ?? [];
        if (hymns.length < 3) bad.push(`${date} ${o}΄: ${hymns.length} ύμνοι`);
        if (o !== 'θ' && !/Ειρμός/.test(hymns[0]?.label ?? '')) bad.push(`${date} ${o}΄: χωρίς ειρμό`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('χωρίς ακροστιχίδες, κομμένα κείμενα ή ειρμούς μόνο με την αρχή τους', () => {
    const bad: string[] = [];
    for (const { date, parts } of days) {
      for (const p of parts.filter((x) => /^canon-/.test(x.section)))
        for (const x of p.items) {
          if (x.kind === 'heading' && /^Ωδή/.test(x.text ?? '')) bad.push(`${date} ${x.text}`);
          if (x.kind === 'hymn' && ((x.text ?? '').length < 45 || !/[.;!·…»)]$/.test(x.text ?? ''))) bad.push(`${date} ${x.label}: ${x.text}`);
        }
    }
    expect(bad).toEqual([]);
  });

  it('καμία ωδή δύο φορές', () => {
    const bad: string[] = [];
    for (const { date, parts } of days) {
      for (const p of parts)
        if (!/^canon-|^ninth-ode$/.test(p.section) && p.items.some((x) => x.kind === 'hymn' && /^Ωδή .*Ειρμός/.test(x.label ?? '') && !/^Ωδή η΄|^Ο Ειρμός/.test(x.label ?? '')))
          bad.push(`${date} ωδή μέσα στο ${p.section}`);
      for (const section of ['canon-1', 'canon-2', 'ninth-ode']) if (parts.filter((p) => p.section === section).length > 1) bad.push(`${date} δύο ${section}`);
      // Η θ΄ με μεγαλυνάρια: μία φορά, με την προτροπή «Τὴν Θεοτόκον» στην αρχή.
      const ninth = parts.find((p) => p.section === 'ninth-ode')?.items ?? [];
      const call = ninth.findIndex((x) => x.kind === 'say' && /^Τὴν Θεοτόκον/.test(x.text ?? ''));
      if (call > 0 && ninth.slice(0, call).some((x) => x.kind === 'hymn')) bad.push(`${date} θ΄ πριν από την «Τὴν Θεοτόκον»`);
    }
    expect(bad).toEqual([]);
  });

  it('τις Κυριακές το Ευαγγέλιο προηγείται από τους κανόνες', () => {
    const bad = days
      .filter(({ date }) => new Date(`${date}T12:00:00`).getDay() === 0)
      .filter(({ parts }) => {
        const gospel = parts.findIndex((p) => p.items.some((x) => /^Ἐκ τοῦ κατὰ/.test(x.text ?? '')));
        return gospel >= 0 && gospel > parts.findIndex((p) => p.section === 'canon-1');
      })
      .map((x) => x.date);
    expect(bad).toEqual([]);
  });
});

describe('Κυριακή όπως στην ενορία (13/12/2026)', () => {
  it('Όρθρος: κανόνες Θεοτόκου, Τριών Παίδων και Προπατόρων, υπακοή και στίχοι του συναξαρίου', () => {
    const txt = allText('matins', ymd(2026, 12, 13));
    for (const re of [/Γόνυ κάμπτει, άπασα φύσις/, /Τον άναρχον Λόγον τον εκ Πατρός/, /Πατράσιν αίνον προσάξωμεν/, /Υμνήσωμεν πιστοί, τους Προπάτορας πάντας/, /Δέξασθε χαράν οι πάλαι Προπάτορες/]) expect(txt).toMatch(loose(re));
    const full = DAY_TEXTS['2026-12-13']!.matins!.full!.flatMap((p) => p.items);
    expect(full.find((x) => loose(/^Εις δρόσον τοις Παισί/).test(x.text ?? ''))?.label).toBe('Υπακοή');
  });

  it('πριν από την καταβασία «Μυστήριον ξένον» ο στίχος «Μεγάλυνον, ψυχή μου»', () => {
    for (const [iso, d] of Object.entries(DAY_TEXTS)) {
      const items = d!.matins?.full?.find((p) => p.section === 'ninth-ode')?.items ?? [];
      const k = items.findIndex((x) => /Καταβασία/.test(x.label ?? '') && loose(/^Μυστήριον ξένον/).test(x.text ?? ''));
      if (k > 0) expect(items[k - 1]!.text, iso).toMatch(loose(/^Μεγάλυνον ψυχή μου, την τιμιωτέραν/));
    }
  });

  it('Λειτουργία: αντίφωνα της Κυριακής, υπακοή του ήχου και τα δύο κοντάκια στην Είσοδο', () => {
    const lit = buildService('liturgy', buildDay(ymd(2026, 12, 13)));
    const text = (id: string) => JSON.stringify(lit.sections.find((x) => x.id === id));
    expect(text('antiphon-1')).toMatch(loose(/Ευλόγει, η ψυχή μου, τον Κύριον/));
    expect(text('antiphon-2')).toMatch(loose(/Αίνει, η ψυχή μου, τον Κύριον/));
    expect(text('antiphon-3')).toMatch(loose(/Εξομολογείσθε τω Κυρίω/));
    const ent = text('entrance');
    const at = [/Εκπλήττων τη οράσει/, /Χειρόγραφον εικόνα/, /Η Παρθένος σήμερον/].map((re) => ent.search(loose(re)));
    expect(at.every((x) => x > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});

describe('Όρθροι όπως στα Δίπτυχα 2026 και 2027', () => {
  const parts = (iso: string, section: string) => DAY_TEXTS[iso]!.matins!.full!.find((p) => p.section === section)?.items ?? [];
  const has = (iso: string, section: string, re: RegExp) => parts(iso, section).some((x) => loose(re).test(x.text ?? ''));
  /** Τα μεσώδια: μετά την αίτηση της γ΄ ωδής έως τη δ΄. */
  const mesodia = (iso: string) => {
    const items = parts(iso, 'canon-1');
    const end = items.findIndex((x) => /^Ωδή δ΄/.test(x.label ?? ''));
    const start = items.slice(0, Math.max(end, 0)).map((x) => x.kind).lastIndexOf('say') + 1;
    return end > 0 && start > 0 ? items.slice(start, end) : [];
  };

  it('μεσώδια: «Δόξα. Καὶ νῦν» πριν από το θεοτοκίο, ποτέ το ίδιο κάθισμα τρεις φορές', () => {
    const bad: string[] = [];
    for (const iso of Object.keys(DAY_TEXTS)) {
      const seg = DAY_TEXTS[iso]!.matins?.full ? mesodia(iso) : [];
      seg.forEach((x, k) => {
        if (/^(Θεοτοκίον|Σταυροθεοτοκίον)/.test(x.label ?? '') && seg[k - 1]?.kind === 'hymn') bad.push(`${iso} θεοτοκίο χωρίς Δόξα`);
      });
      const texts = seg.filter((x) => x.kind === 'hymn').map((x) => (x.text ?? '').slice(0, 40));
      if (texts.some((t) => texts.filter((u) => u === t).length > 2)) bad.push(`${iso} το ίδιο τρεις φορές`);
    }
    expect(bad).toEqual([]);
  });

  it('καμία οδηγία των βιβλίων σαν ύμνος, κανένας στίχος και κανένα «Δόξα» διπλά', () => {
    const bad: string[] = [];
    for (const [iso, d] of Object.entries(DAY_TEXTS))
      for (const p of d!.matins?.full ?? [])
        p.items.forEach((x, k) => {
          const q = p.items[k - 1];
          if (x.kind === 'hymn' && loose(/^(Ιστέον ότι|Γίνεται δε και αύθις|Μετά ταύτα ψάλλομεν|Σημείωσις)/).test(x.text ?? '')) bad.push(`${iso} ${p.section} οδηγία`);
          if (x.kind === 'verse' && q?.kind === 'verse' && q.text === x.text) bad.push(`${iso} ${p.section} στίχος`);
          if (x.kind === 'bothnow' && q?.kind === 'glory') bad.push(`${iso} ${p.section} Δόξα`);
        });
    expect(bad).toEqual([]);
  });

  it('θ΄ ωδή: ο κανόνας της εορτής και του κάθε Αγίου', () => {
    for (const iso of ['2027-05-27', '2027-05-28', '2027-05-29', '2027-06-01']) expect(has(iso, 'ninth-ode', /^Νέαν και καινήν πολιτείαν/), iso).toBe(true);
    expect(has('2027-02-07', 'ninth-ode', /^Τοις πριν νεογνών/)).toBe(true);
    expect(has('2026-11-23', 'ninth-ode', /^Μίαν τρισυπόστατον/)).toBe(true);
    expect(has('2026-11-24', 'ninth-ode', /^Ιδού σε χοροί/)).toBe(true);
  });

  it('υπακοή μία φορά, μετά τη γ΄ ωδή: Χριστούγεννα, Βαΐων, Θωμά', () => {
    for (const iso of ['2026-12-25', '2027-04-25', '2027-05-09']) {
      expect(mesodia(iso).filter((x) => /^Υπακοή/.test(x.label ?? '')), iso).toHaveLength(1);
      expect(parts(iso, 'psalm-50').some((x) => /^Υπακοή/.test(x.label ?? '')), iso).toBe(false);
    }
  });

  it('25/5 του Παραλύτου και 24/6 με τον κανόνα της Πεντηκοστής πρώτο', () => {
    expect(has('2027-05-25', 'canon-1', /^Θαυμαστός ενδόξως/)).toBe(true);
    expect(has('2027-05-25', 'canon-1', /^Θαλάσσης το ερυθραίον/)).toBe(false);
    expect(parts('2027-06-24', 'canon-1')[0]!.text).toMatch(loose(/^Πόντω εκάλυψε Φαραώ/));
    expect(parts('2027-06-24', 'kontakion').some((x) => loose(/^Ότε καταβάς/).test(x.text ?? ''))).toBe(false);
  });
});

describe('Εσπερινοί όπως στα Δίπτυχα 2026 και 2027', () => {
  const sung = (iso: string, id: string) => {
    const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
    const sv = buildService('vespers', buildDay(ymd(y, m, d)));
    return sv.sections.filter((s) => s.id === id).flatMap((s) => s.blocks).flatMap((b) => (b.kind === 'var' ? [b.text ?? ''] : []));
  };

  it('κάθε Εσπερινός με στιχηρά στο «Κύριε εκέκραξα» και απολυτίκια', () => {
    const bad: string[] = [];
    for (let date = COVERAGE_FROM; date <= COVERAGE_TO; date = addDays(date, 1)) {
      const iso = isoDate(date);
      if (!DAY_TEXTS[iso]?.vespers) continue;
      // (Πεντηκοστάριο: τα στιχηρά στην αρχή, μαζί με το «Κύριε εκέκραξα».)
      if ([...sung(iso, 'start'), ...sung(iso, 'lord-i-have-cried')].length < 3) bad.push(`${iso} Κύριε εκέκραξα`);
    }
    expect(bad).toEqual([]);
  }, 120_000);

  it('11/3 εσπέρας (Παρασκευή) και 4/4 εσπέρας (Κατανυκτικός): πλήρης Εσπερινός', () => {
    expect(sung('2027-03-12', 'lord-i-have-cried').some((t) => loose(/^Πάτερ θεόφρον Θεόφανες/).test(t))).toBe(true);
    expect(sung('2027-03-12', 'aposticha').some((t) => loose(/^Ο του Κυρίου Σταυρός/).test(t))).toBe(true);
    expect(sung('2027-04-05', 'lord-i-have-cried').some((t) => loose(/^Μέγιστον θαύμα/).test(t))).toBe(true);
    expect(sung('2027-04-05', 'aposticha').some((t) => loose(/^Ατενίσαι/).test(t))).toBe(true);
  });

  it('Προηγιασμένη της Τετάρτης της Ε΄ εβδομάδος (14/4): από το «Πεσοῦνται», ιδιόμελο, μαρτυρικό, προσόμοια και τα κατ᾽ αλφάβητον', () => {
    const st = sung('2027-04-15', 'lord-i-have-cried');
    expect(st).toHaveLength(31);
    expect(st[0]).toMatch(loose(/^Τοις των εμών λογισμών/));
    expect(st.at(-2)).toMatch(loose(/^Ω της αφάτου σου/));
    expect(st.at(-1)).toMatch(loose(/^Ω τη αρρήτω συγκαταβάσει/));
  });

  it('Κατανυκτικοί Εσπερινοί: «Πάντων προστατεύεις» πριν από την απόλυση', () => {
    for (const iso of ['2027-03-15', '2027-03-22', '2027-03-29', '2027-04-05', '2027-04-12', '2027-04-19'])
      expect([iso, DAY_TEXTS[iso]!.vespers!.full!.find((p) => p.section === 'apolytikia')!.items.some((x) => loose(/^Πάντων προστατεύεις/).test(x.text ?? ''))]).toEqual([iso, true]);
  });

  it('μεθέορτα της Μεσοπεντηκοστής: «Μεσούσης της εορτής», όχι το αναστάσιμο της Κυριακής', () => {
    for (const iso of ['2027-05-27', '2027-05-28', '2027-05-29', '2027-05-31', '2027-06-01', '2027-06-02']) {
      const apol = sung(iso, 'apolytikia');
      expect([iso, apol.some((t) => loose(/^Μεσούσης της εορτής/).test(t)), apol.some((t) => loose(/^Ευφραινέσθω τα ουράνια/).test(t))]).toEqual([iso, true, false]);
    }
  });
});

describe('Απολυτίκια της Λειτουργίας όπως στα Δίπτυχα 2026 και 2027', () => {
  const sung = (y: number, m: number, d: number, id: 'matins' | 'liturgy', title: RegExp) =>
    buildService(id, buildDay(ymd(y, m, d)))
      .sections.filter((s) => title.test(s.title))
      .flatMap((s) => s.blocks)
      .flatMap((b) => (b.kind === 'var' && !/Κάθισμα|Κοντάκιον/.test(b.label) ? [b.text ?? ''] : []));
  const starts = (a: string[]) => a.map((t) => t.slice(0, 12));

  it('17/12: και του Αγίου Διονυσίου μετά την Είσοδο, όπως στον Όρθρο', () => {
    const l = sung(2026, 12, 17, 'liturgy', /Είσοδος/);
    expect(l.some((t) => loose(/^Μεγάλα τα της πίστεως/).test(t)) && l.some((t) => loose(/^Της Ζακύνθου τον γόνον/).test(t))).toBe(true);
  });

  it('25/6/2027, απόδοση του Γενεσίου του Προδρόμου: «Ευλογητός ει», «Προφήτα και Πρόδρομε», όπως 24/6', () => {
    expect(starts(sung(2027, 6, 25, 'liturgy', /Είσοδος/))).toEqual(starts(sung(2027, 6, 24, 'liturgy', /Είσοδος/)));
  });

  it('19/12: μόνο του Αγίου Ιγνατίου, «Δόξα, το αυτό»· όχι το κοινό του Μάρτυρος', () => {
    const m = sung(2026, 12, 19, 'matins', /Θεός Κύριος/);
    expect(m.filter((t) => loose(/^Και τρόπων μέτοχος/).test(t))).toHaveLength(2);
    const l = sung(2026, 12, 19, 'liturgy', /Είσοδος/);
    for (const a of [m, l]) expect(a.some((t) => loose(/^Ο Μάρτυς σου Κύριε/).test(t))).toBe(false);
    expect(l.some((t) => loose(/^Και τρόπων μέτοχος/).test(t))).toBe(true);
  });
});
