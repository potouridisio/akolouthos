// Ακολουθίες του Ευχολογίου που τελούνται κατά περίσταση: Τρισάγιον υπέρ των κεκοιμημένων (Μνημόσυνο) και Μικρός
// Αγιασμός. Τα κείμενα από το Ευχολόγιο (src/data/euchologion-texts.ts)· τα κοινά (Τρισάγιο, Ψαλμοί, Δεήσεις) από τα
// σταθερά της εφαρμογής, ίδια με τις άλλες ακολουθίες.
import type { Block, Section, Service } from '../data/types';
import { AGIASMOS_TEXTS as A, TRISAGION_TEXTS as T } from '../data/euchologion-texts';
import { BOTH_NOW, GLORY, GLORY_BOTH_NOW, GLORY_OUR_HOPE, r, t } from '../data/build';
import { BISHOP, EKPH, greatLitany, trisagionPrayers, VESPERS_GREEK_ENDING } from '../data/horologion';
import { BEFORE_GOSPEL } from '../data/liturgy';
import { PARAKLESIS_SMALL } from '../data/paraklesis';
import type { DayContext } from './context';

const BLESSED = 'Ευλογητός ο Θεός ημών πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.';
const HAVE_MERCY = 'Ελέησον ημάς, ο Θεός, κατά το μέγα έλεός σου, δεόμεθά σου, επάκουσον και ελέησον.';
const LORD_MERCY_3 = 'Κύριε, ελέησον. (τρις)';
const MOST_HOLY = 'Υπεραγία Θεοτόκε, σώσον ημάς.';
const TRISAGION_HYMN = 'Άγιος ο Θεός, άγιος ισχυρός, άγιος αθάνατος, ελέησον ημάς.';
const THROUGH_PRAYERS = 'Δι᾽ ευχών των αγίων πατέρων ημών, Κύριε Ιησού Χριστέ, ο Θεός ημών, ελέησον και σώσον ημάς.';

/** Διακαινήσιμος (Κυριακή του Πάσχα έως το Σάββατο): το Τρισάγιο με το «Χριστός ανέστη». */
const bright = (ctx: DayContext) => ctx.offset >= 0 && ctx.offset <= 6;

/** Τρισάγιον υπέρ των κεκοιμημένων: το ίδιο και στο Μνημόσυνο μετά τη Θεία Λειτουργία. */
export function buildTrisagion(ctx: DayContext): Service {
  const paschal = bright(ctx);
  const litany: Block[] = [
    // Τις δεήσεις τις λέει ο ιερέας (φυλλάδες, Ψυχοσάββατο: «ὁ ἱερεὺς… ἐκφωνεῖ τὸ μνημόσυνον»).
    t(HAVE_MERCY, 'I'),
    t(LORD_MERCY_3, 'X'),
    t(T.forRepose, 'I'),
    t(LORD_MERCY_3, 'X'),
    t(T.thatTheLord, 'I'),
    t('Παράσχου, Κύριε.', 'X'),
    t('Του Κυρίου δεηθώμεν.', 'I'),
    t('Κύριε, ελέησον.', 'X'),
    t(T.godOfSpirits, 'I'),
    t(T.resurrection, 'I'),
    t('Αμήν.', 'X'),
  ];
  const start: Section = paschal
    ? { id: 'start', title: 'Αρχή · Χριστός ανέστη', blocks: [t(BLESSED, 'I'), t('Αμήν.', 'X'), t(T.christIsRisen, 'X'), t(T.havingRisen, 'X')] }
    : { id: 'start', title: 'Αρχή · Τρισάγιον', blocks: [t(BLESSED, 'I'), t('Αμήν.', 'X'), ...trisagionPrayers()] };
  const troparia: Section[] = paschal
    ? []
    : [
        {
          id: 'troparia',
          title: 'Τροπάρια',
          blocks: [r('Ήχος δ΄.'), t(T.restWithSpirits, 'X'), t(T.inYourRest, 'X'), t(GLORY, 'X'), t(T.youAreOurGod, 'X'), t(BOTH_NOW, 'X'), t(T.onlyPure, 'X')],
        },
      ];
  const dismissal: Block[] = [
    t(GLORY_OUR_HOPE, 'I'),
    ...(paschal ? [] : VESPERS_GREEK_ENDING.reader),
    t(paschal ? T.paschalDismissal : T.dismissal, 'I'),
    t(T.memoryPriest, 'I'),
    t(T.memoryChoir, 'X'),
    ...(paschal ? [t(T.christIsRisen, 'I'), t(T.trulyRisen, 'L')] : [t(THROUGH_PRAYERS, 'I'), t('Αμήν.', 'X')]),
  ];
  return {
    id: 'trisagion',
    title: 'Τρισάγιο · Μνημόσυνο',
    fixedBook: 'Ευχολόγιον',
    sections: [
      start,
      ...troparia,
      { id: 'litany', title: 'Δέησις · Ευχή', blocks: litany },
      { id: 'dismissal', title: 'Απόλυσις · Αιωνία η μνήμη', blocks: dismissal },
    ],
    notes: paschal ? ['Τη Διακαινήσιμο εβδομάδα, αντί του Τρισαγίου και των τροπαρίων, το «Χριστός ανέστη».'] : [],
  };
}

