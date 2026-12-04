import type { Section, Service } from '../data/types';
import { GLORY_BOTH_NOW, r, t, v } from '../data/build';
import {
  SPOTLESS,
  IT_IS_TRULY_RIGHT,
  COME_LET_US_WORSHIP,
  MY_HOPE,
  AND_GRANT_US,
  AT_ALL_TIMES,
  MAY_GOD_BE_GRACIOUS,
  PASCHA_HOURS,
  PSALM_142,
  PSALM_50,
  PSALM_69,
  CREED_TEXT,
  MORE_HONORABLE_READ,
  ALL_MY_HOPE,
  MOST_GLORIOUS,
  readDoxology,
  trisagionPrayers,
} from '../data/horologion';
import { CHRIST_IS_RISEN } from '../data/movable';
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
import { SC_END, SC_PRAYERS, SC_START } from '../data/small-compline';
import { dcsBlocks, dcsDay } from './dcs';
import { menaionRef, ref, seasonRef, type DayContext } from './context';
import { dismissalBlocks, dismissalText, kontakionBlock, kontakionPick } from './hymns';
import { joinHymns } from '../data/imported';
import { menaionDay } from './sources';
import { greekNumeral } from '../calendar';

export function buildCompline(ctx: DayContext): Service {
  const notes: string[] = [];
  const men = menaionDay(ctx)?.matins;
  // Ο κανόνας του Μηναίου ανά ωδή (οι ωδές με επικεφαλίδα).
  const saintCanon = men?.canon?.length
    ? men.canon.map((o) => `[[Ωδή ${greekNumeral(o.ode)}]]\n${joinHymns(o.hymns)}`).join('\n')
    : undefined;
  // Το κοντάκιο του Μηναίου, όταν δεν ψάλλεται ήδη ως «κοντάκιο του Αγίου».
  const extraKontakion = men?.kontakion && kontakionPick(ctx).source !== 'saint' ? men.kontakion.text : undefined;

  if (ctx.offset >= 0 && ctx.offset <= 6) {
    notes.push('Διακαινήσιμος: αντί του Αποδείπνου ψάλλονται οι Ώρες του Πάσχα.');
    const sections: Section[] = [
      {
        id: 'paschal-hours',
        title: 'Ώραι του Πάσχα',
        blocks: [
          t('Ευλογητός ο Θεός ημών πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
          t('Αμήν.', 'X'),
          t(`${CHRIST_IS_RISEN} (τρις)`, 'X'),
          ...PASCHA_HOURS.map((s) => t(s, 'X')),
          t('Εν ονόματι Κυρίου ευλόγησον, πάτερ.', 'An'),
          t('Δι᾽ ευχών των αγίων πατέρων ημών, Κύριε Ιησού Χριστέ ο Θεός ημών, ελέησον και σώσον ημάς.', 'I'),
          t('Αμήν.', 'X'),
        ],
      },
    ];
    return { id: 'compline', title: 'Ώραι του Πάσχα', fixedBook: 'Πεντηκοστάριον', sections, notes };
  }

  // Οι ημέρες του DCS με Μικρό Απόδειπνο: η αρχή και το τέλος του Ωρολογίου και τα μεταβλητά της ημέρας (Άξιόν εστιν,
  // Τρισάγιο, υπακοή, κοντάκια, ή κανόνας και Χαιρετισμοί/Μέγας Κανών), όπως στο DCS.
  const dcs = dcsDay(ctx)?.compline;
  if (dcs?.middle?.length) {
    const sections: Section[] = [
      { id: 'start', title: 'Αρχή · Ψαλμοί 50, 69, 142 · Δοξολογία · Πιστεύω', blocks: SC_START },
      { id: 'canon', title: 'Τα της ημέρας', blocks: dcsBlocks(dcs.middle, 'Απόδειπνο', 'Τροπάριον') },
      { id: 'end', title: 'Κύριε, ελέησον (μ΄) · Ευχαί', blocks: SC_END },
      {
        id: 'dismissal',
        title: 'Απόλυσις',
        blocks: [
          v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(ctx, 'compline'), { role: 'I' }),
          ...SC_PRAYERS,
          t('Δι᾽ ευχών των αγίων πατέρων ημών, Κύριε Ιησού Χριστέ ο Θεός, ελέησον ημάς.', 'I'),
          t('Αμήν.', 'X'),
        ],
      },
    ];
    return { id: 'compline', title: 'Μικρό Απόδειπνο', fixedBook: 'Ωρολόγιον', sections, notes };
  }

  // Μέγα Απόδειπνο: Δευτέρα έως Πέμπτη εσπέρας της Σαρακοστής (όχι παραμονή εορτής), όπως στο DCS.
  const evening = (ctx.weekday + 6) % 7;
  if (ctx.period === 'lent' && evening >= 1 && evening <= 4 && !ctx.feasts.main) {
    const monWed = evening === 1 || evening === 3;
    const sections: Section[] = [
      { id: 'start', title: 'Αρχή · Ψαλμοί 4, 6, 12, 24, 30, 90', blocks: GC_START },
      { id: 'with-us-is-god', title: 'Μεθ᾽ ημών ο Θεός', blocks: GC_METHIMON },
      { id: 'creed', title: 'Το Πιστεύω · Τρισάγιον', blocks: [...GC_CREED, ...(monWed ? GC_TROPARIA_MON_WED : GC_TROPARIA_TUE_THU), ...GC_AFTER1] },
      { id: 'second', title: 'Ψαλμοί 50, 101 · Προσευχή Μανασσή', blocks: GC_SECOND },
      { id: 'third', title: 'Ψαλμοί 69, 142 · Δοξολογία', blocks: GC_THIRD },
      // Ο κανόνας της ημέρας μετά τη Δοξολογία (π.χ. ο Μέγας Κανών την Α΄ εβδομάδα), όπως στο DCS.
      ...(dcs?.canon?.length ? [{ id: 'canon', title: 'Κανών', blocks: dcsBlocks(dcs.canon, 'Απόδειπνο', 'Τροπάριον') }] : []),
      { id: 'lord-of-powers', title: 'Κύριε των Δυνάμεων', blocks: GC_DYNAMEON },
      { id: 'ephrem', title: 'Ευχή του Αγίου Εφραίμ · Ευχαί', blocks: GC_EPHREM },
      { id: 'dismissal', title: 'Απόλυσις', blocks: [...GC_LITANY, ...(monWed ? GC_LAST_MON_WED : GC_LAST_TUE_THU), ...GC_END] },
    ];
    return { id: 'compline', title: 'Μέγα Απόδειπνο', fixedBook: 'Ωρολόγιον', sections, notes };
  }

  const sections: Section[] = [
    {
      id: 'start',
      title: 'Αρχή',
      blocks: [
        t('Ευλογητός ο Θεός ημών πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
        t('Αμήν.', 'An'),
        ...trisagionPrayers(),
        t('Κύριε, ελέησον. (ιβ΄)', 'An'),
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
      blocks: [r('Δοξολογία (αναγνωστική)'), ...readDoxology('νυκτί').map((s) => t(s, 'An')), t(CREED_TEXT, 'An')],
    },
    {
      id: 'canon',
      title: 'Κανών',
      blocks: [
        // Κανών του Αγίου της επομένης (το Απόδειπνο ανήκει ήδη σε αυτήν), από το Μηναίο.
        v('Κανών της ημέρας', saintCanon ? menaionRef(ctx, 'Όρθρος', 'Κανών') : seasonRef(ctx, 'Απόδειπνο', 'Κανών'), saintCanon, {
          note: 'Προαιρετικά. Ή ο κανών της Θεοτόκου από την Παρακλητική.',
        }),
      ],
    },
    {
      id: 'kontakio',
      title: 'Άξιόν εστιν · Τρισάγιον · Κοντάκιον',
      blocks: [t(IT_IS_TRULY_RIGHT, 'An'), ...trisagionPrayers(), kontakionBlock(ctx), ...(extraKontakion ? [v('Κοντάκιον του Μηναίου', menaionRef(ctx, 'Κοντάκιον'), extraKontakion)] : [])],
    },
    {
      id: 'at-all-times',
      title: 'Ο εν παντί καιρώ',
      blocks: [t('Κύριε, ελέησον. (μ΄)', 'An'), t(AT_ALL_TIMES, 'An')],
    },
    {
      id: 'telos',
      title: 'Ευχαί · Απόλυσις',
      blocks: [
        t('Κύριε, ελέησον. (τρις)', 'An'),
        t(GLORY_BOTH_NOW, 'An'),
        t(MORE_HONORABLE_READ, 'An'),
        t('Εν ονόματι Κυρίου ευλόγησον, πάτερ.', 'An'),
        t(MAY_GOD_BE_GRACIOUS, 'I'),
        t('Αμήν.', 'An'),
        r('Ευχή εις την Υπεραγίαν Θεοτόκον'),
        t(SPOTLESS, 'An'),
        r('Ευχή εις τον Κύριον Ιησούν Χριστόν'),
        t(AND_GRANT_US, 'An'),
        t(MOST_GLORIOUS, 'An'),
        t(MY_HOPE, 'An'),
        t(ALL_MY_HOPE, 'An'),
        t('Δόξα σοι, ο Θεός, η ελπίς ημών, δόξα σοι.', 'I'),
        t(`${GLORY_BOTH_NOW} Κύριε, ελέησον. (τρις) Πάτερ άγιε, ευλόγησον.`, 'An'),
        ...dismissalBlocks(ctx, 'compline'),
      ],
    },
  ];
  return { id: 'compline', title: 'Μικρό Απόδειπνο', fixedBook: 'Ωρολόγιον', sections, notes };
}
