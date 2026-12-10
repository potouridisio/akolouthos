// Εσπερινός: τα σταθερά του Ωρολογίου και τα μεταβλητά της ημέρας όπως στο GOA Digital Chant Stand (dcs.goarch.org).
// Όπου το DCS δεν δίνει κάτι, δεν το συμπληρώνουμε από άλλη πηγή (μένουν οι σταθεροί στίχοι και οι οδηγίες).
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
import { paraklesisByTypikon } from './paraklesis';
import { dcsBlocks, dcsDay } from './dcs';
import { foldBeforeStichera, markPsalms } from './psalm-marks';
import { DCS_DAYS, kathismaText, type DcsItem } from '../data/imported';

/** Τίτλος ενότητας και παραπομπών για το «Κύριε εκέκραξα». */
const LORD_I_HAVE_CRIED_TITLE = 'Κύριε εκέκραξα';

export function buildVespers(ctx: DayContext, variant?: ServiceVariant, artoklasia = true, paraklesisFollows?: boolean): Service {
  const f = ctx.feasts;
  const isSatEve = ctx.isSunday;
  const evening = (ctx.weekday + 6) % 7; // 6 = Σάββατο εσπέρας
  const great = isSatEve || ctx.festal;
  const dcs = dcsDay(ctx)?.vespers;
  const sections: Section[] = [];
  const notes: string[] = [];

  // Μετά από Εσπερινή Λειτουργία (Παραμονές Χριστουγέννων και Θεοφανείων, Μ. Πέμπτη, Μ. Σάββατο) ο Εσπερινός της
  // ημέρας έχει τελεστεί το πρωί μαζί με τη Λειτουργία του Μ. Βασιλείου· το βράδυ δεν τελείται χωριστός Εσπερινός
  // (Δίπτυχα: μετά τη Λειτουργία ακολουθεί το Μεσονυκτικό και ο Όρθρος της εορτής).
  if (!dcs && DCS_DAYS[isoDate(addDays(ctx.date, -1))]?.liturgy?.full?.length) {
    const text = 'Ο Εσπερινός τελέστηκε το πρωί, μαζί με τη Θεία Λειτουργία του Μεγάλου Βασιλείου (στη Λειτουργία της προηγούμενης ημέρας).';
    return { id: 'vespers', title: 'Εσπερινός', fixedBook: 'Ωρολόγιον', sections: [{ id: 'no-vespers', title: 'Δεν τελείται χωριστός Εσπερινός', blocks: [r(text)] }], notes };
  }

  // 1. Αρχή. Διακαινήσιμος (και Απόδοση του Πάσχα): όπως στο DCS, «Δόξα τη αγία…», το «Χριστός ανέστη» με τους
  // στίχους του Πάσχα και τα Ειρηνικά, χωρίς Προοιμιακό και Κάθισμα. Ώς την Απόδοση: «Χριστός ανέστη» (τρις) αντί του
  // «Δεύτε προσκυνήσωμεν».
  const dcsStart = dcs?.full?.find((p) => p.bk === 'start')?.items ?? [];
  const paschalStart = dcsStart.length > 0 && !dcsStart.some((x) => x.kind === 'heading' && /Ψαλμός 103/.test(x.text ?? ''));
  const risen = dcsStart.filter((x) => x.kind === 'hymn' && /^Χριστός ανέστη/.test(x.text ?? '')).map((x) => x.text!);
  if (paschalStart) {
    sections.push({ id: 'start', title: 'Αρχή · Χριστός ανέστη · Ειρηνικά', blocks: dcsBlocks(dcsStart, 'Εσπερινός', 'Χριστός ανέστη') });
  } else {
    sections.push({
      id: 'start',
      title: 'Αρχή του Εσπερινού',
      blocks: [
        t('Ευλογητός ο Θεός ημών πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
        t('Αμήν.', 'X'),
        // Η συνήθης αρχή, όπως λέγεται στις ενορίες (8/12/2026): «Δόξα σοι, ο Θεός ημών», «Βασιλεύ ουράνιε» (όχι από το
        // Πάσχα ως την Πεντηκοστή), το Τρισάγιον ώς το «Ότι σου εστιν», «Κύριε, ελέησον» (12), «Δόξα… Και νυν…».
        ...(risen.length === 3
          ? risen.map((s, i) => t(s, i === 0 ? 'I' : 'X'))
          : [
              t('Δόξα σοι, ο Θεός ημών, δόξα σοι.', 'I'),
              ...(ctx.offset >= 0 && ctx.offset <= 49 ? [] : [t(HEAVENLY_KING, 'An')]),
              ...trisagionPrayers(),
              t('Κύριε, ελέησον. (12)', 'An'),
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

  // Η πανηγυρική ακολουθία, όπου υπάρχει: επιλογή, προεπιλεγμένη στον Ναό του Αγίου (αλλού η ακολουθία του Μηναίου).
  const pan = dcs?.panegyric;
  const chosen: ServiceVariant | undefined = pan ? (variant ?? (isPatronChurch(ctx, pan) ? 'panegyric' : 'menaion')) : undefined;
  const choice = pan
    ? { variants: [{ value: 'menaion' as const, label: 'Του Μηναίου' }, { value: 'panegyric' as const, label: 'Πανηγυρική' }], variant: chosen }
    : {};

  // Οι ημέρες του DCS: από το «Κύριε εκέκραξα» ώς την απόλυση όπως στο DCS, σε ενότητες ανά σελιδοδείκτη.
  const full = chosen === 'panegyric' ? pan!.full : dcs?.full;
  if (chosen === 'panegyric') notes.push(pan!.title);
  const fromDcs = !!full?.some((p) => p.bk === '01') && !dcsDay(ctx)?.presanctified;
  // Εσπερινός με Είσοδο (π.χ. 9/12, η Σύλληψις της Αγίας Άννης: «Εις τον εσπερινόν γίνεται είσοδος», Δίπτυχα): Μέγας,
  // με αρτοκλασία. Χωρίς Είσοδο απλός, και σε εορτάσιμες ημέρες (π.χ. 11/11, 14/11, 15/12: «Άνευ εισόδου»).
  const withEntrance = fromDcs ? isSatEve || full!.some((p) => p.bk === '02' && isEntrance(p.items)) : great;

  // 3. Κάθισμα του Ψαλτηρίου, μόνο στον Μέγα Εσπερινό, όπως στα φυλλάδια των ενοριών (users.uoa.gr/~nektar/fyllades):
  // στις εορτές «Στιχολογούμεν του, Μακάριος ανήρ, την α΄ στάσιν», το Σάββατο εσπέρας «το πρώτον Κάθισμα του
  // Ψαλτηρίου», και η μικρή συναπτή με το «Ότι σον το κράτος». Στον απλό Εσπερινό από τα Ειρηνικά στο «Κύριε εκέκραξα».
  if (!paschalStart && withEntrance && !dcsDay(ctx)?.presanctified) {
    const label = isSatEve ? 'Κάθισμα α΄ του Ψαλτηρίου' : 'Μακάριος ανήρ · α΄ στάσις';
    sections.push({
      id: 'kathisma',
      title: isSatEve ? 'Κάθισμα του Ψαλτηρίου' : 'Μακάριος ανήρ',
      blocks: [v(label, ref('Ψαλτήριον', 'Κάθισμα α΄'), kathismaText(1, isSatEve ? undefined : 1), { role: 'X' }), ...smallLitany(EKPH.dominion)],
    });
  }

  if (fromDcs && full) {
    const used = new Set<string>();
    full.forEach((p, i) => {
      if (p.bk === 'start' || p.bk === '00') return;
      // Η Εκτενής («Ελέησον ημάς, ο Θεός… Έτι δεόμεθα…») μετά τα απολυτίκια, και στον απλό Εσπερινό (έτσι λέγεται στην
      // ενορία, 8/12/2026). Μία φορά: όπου είναι ήδη μετά τα αναγνώσματα (Μέγας Εσπερινός), όχι ξανά μετά τα απολυτίκια
      // (π.χ. 17/12/2026, users.uoa.gr/~nektar/fyllades).
      const before = full.slice(0, i).some((q) => q.items.some((x) => x.kind === 'ektenia'));
      const items =
        p.bk === '09' && before
          ? p.items.filter((x) => x.kind !== 'ektenia')
          : p.bk === '03'
            ? dailyProkeimenon(p.items)
            : p.items;
      // «Πληρώσωμεν την εσπερινήν δέησιν» (ενορία, 9/12/2026)· το DCS γράφει σκέτο «την δέησιν».
      const evening = items.map((x) =>
        x.text === 'Πληρώσωμεν την δέησιν ημών τω Κυρίω.' ? { ...x, text: 'Πληρώσωμεν την εσπερινήν δέησιν ημών τω Κυρίω.' } : x,
      );
      const all = dcsBlocks(evening, 'Εσπερινός', 'Στιχηρόν', [], { ctx, service: 'vespers' });
      // Η Εκτενής μετά τα απολυτίκια από το «Ελέησον ημάς, ο Θεός», χωρίς το «Είπωμεν πάντες» και το «Κύριε
      // παντοκράτορ» (με τις αποκρίσεις τους), όπως λέγεται στην ενορία (8/12/2026) και στις φυλλάδες.
      const blocks = p.bk === '09' ? withoutEktenisOpening(all) : all;
      const known = VESPERS_SECTION[p.bk];
      const id = known && !used.has(known) ? known : `dcs-${p.bk}-${i}`;
      used.add(id);
      // Η Είσοδος (όπου το DCS έχει το «Σοφία. Ορθοί.»): με την οδηγία, όπως στις ημέρες χωρίς DCS.
      const entrance = p.bk === '02' && isEntrance(p.items);
      const title = vespersTitle(p.bk, p.items);
      const done = id === 'lord-i-have-cried' ? markLordIHaveCried(blocks, ctx) : entrance ? [r('Είσοδος μετά θυμιατού.'), ...blocks] : blocks;
      // Δύο συνεχόμενα κομμάτια με τον ίδιο τίτλο (π.χ. τα απόστιχα της Διακαινησίμου): μία ενότητα, ένα chip.
      const prev = sections.at(-1);
      if (prev && prev.title === title && id.startsWith('dcs-')) prev.blocks.push(...done);
      else sections.push({ id, title, blocks: done });
    });
    if (withEntrance) withArtoklasia(sections, artoklasia);
    withParaklesis(sections, paraklesisFollows ?? paraklesisByTypikon(addDays(ctx.date, -1)));
    return { id: 'vespers', title: withEntrance ? 'Μέγας Εσπερινός' : 'Εσπερινός', fixedBook: 'Ωρολόγιον', sections, notes, ...choice };
  }

  // 4. Ψαλμοί 140 και 141, και τα στιχηρά (με τους στίχους τους) όπως στο DCS. Οι ρόλοι όπως στο DCS: ο χορός τους δύο
  // πρώτους στίχους, οι υπόλοιποι στίχοι. (Όσους στίχους παραλείπει το DCS τους συμπληρώνει το markLordIHaveCried.)
  const kekr: Block[] = [
    ...PSALM_140_141.map((s, i) => t(s, i < 2 ? 'X' : 'St')),
    ...(dcs?.lordIHaveCried?.length ? dcsBlocks(dcs.lordIHaveCried, LORD_I_HAVE_CRIED_TITLE, 'Στιχηρόν') : LORD_I_HAVE_CRIED_VERSES.map((s) => t(s, 'St'))),
  ];
  sections.push({ id: 'lord-i-have-cried', title: LORD_I_HAVE_CRIED_TITLE, blocks: markLordIHaveCried(kekr, ctx) });

  // 5. Είσοδος, Φως ιλαρόν, Προκείμενο (και το Ευαγγέλιο, όπου το έχει το DCS)
  const entr: Block[] = [];
  if (great) entr.push(r('Είσοδος μετά θυμιατού.'), t('Σοφία. Ορθοί.', 'D'));
  entr.push(t(JOYFUL_LIGHT, 'X'));
  if (dcs?.prokeimenon?.length) entr.push(...dcsBlocks(dailyProkeimenon(dcs.prokeimenon), 'Προκείμενον', 'Προκείμενον'));
  else {
    // Με έναν στίχο ο χορός ψάλλει το προκείμενο δύο φορές, ο στίχος και πάλι το προκείμενο· με δύο (όλες οι ημέρες)
    // μία φορά πριν από κάθε στίχο και στο τέλος (όπως στα φυλλάδια των ενοριών, π.χ. 24/11/2026).
    const pk = VESPERS_PROKEIMENA[evening]!;
    entr.push(t('Εσπέρας προκείμενον.', 'D'), r(`Προκείμενον. ${toneName(asTone(pk.tone))}.`), t(pk.text, 'X'));
    if (pk.verses.length === 1) entr.push(t(pk.text, 'X'));
    for (const verse of pk.verses) entr.push(t(verse, 'St'), t(pk.text, 'X'));
  }
  sections.push({ id: 'entrance', title: 'Η Είσοδος · Φως Ιλαρόν · Προκείμενον', blocks: entr });

  // 6. Αναγνώσματα
  if (dcs?.readings?.length) sections.push({ id: 'readings', title: 'Τα Αναγνώσματα', blocks: dcsBlocks(dcs.readings, 'Αναγνώσματα', 'Ανάγνωσμα') });

  // Εσπερινός με τη Λειτουργία των Προηγιασμένων (όπου το DCS έχει Προηγιασμένη).
  if (dcsDay(ctx)?.presanctified) return buildPresanctified(ctx, sections, notes);

  // 7. Εκτενής, Καταξίωσον, Πληρωθήτω
  const ek: Block[] = [];
  if (great) ek.push(...ferventLitany('An', true));
  ek.push(t(vouchsafe('εσπέρα'), 'An'));
  ek.push(...completionLitany('εσπερινήν', EKPH.good, VESPERS_FINAL_EKPH));
  sections.push({ id: 'fervent-litany', title: great ? 'Η Εκτενής · Καταξίωσον · Τα Πληρωτικά' : 'Καταξίωσον · Τα Πληρωτικά', blocks: ek });

  // 8. Απόστιχα
  if (dcs?.aposticha?.length) sections.push({ id: 'aposticha', title: 'Απόστιχα', blocks: dcsBlocks(dcs.aposticha, 'Απόστιχα', 'Απόστιχον') });

  // Στη Σαρακοστή, Κυριακή έως Πέμπτη εσπέρας (όχι εορτή ή μεθέορτα): τα τροπάρια της Σαρακοστής και το τέλος με την Ευχή
  // του Οσίου Εφραίμ· Δευτέρα έως Πέμπτη και ο Ψαλμός 33 (DCS).
  const lentenEnding = (ctx.period === 'lent' && evening <= 4 && !f.main && !f.afterfeast) || ctx.offset === -53 || ctx.offset === -51;

  // 9. Νυν απολύεις, Τρισάγιο, απολυτίκια
  const apol = lentenEnding
    ? [r('Απολυτίκια. Ήχος πλ. α΄.'), ...LENTEN_VESPERS_TROPARIA]
    : dcs?.apolytikia?.length
      ? dcsBlocks(dcs.apolytikia, 'Απολυτίκια', 'Απολυτίκιον')
      : apolytikiaBlocks(ctx, 'vespers');
  sections.push({ id: 'apolytikia', title: 'Νυν απολύεις · Απολυτίκια', blocks: [t(SONG_OF_SIMEON, 'I'), ...trisagionPrayers(), ...apol] });

  // 10. Απόλυση
  sections.push({
    id: 'dismissal',
    title: 'Απόλυσις',
    blocks: lentenEnding
      ? [...LENTEN_VESPERS_ENDING, ...(evening >= 1 && ctx.period === 'lent' ? LENTEN_WEEKDAY_ADDITION : []), ...LENTEN_VESPERS_CLOSE, ...dismissalBlocks(ctx, 'vespers')]
      : [...vespersEnding(), ...dismissalBlocks(ctx, 'vespers')],
  });

  if (great && !lentenEnding) withArtoklasia(sections, artoklasia);
  if (!lentenEnding) withParaklesis(sections, paraklesisFollows ?? paraklesisByTypikon(addDays(ctx.date, -1)));
  return { id: 'vespers', title: great ? 'Μέγας Εσπερινός' : 'Εσπερινός', fixedBook: 'Ωρολόγιον', sections, notes };
}

/**
 * Η Αρτοκλασία, όπως τελείται στις ενορίες (όταν προσφέρονται άρτοι): μετά τα απολυτίκια, πριν από την απόλυση, με το
 * «Πλούσιοι επτώχευσαν» μόνο (όχι ολόκληρο τον Ψαλμό 33). Το «Θεοτόκε Παρθένε» και το «Πλούσιοι επτώχευσαν» (τρις) τα
 * ψάλλει ο χορός, όπως στο ψαλτικό του Εσπερινού της 8/12/2026 (Ι.Ν. Αγίου Γεωργίου Κουλούρας Βέροιας). Πηγή: «Αρτοκλασία», Λειτουργικά Κείμενα
 * (leitoyrgikakeimena.blogspot.com/2015/11/blog-post_84.html). Η Σύνοψις δεν την έχει.
 */
const RICH_BECAME_POOR = 'Πλούσιοι επτώχευσαν και επείνασαν· οι δε εκζητούντες τον Κύριον ουκ ελαττωθήσονται παντός αγαθού.';
const ARTOKLASIA: Block[] = [
  r('Ο ιερεύς θυμιάζει κύκλω της τραπέζης με τους άρτους, και ο χορός ψάλλει:'),
  t('Θεοτόκε Παρθένε, χαίρε κεχαριτωμένη Μαρία, ο Κύριος μετά σου. Ευλογημένη συ εν γυναιξί, και ευλογημένος ο καρπός της κοιλίας σου, ότι Σωτήρα έτεκες των ψυχών ημών.', 'X'),
  t('Του Κυρίου δεηθώμεν.', 'D'),
  t('Κύριε, ελέησον.', 'X'),
  t(
    'Κύριε Ιησού Χριστέ, ο Θεός ημών, ο ευλογήσας τους πέντε άρτους εν τη ερήμω, και εξ αυτών πεντακισχιλίους άνδρας χορτάσας, αυτός ευλόγησον και τους άρτους τούτους, τον σίτον, τον οίνον και το έλαιον, και πλήθυνον αυτά εν τη αγία Εκκλησία, {PLACE_DAT}, εν τοις οίκοις των εορταζόντων και εις τον κόσμον σου άπαντα· και τους εξ αυτών μεταλαμβάνοντας πιστούς δούλους σου αγίασον.',
    'I',
  ),
  t(
    'Ότι συ ει ο ευλογών και αγιάζων τα σύμπαντα, Χριστέ ο Θεός ημών, και σοι την δόξαν αναπέμπομεν, συν τω ανάρχω σου Πατρί και τω παναγίω και αγαθώ και ζωοποιώ σου Πνεύματι, νυν και αεί και εις τους αιώνας των αιώνων.',
    'I',
  ),
  t('Αμήν.', 'X'),
  r('Ο ιερεύς υψώνει έναν από τους άρτους και σχηματίζει με αυτόν σταυρό, και ο χορός ψάλλει:'),
  t(`${RICH_BECAME_POOR} (τρις)`, 'X'),
  t('Είη το όνομα Κυρίου ευλογημένον από του νυν και έως του αιώνος. (τρις)', 'X'),
  t('Του Κυρίου δεηθώμεν.', 'D'),
  t('Κύριε, ελέησον.', 'X'),
  t('Ευλογία Κυρίου και έλεος αυτού έλθοι εφ᾽ υμάς, τη αυτού θεία χάριτι και φιλανθρωπία, πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
  t('Αμήν.', 'X'),
];

/**
 * Η Αρτοκλασία ή όχι: καρτέλες μέσα στη ροή, μετά τα απολυτίκια («Με αρτοκλασία» / «Χωρίς αρτοκλασία»), και από κάτω
 * μόνο ό,τι διάλεξε ο χρήστης. Με Αρτοκλασία: η Αρτοκλασία και «ευθύς το Στερεώσαι»· χωρίς: το «Σοφία», «Ευλόγησον»,
 * «Ο ων ευλογητός» (users.uoa.gr/~nektar/fyllades: «εάν δε δεν προηγήθη αρτοκλασία»).
 */
function withArtoklasia(sections: Section[], on: boolean): void {
  for (const s of sections) {
    if (s.id !== 'apolytikia' && s.id !== 'dismissal') continue;
    const i = s.blocks.findIndex((b) => b.kind === 'text' && b.role === 'D' && b.text === 'Σοφία.');
    const j = s.blocks.findIndex((b, k) => k > i && b.kind === 'text' && /^Ο ων ευλογητός/.test(b.text));
    if (i < 0 || j < 0) continue;
    const options = [
      { value: 'with', label: 'Με αρτοκλασία' },
      { value: 'without', label: 'Χωρίς αρτοκλασία' },
    ];
    const pick = options[on ? 0 : 1]!;
    const choice: Block = { kind: 'choice', name: 'artoklasia', options, value: pick.value, text: pick.label };
    if (!on) {
      s.blocks = [...s.blocks.slice(0, i), choice, ...s.blocks.slice(i)];
      return;
    }
    // Μετά το «Ο ων ευλογητός» το «Αμήν» (χωριστά ή στην αρχή του «Στερεώσαι»): μετά την Αρτοκλασία όχι.
    const next = s.blocks[j + 1];
    const tail = s.blocks.slice(j + 1);
    if (next?.kind === 'text' && next.text === 'Αμήν.') tail.shift();
    else if (next?.kind === 'text' && /^Αμήν\. Στερεώσαι/.test(next.text)) tail[0] = { ...next, text: next.text.replace(/^Αμήν\. /, '') };
    s.blocks = [...s.blocks.slice(0, i), choice, ...ARTOKLASIA, ...tail];
    return;
  }
}

/**
 * Παράκληση μετά τον Εσπερινό: καρτέλες μετά το «Νυν απολύεις» («Με Παράκληση» / «Χωρίς Παράκληση»). Με Παράκληση ο
 * Εσπερινός σταματά εκεί και ακολουθεί η Παράκληση, όπου μετά το Τρισάγιο ψάλλεται το απολυτίκιο της ημέρας «ίνα
 * συμπληρωθή η ακολουθία του εσπερινού» (φυλλάδες της Παρακλήσεως)· η Εκτενής και η απόλυση είναι της Παρακλήσεως.
 * Προεπιλογή κατά το Τυπικό: στον Δεκαπενταύγουστο. Τον υπόλοιπο χρόνο κατά περίσταση.
 */
function withParaklesis(sections: Section[], on: boolean): void {
  const si = sections.findIndex((s) => s.blocks.some((b) => b.kind === 'text' && /^Νυν απολύεις/.test(b.text)));
  if (si < 0) return;
  const s = sections[si]!;
  const k = s.blocks.findIndex((b) => b.kind === 'text' && /^Νυν απολύεις/.test(b.text));
  const options = [
    { value: 'with', label: 'Με Παράκληση' },
    { value: 'without', label: 'Χωρίς Παράκληση' },
  ];
  const pick = options[on ? 0 : 1]!;
  const choice: Block = { kind: 'choice', name: 'paraklesis', options, value: pick.value, text: pick.label };
  if (!on) {
    s.blocks = [...s.blocks.slice(0, k + 1), choice, ...s.blocks.slice(k + 1)];
    return;
  }
  s.blocks = [...s.blocks.slice(0, k + 1), choice, { ...r('Ακολουθεί η Παράκλησις.'), goto: 'paraklesis' }];
  if (s.id === 'apolytikia') s.title = 'Νυν απολύεις';
  sections.splice(si + 1);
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
    versesFrom: PSALM_140_141.find((v) => v.startsWith('Ρύσαί με'))!,
  });
  // Οι στίχοι πριν από τα στιχηρά κλειστοί (ανοίγουν με ένα πάτημα).
  return bright ? marked : foldBeforeStichera(marked);
}

/**
 * Το προκείμενο του Εσπερινού (και του Μεγάλου) όπως ψάλλεται στην ενορία (8/12/2026, 9/12/2026): το προκείμενο δύο
 * φορές, ο πρώτος στίχος, και πάλι το προκείμενο (όχι οι επόμενοι στίχοι).
 */
function dailyProkeimenon(items: DcsItem[]): DcsItem[] {
  const first = items.findIndex((x) => x.kind === 'refrain');
  const verse = items.findIndex((x, i) => i > first && x.kind === 'verse');
  if (first < 0 || verse < 0) return items;
  let end = verse + 1;
  while (end < items.length && (items[end]!.kind === 'refrain' || items[end]!.kind === 'verse')) end++;
  const refrain = items[first]!;
  return [...items.slice(0, first), refrain, { ...refrain }, items[verse]!, { ...refrain }, ...items.slice(end)];
}

/** Χωρίς τις δύο πρώτες δεήσεις της Εκτενούς («Είπωμεν πάντες», «Κύριε παντοκράτορ») και τις αποκρίσεις τους. */
function withoutEktenisOpening(blocks: Block[]): Block[] {
  return blocks.filter((b, i) => {
    const opening = (x: Block | undefined) => x?.kind === 'text' && x.role === 'D' && /^(Είπωμεν πάντες|Κύριε παντοκράτορ)/.test(x.text);
    return !opening(b) && !(opening(blocks[i - 1]) && b.kind === 'text' && b.role === 'X');
  });
}

/** Οι γνωστές ενότητες κατά τον σελιδοδείκτη του DCS. */
const VESPERS_SECTION: Record<string, string> = { '01': 'lord-i-have-cried', '02': 'entrance', '03': 'readings', '04': 'fervent-litany', '05': 'aposticha', '09': 'apolytikia', lite: 'lite' };

/** Η ενότητα του DCS έχει Είσοδο («Σοφία. Ορθοί.»). */
const isEntrance = (items: DcsItem[]) => items.some((x) => x.kind === 'say' && /^Σοφία\. Ορθοί/.test(x.text ?? ''));

/** Ο τίτλος μιας ενότητας του Εσπερινού του DCS. */
function vespersTitle(bk: string, items: DcsItem[]): string {
  const has = (re: RegExp) => items.some((x) => re.test(`${x.label ?? ''} ${x.text ?? ''}`));
  if (bk === '01') return LORD_I_HAVE_CRIED_TITLE;
  if (bk === '02') return isEntrance(items) ? 'Η Είσοδος · Φως Ιλαρόν' : 'Φως Ιλαρόν';
  if (bk === '03') return has(/το ανάγνωσμα/) ? 'Προκείμενον · Αναγνώσματα' : 'Προκείμενον';
  if (bk === '04') return items.some((x) => x.kind === 'ektenia') ? 'Η Εκτενής · Καταξίωσον · Τα Πληρωτικά' : 'Καταξίωσον · Τα Πληρωτικά';
  if (bk === 'lite') return 'Η Λιτή';
  if (bk === '05') return has(/Νυν απολύεις/) ? 'Απόστιχα · Νυν απολύεις' : 'Απόστιχα';
  if (bk === '09') return 'Τρισάγιον · Απολυτίκια · Απόλυσις';
  if (has(/Ειρμός/)) return 'Κανών';
  return 'Εσπερινός';
}

/** Ο Ναός είναι του Αγίου της πανηγυρικής: από την εορτή του Ναού ή από το όνομά του. */
function isPatronChurch(ctx: DayContext, pan: { feastId?: string; keywords?: string[][] }): boolean {
  if (pan.feastId && ctx.churchFeast?.id === pan.feastId) return true;
  const name = ctx.church ? normalizeGreek(ctx.church.name) : '';
  return !!name && !!pan.keywords?.some((group) => group.every((stem) => name.includes(normalizeGreek(stem))));
}
