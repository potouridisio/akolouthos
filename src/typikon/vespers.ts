// Εσπερινός: τα σταθερά του Ωρολογίου και τα μεταβλητά της ημέρας όπως στο αρχικό κείμενο.
// Όπου το αρχικό κείμενο δεν δίνει κάτι, δεν το συμπληρώνουμε από άλλη πηγή (μένουν οι σταθεροί στίχοι και οι οδηγίες).
import type { Block, Section, Service, ServiceVariant } from '../data/types';
import { GLORY_BOTH_NOW, r, t, v } from '../data/build';
import {
  COME_LET_US_WORSHIP,
  EKPH,
  JOYFUL_LIGHT,
  LENTEN_VESPERS_CLOSE,
  LENTEN_VESPERS_ENDING,
  LENTEN_VESPERS_TROPARIA,
  LENTEN_WEEKDAY_ADDITION,
  LORD_I_HAVE_CRIED_VERSES,
  SONG_OF_SIMEON,
  PSALM_103,
  PSALM_140_141,
  VESPERS_FINAL_EKPH,
  VESPERS_PROKEIMENA,
  ferventLitany,
  vespersEnding,
  greatLitany,
  vouchsafe,
  completionLitany,
  trisagionPrayers,
  HEAVENLY_KING,
  smallLitany,
} from '../data/horologion';
import { addDays, asTone, toneName } from '../calendar';
import { isoDate } from '../lib/route';
import { ref, type DayContext } from './context';
import { normalizeGreek } from './church';
import { apolytikiaBlocks, dismissalBlocks } from './hymns';
import { buildPresanctified } from './presanctified';
import { textBlocks, dayTexts, withItsVerse } from './day-texts';
import { foldBeforeStichera, markPsalms } from './psalm-marks';
import { DAY_TEXTS, kathismaText, type TextItem } from '../data/days';
import { loose, looseEquals, looseStarts } from '../lib/greek';

/** Τίτλος ενότητας και παραπομπών για το «Κύριε εκέκραξα». */
const LORD_I_HAVE_CRIED_TITLE = 'Κύριε εκέκραξα';

