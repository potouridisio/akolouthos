import type { Block, Section, Service } from '../data/types';
import type { TextItem } from '../data/days';
import { GLORY_BOTH_NOW, GLORY_OUR_HOPE, r, t, v } from '../data/build';
import {
  SPOTLESS,
  IT_IS_TRULY_RIGHT,
  COME_LET_US_WORSHIP,
  MY_HOPE,
  AND_GRANT_US,
  AT_ALL_TIMES,
  MAY_GOD_BE_GRACIOUS,
  PSALM_142,
  PSALM_50,
  PSALM_69,
  CREED_TEXT,
  MORE_HONORABLE_READ,
  ALL_MY_HOPE,
  MOST_GLORIOUS,
  HEAVENLY_KING,
  trisagionPrayers,
} from '../data/horologion';
import {
  GC_AFTER1,
  GC_CREED,
  GC_DYNAMEON,
  GC_END,
  GC_EPHREM,
  GC_LAST_MON_WED,
  GC_LAST_TUE_THU,
  GC_LITANY,
  GC_METHIMON,
  GC_SECOND,
  GC_START,
  GC_THIRD,
  GC_TROPARIA_MON_WED,
  GC_TROPARIA_TUE_THU,
} from '../data/great-compline';
import { SC_DOXOLOGY, SC_END, SC_LAST_SALUTATIONS, SC_PRAYERS, SC_START } from '../data/small-compline';
import { PASCHAL_COMPLINE, PASCHAL_COMPLINE_END } from '../data/paschal-compline';
import { textBlocks, dayTexts } from './day-texts';
import { ref, type DayContext } from './context';
import { dismissalBlocks, dismissalText, kontakionBlock } from './hymns';
import { loose, looseStarts } from '../lib/greek';
import { paschaOffset } from '../calendar';

/**
 * Τα βράδια με Απόδειπνο στην ενορία: η Σαρακοστή, Δευτέρα έως Παρασκευή, ώς την παραμονή του Λαζάρου (Μέγα, και Μικρό με τους
 * Χαιρετισμούς, τον Μέγα Κανόνα ή τον κανόνα του Λαζάρου). Όχι στις 24/3 (Εσπερινός του Ευαγγελισμού), εκτός αν είναι
 * Παρασκευή (Χαιρετισμοί). Τη Μ. Εβδομάδα το βράδυ ψάλλεται ο Όρθρος της επομένης. Τον υπόλοιπο χρόνο λέγεται στις μονές.
 */
export function complineInParish(evening: Date): boolean {
  const offset = paschaOffset(evening);
  const wd = evening.getDay();
  if (offset < -48 || offset > -9 || wd < 1 || wd > 5) return false;
  return wd === 5 || !(evening.getMonth() === 2 && evening.getDate() === 24);
}