/** Κείμενο της Εκτενούς της Παρακλήσεως (ίδιο με του Αγιασμού), για να είναι ίδιο σε όλη την εφαρμογή. */
function paraklesisText(re: RegExp): string {
  const b = PARAKLESIS_SMALL.at(-1)!.blocks.find((x) => x.kind === 'text' && re.test(x.text));
  if (!b || b.kind !== 'text') throw new Error(`Παράκληση: ${re}`);
  return b.text;
}

/** Μικρός Αγιασμός. Η αρχή (έως τον Ψαλμό 50) ίδια με τον Μικρό Παρακλητικό Κανόνα. */
export function buildAgiasmos(): Service {
  const [psalm142, godIsTheLord, psalm50] = PARAKLESIS_SMALL;
  const canon: Block[] = [
    r(A.canonRubric),
    r('Ήχος πλ. β΄. Ο Ειρμός.'),
    t(A.canon[0], 'X'),
    ...A.canon.slice(1).flatMap((x) => [t(MOST_HOLY, 'St'), t(x, 'X')]),
    t(A.trinityStich, 'St'),
    t(A.trinity, 'X'),
    t(MOST_HOLY, 'St'),
    t(A.theotokion, 'X'),
    t(MOST_HOLY, 'St'),
    t(A.rejoiceMountain, 'X'),
    t(MOST_HOLY, 'St'),
    t(A.byIntercessions, 'X'),
    ...A.saints.flatMap(([stich, troparion]) => [t(stich, 'St'), t(troparion, 'X')]),
    t(MOST_HOLY, 'St'),
    t(A.storm, 'X'),
    t(GLORY, 'St'),
    t(A.trinityGlory, 'X'),
    t(BOTH_NOW, 'St'),
    t(A.rejoiceAgain, 'X'),
    t(MOST_HOLY, 'St'),
    t(A.heirmosEnd, 'X'),
    t(paraklesisText(/^Της ευσπλαγχνίας/), 'X'),
    t('Του Κυρίου δεηθώμεν.', 'D'),
    t('Κύριε, ελέησον.', 'X'),
    t(A.holyAreYou, 'I'),
    t('Αμήν.', 'X'),
  ];
  const troparia: Block[] = [
    r('Ήχος πλ. δ΄.'),
    ...A.troparia.map((x) => t(x, 'X')),
    t(`${TRISAGION_HYMN} (τρις)`, 'X'),
    t(`${GLORY_BOTH_NOW} Άγιος αθάνατος, ελέησον ημάς.`, 'X'),
    t(TRISAGION_HYMN, 'X'),
  ];
  const readings: Block[] = [
    t('Πρόσχωμεν.', 'D'),
    r('Προκείμενον. Ήχος δ΄.'),
    t(A.prokeimenon, 'An'),
    t(A.prokeimenonVerse, 'St'),
    t('Σοφία.', 'D'),
    t(A.apostleTitle, 'An'),
    t('Πρόσχωμεν.', 'D'),
    t(A.apostle, 'An'),
    t('Ειρήνη σοι.', 'I'),
    t('Και τω πνεύματί σου.', 'An'),
    r('Ήχος πλ. β΄.'),
    t('Αλληλούϊα.', 'X'),
    ...BEFORE_GOSPEL,
    t(A.gospelTitle, 'I'),
    t('Πρόσχωμεν.', 'D'),
    t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'),
    t(A.gospel, 'I'),
    t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'),
  ];
  const prayers: Block[] = [
    ...greatLitany(EKPH.greatLitany, A.waterPetitions),
    t('Του Κυρίου δεηθώμεν.', 'D'),
    t('Κύριε, ελέησον.', 'X'),
    t(A.greatPrayer, 'I'),
    t('Αμήν.', 'X'),
    r(A.shortPrayerRubric),
    t(A.shortPrayer, 'I'),
    t(A.shortPrayerEkph, 'I'),
    t('Αμήν.', 'X'),
    t('Ειρήνη πάσι.', 'I'),
    t('Και τω πνεύματί σου.', 'X'),
    t('Τας κεφαλάς ημών τω Κυρίω κλίνωμεν.', 'D'),
    t('Σοι, Κύριε.', 'X'),
    t(A.bowPrayer, 'I'),
    t('Αμήν.', 'X'),
  ];
  const blessing: Block[] = [
    r(A.crossRubric),
    r('Ήχος α΄.'),
    t(A.saveLord, 'I'),
    r(A.sprinkleRubric),
    r('Ήχος β΄.'),
    t(A.yourGifts, 'I'),
    r(A.venerateRubric),
    r(A.unmercenariesRubric),
    r('Ήχος δ΄.'),
    t(A.unmercenaries, 'I'),
    t(GLORY_BOTH_NOW, 'X'),
    r('Θεοτοκίον.'),
    t(A.inclineTheotokion, 'X'),
    t(A.ladyAccept, 'X'),
  ];
  const ektenia: Block[] = [
    ...[
      HAVE_MERCY,
      A.orthodoxPetition,
      `Έτι δεόμεθα υπέρ του ${BISHOP} και πάσης της εν Χριστώ ημών αδελφότητος.`,
      A.mercyPetition,
      paraklesisText(/^Έτι δεόμεθα και υπέρ του διαφυλαχθήναι/),
      paraklesisText(/^Έτι δεόμεθα και υπέρ του εισακούσαι/),
    ].flatMap((p) => [t(p, 'D'), t(LORD_MERCY_3, 'X')]),
    t(paraklesisText(/^Επάκουσον ημών/), 'I'),
    t('Αμήν.', 'X'),
    t(GLORY_OUR_HOPE, 'I'),
    ...VESPERS_GREEK_ENDING.reader,
    t(A.dismissal, 'I'),
    t(THROUGH_PRAYERS, 'I'),
    t('Αμήν.', 'X'),
  ];
  return {
    id: 'agiasmos',
    title: 'Μικρός Αγιασμός',
    fixedBook: 'Ευχολόγιον',
    sections: [
      psalm142!,
      {
        ...godIsTheLord!,
        // Στον Αγιασμό: «Δόξα» με το τροπάριο του Ναού (όχι «Το αυτό» της Παρακλήσεως).
        blocks: godIsTheLord!.blocks.flatMap((b) => (b.kind === 'rubric' && /^Δόξα\. Το αυτό/.test(b.text) ? [t(GLORY, 'X'), r('Το τροπάριον του Ναού.')] : [b])),
      },
      psalm50!,
      { id: 'canon', title: 'Τροπάρια κατ᾽ αλφάβητον', blocks: canon },
      { id: 'troparia', title: 'Τροπάρια · Τρισάγιον', blocks: troparia },
      { id: 'readings', title: 'Απόστολος · Ευαγγέλιον', blocks: readings },
      { id: 'prayers', title: 'Τα Ειρηνικά · Ευχαί', blocks: prayers },
      { id: 'blessing', title: 'Ο αγιασμός των υδάτων', blocks: blessing },
      { id: 'dismissal', title: 'Εκτενής · Απόλυσις', blocks: ektenia },
    ],
    notes: [],
  };
}