export function buildVespers(ctx: DayContext, variant?: ServiceVariant, artoklasia = true): Service {
  const f = ctx.feasts;
  const isSatEve = ctx.isSunday;
  const evening = (ctx.weekday + 6) % 7; // 6 = Σάββατο εσπέρας
  const great = isSatEve || ctx.festal;
  const texts = dayTexts(ctx)?.vespers;
  const sections: Section[] = [];
  const notes: string[] = [];

  // Μετά από Εσπερινή Λειτουργία (Παραμονές Χριστουγέννων και Θεοφανείων, Μ. Πέμπτη, Μ. Σάββατο) ο Εσπερινός της
  // ημέρας έχει τελεστεί το πρωί μαζί με τη Λειτουργία του Μ. Βασιλείου· το βράδυ δεν τελείται χωριστός Εσπερινός
  // (Δίπτυχα: μετά τη Λειτουργία ακολουθεί το Μεσονυκτικό και ο Όρθρος της εορτής).
  if (!texts && DAY_TEXTS[isoDate(addDays(ctx.date, -1))]?.liturgy?.full?.length) {
    const text = 'Ο Εσπερινός τελέστηκε το πρωί, μαζί με τη Θεία Λειτουργία του Μεγάλου Βασιλείου (στη Λειτουργία της προηγούμενης ημέρας).';
    return { id: 'vespers', title: 'Εσπερινός', fixedBook: 'Ωρολόγιον', sections: [{ id: 'no-vespers', title: 'Δεν τελείται χωριστός Εσπερινός', blocks: [r(text)] }], notes };
  }

  // 1. Αρχή. Διακαινήσιμος (και Απόδοση του Πάσχα): όπως στο αρχικό κείμενο, «Δόξα τη αγία…», το «Χριστός ανέστη» με τους
  // στίχους του Πάσχα και τα Ειρηνικά, χωρίς Προοιμιακό και Κάθισμα. Ώς την Απόδοση: «Χριστός ανέστη» (τρις) αντί του
  // «Δεύτε προσκυνήσωμεν».
  const textStart = texts?.full?.find((p) => p.section === 'start')?.items ?? [];
  const paschalStart = textStart.length > 0 && !textStart.some((x) => x.kind === 'heading' && loose(/Ψαλμός 103/).test(x.text ?? ''));
  const risen = textStart.filter((x) => x.kind === 'hymn' && loose(/^Χριστός ανέστη/).test(x.text ?? '')).map((x) => x.text!);
  if (paschalStart) {
    sections.push({ id: 'start', title: 'Αρχή · Χριστός ανέστη · Ειρηνικά', blocks: textBlocks(textStart, 'Εσπερινός', 'Χριστός ανέστη') });
  } else {
    sections.push({
      id: 'start',
      title: 'Αρχή του Εσπερινού',
      blocks: [
        t('Εὐλογητὸς ὁ Θεὸς ἡμῶν πάντοτε, νῦν καὶ ἀεὶ καὶ εἰς τοὺς αἰῶνας τῶν αἰώνων.', 'I'),
        t('Ἀμήν.', 'X'),
        // Η συνήθης αρχή, όπως λέγεται στις ενορίες (8/12/2026): «Δόξα σοι, ο Θεός ημών», «Βασιλεύ ουράνιε» (όχι από το
        // Πάσχα ως την Πεντηκοστή), το Τρισάγιον ώς το «Ότι σου εστιν», «Κύριε, ελέησον» (12), «Δόξα… Και νυν…».
        ...(risen.length === 3
          ? risen.map((s, i) => t(s, i === 0 ? 'I' : 'X'))
          : [
              t('Δόξα σοι, ὁ Θεὸς ἡμῶν, δόξα σοι.', 'I'),
              ...(ctx.offset >= 0 && ctx.offset <= 49 ? [] : [t(HEAVENLY_KING, 'An')]),
              ...trisagionPrayers(),
              t('Κύριε, ἐλέησον. (12)', 'An'),
              t(GLORY_BOTH_NOW, 'An'),
              ...COME_LET_US_WORSHIP.map((s) => t(s, 'An')),
            ]),
      ],
    });
    sections.push({
      id: 'prooimiakos',
      title: 'Ο Προοιμιακός Ψαλμός',
      blocks: [
        r('Ψαλμός 103 (Προοιμιακός)'),
        ...PSALM_103.map((s) => t(s, 'An')),
      ],
    });
    // 2. Ειρηνικά
    sections.push({ id: 'peace-litany', title: 'Τα Ειρηνικά', blocks: greatLitany() });
  }

  // Οι ημέρες του αρχικού κειμένου: από το «Κύριε εκέκραξα» ώς την απόλυση όπως στο αρχικό κείμενο, σε ενότητες ανά σελιδοδείκτη.
  const full = texts?.full;
  // Επιλογή μόνο στα απολυτίκια, με καρτέλες πριν από αυτά: ο δεύτερος Άγιος της ημέρας (προεπιλεγμένος στον Ναό του), ή
  // το δικό του απολυτίκιο του Αγίου αντί του κοινού του Μηναίου. Προεπιλογή του Μηναίου (common, όπου υπάρχει), όπως στα
  // Δίπτυχα 2026 και 2027.
  const apolytikion = texts?.apolytikionChoice;
  const tab: ServiceVariant =
    variant ??
    (apolytikion?.also && isPatronChurch(ctx, apolytikion.also)
      ? 'common'
      : apolytikion && isPatronChurch(ctx, apolytikion)
        ? 'panegyric'
        : apolytikion?.common
          ? 'common'
          : 'menaion');
  const picked = tab === 'panegyric' ? apolytikion?.items : tab === 'common' ? (apolytikion?.common ?? apolytikion?.also)?.items : undefined;
  // Μαζί και τα στιχηρά του, όπου ο Άγιος έχει δική του ακολουθία (Δίπτυχα, Τυπικό): οι ίδιες καρτέλες εκεί που αλλάζουν.
  const stichera = texts?.sticheraChoice;
  const withStichera = (items: TextItem[], build: (items: TextItem[]) => Block[]): Block[] => {
    if (!stichera || !apolytikion) return build(items);
    // (Χωρίς δικά του στιχηρά, π.χ. ο Απόστολος Άρχιππος 19/2: της ημέρας, που έχουν και τα δικά του.)
    const own: Partial<Record<ServiceVariant, TextItem[]>> = { panegyric: stichera.items, common: stichera.also?.items };
    const options = choiceOptions(apolytikion).map((o) => {
      const mine = own[o.value];
      return { ...o, blocks: build(mine ? replaceStichera(items, mine) : items) };
    });
    return addSticheraChoice(options, tab);
  };
  const fromTexts = !!full?.some((p) => p.section === 'lord-i-have-cried') && !dayTexts(ctx)?.presanctified;
  // Εσπερινός με Είσοδο (π.χ. 9/12, η Σύλληψις της Αγίας Άννης: «Εις τον εσπερινόν γίνεται είσοδος», Δίπτυχα): Μέγας,
  // με αρτοκλασία. Χωρίς Είσοδο απλός, και σε εορτάσιμες ημέρες (π.χ. 11/11, 14/11, 15/12: «Άνευ εισόδου»).
  const withEntrance = fromTexts ? isSatEve || full!.some((p) => p.section === 'entrance' && isEntrance(p.items)) : great;

  // 3. Κάθισμα του Ψαλτηρίου, μόνο στον Μέγα Εσπερινό, όπως στα φυλλάδια των ενοριών:
  // στις εορτές «Στιχολογούμεν του, Μακάριος ανήρ, την α΄ στάσιν», το Σάββατο εσπέρας «το πρώτον Κάθισμα του
  // Ψαλτηρίου», και η μικρή συναπτή με το «Ότι σον το κράτος». Στον απλό Εσπερινό από τα Ειρηνικά στο «Κύριε εκέκραξα».
  // (Όχι στον Εσπερινό της Αποκαθηλώσεως, Μ. Παρασκευή εσπέρας: μετά τα Ειρηνικά το «Κύριε εκέκραξα», φυλλάδες.)
  // Κλειστό: σπάνια διαβάζεται στις ενορίες (όπως οι Βασιλικοί ψαλμοί στον Όρθρο).
  const holyFridayEve = ctx.offset === -1;
  if (!paschalStart && withEntrance && !holyFridayEve && !dayTexts(ctx)?.presanctified && !withoutPsalter(ctx, full)) {
    const label = isSatEve ? 'Κάθισμα α΄ του Ψαλτηρίου' : 'Μακάριος ανήρ · α΄ στάσις';
    sections.push({
      id: 'kathisma',
      title: isSatEve ? 'Κάθισμα του Ψαλτηρίου' : 'Μακάριος ανήρ',
      blocks: [
        v(label, ref('Ψαλτήριον', 'Κάθισμα α΄'), kathismaText(1, isSatEve ? undefined : 1), { role: 'X', fold: isSatEve ? 'Ψαλμοί 1 έως 8' : 'Ψαλμοί 1 έως 3' }),
        ...smallLitany(EKPH.dominion),
      ],
    });
  }

  if (fromTexts && full) {
    const cried = (items: TextItem[]) => markLordIHaveCried(textBlocks(items, 'Εσπερινός', 'Στιχηρόν', [], { ctx, service: 'vespers' }), ctx);
    const used = new Set<string>();
    full.forEach((p, i) => {
      if (p.section === 'start') return;
      // Η Εκτενής («Ελέησον ημάς, ο Θεός… Έτι δεόμεθα…») μετά τα απολυτίκια, και στον απλό Εσπερινό (έτσι λέγεται στην
      // ενορία, 8/12/2026). Μία φορά: όπου είναι ήδη μετά τα αναγνώσματα (Μέγας Εσπερινός), όχι ξανά μετά τα απολυτίκια
      // (π.χ. 17/12/2026, φυλλάδες).
      const before = full.slice(0, i).some((q) => q.items.some((x) => x.kind === 'ektenia'));
      const items =
        p.section === 'apolytikia' && before
          ? p.items.filter((x) => x.kind !== 'ektenia')
          : p.section === 'prokeimenon'
            ? dailyProkeimenon(p.items, isSatEve)
            : p.items;
      // «Πληρώσωμεν την εσπερινήν δέησιν» (ενορία, 9/12/2026)· το αρχικό κείμενο γράφει σκέτο «την δέησιν».
      const evening = (p.section === 'apolytikia' && picked ? withApolytikia(items, picked) : items).map((x) =>
        looseEquals(x.text, 'Πληρώσωμεν την δέησιν ημών τω Κυρίω.') ? { ...x, text: 'Πληρώσωμεν τὴν ἑσπερινὴν δέησιν ἡμῶν τῷ Κυρίῳ.' } : x,
      );
      const all = textBlocks(evening, 'Εσπερινός', 'Στιχηρόν', [], { ctx, service: 'vespers' });
      // Η Εκτενής μετά τα απολυτίκια από το «Ελέησον ημάς, ο Θεός», χωρίς το «Είπωμεν πάντες» και το «Κύριε
      // παντοκράτορ» (με τις αποκρίσεις τους), όπως λέγεται στην ενορία (8/12/2026) και στις φυλλάδες.
      const blocks = p.section === 'apolytikia' ? withoutEktenisOpening(all) : all;
      if (p.section === 'apolytikia' && apolytikion) addApolytikionChoice(blocks, apolytikion, tab);
      const known = VESPERS_SECTION[p.section];
      const id = known && !used.has(known) ? known : `part-${p.section}-${i}`;
      used.add(id);
      // Η Είσοδος (όπου το αρχικό κείμενο έχει το «Σοφία. Ορθοί.»): με την οδηγία, όπως στις ημέρες χωρίς κείμενα.
      const entrance = p.section === 'entrance' && isEntrance(p.items);
      const title = vespersTitle(p.section, items);
      const done = id === 'lord-i-have-cried' ? withStichera(items, cried) : entrance ? [r('Είσοδος μετά θυμιατού.'), ...blocks] : blocks;
      // Δύο συνεχόμενα κομμάτια με τον ίδιο τίτλο (π.χ. τα απόστιχα της Διακαινησίμου): μία ενότητα, ένα chip.
      const prev = sections.at(-1);
      if (prev && prev.title === title && id.startsWith('part-')) prev.blocks.push(...done);
      else sections.push({ id, title, blocks: done });
    });
    if (withEntrance && !holyFridayEve) withArtoklasia(sections, artoklasia);
    return { id: 'vespers', title: withEntrance ? 'Μέγας Εσπερινός' : 'Εσπερινός', fixedBook: 'Ωρολόγιον', sections, notes };
  }

  // 4. Ψαλμοί 140 και 141, και τα στιχηρά (με τους στίχους τους) όπως στο αρχικό κείμενο. Οι ρόλοι όπως στο αρχικό κείμενο: ο χορός τους δύο
  // πρώτους στίχους, οι υπόλοιποι στίχοι. (Όσους στίχους παραλείπει το αρχικό κείμενο τους συμπληρώνει το markLordIHaveCried.)
  // (Όπου τα στιχηρά αρχίζουν νωρίτερα, π.χ. από το «Πεσοῦνται» στην Προηγιασμένη της Τετάρτης της Ε΄ εβδομάδος, ο
  // ψαλμός ώς τον πρώτο στίχο τους.)
  const firstVerse = texts?.lordIHaveCried?.find((x) => x.kind === 'verse')?.text ?? '';
  const cut = PSALM_140_141.findIndex((v) => looseEquals(v, firstVerse));
  const kekr = (stichera: TextItem[]): Block[] => [
    ...PSALM_140_141.slice(0, cut < 0 ? undefined : cut).map((s, i) => t(s, i < 2 ? 'X' : 'St')),
    ...(stichera.length ? textBlocks(stichera, LORD_I_HAVE_CRIED_TITLE, 'Στιχηρόν') : LORD_I_HAVE_CRIED_VERSES.map((s) => t(s, 'St'))),
  ];
  sections.push({ id: 'lord-i-have-cried', title: LORD_I_HAVE_CRIED_TITLE, blocks: withStichera(texts?.lordIHaveCried ?? [], (items) => markLordIHaveCried(kekr(items), ctx)) });

  // 5. Είσοδος, Φως ιλαρόν, Προκείμενο (και το Ευαγγέλιο, όπου το έχει το αρχικό κείμενο)
  const entr: Block[] = [];
  if (great) entr.push(r('Είσοδος μετά θυμιατού.'), t('Σοφία. Ὀρθοί.', 'D'));
  entr.push(t(JOYFUL_LIGHT, 'X'));
  if (texts?.prokeimenon?.length) entr.push(...textBlocks(dailyProkeimenon(texts.prokeimenon, isSatEve), 'Προκείμενον', 'Προκείμενον'));
  else {
    // Με έναν στίχο ο χορός ψάλλει το προκείμενο δύο φορές, ο στίχος και πάλι το προκείμενο· με δύο (όλες οι ημέρες)
    // μία φορά πριν από κάθε στίχο και στο τέλος (όπως στα φυλλάδια των ενοριών, π.χ. 24/11/2026).
    const pk = VESPERS_PROKEIMENA[evening]!;
    const lines = [pk.verses.length === 1 ? `${pk.text} (2)` : pk.text, ...pk.verses.flatMap((verse) => [`Στίχ. ${verse}`, pk.text])];
    entr.push(t('Ἑσπέρας προκείμενον.', 'D'), v(`Προκείμενον · ${toneName(asTone(pk.tone))}`, ref('Ωρολόγιον', 'Προκείμενον'), lines.join('\n'), { role: 'X' }));
  }
  sections.push({ id: 'entrance', title: 'Η Είσοδος · Φως Ιλαρόν · Προκείμενον', blocks: entr });

  // 6. Αναγνώσματα
  if (texts?.readings?.length) sections.push({ id: 'readings', title: 'Τα Αναγνώσματα', blocks: textBlocks(texts.readings, 'Αναγνώσματα', 'Ανάγνωσμα') });

  // Εσπερινός με τη Λειτουργία των Προηγιασμένων (όπου το αρχικό κείμενο έχει Προηγιασμένη).
  if (dayTexts(ctx)?.presanctified) return buildPresanctified(ctx, sections, notes);

  // 7. Εκτενής, Καταξίωσον, Πληρωθήτω
  const ek: Block[] = [];
  if (great) ek.push(...ferventLitany('An', true));
  ek.push(t(vouchsafe('εσπέρα'), 'An'));
  ek.push(...completionLitany('εσπερινήν', EKPH.good, VESPERS_FINAL_EKPH));
  sections.push({ id: 'fervent-litany', title: great ? 'Η Εκτενής · Καταξίωσον · Τα Πληρωτικά' : 'Καταξίωσον · Τα Πληρωτικά', blocks: ek });

  // 8. Απόστιχα
  if (texts?.aposticha?.length) sections.push({ id: 'aposticha', title: 'Απόστιχα', blocks: textBlocks(texts.aposticha, 'Απόστιχα', 'Απόστιχον') });

  // Στη Σαρακοστή, Κυριακή έως Πέμπτη εσπέρας (όχι εορτή ή μεθέορτα): τα τροπάρια της Σαρακοστής και το τέλος με την Ευχή
  // του Οσίου Εφραίμ· Δευτέρα έως Πέμπτη και ο Ψαλμός 33.
  const lentenEnding = (ctx.period === 'lent' && evening <= 4 && !f.main && !f.afterfeast) || ctx.offset === -53 || ctx.offset === -51;

  // 9. Νυν απολύεις, Τρισάγιο, απολυτίκια
  const apol = lentenEnding
    ? LENTEN_VESPERS_TROPARIA
    : texts?.apolytikia?.length
      ? textBlocks(picked ?? texts.apolytikia, 'Απολυτίκια', 'Απολυτίκιον')
      : apolytikiaBlocks(ctx, 'vespers');
  if (apolytikion) addApolytikionChoice(apol, apolytikion, tab);
  sections.push({ id: 'apolytikia', title: 'Νυν απολύεις · Απολυτίκια', blocks: [t(SONG_OF_SIMEON, 'I'), ...trisagionPrayers(), ...apol] });

  // 10. Απόλυση
  sections.push({
    id: 'dismissal',
    title: 'Απόλυσις',
    blocks: lentenEnding
      ? [...LENTEN_VESPERS_ENDING, ...(evening >= 1 && ctx.period === 'lent' ? LENTEN_WEEKDAY_ADDITION : []), ...LENTEN_VESPERS_CLOSE, ...dismissalBlocks(ctx, 'vespers')]
      : [...vespersEnding(), ...dismissalBlocks(ctx, 'vespers')],
  });

  // (Όχι Αρτοκλασία στον Εσπερινό της Αποκαθηλώσεως: νηστεία, ούτε στις φυλλάδες.)
  if (great && !lentenEnding && !holyFridayEve) withArtoklasia(sections, artoklasia);
  return { id: 'vespers', title: great ? 'Μέγας Εσπερινός' : 'Εσπερινός', fixedBook: 'Ωρολόγιον', sections, notes };
}

