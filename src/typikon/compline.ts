import type { Section, Service } from '../data/types';
import { DOXA_KAI_NYN, r, t, v } from '../data/build';
import {
  ASPILE,
  AXION_ESTIN,
  DEFTE_PROSKYNISOMEN,
  I_ELPIS_MOU,
  KAI_DOS_IMIN,
  O_EN_PANTI_KAIRO,
  O_THEOS_OIKTEIRISAI,
  PASCHA_HOURS,
  PSALM_142,
  PSALM_50,
  PSALM_69,
  SYMBOLO,
  TIMIOTERA,
  TIN_PASAN_ELPIDA,
  YPERENDOXE,
  readDoxology,
  trisagionPrayers,
} from '../data/horologion';
import { CHRISTOS_ANESTI } from '../data/movable';
import { formatLong } from '../calendar';
import { menaionRef, seasonRef, type DayContext } from './context';
import { dismissalBlocks, kontakionBlock, kontakionPick } from './hymns';
import { joinHymns } from '../data/imported';
import { menaionDay } from './sources';
import { greekNumeral } from '../calendar';

export function buildCompline(ctx: DayContext): Service {
  const notes = [`Το Απόδειπνο ανήκει λειτουργικά στην επόμενη ημέρα: ${formatLong(ctx.date)}.`];
  const men = menaionDay(ctx)?.orthros;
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
        id: 'ores-pascha',
        title: 'Ώρες του Πάσχα',
        blocks: [
          t('Ευλογητός ο Θεός ημών, πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
          t('Αμήν.', 'X'),
          t(`${CHRISTOS_ANESTI} (τρις)`, 'X'),
          ...PASCHA_HOURS.map((s) => t(s, 'X')),
          t('Εν ονόματι Κυρίου ευλόγησον, Πάτερ.', 'An'),
          t('Δι᾽ ευχών των αγίων πατέρων ημών, Κύριε Ιησού Χριστέ ο Θεός ημών, ελέησον και σώσον ημάς.', 'I'),
          t('Αμήν.', 'X'),
        ],
      },
    ];
    return { id: 'compline', title: 'Ώρες του Πάσχα', fixedBook: 'Πεντηκοστάριο', sections, notes };
  }

  const sections: Section[] = [
    {
      id: 'arxi',
      title: 'Αρχή',
      blocks: [
        t('Ευλογητός ο Θεός ημών, πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
        t('Αμήν.', 'An'),
        ...trisagionPrayers(),
        t('Κύριε, ελέησον. (ιβ΄)', 'An'),
        t(DOXA_KAI_NYN, 'An'),
        ...DEFTE_PROSKYNISOMEN.map((s) => t(s, 'An')),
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
      id: 'doxologia',
      title: 'Δοξολογία · Σύμβολο της Πίστεως',
      blocks: [r('Δοξολογία (αναγνωστική)'), ...readDoxology('νυκτί').map((s) => t(s, 'An')), t(SYMBOLO, 'An')],
    },
    {
      id: 'kanon',
      title: 'Κανών',
      optional: true,
      blocks: [
        // Κανών του Αγίου της επομένης (το Απόδειπνο ανήκει ήδη σε αυτήν), από το Μηναίο.
        v('Κανών της ημέρας', saintCanon ? menaionRef(ctx, 'Όρθρος', 'Κανών') : seasonRef(ctx, 'Απόδειπνο', 'Κανών'), saintCanon, {
          note: 'Προαιρετικά· ή ο κανών της Θεοτόκου από την Παρακλητική.',
        }),
      ],
    },
    {
      id: 'kontakio',
      title: 'Άξιόν εστιν · Τρισάγιο · Κοντάκιο',
      blocks: [t(AXION_ESTIN, 'An'), ...trisagionPrayers(), kontakionBlock(ctx), ...(extraKontakion ? [v('Κοντάκιο του Μηναίου', menaionRef(ctx, 'Κοντάκιο'), extraKontakion)] : [])],
    },
    {
      id: 'o-en-panti',
      title: 'Ο εν παντί καιρώ',
      blocks: [t('Κύριε, ελέησον. (μ΄)', 'An'), t(O_EN_PANTI_KAIRO, 'An')],
    },
    {
      id: 'telos',
      title: 'Ευχές · Απόλυση',
      blocks: [
        t('Κύριε, ελέησον. (τρις)', 'An'),
        t(DOXA_KAI_NYN, 'An'),
        t(TIMIOTERA, 'An'),
        t('Εν ονόματι Κυρίου ευλόγησον, Πάτερ.', 'An'),
        t(O_THEOS_OIKTEIRISAI, 'I'),
        t('Αμήν.', 'An'),
        r('Ευχή εις την Υπεραγίαν Θεοτόκον'),
        t(ASPILE, 'An'),
        r('Ευχή εις τον Κύριον Ιησούν Χριστόν'),
        t(KAI_DOS_IMIN, 'An'),
        t(YPERENDOXE, 'An'),
        t(I_ELPIS_MOU, 'An'),
        t(TIN_PASAN_ELPIDA, 'An'),
        t('Δόξα σοι, ο Θεός, η ελπίς ημών, δόξα σοι.', 'I'),
        t(`${DOXA_KAI_NYN} Κύριε, ελέησον. (τρις) Πάτερ άγιε, ευλόγησον.`, 'An'),
        ...dismissalBlocks(ctx, 'compline'),
      ],
    },
  ];
  return { id: 'compline', title: 'Μικρό Απόδειπνο', fixedBook: 'Ωρολόγιο', sections, notes };
}