export function buildCompline(ctx: DayContext): Service {
  const notes: string[] = [];
  if (ctx.offset >= 0 && ctx.offset <= 6) {
    // Διακαινήσιμος: το Απόδειπνο του Πάσχα (οι Ώρες του Πάσχα τρεις φορές), όπως στο αρχικό κείμενο.
    notes.push('Διακαινήσιμος: αντί του Αποδείπνου ψάλλονται οι Ώρες του Πάσχα.');
    const sections: Section[] = [
      { id: 'paschal-hours', title: 'Ώραι του Πάσχα', blocks: PASCHAL_COMPLINE },
      {
        id: 'dismissal',
        title: 'Απόλυσις',
        blocks: [v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(ctx, 'compline'), { role: 'I' }), ...SC_PRAYERS, ...PASCHAL_COMPLINE_END],
      },
    ];
    return { id: 'compline', title: 'Απόδειπνο του Πάσχα', fixedBook: 'Πεντηκοστάριον', sections, notes };
  }

  // Οι ημέρες του αρχικού κειμένου με Μικρό Απόδειπνο: η αρχή και το τέλος του Ωρολογίου και τα μεταβλητά της ημέρας (Άξιόν εστιν,
  // Τρισάγιο, υπακοή, κοντάκια, ή κανόνας και Χαιρετισμοί/Μέγας Κανών), όπως στο αρχικό κείμενο.
  const texts = dayTexts(ctx)?.compline;
  // Κυριακή έως Τετάρτη εσπέρας της Μ. Εβδομάδας.
  const holyWeekEvening = ctx.offset >= -6 && ctx.offset <= -3;
  // Οι Χαιρετισμοί, Παρασκευή εσπέρας της Α΄ έως Ε΄ εβδομάδας (η ημέρα είναι το Σάββατο).
  const salutations = [-43, -36, -29, -22, -15].includes(ctx.offset);
  if (texts?.middle?.length) {
    const end = withEphrem(texts.guardian ? SC_END : withoutGuardian(SC_END), texts.ephrem);
    // Το «Δόξα… Κύριε, ελέησον… Ευλόγησον» είναι αμέσως πριν από την απόλυση: μετά το Ευαγγέλιο, όπου υπάρχει.
    const cut = texts.gospel?.length ? end.length - 3 : end.length;
    const sections: Section[] = [
      { id: 'start', title: 'Αρχή · Ψαλμοί 50, 69, 142 · Δοξολογία · Πιστεύω', blocks: SC_START },
      { id: 'canon', title: 'Τα της ημέρας', blocks: textBlocks(texts.middle, 'Απόδειπνο', 'Τροπάριον') },
      { id: 'end', title: 'Κύριε, ελέησον (μ΄) · Ευχαί', blocks: end.slice(0, cut) },
      ...gospel(texts.gospel),
      {
        id: 'dismissal',
        title: 'Απόλυσις',
        blocks: [
          ...end.slice(cut),
          v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(ctx, 'compline'), { role: 'I' }),
          ...SC_PRAYERS,
          ...(salutations ? SC_LAST_SALUTATIONS : []),
          // Μ. Εβδομάδα: στη συγχώρηση το σταυροθεοτοκίον «Σφαγήν σου» κάθε εσπέρα (Τριώδιον).
          ...(holyWeekEvening ? GC_LAST_TUE_THU : []),
          t('Δι᾽ εὐχῶν τῶν ἁγίων πατέρων ἡμῶν, Κύριε Ἰησοῦ Χριστέ, ὁ Θεὸς ἡμῶν, ἐλέησον καὶ σῶσον ἡμᾶς.', 'I'),
          t('Ἀμήν.', 'X'),
        ],
      },
    ];
    return { id: 'compline', title: 'Μικρό Απόδειπνο', fixedBook: 'Ωρολόγιον', sections, notes };
  }

  // Μέγα Απόδειπνο: Δευτέρα έως Πέμπτη εσπέρας της Σαρακοστής (όχι παραμονή εορτής), όπως στο αρχικό κείμενο.
  const evening = (ctx.weekday + 6) % 7;
  // (Και όπου το αρχικό κείμενο έχει Μέγα Απόδειπνο, π.χ. Μ. Δευτέρα και Μ. Τρίτη εσπέρας.)
  if (texts?.great || (ctx.period === 'lent' && evening >= 1 && evening <= 4 && !ctx.feasts.main)) {
    const monWed = evening === 1 || evening === 3;
    const sections: Section[] = [
      { id: 'start', title: 'Αρχή · Ψαλμοί 4, 6, 12, 24, 30, 90', blocks: GC_START },
      { id: 'with-us-is-god', title: 'Μεθ’ ημών ο Θεός', blocks: GC_METHIMON },
      { id: 'creed', title: 'Το Πιστεύω · Τρισάγιον', blocks: [...GC_CREED, ...(monWed ? GC_TROPARIA_MON_WED : GC_TROPARIA_TUE_THU), ...GC_AFTER1] },
      { id: 'second', title: 'Ψαλμοί 50, 101 · Προσευχή Μανασσή', blocks: GC_SECOND },
      { id: 'third', title: 'Ψαλμοί 69, 142 · Δοξολογία', blocks: GC_THIRD },
      // Ο κανόνας της ημέρας μετά τη Δοξολογία (π.χ. ο Μέγας Κανών την Α΄ εβδομάδα), όπως στο αρχικό κείμενο.
      ...(texts?.canon?.length ? [{ id: 'canon', title: 'Κανών', blocks: textBlocks(texts.canon, 'Απόδειπνο', 'Τροπάριον') }] : []),
      { id: 'lord-of-powers', title: 'Κύριε των Δυνάμεων', blocks: GC_DYNAMEON },
      { id: 'ephrem', title: 'Ευχή του Αγίου Εφραίμ · Ευχαί', blocks: GC_EPHREM },
      ...gospel(texts?.gospel),
      { id: 'dismissal', title: 'Απόλυσις', blocks: [...GC_LITANY, ...(monWed && !holyWeekEvening ? GC_LAST_MON_WED : GC_LAST_TUE_THU), ...GC_END] },
    ];
    return { id: 'compline', title: 'Μέγα Απόδειπνο', fixedBook: 'Ωρολόγιον', sections, notes };
  }

  const sections: Section[] = [
    {
      id: 'start',
      title: 'Αρχή',
      blocks: [
        t('Εὐλογητὸς ὁ Θεὸς ἡμῶν πάντοτε, νῦν καὶ ἀεὶ καὶ εἰς τοὺς αἰῶνας τῶν αἰώνων.', 'I'),
        t('Ἀμήν.', 'An'),
        // Όπως στη Σύνοψη: «Δόξα σοι ο Θεός ημών» και «Βασιλεύ ουράνιε»· όχι από το Πάσχα ώς την Πεντηκοστή.
        ...(ctx.offset >= 0 && ctx.offset <= 49 ? [] : [t('Δόξα σοι ὁ Θεὸς ἡμῶν, δόξα σοι.', 'I'), t(HEAVENLY_KING, 'I')]),
        ...trisagionPrayers(),
        t('Κύριε, ἐλέησον. (ιβ΄)', 'An'),
        t(GLORY_BOTH_NOW, 'An'),
        ...COME_LET_US_WORSHIP.map((s) => t(s, 'An')),
      ],
    },
    {
      id: 'psalmoi',
      title: 'Ψαλμοί 50, 69, 142',
      blocks: [
        r('Ψαλμός 50'),
        ...PSALM_50.map((s) => t(s, 'An')),
        r('Ψαλμός 69'),
        ...PSALM_69.map((s) => t(s, 'An')),
        r('Ψαλμός 142'),
        ...PSALM_142.map((s) => t(s, 'An')),
      ],
    },
    {
      id: 'doxology',
      title: 'Δοξολογία · Σύμβολο της Πίστεως',
      blocks: [r('Δοξολογία (αναγνωστική)'), t(SC_DOXOLOGY, 'An'), t(CREED_TEXT, 'An')],
    },
    {
      id: 'kontakio',
      title: 'Άξιόν εστιν · Τρισάγιον · Κοντάκιον',
      blocks: [t(IT_IS_TRULY_RIGHT, 'An'), ...trisagionPrayers(), kontakionBlock(ctx)],
    },
    {
      id: 'at-all-times',
      title: 'Ο εν παντί καιρώ',
      blocks: [t('Κύριε, ἐλέησον. (μ΄)', 'An'), t(AT_ALL_TIMES, 'An')],
    },
    {
      id: 'telos',
      title: 'Ευχαί · Απόλυσις',
      blocks: [
        t('Κύριε, ἐλέησον. (τρίς)', 'An'),
        t(GLORY_BOTH_NOW, 'An'),
        t(MORE_HONORABLE_READ, 'An'),
        t('Ἐν ὀνόματι Κυρίου εὐλόγησον, πάτερ.', 'An'),
        t(MAY_GOD_BE_GRACIOUS, 'I'),
        t('Ἀμήν.', 'An'),
        r('Ευχή εις την Υπεραγίαν Θεοτόκον'),
        t(SPOTLESS, 'An'),
        r('Ευχή εις τον Κύριον Ιησούν Χριστόν'),
        t(AND_GRANT_US, 'An'),
        t(MOST_GLORIOUS, 'An'),
        t(MY_HOPE, 'An'),
        t(ALL_MY_HOPE, 'An'),
        t(GLORY_OUR_HOPE, 'I'),
        t(`${GLORY_BOTH_NOW} Κύριε, ἐλέησον. (τρίς) Πάτερ ἅγιε, εὐλόγησον.`, 'An'),
        ...dismissalBlocks(ctx, 'compline'),
      ],
    },
  ];
  return { id: 'compline', title: 'Μικρό Απόδειπνο', fixedBook: 'Ωρολόγιον', sections, notes };
}