/**
 * Η Αρτοκλασία, όπως τελείται στις ενορίες (όταν προσφέρονται άρτοι): πριν από τα απόστιχα (14 και 28/11/2026 εσπέρας),
 * ολόκληρη όπως στη φυλλάδα της 2/12/2022: οι δεήσεις, η ευχή «Δέσποτα πολυέλεε», το
 * «Θεοτόκε Παρθένε», η ευλογία των άρτων και το «Πλούσιοι επτώχευσαν» (τρις), χωρίς τον Ψαλμό 33.
 */
const petition = (text: string, times = '(τρίς)') => [t(text, 'D'), t(`Κύριε, ἐλέησον. ${times}`, 'X')];
const RICH_BECAME_POOR = 'Πλούσιοι ἐπτώχευσαν καὶ ἐπείνασαν· οἱ δὲ ἐκζητοῦντες τὸν Κύριον οὐκ ἐλαττωθήσονται παντὸς ἀγαθοῦ.';
const ARTOKLASIA: Block[] = [
  ...petition('Ἐλέησον ἡμᾶς, ὁ Θεός, κατὰ τὸ μέγα ἔλεός σου, δεόμεθά σου, ἐπάκουσον καὶ ἐλέησον.'),
  ...petition('Ἔτι δεόμεθα ὑπὲρ τοῦ {BISHOP} καὶ πάσης τῆς ἐν Χριστῷ ἡμῶν ἀδελφότητος.'),
  ...petition('Ἔτι δεόμεθα ὑπὲρ τοῦ εὐσεβοῦς ἡμῶν ἔθνους, πάσης ἀρχῆς καὶ ἐξουσίας ἐν αὐτῷ, καὶ τοῦ κατὰ ξηράν, θάλασσαν καὶ ἀέρα φιλοχρίστου ἡμῶν στρατοῦ.'),
  ...petition(
    'Ἔτι δεόμεθα ὑπὲρ ἐλέους, ζωῆς, εἰρήνης, ὑγείας, σωτηρίας, ἐπισκέψεως, συγχωρήσεως καὶ ἀφέσεως τῶν ἁμαρτιῶν τῶν δούλων τοῦ Θεοῦ, τῶν ἐνοριτῶν, ἐπιτρόπων, συνδρομητῶν καὶ ἀφιερωτῶν τοῦ ἁγίου ναοῦ τούτου, καὶ τῶν δούλων αὐτοῦ (καὶ μνημονεύει τῶν ὀνομάτων τῶν προσκομισάντων τοὺς ἄρτους), τῶν ἐπιτελούντων τὴν ἁγίαν ἑορτὴν ταύτην καὶ προσφερόντων τὰ δῶρα ταῦτα.',
  ),
  ...petition(
    'Ἔτι δεόμεθα καὶ ὑπὲρ τοῦ διαφυλαχθῆναι τὴν ἁγίαν ἐκκλησίαν καὶ {PLACE_ACC}, καὶ πᾶσαν πόλιν καὶ χώραν ἀπὸ λοιμοῦ, λιμοῦ, σεισμοῦ, καταποντισμοῦ, πυρός, μαχαίρας, ἐπιδρομῆς ἀλλοφύλων καὶ ἐμφυλίου πολέμου· καὶ ὑπὲρ τοῦ ἵλεων, εὐμενῆ καὶ εὐδιάλλακτον γενέσθαι τὸν ἀγαθὸν καὶ φιλάνθρωπον Θεὸν ἡμῶν, τοῦ ἀποστρέψαι καὶ διασκεδάσαι πᾶσαν ὀργὴν καὶ νόσον τὴν καθ᾽ ἡμῶν κινουμένην καὶ ῥύσασθαι ἡμᾶς ἐκ τῆς ἐπικειμένης δικαίας αὐτοῦ ἀπειλῆς καὶ ἐλεῆσαι ἡμᾶς.',
    '(40)',
  ),
  ...petition('Ἔτι δεόμεθα καὶ ὑπὲρ τοῦ εἰσακοῦσαι Κύριον τὸν Θεὸν ἡμῶν φωνῆς τῆς δεήσεως ἡμῶν τῶν ἁμαρτωλῶν καὶ ἐλεῆσαι ἡμᾶς.'),
  t(
    'Ἐπάκουσον ἡμῶν, ὁ Θεός, ὁ σωτὴρ ἡμῶν, ἡ ἐλπὶς πάντων τῶν περάτων τῆς γῆς καὶ τῶν ἐν θαλάσσῃ μακράν· καὶ ἵλεως, ἵλεως γενοῦ ἡμῖν, Δέσποτα, ἐπὶ ταῖς ἁμαρτίαις ἡμῶν καὶ ἐλέησον ἡμᾶς. Ἐλεήμων γὰρ καὶ φιλάνθρωπος Θεὸς ὑπάρχεις, καὶ σοὶ τὴν δόξαν ἀναπέμπομεν, τῷ Πατρὶ καὶ τῷ Υἱῷ καὶ τῷ ἁγίῳ Πνεύματι, νῦν καὶ ἀεὶ καὶ εἰς τοὺς αἰῶνας τῶν αἰώνων.',
    'I',
  ),
  t('Ἀμήν.', 'X'),
  t('Εἰρήνη πᾶσι.', 'I'),
  t('Καὶ τῷ πνεύματί σου.', 'X'),
  t('Τὰς κεφαλὰς ἡμῶν τῷ Κυρίῳ κλίνωμεν.', 'D'),
  t('Σοί, Κύριε.', 'X'),
  t(
    'Δέσποτα πολυέλεε, Κύριε Ἰησοῦ Χριστέ, ὁ Θεὸς ἡμῶν, πρεσβείαις τῆς παναχράντου Δεσποίνης ἡμῶν Θεοτόκου καὶ ἀειπαρθένου Μαρίας, δυνάμει τοῦ τιμίου καὶ ζωοποιοῦ Σταυροῦ, προστασίαις τῶν τιμίων ἐπουρανίων δυνάμεων ἀσωμάτων, ἱκεσίαις τοῦ τιμίου καὶ ἐνδόξου προφήτου, προδρόμου καὶ βαπτιστοῦ Ἰωάννου, τῶν ἁγίων, ἐνδόξων καὶ πανευφήμων ἀποστόλων, τῶν ἁγίων, ἐνδόξων καὶ καλλινίκων μαρτύρων, τῶν ὁσίων καὶ θεοφόρων πατέρων ἡμῶν, (τοῦ ἁγίου τοῦ ναοῦ), τῶν ἁγίων καὶ δικαίων θεοπατόρων Ἰωακεὶμ καὶ Ἄννης, (τοῦ ἁγίου τῆς ἡμέρας), καὶ πάντων σου τῶν ἁγίων· εὐπρόσδεκτον ποίησον τὴν δέησιν ἡμῶν· δώρησαι ἡμῖν τὴν ἄφεσιν τῶν παραπτωμάτων ἡμῶν· σκέπασον ἡμᾶς ἐν τῇ σκέπῃ τῶν πτερύγων σου· ἀποδίωξον ἀφ᾽ ἡμῶν πάντα ἐχθρὸν καὶ πολέμιον· εἰρήνευσον ἡμῶν τὴν ζωήν· Κύριε, ἐλέησον ἡμᾶς καὶ τὸν κόσμον σου καὶ σῶσον τὰς ψυχὰς ἡμῶν ὡς ἀγαθὸς καὶ φιλάνθρωπος.',
    'I',
  ),
  t('Ἀμήν.', 'X'),
  r('Ο ιερεύς θυμιάζει κύκλω της τραπέζης με τους άρτους, και ο χορός ψάλλει:'),
  t('Θεοτόκε Παρθένε, χαῖρε κεχαριτωμένη Μαρία, ὁ Κύριος μετὰ σοῦ. Εὐλογημένη σὺ ἐν γυναιξί, καὶ εὐλογημένος ὁ καρπὸς τῆς κοιλίας σου, ὅτι Σωτῆρα ἔτεκες τῶν ψυχῶν ἡμῶν.', 'X'),
  t('Τοῦ Κυρίου δεηθῶμεν.', 'D'),
  t('Κύριε, ἐλέησον.', 'X'),
  t(
    'Κύριε Ἰησοῦ Χριστέ, ὁ Θεὸς ἡμῶν, ὁ εὐλογήσας τοὺς πέντε ἄρτους ἐν τῇ ἐρήμῳ, καὶ ἐξ αὐτῶν πεντακισχιλίους ἄνδρας χορτάσας, αὐτὸς εὐλόγησον καὶ τοὺς ἄρτους τούτους, τὸν σῖτον, τὸν οἶνον καὶ τὸ ἔλαιον, καὶ πλήθυνον αὐτὰ ἐν τῇ ἁγίᾳ Ἐκκλησίᾳ, {PLACE_DAT}, ἐν τοῖς οἴκοις τῶν ἑορταζόντων καὶ εἰς τὸν κόσμον σου ἅπαντα· καὶ τοὺς ἐξ αὐτῶν μεταλαμβάνοντας πιστοὺς δούλους σου ἁγίασον.',
    'I',
  ),
  t(
    'Ὅτι σὺ εἶ ὁ εὐλογῶν καὶ ἁγιάζων τὰ σύμπαντα, Χριστὲ ὁ Θεὸς ἡμῶν, καὶ σοὶ τὴν δόξαν ἀναπέμπομεν, σὺν τῷ ἀνάρχῳ σου Πατρὶ καὶ τῷ παναγίῳ καὶ ἀγαθῷ καὶ ζωοποιῷ σου Πνεύματι, νῦν καὶ ἀεὶ καὶ εἰς τοὺς αἰῶνας τῶν αἰώνων.',
    'I',
  ),
  t('Ἀμήν.', 'X'),
  r('Ο ιερεύς υψώνει έναν από τους άρτους και σχηματίζει με αυτόν σταυρό, και ο χορός ψάλλει:'),
  t(`${RICH_BECAME_POOR} (τρίς)`, 'X'),
];

