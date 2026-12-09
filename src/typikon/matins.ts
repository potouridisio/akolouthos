// Όρθρος: η αρχή του Ωρολογίου (Βασιλικοί ψαλμοί, Εξάψαλμος, Ειρηνικά) και από το «Θεός Κύριος» ώς την απόλυση όπως
// στο GOA Digital Chant Stand (dcs.goarch.org), σε ενότητες ανά σελιδοδείκτη του DCS. Όπου το DCS δεν έχει την αρχή
// του Όρθρου (Διακαινήσιμος, Μεγάλη Εβδομάδα), ολόκληρη η ακολουθία από το DCS.
import type { DcsItem } from '../data/imported';
import type { Block, Section, Service } from '../data/types';
import { GLORY_BOTH_NOW, r, t, v } from '../data/build';
import {
  ALLELUIA_GLORY,
  GLORY_TO_THE_HOLY,
  GOD_IS_THE_LORD,
  LAUDS_VERSES,
  MATINS_TROPARIA,
  PSALM_102,
  PSALM_142_SIX_PSALMS,
  PSALM_19,
  PSALM_20,
  PSALM_3,
  PSALM_37,
  PSALM_62,
  PSALM_87,
  SIX_PSALMS_START,
  endingBeforeDismissal,
  greatLitany,
  smallFerventLitany,
  trisagionPrayers,
  HEAVENLY_KING,
} from '../data/horologion';
import { ref, type DayContext } from './context';
import { apolytikiaBlocks, dismissalBlocks } from './hymns';
import { dcsBlocks, dcsDay } from './dcs';
import { markPsalms, versesFold } from './psalm-marks';

function sixPsalms(): Block[] {
  return [
    ...SIX_PSALMS_START.map((s) => t(s, 'An')),
    r('Ψαλμός 3'),
    ...PSALM_3.map((s) => t(s, 'An')),
    r('Ψαλμός 37'),
    ...PSALM_37.map((s) => t(s, 'An')),
    r('Ψαλμός 62'),
    ...PSALM_62.map((s) => t(s, 'An')),
    t(ALLELUIA_GLORY, 'An'),
    t('Κύριε, ελέησον. (τρις)', 'An'),
    t(GLORY_BOTH_NOW, 'An'),
    r('Ψαλμός 87'),
    ...PSALM_87.map((s) => t(s, 'An')),
    r('Ψαλμός 102'),
    ...PSALM_102.map((s) => t(s, 'An')),
    r('Ψαλμός 142'),
    ...PSALM_142_SIX_PSALMS.map((s) => t(s, 'An')),
    t(ALLELUIA_GLORY, 'An'),
    // Όπως στη Σύνοψη.
    t('Η ελπίς ημών, Κύριε, δόξα σοι.', 'An'),
  ];
}

/**
 * Η αρχή του Όρθρου (Ωρολόγιον): ώς τα Ειρηνικά. Μετά το «Αμήν» το «Δόξα σοι, ο Θεός ημών» και το «Βασιλεύ ουράνιε»
 * (όχι από το Πάσχα ως την Πεντηκοστή), όπως λέγεται στην ενορία (8/12/2026) και στις φυλλάδες, και το Τρισάγιον.
 */
