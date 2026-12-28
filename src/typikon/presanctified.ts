// Εσπερινός με τη Λειτουργία των Προηγιασμένων Δώρων, όπως στο αρχικό κείμενο:
// «Ευλογημένη η βασιλεία», το ιη΄ κάθισμα σε τρεις στάσεις, «Κύριε εκέκραξα» (της ημέρας), Είσοδος, «Φως ιλαρόν»
// (αναγνωστικά), τα αναγνώσματα με το «Φως Χριστού φαίνει πάσι», «Κατευθυνθήτω» και η Λειτουργία.
import { textBlocks, dayTexts } from './day-texts';
import type { Block, Section, Service } from '../data/types';
import { r, t, v } from '../data/build';
import { COME_LET_US_WORSHIP, JOYFUL_LIGHT, PSALM_103 } from '../data/horologion';
import {
  PRES_AFTER_DISMISSAL,
  PRES_BEFORE_DISMISSAL,
  PRES_CATECHUMENS,
  PRES_ILLUMINATION,
  PRES_COMMUNION,
  PRES_FERVENT_LITANY,
  PRES_ENTRANCE,
  PRES_FAITHFUL,
  PRES_HEAD_BOWING,
  PRES_LET_MY_PRAYER,
  PRES_KATHISMA,
  PRES_LORDS_PRAYER,
  PRES_COMPLETION_LITANY,
  PRES_START,
  PRES_THANKSGIVING,
} from '../data/presanctified';
import { ref, type DayContext } from './context';
import { dismissalText } from './hymns';
import { DAY_TEXTS, type TextItem } from '../data/days';
import { patronDay, type PatronDay } from '../data/patron';
import { HOLY_WEEK_PRES_GOSPELS } from '../data/holy-week';
import { BEFORE_GOSPEL } from '../data/liturgy';
import { isoDate } from '../lib/route';

/** Ο Απόστολος και το Ευαγγέλιο του Αγίου στον Ναό του (src/data/patron.ts): όπως στη Λειτουργία της apostleFrom. */
function patronReadings({ apostleFrom, gospel }: NonNullable<PatronDay['presanctified']>): TextItem[] {
  const items = DAY_TEXTS[apostleFrom]?.liturgy?.readings ?? [];
  if (!items.some((x) => x.source === 'gospel')) throw new Error(`: χωρίς Ευαγγέλιο`);
  return items.map((x) => (x.source !== 'gospel' ? x : x.kind === 'heading' ? { ...x, text: gospel.heading } : { ...x, text: gospel.text }));
}


/**
 * Από τις ενότητες του Εσπερινού που έχουν ήδη συντεθεί (ειρηνικά, «Κύριε εκέκραξα» με τα στιχηρά της ημέρας)
 * φτιάχνει την ακολουθία της Προηγιασμένης.
 */