/** Το τέλος του Εσπερινού μετά από Αρτοκλασία: ευθύς η ευλογία και το «Στερεώσαι» (ενορία, 28/11/2026). */
const ENDING_AFTER_ARTOKLASIA: Block[] = [
  t('Τοῦ Κυρίου δεηθῶμεν.', 'D'),
  t('Κύριε, ἐλέησον.', 'X'),
  t('Εὐλογία Κυρίου καὶ ἔλεος αὐτοῦ ἔλθοι ἐφ᾽ ὑμᾶς, τῇ αὐτοῦ θείᾳ χάριτι καὶ φιλανθρωπίᾳ, πάντοτε, νῦν καὶ ἀεὶ καὶ εἰς τοὺς αἰῶνας τῶν αἰώνων.', 'I'),
  t('Ἀμήν.', 'X'),
];

/**
 * Η Αρτοκλασία ή όχι: δική της ενότητα πριν από τα απόστιχα (μετά τη Λιτή, όπου υπάρχει), με καρτέλες («Με αρτοκλασία» /
 * «Χωρίς αρτοκλασία»). Με Αρτοκλασία, στο τέλος «ευθύς το Στερεώσαι»· χωρίς: το «Σοφία», «Ευλόγησον», «Ο ων ευλογητός»
 * (φυλλάδες: «εάν δε δεν προηγήθη αρτοκλασία»).
 */
