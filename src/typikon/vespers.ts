// Εσπερινός: τα σταθερά του Ωρολογίου και τα μεταβλητά της ημέρας όπως στο GOA Digital Chant Stand (dcs.goarch.org).
// Όπου το DCS δεν δίνει κάτι, δεν το συμπληρώνουμε από άλλη πηγή (μένουν οι σταθεροί στίχοι και οι οδηγίες).
import type { Block, Section, Service } from '../data/types';
import { r, secret, t, v } from '../data/build';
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
  LAMP_PRAYERS,
  PSALM_103,
  PSALM_140_141,
  VESPERS_ENTRANCE,
  VESPERS_FINAL_EKPH,
  VESPERS_KATHISMA,
  VESPERS_PROKEIMENA,
  ferventLitany,
  vespersEnding,
  greatLitany,
  vouchsafe,
  completionLitany,
  smallLitany,
  trisagionPrayers,
} from '../data/horologion';
import { asTone, toneName } from '../calendar';
import { ref, type DayContext } from './context';
import { apolytikiaBlocks, dismissalBlocks } from './hymns';
import { buildPresanctified } from './presanctified';
import { dcsBlocks, dcsDay } from './dcs';
import { kathismaText, type DcsItem } from '../data/imported';

/** Τίτλος ενότητας και παραπομπών για το «Κύριε εκέκραξα». */
const LORD_I_HAVE_CRIED_TITLE = 'Κύριε εκέκραξα';
/** Στίχοι του Ψαλμού 140 μέσα στο PSALM_140_141 (οι υπόλοιποι είναι του 141). */
const PSALM_140_LENGTH = 11;

export function buildVespers(ctx: DayContext): Service {
  const f = ctx.feasts;
  const isSatEve = ctx.isSunday;
  const evening = (ctx.weekday + 6) % 7; // 6 = Σάββατο εσπέρας
  const great = isSatEve || ctx.festal;
  const dcs = dcsDay(ctx)?.vespers;
  const sections: Section[] = [];
  const notes: string[] = [];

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
      title: 'Ο Προοιμιακός Ψαλμός',
      blocks: [
        t('Ευλογητός ο Θεός ημών πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
        t('Αμήν.', 'X'),
        ...(risen.length === 3 ? risen.map((s, i) => t(s, i === 0 ? 'I' : 'X')) : COME_LET_US_WORSHIP.map((s) => t(s, 'An'))),
        // Οι ευχές του λυχνικού, μυστικώς, όπως στα ελληνικά λειτουργικά κείμενα (glt.goarch.org): πριν από τον ψαλμό.
        ...LAMP_PRAYERS.map((s) => secret(s, 'I')),
        r('Ψαλμός 103 (Προοιμιακός)'),
        ...PSALM_103.map((s) => t(s, 'An')),
      ],
    });
    // 2. Ειρηνικά
    sections.push({ id: 'peace-litany', title: 'Τα Ειρηνικά', blocks: greatLitany() });
  }

  // 3. Κάθισμα Ψαλτηρίου
  const kathisma = VESPERS_KATHISMA[evening] ?? null;
  const kathBlocks: Block[] = [];
  // Σάββατο εσπέρας: χωρίς το «Μακάριος ανήρ» και τη μικρή συναπτή, όπως στο DCS (από τα Ειρηνικά στο «Κύριε εκέκραξα»).
  if (evening === 6) {
    // (καμία ενότητα)
  } else if (kathisma) {
    kathBlocks.push(v('Κάθισμα του Ψαλτηρίου', ref('Ψαλτήριον', kathisma), kathismaText(kathisma)), ...smallLitany(EKPH.dominion));
  } else {
    kathBlocks.push(r('Κυριακή εσπέρας: δε στιχολογείται κάθισμα Ψαλτηρίου.'));
  }
  if (!paschalStart && kathBlocks.length) sections.push({ id: 'kathisma', title: 'Κάθισμα του Ψαλτηρίου', blocks: kathBlocks });

  // Οι ημέρες του DCS: από το «Κύριε εκέκραξα» ώς την απόλυση όπως στο DCS, σε ενότητες ανά σελιδοδείκτη.
  const full = dcs?.full;
  if (full?.some((p) => p.bk === '01') && !dcsDay(ctx)?.presanctified) {
    const used = new Set<string>();
    full.forEach((p, i) => {
      if (p.bk === 'start' || p.bk === '00') return;
      const blocks = dcsBlocks(p.items, 'Εσπερινός', 'Στιχηρόν', [], { ctx, service: 'vespers' });
      const known = VESPERS_SECTION[p.bk];
      const id = known && !used.has(known) ? known : `dcs-${p.bk}-${i}`;
      used.add(id);
      sections.push({ id, title: vespersTitle(p.bk, p.items), blocks: id === 'lord-i-have-cried' ? markLordIHaveCried(blocks) : blocks });
    });
    return { id: 'vespers', title: great ? 'Μέγας Εσπερινός' : 'Εσπερινός', fixedBook: 'Ωρολόγιον', sections, notes };
  }

  // 4. Ψαλμοί 140 και 141, και τα στιχηρά (με τους στίχους τους) όπως στο DCS. Οι ρόλοι όπως στο DCS: ο χορός τους δύο
  // πρώτους στίχους, οι υπόλοιποι στίχοι. Όταν το DCS αρχίζει από στίχο μετά το «Εξάγαγε» (λιγότερα στιχηρά), οι
  // ενδιάμεσοι στίχοι του ψαλμού από το Ωρολόγιον, χωρίς στιχηρό, όπως στη Σύνοψη.
  const dcsKekr = dcs?.lordIHaveCried ?? [];
  const firstVerse = dcsKekr.find((x) => x.kind === 'verse')?.text ?? '';
  const skipped = Math.max(0, LORD_I_HAVE_CRIED_VERSES.findIndex((s) => s.slice(0, 20) === firstVerse.slice(0, 20)));
  const kekr: Block[] = [
    ...PSALM_140_141.slice(0, PSALM_140_LENGTH).map((s, i) => t(s, i < 2 ? 'X' : 'St')),
    ...PSALM_140_141.slice(PSALM_140_LENGTH).map((s) => t(s, 'St')),
    ...(dcsKekr.length
      ? [...LORD_I_HAVE_CRIED_VERSES.slice(0, skipped).map((s) => t(s, 'St')), ...dcsBlocks(dcsKekr, LORD_I_HAVE_CRIED_TITLE, 'Στιχηρόν')]
      : LORD_I_HAVE_CRIED_VERSES.map((s) => t(s, 'St'))),
  ];
  sections.push({ id: 'lord-i-have-cried', title: LORD_I_HAVE_CRIED_TITLE, blocks: markLordIHaveCried(kekr) });

  // 5. Είσοδος, Φως ιλαρόν, Προκείμενο (και το Ευαγγέλιο, όπου το έχει το DCS)
  const entr: Block[] = [];
  if (great) entr.push(r('Είσοδος μετά θυμιατού.'), ...VESPERS_ENTRANCE, t('Σοφία. Ορθοί.', 'D'));
  entr.push(t(JOYFUL_LIGHT, 'X'));
  if (dcs?.prokeimenon?.length) entr.push(...dcsBlocks(dcs.prokeimenon, 'Προκείμενον', 'Προκείμενον'));
  else {
    // Όπως στο DCS: με έναν στίχο ο χορός ψάλλει το προκείμενο δύο φορές, ο στίχος και πάλι το προκείμενο· με δύο
    // στίχους (Σάββατο εσπέρας) μία φορά πριν από κάθε στίχο και στο τέλος.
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
  if (great) ek.push(...ferventLitany());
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

  return { id: 'vespers', title: great ? 'Μέγας Εσπερινός' : 'Εσπερινός', fixedBook: 'Ωρολόγιον', sections, notes };
}