export function buildPresanctified(ctx: DayContext, built: Section[], notes: string[]): Service {
  const keep = (id: string) => built.find((s) => s.id === id);
  // Στον Ναό του Αγίου (ctx.patron), όπου το ορίζει το Τυπικό: η Είσοδος με το Ευαγγέλιο, Απόστολος και Ευαγγέλιον.
  const patron = patronDay(isoDate(ctx.date), ctx.patron)?.presanctified;
  const sections: Section[] = [];

  sections.push({
    id: 'start',
    title: 'Αρχή',
    blocks: [...PRES_START, ...COME_LET_US_WORSHIP.map((s) => t(s, 'An'))],
  });
  // Όπως στον Εσπερινό και στην Εσπερινή Λειτουργία.
  sections.push({ id: 'prooimiakos', title: 'Ο Προοιμιακός Ψαλμός', blocks: [r('Ψαλμός 103 (Προοιμιακός)'), ...PSALM_103.map((s) => t(s, 'An'))] });
  const peaceLitany = keep('peace-litany');
  if (peaceLitany) sections.push(peaceLitany);
  sections.push({ id: 'kathisma', title: 'Η Στιχολογία του Ψαλτηρίου', blocks: PRES_KATHISMA });
  const kekr = keep('lord-i-have-cried');
  if (kekr) sections.push(kekr);
  sections.push({
    id: 'entrance',
    title: 'Η Είσοδος',
    blocks: [r(patron ? 'Είσοδος μετά του Ευαγγελίου.' : 'Είσοδος μετά θυμιατού.'), t('Σοφία. Ὀρθοί.', 'D'), t(JOYFUL_LIGHT, 'An')],
  });

  // Αναγνώσματα: προκείμενο πριν από κάθε ανάγνωσμα· πριν από το τελευταίο το «Φως Χριστού φαίνει πάσι».
  // Τα αναγνώσματα με τα προκείμενά τους όπως στο αρχικό κείμενο.
  const dayReadings = dayTexts(ctx)?.presanctified?.readings;
  const rb: Block[] = dayReadings?.length ? textBlocks(dayReadings, 'Αναγνώσματα', 'Ανάγνωσμα') : [];
  rb.push(...PRES_LET_MY_PRAYER);
  // Στον Ναό του Αγίου, μετά το «Κατευθυνθήτω»: ο Απόστολος και το Ευαγγέλιό του («κατὰ τὴν συνήθη τάξιν», Τυπικόν).
  if (patron) rb.push(...textBlocks(patronReadings(patron), 'Απόστολος', 'Απόστολος'));
  sections.push({ id: 'readings', title: 'Τα Αναγνώσματα · Το «Κατευθυνθήτω»', blocks: rb });
  // Μ. Δευτέρα, Τρίτη και Τετάρτη: μετά το «Κατευθυνθήτω» το Ευαγγέλιο της ημέρας (φυλλάδες· το αρχικό κείμενο δεν το έχει).
  const gospel = HOLY_WEEK_PRES_GOSPELS[ctx.offset];
  if (gospel && !patron) {
    sections.push({
      id: 'gospel',
      title: 'Ευαγγέλιον',
      blocks: [
        ...BEFORE_GOSPEL,
        t(`Ἐκ τοῦ κατὰ ${gospel.evangelist} ἁγίου Εὐαγγελίου τὸ ἀνάγνωσμα.`, 'D'),
        t('Πρόσχωμεν.', 'I'),
        t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'),
        v(`Ευαγγέλιον · ${gospel.pericope}`, ref('Ευαγγέλιον', `Μ. Εβδομάδα · ${gospel.pericope}`), gospel.text, { role: 'D' }),
        t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'),
      ],
    });
  }

  sections.push({ id: 'fervent-litany', title: 'Η Εκτενής Δέησις', blocks: PRES_FERVENT_LITANY });
  // Από την Τετάρτη της Μεσονηστίμου (η Προηγιασμένη της ανήκει στην Πέμπτη, 24 ημέρες πριν από το Πάσχα): και οι
  // δεήσεις υπέρ των φωτιζομένων.
  const illumination = ctx.offset >= -24;
  sections.push({
    id: 'catechumens',
    title: illumination ? 'Δεήσεις υπέρ των Κατηχουμένων και των Φωτιζομένων' : 'Δέησις υπέρ των Κατηχουμένων',
    blocks: illumination ? [...PRES_CATECHUMENS.slice(0, -1), ...PRES_ILLUMINATION] : PRES_CATECHUMENS,
  });
  sections.push({ id: 'faithful', title: 'Δεήσεις των Πιστών', blocks: PRES_FAITHFUL });
  sections.push({ id: 'great-entrance', title: 'Η Είσοδος των Προηγιασμένων Δώρων', blocks: PRES_ENTRANCE });
  sections.push({ id: 'completion-litany', title: 'Τα Πληρωτικά · Κυριακή Προσευχή', blocks: [...PRES_COMPLETION_LITANY, ...PRES_LORDS_PRAYER] });
  sections.push({ id: 'bowing-of-heads', title: 'Κεφαλοκλισία', blocks: PRES_HEAD_BOWING });
  sections.push({ id: 'communion', title: 'Μελισμός · Μετάληψις', blocks: PRES_COMMUNION });
  sections.push({ id: 'thanksgiving', title: 'Ευχαριστία', blocks: PRES_THANKSGIVING });
  sections.push({
    id: 'dismissal',
    title: 'Απόλυσις',
    blocks: [
      ...PRES_BEFORE_DISMISSAL,
      v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(ctx, 'vespers'), { role: 'I' }),
      ...PRES_AFTER_DISMISSAL,
    ],
  });
  return { id: 'vespers', title: 'Εσπερινός (Προηγιασμένη)', fixedBook: 'Ιερατικόν', sections, notes };
}