function withArtoklasia(sections: Section[], on: boolean): void {
  const at = sections.findIndex((s) => s.id === 'aposticha');
  if (at < 0) return;
  const isWisdom = (b: Block) => b.kind === 'text' && b.role === 'D' && looseEquals(b.text, 'Σοφία.');
  const isBlessed = (b: Block) => b.kind === 'text' && loose(/^Ο ων ευλογητός/).test(b.text);
  const end = sections.find((s) => (s.id === 'apolytikia' || s.id === 'dismissal') && s.blocks.slice(s.blocks.findIndex(isWisdom) + 1).some(isBlessed) && s.blocks.some(isWisdom));
  if (!end) return;
  if (on) {
    const i = end.blocks.findIndex(isWisdom);
    const tail = end.blocks.slice(end.blocks.findIndex((b, k) => k > i && isBlessed(b)) + 1);
    // Μετά το «Ο ων ευλογητός» το «Αμήν» (χωριστά ή στην αρχή του «Στερεώσαι»): μετά την Αρτοκλασία όχι.
    const next = tail[0];
    if (next?.kind === 'text' && looseEquals(next.text, 'Αμήν.')) tail.shift();
    else if (next?.kind === 'text' && loose(/^Αμήν\. Στερεώσαι/).test(next.text)) tail[0] = { ...next, text: next.text.replace(loose(/^Αμήν\. /), '') };
    end.blocks = [...end.blocks.slice(0, i), ...ENDING_AFTER_ARTOKLASIA, ...tail];
  }
  const options = [
    { value: 'with', label: 'Με αρτοκλασία' },
    { value: 'without', label: 'Χωρίς αρτοκλασία' },
  ];
  const pick = options[on ? 0 : 1]!;
  const choice: Block = { kind: 'choice', name: 'artoklasia', options, value: pick.value, text: pick.label };
  sections.splice(at, 0, { id: 'artoklasia', title: 'Αρτοκλασία', blocks: on ? [choice, ...ARTOKLASIA] : [choice] });
}

