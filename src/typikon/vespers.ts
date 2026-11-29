import type { Block, Section, Service } from '../data/types';
import { DOXA, KAI_NYN, r, t, v } from '../data/build';
import {
  APOSTICHA_VERSES_SUNDAY,
  APOSTICHA_VERSES_WEEKDAY,
  DEFTE_PROSKYNISOMEN,
  EKPH,
  FOS_ILARON,
  KEKRAGARION_VERSES,
  MAKARIOS_ANIR,
  NYN_APOLYEIS,
  PSALM_103,
  PSALM_140_141,
  VESPERS_FINAL_EKPH,
  VESPERS_KATHISMA,
  VESPERS_PROKEIMENA,
  ekteni,
  endingBeforeDismissal,
  greatLitany,
  kataxioson,
  plirothito,
  smallLitany,
  trisagionPrayers,
} from '../data/horologion';
import { OCTOECHOS } from '../data/octoechos';
import { asTone, formatLong, RANK_ORDER, rankValue, toneName } from '../calendar';
import { eveName, feastRef, menaionRef, ref, seasonRef, shortName, type DayContext } from './context';
import { apolytikiaBlocks, dismissalBlocks } from './hymns';
import { expandStichera, interleave, versesRubric, type StichiraGroup } from './stichera';

/** Πόσα στιχηρά στο «Κύριε εκέκραξα»: 10 Σάββατο εσπέρας, 8 εορτές, 6 καθημερινές. */
export function kekragarionPlan(ctx: DayContext): StichiraGroup[] {
  const f = ctx.feasts;
  const eve = eveName(ctx);
  const place = ['Εσπερινός', 'Κύριε εκέκραξα'];
  const season = seasonRef(ctx, eve, ...place);
  const menaionSource = f.main ?? f.afterfeast?.feast ?? f.movable ?? f.special ?? f.saint;
  const menaion = menaionSource ? feastRef(menaionSource, ctx, ...place) : menaionRef(ctx, ...place);
  const menLabel = menaionSource ? (menaionSource === f.saint ? 'του Αγίου' : `· ${shortName(menaionSource)}`) : 'του Μηναίου';

  if (ctx.despotic && f.main) {
    return [{ label: 'της εορτής', count: 8, ref: feastRef(f.main, ctx, ...place) }];
  }
  if (ctx.isSunday) {
    const tone = ctx.tone;
    const label = tone ? 'Αναστάσιμα' : 'του Πεντηκοσταρίου';
    return [
      { label, count: 7, ref: season, texts: tone ? OCTOECHOS[tone]?.vespersStichera : undefined },
      { label: menLabel.replace(/^· /, ''), count: 3, ref: menaion },
    ];
  }
  const top = Math.max(rankValue(f.main), rankValue(f.saint));
  if (top >= RANK_ORDER.polyeleos || f.main) {
    return [{ label: menLabel.replace(/^· /, ''), count: 8, ref: menaion }];
  }
  if (top >= RANK_ORDER.doxology) {
    return [{ label: menLabel.replace(/^· /, ''), count: 6, ref: menaion }];
  }
  const seasonLabel = ctx.period === 'ordinary' ? 'της Οκτωήχου' : ctx.period === 'pentecostarion' ? 'του Πεντηκοσταρίου' : 'του Τριωδίου';
  return [
    { label: seasonLabel, count: 3, ref: season },
    { label: menLabel.replace(/^· /, ''), count: 3, ref: menaion },
  ];
}

