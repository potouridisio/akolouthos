// Εσπερινός με τη Λειτουργία των Προηγιασμένων Δώρων, όπως στο GOA Digital Chant Stand (dcs.goarch.org):
// «Ευλογημένη η βασιλεία», το ιη΄ κάθισμα σε τρεις στάσεις, «Κύριε εκέκραξα» (της ημέρας), Είσοδος, «Φως ιλαρόν»
// (αναγνωστικά), τα αναγνώσματα με το «Φως Χριστού φαίνει πάσι», «Κατευθυνθήτω» και η Λειτουργία.
import { dcsBlocks, dcsDay } from './dcs';
import type { Block, Section, Service } from '../data/types';
import { r, t, v } from '../data/build';
import { COME_LET_US_WORSHIP, JOYFUL_LIGHT, PSALM_103, VESPERS_ENTRANCE } from '../data/horologion';
import {
  PRES_AFTER_DISMISSAL,
  PRES_BEFORE_DISMISSAL,
  PRES_CATECHUMENS,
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
import { ref, seasonRef, type DayContext, eveName } from './context';
import { dismissalText } from './hymns';
import { readingAnnouncement } from './vespers';
import type { Ref } from '../data/types';

type Reading = { label?: string; text?: string };

/**
 * Από τις ενότητες του Εσπερινού που έχουν ήδη συντεθεί (ειρηνικά, «Κύριε εκέκραξα» με τα στιχηρά της ημέρας)
 * φτιάχνει την ακολουθία της Προηγιασμένης.
 */
export function buildPresanctified(
  ctx: DayContext,
  built: Section[],
  readings: Reading[],
  dayRef: (...path: string[]) => Ref,
  notes: string[],
): Service {
  const keep = (id: string) => built.find((s) => s.id === id);
  const sections: Section[] = [];

  sections.push({
    id: 'start',
    title: 'Έναρξις · Ο Προοιμιακός Ψαλμός',
    blocks: [...PRES_START, ...COME_LET_US_WORSHIP.map((s) => t(s, 'An')), r('Ψαλμός 103 (Προοιμιακός)'), ...PSALM_103.map((s) => t(s, 'An'))],
  });
  const peaceLitany = keep('peace-litany');
  if (peaceLitany) sections.push(peaceLitany);
  sections.push({ id: 'kathisma', title: 'Η Στιχολογία του Ψαλτηρίου', blocks: PRES_KATHISMA });
  const kekr = keep('lord-i-have-cried');
  if (kekr) sections.push(kekr);
  sections.push({
    id: 'entrance',
    title: 'Η Είσοδος',
    blocks: [r('Είσοδος μετά θυμιατού.'), ...VESPERS_ENTRANCE, t('Σοφία. Ορθοί.', 'D'), t(JOYFUL_LIGHT, 'An')],
  });

  // Αναγνώσματα: προκείμενο πριν από κάθε ανάγνωσμα· πριν από το τελευταίο το «Φως Χριστού φαίνει πάσι».
  // Οι ημέρες του DCS: τα αναγνώσματα με τα προκείμενά τους όπως στο DCS.
  const dcsReadings = dcsDay(ctx)?.presanctified?.readings;
  const rb: Block[] = dcsReadings?.length ? dcsBlocks(dcsReadings, 'Αναγνώσματα', 'Ανάγνωσμα') : [t('Εσπέρας προκείμενον.', 'D')];
  if (!dcsReadings?.length) readings.forEach((rd, i) => {
    const last = i === readings.length - 1;
    rb.push(v('Προκείμενον', seasonRef(ctx, eveName(ctx), 'Προκείμενον')));
    if (last && readings.length > 1) rb.push(t('Κέλευσον.', 'An'), t('Σοφία. Ορθοί.', 'I'), t('Φως Χριστού φαίνει πάσι.', 'I'));
    rb.push(...readingAnnouncement(rd.label ?? ''), v(rd.label ?? `Ανάγνωσμα ${i + 1}`, dayRef('Αναγνώσματα', `${i + 1}ο`), rd.text || undefined));
  });
  if (!dcsReadings?.length) rb.push(t('Ειρήνη σοι.', 'I'));
  rb.push(...PRES_LET_MY_PRAYER);
  sections.push({ id: 'readings', title: 'Τα Αναγνώσματα · Το «Κατευθυνθήτω»', blocks: rb });

  sections.push({ id: 'fervent-litany', title: 'Η Εκτενής Δέησις', blocks: PRES_FERVENT_LITANY });
  sections.push({ id: 'catechumens', title: 'Δέησις υπέρ των Κατηχουμένων', blocks: PRES_CATECHUMENS });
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