/** Οι επικεφαλίδες των ψαλμών του «Κύριε εκέκραξα», όπως στη Σύνοψη. */
const LORD_I_HAVE_CRIED_PSALMS: [RegExp, string][] = [
  [/^Κύριε,? εκέκραξα προς σε/, 'Ψαλμός 140'],
  [/^Φωνή μου προς Κύριον εκέκραξα/, 'Ψαλμός 141'],
  [/^Εκ βαθέων εκέκραξά σοι/, 'Ψαλμός 129'],
  [/^Αινείτε τον Κύριον,? πάντα τα έθνη/, 'Ψαλμός 116'],
];

/** Το «Κύριε εκέκραξα» όπως στη Σύνοψη (επικεφαλίδες, «Στίχοι», οι στίχοι που λείπουν). Όχι συμπλήρωση στη Διακαινήσιμο. */
function markLordIHaveCried(blocks: Block[], ctx: DayContext): Block[] {
  const bright = ctx.offset >= 0 && ctx.offset <= 6;
  const marked = markPsalms(blocks, {
    heads: LORD_I_HAVE_CRIED_PSALMS,
    verses: [...PSALM_140_141, ...LORD_I_HAVE_CRIED_VERSES],
    noFill: bright,
    // Οι στίχοι ψάλλονται από το «Ρύσαί με» (όπως στην ενορία, 8/12/2026), όσα κι αν είναι τα στιχηρά.
    versesFrom: PSALM_140_141.find((v) => looseStarts(v, 'Ρύσαί με'))!,
  });
  // Οι στίχοι πριν από τα στιχηρά κλειστοί (ανοίγουν με ένα πάτημα).
  return bright ? marked : foldBeforeStichera(marked);
}

