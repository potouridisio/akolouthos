// Ακολουθία της Θείας Μεταλήψεως (Κανών, Ψαλμοί, Ευχές) και Ευχαριστία μετά τη Θεία Μετάληψη, όπως στο Ωρολόγιον.
// Τα ίδια τα κείμενα στο src/data/communion-texts.ts· τα κοινά (Τρισάγιο, Ψαλμοί, «Άξιόν εστιν», απολυτίκια) από τα
// σταθερά της εφαρμογής, ίδια με τις άλλες ακολουθίες. Τα διαβάζει ο πιστός (ή ο αναγνώστης στο ναό): ρόλος «Αν».
import type { Block, Section, Service } from '../data/types';
import { COMMUNION_TEXTS } from '../data/communion-texts';
import { BOTH_NOW, GLORY, GLORY_BOTH_NOW, r, t } from '../data/build';
import { ALLELUIA_GLORY, COME_LET_US_WORSHIP, IT_IS_TRULY_RIGHT, MORE_HONORABLE_READ, SONG_OF_SIMEON, trisagionPrayers } from '../data/horologion';
import { psalmText } from '../data/imported';
import { MENAION } from '../data/menaion';
import { toneName, type Tone } from '../calendar';

const B = COMMUNION_TEXTS.before;
const A = COMMUNION_TEXTS.after;
const read = (text: string): Block => t(text, 'An');

/** Οι στίχοι της ευχής ως μία ή περισσότερες παράγραφοι. */
const paragraphs = (xs: readonly string[]) => xs.map(read);

function psalm(n: number): Block[] {
  return [r(`Ψαλμός ${n}`), ...psalmText(n).map(read)];
}

/** Απολυτίκιο και κοντάκιο του Αγίου του Μηναίου (ίδια με τη Λειτουργία). */
function saint(mmdd: string, id: string): { apolytikion: Block[]; kontakion: Block[] } {
  const f = MENAION[mmdd]?.find((x) => x.id === id);
  if (!f?.apolytikion?.text || !f.kontakion?.text) throw new Error(`Μηναίο: ${id}`);
  return {
    apolytikion: [r(`Απολυτίκιον. ${toneName(f.apolytikion.tone as Tone)}.`), read(f.apolytikion.text!)],
    kontakion: [r(`Κοντάκιον. ${toneName(f.kontakion.tone as Tone)}.`), read(f.kontakion.text!)],
  };
}

/** Πριν από τη Θεία Μετάληψη: ο Κανόνας (μετά το Απόδειπνο), οι Ψαλμοί και τα τροπάρια, οι Ευχές, οι στίχοι. */
export function communionBefore(): Section[] {
  const canon: Block[] = [r(B.canonRubric)];
  for (const ode of B.odes) {
    canon.push(r(ode.heading), ...ode.troparia.map(read), r('Θεοτοκίον'), read(ode.theotokion));
    if ('kontakion' in ode) canon.push(r(ode.kontakion.heading), read(ode.kontakion.text));
  }
  canon.push(read(IT_IS_TRULY_RIGHT), ...trisagionPrayers(), r(B.canonEnd));

  const psalms: Block[] = [
    r(B.morningRubric),
    ...trisagionPrayers(),
    read('Κύριε, ἐλέησον. (ιβ΄)'),
    read(GLORY_BOTH_NOW),
    ...COME_LET_US_WORSHIP.map(read),
    ...psalm(22),
    ...psalm(23),
    ...psalm(115),
    read(ALLELUIA_GLORY),
    read('Κύριε, ἐλέησον. (τρίς)'),
    r(B.tropariaTone),
    read(B.troparion),
    read(GLORY),
    read(B.troparionGlory),
    read(BOTH_NOW),
    read(B.troparionTheotokion),
    r(B.holyThursdayRubric),
    read(B.holyThursday),
    r(B.prostrationRubric),
  ];

  const prayers: Block[] = [
    r(B.teachingTitle),
    r(`${B.teachingSubtitle}. ${B.teachingAuthor}.`),
    ...paragraphs(B.teaching),
    r('Έτεροι όμοιοι.'),
    ...paragraphs(B.teachingOther),
  ];
  for (const p of B.prayers) {
    prayers.push(r(`${p.heading} · ${p.author}`));
    if ('subtitle' in p) prayers.push(r(`${p.subtitle}.`));
    prayers.push(...paragraphs(p.text));
  }

  const going: Block[] = [
    r(`${B.goingRubric} ${B.goingAuthor}.`),
    ...paragraphs(B.goingVerses),
    r(B.supperRubric),
    read(B.supper),
    r(B.verses2Rubric),
    ...paragraphs(B.verses2),
    r(B.lastRubric),
    ...B.lastTroparia.map(read),
    r(B.againRubric),
    read(B.supper),
  ];

  return [
    { id: 'canon', title: 'Ο Κανών (μετά το Απόδειπνο)', blocks: canon },
    { id: 'psalms', title: 'Τη επαύριον · Ψαλμοί και τροπάρια', blocks: psalms },
    { id: 'prayers', title: 'Οι Ευχές', blocks: prayers },
    { id: 'going', title: 'Προσερχόμενος στη Θεία Μετάληψη', blocks: going },
  ];
}

/** Μετά τη Θεία Μετάληψη: οι ευχαριστήριες ευχές, το «Νυν απολύεις» και το τέλος. */
export function communionAfter(): Section[] {
  const chrysostom = saint('11-13', '11-13-chrysostom');
  const basil = saint('01-01', '01-01-circumcision-basil');
  const thanks: Block[] = [r(A.thanksVersesRubric), ...paragraphs(A.thanksVerses), read(A.gloryToGod), r(A.thanksRubric)];
  for (const p of A.thanks) {
    thanks.push(r('subtitle' in p ? `${p.author} · ${p.subtitle}` : p.author), ...paragraphs(p.text));
  }
  const ending: Block[] = [
    read(SONG_OF_SIMEON),
    ...trisagionPrayers(),
    r(A.apolytikiaRubric),
    ...chrysostom.apolytikion,
    ...chrysostom.kontakion,
    r(A.basilRubric),
    ...basil.apolytikion,
    ...basil.kontakion,
    read(A.basilKontakion2),
    r(A.feastRubric),
    read('Κύριε, ἐλέησον. (ιβ΄)'),
    read(GLORY_BOTH_NOW),
    read(MORE_HONORABLE_READ),
    read(A.inTheName),
    t(A.mayGod, 'I'),
    t(A.christLight, 'I'),
    read('Ἀμήν.'),
  ];
  return [
    { id: 'thanks', title: 'Ευχαριστήριοι ευχαί', blocks: thanks },
    { id: 'ending', title: 'Νυν απολύεις · Απολυτίκια', blocks: ending },
  ];
}

/** Η Θεία Μετάληψη ως ανάγνωση: πρώτα ό,τι λέγεται πριν, μετά η Ευχαριστία. Ίδια κάθε ημέρα. */
export function buildCommunion(): Service {
  return { id: 'communion', title: 'Θεία Μετάληψη', fixedBook: 'Ωρολόγιον', sections: [...communionBefore(), ...communionAfter()], notes: [] };
}