export function buildVespers(ctx: DayContext): Service {
  const f = ctx.feasts;
  const isSatEve = ctx.isSunday;
  const evening = (ctx.weekday + 6) % 7; // 6 = Σάββατο εσπέρας
  const great = isSatEve || ctx.festal;
  const sections: Section[] = [];
  const notes: string[] = [
    `Ο Εσπερινός ανήκει λειτουργικά στην επόμενη ημέρα: ${formatLong(ctx.date)}.`,
  ];
  if (ctx.offset >= 0 && ctx.offset <= 6) {
    notes.push('Διακαινήσιμος: ο Εσπερινός ψάλλεται πασχαλίως (Πεντηκοστάριο)· φαίνεται το γενικό σχήμα.');
  }

  // 1. Αρχή
  sections.push({
    id: 'arxi',
    title: 'Αρχή · Προοιμιακός',
    blocks: [
      t('Ευλογητός ο Θεός ημών, πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
      t('Αμήν.', 'X'),
      ...DEFTE_PROSKYNISOMEN.map((s) => t(s, 'An')),
      r('Ψαλμός 103 (Προοιμιακός)'),
      ...PSALM_103.map((s) => t(s, 'An')),
    ],
  });

  // 2. Ειρηνικά
  sections.push({ id: 'eirinika', title: 'Μεγάλη Συναπτή', blocks: greatLitany() });

  // 3. Κάθισμα Ψαλτηρίου
  const kathisma = VESPERS_KATHISMA[evening] ?? null;
  const kathBlocks: Block[] = [];
  if (evening === 6) {
    kathBlocks.push(r('Στιχολογείται η α΄ στάσις του α΄ καθίσματος «Μακάριος ανήρ».'), ...MAKARIOS_ANIR.map((s) => t(s, 'X')));
    kathBlocks.push(...smallLitany(EKPH.kratos));
  } else if (kathisma) {
    kathBlocks.push(
      v('Κάθισμα Ψαλτηρίου', ref('Ψαλτήριο', kathisma), undefined, {
        note: 'Στις ενορίες συχνά παραλείπεται ή στιχολογείται το ιη΄ κάθισμα.',
      }),
      ...smallLitany(EKPH.kratos),
    );
  } else {
    kathBlocks.push(r('Κυριακή εσπέρας: δεν στιχολογείται κάθισμα Ψαλτηρίου.'));
  }
  sections.push({ id: 'kathisma', title: 'Κάθισμα Ψαλτηρίου', blocks: kathBlocks });

  // 4. Κύριε εκέκραξα
  const plan = kekragarionPlan(ctx);
  const stichera = expandStichera(plan);
  const kekr: Block[] = [
    r(`Κύριε εκέκραξα· ${versesRubric(stichera.length)}`),
    ...PSALM_140_141.map((s) => t(s, 'X')),
    ...interleave(KEKRAGARION_VERSES, stichera),
    t(DOXA, 'X'),
  ];
  const doxSource = f.main ?? f.afterfeast?.feast ?? f.saint ?? f.movable;
  kekr.push(
    v(
      'Δοξαστικό',
      doxSource ? feastRef(doxSource, ctx, 'Εσπερινός', 'Κύριε εκέκραξα', 'Δόξα') : menaionRef(ctx, 'Εσπερινός', 'Κύριε εκέκραξα', 'Δόξα'),
      undefined,
      { note: 'Αν δεν υπάρχει δοξαστικό, λέγεται ενωμένο «Δόξα… Και νυν…».' },
    ),
  );
  kekr.push(t(KAI_NYN, 'X'));
  if (isSatEve && ctx.tone && !ctx.despotic) {
    kekr.push(
      v('Θεοτοκίο (Δογματικό)', seasonRef(ctx, eve(ctx), 'Κύριε εκέκραξα', 'Δογματικό'), OCTOECHOS[ctx.tone]?.dogmatikon, {
        tone: toneName(ctx.tone),
      }),
    );
  } else if (ctx.despotic && f.main) {
    kekr.push(v('Και νυν · της εορτής', feastRef(f.main, ctx, 'Εσπερινός', 'Κύριε εκέκραξα', 'Και νυν')));
  } else {
    kekr.push(v('Θεοτοκίο', menaionRef(ctx, 'Εσπερινός', 'Κύριε εκέκραξα', 'Θεοτοκίο')));
  }
  sections.push({ id: 'kekragarion', title: 'Κύριε εκέκραξα', blocks: kekr });

  // 5. Είσοδος, Φως ιλαρόν, Προκείμενο
  const pk = VESPERS_PROKEIMENA[evening]!;
  const entr: Block[] = [];
  if (great) entr.push(r('Είσοδος μετά θυμιατού.'), t('Σοφία. Ορθοί.', 'D'));
  entr.push(t(FOS_ILARON, 'X'));
  entr.push(t('Πρόσχωμεν. Ειρήνη πάσι. Σοφία. Πρόσχωμεν.', 'D'));
  entr.push(
    v(`Προκείμενο ${eve(ctx)}`, ref('Ωρολόγιο', 'Εσπερινός', 'Προκείμενα της εβδομάδος', eve(ctx)), pk.text, {
      tone: toneName(asTone(pk.tone)),
    }),
  );
  for (const verse of pk.verses) entr.push(t(verse, 'St'), t(pk.text, 'X'));
  sections.push({ id: 'eisodos', title: 'Είσοδος · Φως ιλαρόν · Προκείμενο', blocks: entr });

  // 6. Αναγνώσματα
  const readSrc = [f.main, f.saint, f.afterfeast?.apodosis ? f.afterfeast.feast : null].find((x) => x?.readings?.vespers?.length);
  if (readSrc?.readings?.vespers) {
    const rb: Block[] = [r('Αναγνώσματα (Παλαιά Διαθήκη)')];
    readSrc.readings.vespers.forEach((rd, i) => {
      rb.push(t('Σοφία.', 'D'), v(`Ανάγνωσμα ${i + 1}`, feastRef(readSrc, ctx, 'Εσπερινός', 'Αναγνώσματα', rd)));
    });
    sections.push({ id: 'anagnosmata', title: 'Αναγνώσματα', blocks: rb });
  }

  // 7. Εκτενής, Καταξίωσον, Πληρωθήτω
  const ek: Block[] = [];
  if (great) ek.push(...ekteni());
  ek.push(t(kataxioson('εσπέρα'), 'An'));
  ek.push(...plirothito('εσπερινήν', EKPH.agathos, VESPERS_FINAL_EKPH));
  sections.push({
    id: 'ektenis',
    title: great ? 'Εκτενής · Καταξίωσον · Πληρωθήτω' : 'Καταξίωσον · Πληρωθήτω',
    blocks: ek,
  });

  // 8. Απόστιχα
  const ap: Block[] = [];
  if (ctx.despotic && f.main) {
    ap.push(v('Απόστιχα της εορτής', feastRef(f.main, ctx, 'Εσπερινός', 'Απόστιχα'), undefined, { note: 'Με τους στίχους της εορτής.' }));
  } else if (isSatEve) {
    const st = expandStichera([{ label: ctx.tone ? 'Αναστάσιμα' : 'του Πεντηκοσταρίου', count: 4, ref: seasonRef(ctx, eve(ctx), 'Απόστιχα') }]);
    ap.push(...interleave(APOSTICHA_VERSES_SUNDAY, st, false));
  } else if (ctx.festal && (f.main || f.saint)) {
    const src = (f.main ?? f.saint)!;
    ap.push(v('Απόστιχα', feastRef(src, ctx, 'Εσπερινός', 'Απόστιχα'), undefined, { note: 'Με τους στίχους του Μηναίου.' }));
  } else {
    const st = expandStichera([{ label: ctx.period === 'ordinary' ? 'της Οκτωήχου' : 'της περιόδου', count: 3, ref: seasonRef(ctx, eve(ctx), 'Απόστιχα') }]);
    ap.push(...interleave(APOSTICHA_VERSES_WEEKDAY, st, false));
  }
  ap.push(t(DOXA, 'X'));
  ap.push(v('Δοξαστικό των Αποστίχων', (doxSource ? feastRef(doxSource, ctx, 'Εσπερινός', 'Απόστιχα', 'Δόξα') : menaionRef(ctx, 'Εσπερινός', 'Απόστιχα', 'Δόξα')), undefined, { note: 'Αν υπάρχει.' }));
  ap.push(t(KAI_NYN, 'X'));
  ap.push(v('Θεοτοκίο', isSatEve && ctx.tone ? seasonRef(ctx, eve(ctx), 'Απόστιχα', 'Θεοτοκίο') : menaionRef(ctx, 'Εσπερινός', 'Απόστιχα', 'Θεοτοκίο')));
  sections.push({ id: 'aposticha', title: 'Απόστιχα', blocks: ap });

  // 9. Νυν απολύεις, Τρισάγιο, απολυτίκια
  sections.push({
    id: 'apolytikia',
    title: 'Νυν απολύεις · Απολυτίκια',
    blocks: [t(NYN_APOLYEIS, 'An'), ...trisagionPrayers(), ...apolytikiaBlocks(ctx, 'vespers')],
  });

  // 10. Απόλυση
  sections.push({
    id: 'apolysi',
    title: 'Απόλυση',
    blocks: [...endingBeforeDismissal(), ...dismissalBlocks(ctx, 'vespers')],
  });

  return { id: 'vespers', title: great ? 'Μέγας Εσπερινός' : 'Εσπερινός', fixedBook: 'Ωρολόγιο', sections, notes };
}

function eve(ctx: DayContext): string {
  return eveName(ctx);
}