/** Οι επικεφαλίδες των ψαλμών του «Κύριε εκέκραξα», όπως στη Σύνοψη. */
const LORD_I_HAVE_CRIED_PSALMS: [RegExp, string][] = [
  [/^Κύριε,? εκέκραξα προς σε/, 'Ψαλμός 140'],
  [/^Φωνή μου προς Κύριον εκέκραξα/, 'Ψαλμός 141'],
  [/^Εκ βαθέων εκέκραξά σοι/, 'Ψαλμός 129'],
  [/^Αινείτε τον Κύριον,? πάντα τα έθνη/, 'Ψαλμός 116'],
];

/**
 * Το «Κύριε εκέκραξα» όπως στη Σύνοψη: η επικεφαλίδα κάθε ψαλμού (140, 141, 129, 116) και το «Στίχοι» πριν από τον πρώτο
 * στίχο που ακολουθείται από στιχηρό (με δέκα στιχηρά το «Εξάγαγε»), για να φαίνεται από πού αρχίζουν τα στιχηρά.
 */
function markLordIHaveCried(blocks: Block[]): Block[] {
  const out: Block[] = [];
  let verses = false;
  blocks.forEach((b, i) => {
    if (b.kind === 'text') {
      const head = LORD_I_HAVE_CRIED_PSALMS.find(([re]) => re.test(b.text))?.[1];
      const prev = out.at(-1);
      if (head && !(prev?.kind === 'rubric' && prev.text === head)) out.push(r(head));
      if (!verses && b.role === 'St' && blocks[i + 1]?.kind === 'var') {
        out.push(r('Στίχοι'));
        verses = true;
      }
    }
    out.push(b);
  });
  return out;
}

/** Οι γνωστές ενότητες κατά τον σελιδοδείκτη του DCS. */
const VESPERS_SECTION: Record<string, string> = { '01': 'lord-i-have-cried', '02': 'entrance', '03': 'readings', '04': 'fervent-litany', '05': 'aposticha', '09': 'apolytikia' };

/** Ο τίτλος μιας ενότητας του Εσπερινού του DCS. */
function vespersTitle(bk: string, items: DcsItem[]): string {
  const has = (re: RegExp) => items.some((x) => re.test(`${x.label ?? ''} ${x.text ?? ''}`));
  if (bk === '01') return LORD_I_HAVE_CRIED_TITLE;
  if (bk === '02') return items.some((x) => x.kind === 'entrancePrayer') ? 'Η Είσοδος · Φως Ιλαρόν' : 'Φως Ιλαρόν';
  if (bk === '03') return has(/το ανάγνωσμα/) ? 'Προκείμενον · Αναγνώσματα' : 'Προκείμενον';
  if (bk === '04') return items.some((x) => x.kind === 'ektenia') ? 'Η Εκτενής · Καταξίωσον · Τα Πληρωτικά' : 'Καταξίωσον · Τα Πληρωτικά';
  if (bk === '05') return has(/Νυν απολύεις/) ? 'Απόστιχα · Νυν απολύεις' : 'Απόστιχα';
  if (bk === '09') return 'Τρισάγιον · Απολυτίκια · Απόλυσις';
  return 'Εσπερινός';
}