/** Μέγα προκείμενο («Τίς Θεός μέγας», «Μη αποστρέψης»…): δεν είναι της ημέρας και έχει πάνω από έναν στίχο. */
function isGreatProkeimenon(items: TextItem[]): boolean {
  const first = items.findIndex((x) => x.kind === 'refrain');
  if (first < 0 || VESPERS_PROKEIMENA.some((p) => looseEquals(p.text, items[first]!.text ?? ''))) return false;
  return items.slice(first).filter((x) => x.kind === 'verse').length > 1;
}

/**
 * Μέγας Εσπερινός «άνευ Ψαλτηρίου» (Δίπτυχα, Τυπικόν και φυλλάδες 2020–21, με το ίδιο ημερολόγιο): ό,τι έχει μέγα
 * προκείμενο (το απόγευμα δεσποτικής εορτής, π.χ. 25/12 και 6/1, και οι Κυριακές εσπέρας της Τεσσαρακοστής), και οι
 * εορτές παρακάτω.
 */
const NO_PSALTER_DATES = new Set(['12-31', '01-14', '03-25', '03-26']);
/** Ημέρες από το Πάσχα: Μ. Δευτέρα, Μεσοπεντηκοστή και Απόδοση, Ανάληψη και Απόδοση, Πεντηκοστή. */
const NO_PSALTER_OFFSETS = new Set([-6, 24, 31, 39, 47, 49]);
function withoutPsalter(ctx: DayContext, full: { section: string; items: TextItem[] }[] | undefined): boolean {
  // (Σταθερή εορτή που πέφτει Κυριακή: το Σάββατο εσπέρας έχει το κάθισμά του.)
  if (NO_PSALTER_OFFSETS.has(ctx.offset) || (!ctx.isSunday && NO_PSALTER_DATES.has(isoDate(ctx.date).slice(5)))) return true;
  return !!full?.some((p) => p.section === 'prokeimenon' && isGreatProkeimenon(p.items));
}

/**
 * Το προκείμενο της ημέρας (και σε Μέγα Εσπερινό καθημερινής): τρεις φορές με έναν στίχο («ψάλλουν εναλλάξ εκ τρίτου…
 * μετά του στίχου αυτού», Δίπτυχα §7), δηλαδή δύο φορές, ο πρώτος στίχος, και πάλι (ενορία, 8, 9 και 14/12/2026).
 * Με όλους τους στίχους, και το προκείμενο μετά από καθέναν: το Σάββατο εσπέρας (φυλλάδες· ενορία, 12/12/2026) και τα
 * μεγάλα προκείμενα («μετά των στίχων αυτού», Δίπτυχα).
 */
function dailyProkeimenon(items: TextItem[], saturdayEvening: boolean): TextItem[] {
  const first = items.findIndex((x) => x.kind === 'refrain');
  const verse = items.findIndex((x, i) => i > first && x.kind === 'verse');
  if (first < 0 || verse < 0) return items;
  if (saturdayEvening || isGreatProkeimenon(items)) return items;
  let end = verse + 1;
  while (end < items.length && (items[end]!.kind === 'refrain' || items[end]!.kind === 'verse')) end++;
  const refrain = items[first]!;
  return [...items.slice(0, first), refrain, { ...refrain }, items[verse]!, { ...refrain }, ...items.slice(end)];
}

type ApolytikionChoice = { labels: [string, string]; common?: { label: string }; also?: { label: string } };

/** Οι επιλογές του Εσπερινού, ίδιες (και με τα ίδια ονόματα) στα στιχηρά και στα απολυτίκια. Πρώτη η προεπιλογή: του Μηναίου. */
function choiceOptions({ labels, common, also }: ApolytikionChoice): { value: ServiceVariant; label: string }[] {
  const day = { value: 'menaion' as const, label: labels[0] };
  const saint = { value: 'panegyric' as const, label: labels[1] };
  if (common) return [{ value: 'common', label: common.label }, day, saint];
  return [day, saint, ...(also ? [{ value: 'common' as const, label: also.label }] : [])];
}

