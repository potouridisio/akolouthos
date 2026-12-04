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
} from '../data/horologion';
import { ref, type DayContext } from './context';
import { apolytikiaBlocks, dismissalBlocks } from './hymns';
import { churchApolytikion, dcsBlocks, dcsDay, withChurch } from './dcs';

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
  ];
}

/** Η αρχή του Όρθρου (Ωρολόγιον): ώς τα Ειρηνικά. */
function ordinaryStart(): Section[] {
  return [
    {
      id: 'start',
      title: 'Αρχή του Όρθρου',
      blocks: [t('Ευλογητός ο Θεός ημών πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'), t('Αμήν.', 'An'), ...trisagionPrayers()],
    },
    // Βασιλικοί ψαλμοί (19, 20): όπως τους τυπώνει το Ωρολόγιο στην αρχή του Όρθρου.
    {
      id: 'royal-psalms',
      title: 'Βασιλικοί ψαλμοί (19, 20)',
      blocks: [r('Ψαλμός 19'), ...PSALM_19.map((s) => t(s, 'An')), r('Ψαλμός 20'), ...PSALM_20.map((s) => t(s, 'An')), t(GLORY_BOTH_NOW, 'An'), ...trisagionPrayers()],
    },
    { id: 'troparia', title: 'Τροπάρια · Η Εκτενής', blocks: [...MATINS_TROPARIA, ...smallFerventLitany(), t(GLORY_TO_THE_HOLY, 'I'), t('Αμήν.', 'An')] },
    { id: 'six-psalms', title: 'Εξάψαλμος', blocks: sixPsalms() },
    { id: 'peace-litany', title: 'Τα Ειρηνικά', blocks: greatLitany() },
  ];
}

/** Οι γνωστές ενότητες κατά τον σελιδοδείκτη του DCS (για τις παραπομπές της εφαρμογής). */
const SECTION_ID: Record<string, string> = { '02': 'god-is-the-lord', '03': 'psalter-reading', '10': 'exaposteilaria', '11': 'lauds', '12': 'doxology' };

export function buildMatins(ctx: DayContext): Service {
  const full = dcsDay(ctx)?.matins?.full;
  const notes: string[] = [];
  const withOrdinary = !full || full.some((p) => p.bk === '02');
  const sections: Section[] = withOrdinary ? ordinaryStart() : [];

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
    // (Με τη δική μας αρχή: από το «Θεός Κύριος».)
    if (withOrdinary && (p.bk === 'start' || p.bk === '00' || p.bk === '01')) return;
    let blocks = dcsBlocks(p.items, 'Όρθρος', 'Τροπάριον', [], { ctx, service: 'matins' });
    // Το απολυτίκιο του ναού μαζί με τα απολυτίκια της ημέρας.
    if (p.bk === '02' && churchApolytikion(ctx, 'matins').length) blocks = withChurch(blocks, ctx, 'matins');
    const known = SECTION_ID[p.bk];
    const id = known && !used.has(known) ? known : `dcs-${p.bk}-${i}`;
    used.add(id);
    sections.push({ id, title: sectionTitle(p.items), blocks });
  });

  return { id: 'matins', title: 'Όρθρος', fixedBook: 'Ωρολόγιον', sections, notes };
}

/** Ο τίτλος μιας ενότητας του DCS από το περιεχόμενό της. */
function sectionTitle(items: DcsItem[]): string {
  const has = (re: RegExp) => items.some((x) => re.test(`${x.label ?? ''} ${x.kind === 'heading' || x.kind === 'say' || x.kind === 'refrain' ? (x.text ?? '') : ''}`));
  const parts: string[] = [];
  if (items.some((x) => x.kind === 'refrain' && /^Θεός Κύριος/.test(x.text ?? ''))) parts.push('Θεός Κύριος');
  if (items.some((x) => x.kind === 'refrain' && /^Αλληλούϊα/.test(x.text ?? ''))) parts.push('Αλληλούϊα');
  if (has(/Απολυτίκιον|Τριαδικ/) && !has(/Ωδή/)) parts.push('Απολυτίκια');
  if (items.some((x) => x.kind === 'kathisma') || has(/Κάθισμα [ΑΒΓ]΄/)) parts.push('Στιχολογία · Καθίσματα');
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