/** Σαρακοστή (κατά το αρχικό κείμενο): η Ευχή του Αγίου Εφραίμ με το Τρισάγιο, πριν από το «Κύριε, ελέησον (ιβ΄)», όπως στο Μέγα. */
function withEphrem(end: Block[], ephrem?: boolean): Block[] {
  const twelve = (b: Block) => b.kind === 'text' && looseStarts(b.text, 'Κύριε, ελέησον. (ιβ΄)');
  const i = end.findIndex(twelve);
  if (!ephrem || i < 0) return end;
  return [...end.slice(0, i), ...GC_EPHREM.slice(0, GC_EPHREM.findIndex(twelve)), ...end.slice(i)];
}

/** Καθαρά Εβδομάδα: το Ευαγγέλιο πριν από την απόλυση, όπως στο αρχικό κείμενο. */
function gospel(items?: TextItem[]): Section[] {
  return items?.length ? [{ id: 'gospel', title: 'Το Ευαγγέλιον', blocks: textBlocks(items, 'Απόδειπνο', 'Ευαγγέλιον') }] : [];
}

/** Χωρίς τα «Επί σοι χαίρει», «Άγιε Άγγελε» και «Θεοτόκε Παρθένε» (τις ημέρες που δεν τα έχει το αρχικό κείμενο). */
function withoutGuardian(end: Block[]): Block[] {
  const at = (re: RegExp) => end.findIndex((b) => b.kind === 'text' && loose(re).test(b.text));
  const from = at(/^Επί σοι χαίρει/);
  const to = at(/^Θεοτόκε Παρθένε, χαίρε/);
  return from >= 0 && to > from ? [...end.slice(0, from), ...end.slice(to + 1)] : end;
}