/** Οι καρτέλες της επιλογής απολυτικίου, ακριβώς πριν από το πρώτο απολυτίκιο. */
function addApolytikionChoice(blocks: Block[], choice: ApolytikionChoice, tab: ServiceVariant): void {
  const options = choiceOptions(choice);
  const pick = options.find((o) => o.value === tab) ?? options[0]!;
  blocks.splice(blocks.findIndex((b) => b.kind === 'var'), 0, { kind: 'choice', name: 'apolytikion', options, value: pick.value, text: pick.label });
}

/** Τα στιχηρά του Αγίου στη θέση της ημέρας: από τον πρώτο στίχο τους ώς το τέλος. */
function replaceStichera(items: TextItem[], own: TextItem[]): TextItem[] {
  const verse = own.find((x) => x.kind === 'verse');
  const at = items.findIndex((x) => x.kind === 'verse' && x.text === verse?.text);
  // (Όπου το αρχικό κείμενο αρχίζει από μεταγενέστερο στίχο, τους προηγούμενους τους συμπληρώνει το markLordIHaveCried.)
  return [...items.slice(0, Math.max(at, 0)), ...own];
}

/**
 * Τα στιχηρά της επιλογής, με τις καρτέλες εκεί όπου αλλάζουν: στον πρώτο στίχο που δεν έχει το ίδιο στιχηρό σε όλες (1/2,
 * «Ἐκ βαθέων»: του Αγίου Τρύφωνος έχει στιχηρό, του Μηναίου όχι). Πρώτη επιλογή η προεπιλεγμένη.
 */
function addSticheraChoice(all: { value: string; label: string; blocks: Block[] }[], tab: ServiceVariant): Block[] {
  const pick = all.find((o) => o.value === tab) ?? all[0]!;
  const { blocks } = pick;
  const same = (i: number) => all.every((o) => JSON.stringify(o.blocks[i]) === JSON.stringify(blocks[i]));
  let at = blocks.findIndex((_, i) => !same(i));
  if (at < 0) return blocks;
  // (Ύμνος σε κάποια από τις επιλογές: μαζί με τον στίχο του.)
  at = Math.min(...all.map((o) => withItsVerse(o.blocks, at)));
  const options = all.map(({ value, label }) => ({ value, label }));
  return [...blocks.slice(0, at), { kind: 'choice', name: 'apolytikion', options, value: pick.value, text: pick.label }, ...blocks.slice(at)];
}

/** Άλλα απολυτίκια στη θέση της ημέρας (από τον πρώτο ώς τον τελευταίο ύμνο). */
function withApolytikia(items: TextItem[], hymns: TextItem[]): TextItem[] {
  const last = items.map((x) => x.kind).lastIndexOf('hymn');
  return [...items.slice(0, items.findIndex((x) => x.kind === 'hymn')), ...hymns, ...items.slice(last + 1)];
}

/** Χωρίς τις δύο πρώτες δεήσεις της Εκτενούς («Είπωμεν πάντες», «Κύριε παντοκράτορ») και τις αποκρίσεις τους. */
function withoutEktenisOpening(blocks: Block[]): Block[] {
  return blocks.filter((b, i) => {
    const opening = (x: Block | undefined) => x?.kind === 'text' && x.role === 'D' && loose(/^(Είπωμεν πάντες|Κύριε παντοκράτορ)/).test(x.text);
    return !opening(b) && !(opening(blocks[i - 1]) && b.kind === 'text' && b.role === 'X');
  });
}

/** Οι γνωστές ενότητες κατά τον σελιδοδείκτη του αρχικού κειμένου. */
const VESPERS_SECTION: Record<string, string> = {
  'lord-i-have-cried': 'lord-i-have-cried',
  entrance: 'entrance',
  prokeimenon: 'readings',
  'fervent-litany': 'fervent-litany',
  aposticha: 'aposticha',
  apolytikia: 'apolytikia',
  litia: 'lite',
};

/** Η ενότητα του αρχικού κειμένου έχει Είσοδο («Σοφία. Ορθοί.»). */
const isEntrance = (items: TextItem[]) => items.some((x) => x.kind === 'say' && loose(/^Σοφία\. Ορθοί/).test(x.text ?? ''));

/** Ο τίτλος μιας ενότητας του Εσπερινού του αρχικού κειμένου. */
function vespersTitle(section: string, items: TextItem[]): string {
  const has = (re: RegExp) => items.some((x) => loose(re).test(`${x.label ?? ''} ${x.text ?? ''}`));
  if (section === 'lord-i-have-cried') return LORD_I_HAVE_CRIED_TITLE;
  if (section === 'entrance') return isEntrance(items) ? 'Η Είσοδος · Φως Ιλαρόν' : 'Φως Ιλαρόν';
  if (section === 'prokeimenon') return has(/το ανάγνωσμα/) ? 'Προκείμενον · Αναγνώσματα' : 'Προκείμενον';
  if (section === 'fervent-litany') return items.some((x) => x.kind === 'ektenia') ? 'Η Εκτενής · Καταξίωσον · Τα Πληρωτικά' : 'Καταξίωσον · Τα Πληρωτικά';
  if (section === 'litia') return 'Η Λιτή';
  if (section === 'aposticha') return has(/Νυν απολύεις/) ? 'Απόστιχα · Νυν απολύεις' : 'Απόστιχα';
  if (section === 'apolytikia') return 'Τρισάγιον · Απολυτίκια · Απόλυσις';
  if (has(/Ειρμός/)) return 'Κανών';
  return 'Εσπερινός';
}

/** Ο Ναός είναι του Αγίου της πανηγυρικής: από την εορτή του Ναού ή από το όνομά του. */
export function isPatronChurch(ctx: DayContext, pan: { feastId?: string; keywords?: string[][] }): boolean {
  if (pan.feastId && ctx.churchFeast?.id === pan.feastId) return true;
  const name = ctx.church ? normalizeGreek(ctx.church.name) : '';
  return !!name && !!pan.keywords?.some((group) => group.every((stem) => name.includes(normalizeGreek(stem))));
}