function ordinaryStart(ctx: DayContext): Section[] {
  return [
    {
      id: 'start',
      title: 'Αρχή του Όρθρου',
      blocks: [
        t('Ευλογητός ο Θεός ημών πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
        t('Αμήν.', 'An'),
        t('Δόξα σοι, ο Θεός ημών, δόξα σοι.', 'I'),
        ...(ctx.offset >= 0 && ctx.offset <= 49 ? [] : [t(HEAVENLY_KING, 'An')]),
        ...trisagionPrayers(),
      ],
    },
    // Βασιλικοί ψαλμοί (19, 20): όπως τους τυπώνει το Ωρολόγιο στην αρχή του Όρθρου.
    {
      id: 'royal-psalms',
      title: 'Βασιλικοί ψαλμοί (19, 20)',
      // Κλειστοί: συχνά παραλείπονται στις ενορίες (όπως στη Σύνοψη).
      blocks: [r('Ψαλμός 19'), ...PSALM_19.map((s) => t(s, 'An')), r('Ψαλμός 20'), ...PSALM_20.map((s) => t(s, 'An')), t(GLORY_BOTH_NOW, 'An'), ...trisagionPrayers()].map(
        (b) => ({ ...b, fold: 'Ψαλμοί 19 και 20' }),
      ),
    },
    { id: 'troparia', title: 'Τροπάρια · Η Εκτενής', blocks: [...MATINS_TROPARIA, ...smallFerventLitany(), t(GLORY_TO_THE_HOLY, 'I'), t('Αμήν.', 'An')] },
    { id: 'six-psalms', title: 'Εξάψαλμος', blocks: sixPsalms() },
    { id: 'peace-litany', title: 'Τα Ειρηνικά', blocks: greatLitany() },
  ];
}

/** Οι γνωστές ενότητες κατά τον σελιδοδείκτη του DCS (για τις παραπομπές της εφαρμογής). */
/** Η ευχή της κεφαλοκλισίας του Όρθρου (μυστική, του ιερέα). */
const BOWING_PRAYER =
  'Κύριε άγιε, ο εν υψηλοίς κατοικών και τα ταπεινά εφορών και τω παντεφόρω σου όμματι επιβλέπων επί πάσαν την κτίσιν, σοι εκλίναμεν τον αυχένα της ψυχής και του σώματος και δεόμεθά σου, άγιε αγίων· Έκτεινον την χείρά σου την αόρατον εξ αγίου κατοικητηρίου σου και ευλόγησον πάντας ημάς· και ει τι ημάρτομεν εκουσίως ή ακουσίως, ως αγαθός και φιλάνθρωπος Θεός συγχώρησον, δωρούμενος ημίν τα εγκόσμια και υπερκόσμια αγαθά σου.';
const SECTION_ID: Record<string, string> = { '02': 'god-is-the-lord', '03': 'psalter-reading', '10': 'exaposteilaria', '11': 'lauds', '12': 'doxology' };

export function buildMatins(ctx: DayContext, liturgyFollows?: boolean): Service {
  const day = dcsDay(ctx);
  const full = day?.matins?.full;
  // Όταν ακολουθεί Θεία Λειτουργία, ο Όρθρος τελειώνει στο απολυτίκιο: χωρίς Εκτενή, «Σοφία», «Στερεώσαι» και απόλυση,
  // κατευθείαν το «Ευλογημένη η βασιλεία» (ενορία, 8/12/2026). Καρτέλες μέσα στη ροή, όπως η Αρτοκλασία.
  const withLiturgy = liturgyFollows ?? !!day?.liturgy;
  const endPart = full ? full.findIndex((p) => p.items.some((x) => x.kind === 'dismissal')) : -1;
  let ended = false;
  const notes: string[] = [];
  const withOrdinary = !full || full.some((p) => p.bk === '02');
  const sections: Section[] = withOrdinary ? ordinaryStart(ctx) : [];

  if (!full) {
    // (Χωρίς σελίδα του DCS: μόνο τα σταθερά.)
    sections.push({
      id: 'god-is-the-lord',
      title: 'Θεός Κύριος · Απολυτίκια',
      blocks: [
        v('Θεός Κύριος', ref('Ωρολόγιον', 'Θεός Κύριος'), GOD_IS_THE_LORD.refrain),
        ...GOD_IS_THE_LORD.verses.flatMap((s) => [t(s, 'St'), t(GOD_IS_THE_LORD.refrain, 'X')]),
        ...apolytikiaBlocks(ctx, 'matins'),
      ],
    });
    sections.push({ id: 'dismissal', title: 'Απόλυσις', blocks: [...endingBeforeDismissal(), ...dismissalBlocks(ctx, 'matins')] });
    return { id: 'matins', title: 'Όρθρος', fixedBook: 'Ωρολόγιον', sections, notes };
  }

  const used = new Set<string>();
  full.forEach((p, i) => {
    if (ended) return;
    // (Με τη δική μας αρχή: από το «Θεός Κύριος».)
    if (withOrdinary && (p.bk === 'start' || p.bk === '00' || p.bk === '01')) return;
    // Η στιχολογία του Ψαλτηρίου δεν διαβάζεται στις ενορίες (φυλλάδες: «[Τὸ Ψαλτήριον καὶ ὁ Ἄμωμος]»· έτσι και στην
    // ενορία, 8/12/2026): μετά τα απολυτίκια κατευθείαν η μικρή συναπτή.
    // Πριν από τον Ψαλμό 50 όχι το «Κύριε, ελέησον (3) – Δόξα· και νυν» του DCS: κατευθείαν ο ψαλμός (ενορία, 8/12/2026).
    const beforePs50 = (i: number) => p.items.slice(i + 1, i + 3).some((y) => y.kind === 'heading' && /^Ψαλμός 50/.test(y.text ?? ''));
    // Οι Αίνοι χωρίς στιχηρά (καθημερινή): μετά τον Ψαλμό 150 όχι «Δόξα… Και νυν…», κατευθείαν το «Σοι δόξα πρέπει»
    // (ενορία, 8/12/2026).
    const laudsRead = p.bk === '11' && !p.items.some((x) => x.kind === 'hymn');
    const items = p.items.filter(
      (x, i) =>
        x.kind !== 'kathisma' &&
        !(x.kind === 'read' && /^(Κύριε, ελέησον\. \(3\)|Δόξα· και νυν\.)$/.test(x.text ?? '') && beforePs50(i)) &&
        !(laudsRead && x.kind === 'read' && i === p.items.length - 1 && /^Δόξα Πατρί/.test(x.text ?? '')),
    );
    // Η ευχή της κεφαλοκλισίας πριν από το «Σον γαρ εστι το ελεείν» (όπως στον Εσπερινό το «Κύριε ο Θεός ημών, ο κλίνας
    // ουρανούς»· κείμενο από τις φυλλάδες· ενορία, 8/12/2026).
    const withPrayer = items.flatMap((x, i) =>
      x.kind === 'say' && /^Σον γαρ εστι το ελεείν/.test(x.text ?? '') && items[i - 1]?.text === 'Σοι, Κύριε.'
        ? [{ kind: 'say' as const, role: 'I', text: BOWING_PRAYER }, x]
        : [x],
    );
    const render = (xs: DcsItem[]) => dcsBlocks(xs, 'Όρθρος', 'Τροπάριον', [], { ctx, service: 'matins' });
    // Το τέλος του Όρθρου: από την Εκτενή (ή, χωρίς αυτήν, από το «Σοφία») και μετά.
    const cut =
      i === endPart
        ? (() => {
            const e = withPrayer.findIndex((x) => x.kind === 'ektenia');
            const d = withPrayer.findIndex((x) => x.kind === 'dismissal');
            if (e >= 0 && e < d) return e;
            for (let k = d - 1; k > 0; k--) if (withPrayer[k]!.kind === 'say' && withPrayer[k]!.text === 'Σοφία.') return k;
            return -1;
          })()
        : -1;
    let blocks: Block[];
    if (cut > 0) {
      const options = [
        { value: 'with', label: 'Με Θεία Λειτουργία' },
        { value: 'without', label: 'Χωρίς Θεία Λειτουργία' },
      ];
      const pick = options[withLiturgy ? 0 : 1]!;
      const choice: Block = { kind: 'choice', name: 'liturgy', options, value: pick.value, text: pick.label };
      blocks = [...render(withPrayer.slice(0, cut)), choice, ...(withLiturgy ? [{ ...r('Ακολουθεί η Θεία Λειτουργία.'), goto: 'liturgy' as const }] : render(withPrayer.slice(cut)))];
      ended = withLiturgy;
    } else blocks = render(withPrayer);
    const known = SECTION_ID[p.bk];
    const id = known && !used.has(known) ? known : `dcs-${p.bk}-${i}`;
    used.add(id);
    sections.push({ id, title: sectionTitle(items, p.bk), blocks: id === 'lauds' ? markLauds(blocks, ctx) : blocks });
  });

  return { id: 'matins', title: 'Όρθρος', fixedBook: 'Ωρολόγιον', sections, notes };
}

/**
 * Οι Αίνοι όπως στη Σύνοψη («Αίνοι μετά των στίχων»): με στιχηρά, μετά το «Πάσα πνοή…» και το «Αινείτε αυτόν, πάντες οι
 * άγγελοι αυτού…» κατευθείαν το «Στίχοι» και οι στίχοι των στιχηρών (εις δ΄, ς΄ ή η΄ από το τέλος)· οι υπόλοιποι στίχοι
 * των ψαλμών που διαβάζει το DCS κλειστοί· συμπληρώνονται μόνο όσοι λείπουν ανάμεσα στους στίχους των στιχηρών. Χωρίς
 * στιχηρά, όπως στο DCS.
 */
function markLauds(blocks: Block[], ctx: DayContext): Block[] {
  const isVerse = (b: Block) => b.kind === 'text' && b.role === 'St';
  const first = blocks.findIndex((b, i) => isVerse(b) && blocks[i + 1]?.kind === 'var');
  if (first < 0) return blocks;
  if (ctx.offset >= 0 && ctx.offset <= 6) return markBrightLauds(blocks);
  const verses = blocks.flatMap((b, i) => (isVerse(b) ? [i] : []));
  const count = verses.filter((i) => i >= first).length;
  const keep = new Set(verses.slice(-([4, 6, 8].find((n) => n >= count) ?? count)));
  const start = Math.min(...keep);
  // (Οι υπόλοιποι στίχοι κλειστοί, πριν από το «Στίχοι»: ανοίγουν με ένα πάτημα.)
  const folded = verses.filter((i) => !keep.has(i)).length;
  const out = blocks.flatMap((b, i) => {
    if (b.kind === 'rubric' && /^Ψαλμός 1(48|49|50)$/.test(b.text)) return [];
    if (isVerse(b) && !keep.has(i)) return [{ ...b, fold: versesFold(folded) }];
    return i === start ? [r('Στίχοι'), b] : [b];
  });
  return markPsalms(out, { heads: [], verses: LAUDS_VERSES });
}

/** Διακαινήσιμος: οι επικεφαλίδες και το «Στίχοι», χωρίς συμπλήρωση (το DCS συντομεύει τους ψαλμούς). */
function markBrightLauds(blocks: Block[]): Block[] {
  return markPsalms(blocks, {
    heads: [
      [/^(Πάσα πνοή αινεσάτω τον Κύριον\.? )?Αινείτε τον Κύριον εκ των ουρανών/, 'Ψαλμός 148'],
      [/^Άσατε τω Κυρίω άσμα καινόν/, 'Ψαλμός 149'],
      [/^Αινείτε τον Θεόν εν τοις αγίοις αυτού/, 'Ψαλμός 150'],
    ],
    verses: LAUDS_VERSES,
    noFill: true,
  });
}

/** Ο τίτλος μιας ενότητας του DCS από το περιεχόμενό της. */
/** (bk: η θέση στον Όρθρο του DCS· «03»: τα καθίσματα μετά τη στιχολογία, που δεν διαβάζεται.) */
function sectionTitle(items: DcsItem[], bk?: string): string {
  const has = (re: RegExp) => items.some((x) => re.test(`${x.label ?? ''} ${x.kind === 'heading' || x.kind === 'say' || x.kind === 'refrain' ? (x.text ?? '') : ''}`));
  const parts: string[] = [];
  if (items.some((x) => x.kind === 'refrain' && /^Θεός Κύριος/.test(x.text ?? ''))) parts.push('Θεός Κύριος');
  if (items.some((x) => x.kind === 'refrain' && /^Αλληλούϊα/.test(x.text ?? ''))) parts.push('Αλληλούϊα');
  if (has(/Απολυτίκιον|Τριαδικ/) && !has(/Ωδή/)) parts.push('Απολυτίκια');
  if (bk === '03' || has(/Κάθισμα [ΑΒΓ]΄/)) parts.push('Καθίσματα');
  if (has(/Ευλογητάρια/)) parts.push('Ευλογητάρια');
  if (has(/Υπακοή/)) parts.push('Υπακοή');
  if (has(/Αντίφωνον/)) parts.push('Αναβαθμοί');
  if (has(/Προκείμενον/)) parts.push('Προκείμενον');
  if (has(/Ευαγγελίου το ανάγνωσμα/)) parts.push('Ευαγγέλιον');
  if (has(/Ψαλμός 50/)) parts.push('Ψαλμός 50');
  if (has(/Κοντάκιον/)) parts.push('Κοντάκιον');
  if (items.some((x) => x.kind === 'read' && /^Τη .* (του αυτού μηνός|ημέρα)/.test(x.text ?? ''))) parts.push('Συναξάριον');
  if (has(/Καταβασία/)) parts.push('Καταβασίαι');
  else if (has(/Ωδή|Ειρμός/)) parts.push('Κανών');
  if (has(/Μεγαλυνάριον|Την Θεοτόκον και μητέρα του φωτός/)) parts.push('Ωδή θ΄');
  if (items.some((x) => /^Άγιος Κύριος ο Θεός ημών/.test(x.text ?? ''))) parts.push('Άγιος Κύριος ο Θεός ημών');
  if (has(/Εξαποστειλάριον|Φωταγωγικόν/)) parts.push('Εξαποστειλάρια');
  if (has(/Αίνοι/)) parts.push('Αίνοι');
  if (has(/Δοξολογία/)) parts.push('Δοξολογία');
  if (has(/Απόστιχα/)) parts.push('Απόστιχα');
  if (items.some((x) => x.kind === 'dismissal')) parts.push('Απόλυσις');
  return parts.length ? [...new Set(parts)].join(' · ') : 'Όρθρος';
}
