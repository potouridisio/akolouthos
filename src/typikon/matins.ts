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
    const title = sectionTitle(ended ? withPrayer.slice(0, cut) : items, p.bk);
    const done = id === 'lauds' ? markLauds(blocks, ctx) : blocks;
    // Δύο συνεχόμενα κομμάτια με τον ίδιο τίτλο (π.χ. τα καθίσματα σε δύο σελίδες): μία ενότητα, ένα chip.
    const prev = sections.at(-1);
    if (prev && prev.title === title && !known) prev.blocks.push(...done);
    else sections.push({ id, title, blocks: done });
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
  // Τα μέρη με τη σειρά που εμφανίζονται στην ενότητα (όχι με σταθερή σειρά): π.χ. «Απόστιχα · Απολυτίκια».
  const said = (x: DcsItem) => `${x.label ?? ''} ${x.kind === 'heading' || x.kind === 'say' || x.kind === 'refrain' ? (x.text ?? '') : ''}`;
  const at = (re: RegExp) => items.findIndex((x) => re.test(said(x)));
  const atText = (re: RegExp, kind?: DcsItem['kind']) => items.findIndex((x) => (!kind || x.kind === kind) && re.test(x.text ?? ''));
  const parts: [number, string][] = [];
  const add = (i: number, name: string) => {
    if (i >= 0) parts.push([i, name]);
  };
  // Ο κανόνας: οι ωδές της ενότητας («Κανών · Ωδαί α΄–ς΄», «Ωδαί ζ΄–η΄», «Ωδή θ΄»), όχι σκέτο «Κανών» σε κάθε κομμάτι.
  const odes = items.flatMap((x, i) => {
    const m = /^Ωδή ([α-θςϛ])΄/.exec(x.label ?? '');
    return m ? [{ i, n: m[1]!.replace('ϛ', 'ς') }] : [];
  });
  const uniq = [...new Set(odes.map((o) => o.n))];
  // Μόνο ειρμοί (χωρίς τροπάρια): οι καταβασίες.
  const onlyHeirmoi = uniq.length > 0 && items.every((x) => x.kind !== 'hymn' || /Καταβασία|Ειρμός/.test(x.label ?? ''));
  if (onlyHeirmoi && uniq.length > 1) add(odes[0]!.i, 'Καταβασίαι');
  else if (onlyHeirmoi && uniq[0] !== 'θ') add(odes[0]!.i, 'Καταβασία');
  else if (uniq.length) {
    const range = uniq.length === 1 ? `Ωδή ${uniq[0]}΄` : `Ωδαί ${uniq[0]}΄–${uniq.at(-1)}΄`;
    add(odes[0]!.i, uniq[0] === 'α' ? `Κανών · ${range}` : range);
  } else if (at(/Καταβασία|Ειρμός/) >= 0) add(at(/Καταβασία|Ειρμός/), 'Καταβασία');
  else add(at(/Μεγαλυνάριον|Την Θεοτόκον και μητέρα του φωτός/), 'Τιμιωτέρα');
  add(atText(/^Θεός Κύριος/, 'refrain'), 'Θεός Κύριος');
  add(atText(/^Αλληλούϊα/, 'refrain'), 'Αλληλούϊα');
  if (!uniq.length) add(at(/Απολυτίκιον|Τριαδικ/), 'Απολυτίκια');
  add(bk === '03' ? 0 : at(/Κάθισμα [ΑΒΓ]΄/), 'Καθίσματα');
  add(at(/Ευλογητάρια/), 'Ευλογητάρια');
  add(at(/Υπακοή/), 'Υπακοή');
  add(at(/Αντίφωνον/), 'Αναβαθμοί');
  add(at(/Προκείμενον/), 'Προκείμενον');
  add(at(/Ευαγγελίου το ανάγνωσμα/), 'Ευαγγέλιον');
  add(at(/Ψαλμός 50/), 'Ψαλμός 50');
  if (!uniq.length) add(at(/Κοντάκιον/), at(/Οίκος/) >= 0 ? 'Κοντάκιον · Οίκος' : 'Κοντάκιον');
  add(items.findIndex((x) => x.kind === 'read' && /^Τη .* (του αυτού μηνός|ημέρα)/.test(x.text ?? '')), 'Συναξάριον');
  add(atText(/^Άγιος Κύριος ο Θεός ημών/), 'Άγιος Κύριος ο Θεός ημών');
  add(at(/Εξαποστειλάριον|Φωταγωγικόν/), 'Εξαποστειλάρια');
  add(bk === '11' ? 0 : at(/Αίνοι|Ψαλμός 148/), 'Αίνοι');
  add(at(/Δοξολογία/), 'Δοξολογία');
  add(atText(/^Δόξα (εν υψίστοις Θεώ|σοι τω δείξαντι το φως)/), 'Δοξολογία');
  add(at(/Απόστιχα/), 'Απόστιχα');
  add(items.findIndex((x) => x.kind === 'dismissal'), 'Απόλυσις');
  const names = [...new Set(parts.sort((a, b) => a[0] - b[0]).map((p) => p[1]))];
  if (names.length) return names.join(' · ');
  // Χωρίς γνωστή επικεφαλίδα: από το μέρος της ακολουθίας.
  const BY_PART: Record<string, string> = { start: 'Αρχή του Όρθρου', '06': 'Συναξάριον', '10': 'Εξαποστειλάρια', '11': 'Αίνοι', '12': 'Δοξολογία' };
  return BY_PART[bk ?? ''] ?? (bk?.startsWith('canon') ? 'Κανών' : 'Όρθρος');
}
