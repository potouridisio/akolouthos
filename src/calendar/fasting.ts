import { addDays, diffDays, inRangeMMDD, mmdd, ymd } from './dates';
import { orthodoxPascha, P } from './pascha';
import { dayFeasts, isGreatFeast, rankValue, RANK_ORDER } from './feasts';

export type FastLevel =
  | 'free' // Κατάλυση εις πάντα (ελεύθερη εβδομάδα)
  | 'none' // Χωρίς νηστεία
  | 'dairy' // Τυροφάγος
  | 'fish' // Κατάλυση ιχθύος
  | 'oil' // Κατάλυση οίνου και ελαίου
  | 'strict'; // Αυστηρή νηστεία (χωρίς λάδι)

export interface FastInfo {
  level: FastLevel;
  /** Όλα μαζί σε μία γραμμή: «Νηστεία της Τετάρτης: Αυστηρή νηστεία». */
  label: string;
  /** Η περίοδος (αν υπάρχει) και τι ισχύει, χωριστά (π.χ. για εμφάνιση σε γραμμές). */
  period?: string;
  text: string;
}

/** Τι ισχύει, με τους όρους του νηστολογίου: ίδιο στην ημέρα, στο υπόμνημα του ημερολογίου και στις ειδοποιήσεις. */
export const LEVEL_TEXT: Record<FastLevel, string> = {
  free: 'Κατάλυση εις πάντα',
  none: 'Χωρίς νηστεία',
  dairy: 'Κατάλυση τυρού και ωών',
  fish: 'Κατάλυση ιχθύος',
  oil: 'Κατάλυση οίνου και ελαίου',
  strict: 'Αυστηρή νηστεία',
};

/** Το ίδιο με απλά λόγια, ως εξήγηση: πάντα τι τρώμε. */
export const LEVEL_HINT: Record<FastLevel, string> = {
  free: 'Τρώμε από όλα, και Τετάρτη και Παρασκευή.',
  none: 'Τρώμε από όλα.',
  dairy: 'Τρώμε από όλα εκτός από κρέας.',
  fish: 'Τρώμε ψάρι, λάδι και κρασί, όχι κρέας, γαλακτοκομικά και αυγά.',
  oil: 'Τρώμε λάδι και κρασί, όχι ψάρι, κρέας, γαλακτοκομικά και αυγά.',
  strict: 'Τρώμε νηστίσιμα χωρίς λάδι και κρασί.',
};

function info(level: FastLevel, period?: string, why?: string): FastInfo {
  const text = why ? `${LEVEL_TEXT[level]} (${why})` : LEVEL_TEXT[level];
  return { level, label: period ? `${period}: ${text}` : text, period, text };
}

/** Η αιτία της κατάλυσης όταν δεν προκύπτει από την ημέρα της εβδομάδας. */
const FEAST_WHY = 'λόγω εορτής';

/**
 * Νηστεία της ημέρας (απλουστευμένο τυπικό, βλ. README).
 * Η ημερομηνία είναι η πολιτική ημέρα της τροφής.
 */
export function fastFor(d: Date): FastInfo {
  const year = d.getFullYear();
  const pascha = orthodoxPascha(year);
  const o = diffDays(pascha, d);
  const wd = d.getDay();
  const wedFri = wd === 3 || wd === 5;
  const weekend = wd === 0 || wd === 6;
  const key = mmdd(d);
  const feasts = dayFeasts(d);
  const greatFeast = isGreatFeast(feasts.main);
  // Εορτή Αγίου με πολυέλεο/αγρυπνία: κατάλυση ιχθύος ακόμη και Τετάρτη/Παρασκευή στις νηστείες Χριστουγέννων και Αποστόλων.
  const feastFish = greatFeast || rankValue(feasts.saint) >= RANK_ORDER.polyeleos;

  // Ελεύθερες περίοδοι.
  if (inRangeMMDD(d, '12-25', '12-31') || inRangeMMDD(d, '01-01', '01-04')) return info('free', 'Δωδεκαήμερο');
  if (key === '01-06') return info('free', 'Άγια Θεοφάνεια');
  if (o > P.telonou && o < P.asotou) return info('free', 'Εβδομάδα του Τελώνου');
  if (o >= 0 && o <= 6) return info('free', 'Εβδομάδα της Διακαινησίμου');
  if (o > P.pentikosti && o < P.agionPanton) return info('free', 'Εβδομάδα της Πεντηκοστής');

  // Ημέρες αυστηράς νηστείας.
  if (key === '01-05') return info('strict', 'Παραμονή των Θεοφανείων');
  if (key === '08-29') return info('oil', 'Αποτομή του Προδρόμου');
  if (key === '09-14') return info('oil', 'Ύψωση του Τιμίου Σταυρού');

  // Τυροφάγος.
  if (o > P.apokreo && o < P.cleanMonday) return info('dairy', 'Εβδομάδα της Τυρινής');

  // Μεγάλη Τεσσαρακοστή και Μεγάλη Εβδομάδα.
  if (o >= P.cleanMonday && o < 0) {
    const period = o >= P.holyMonday ? 'Μεγάλη Εβδομάδα' : 'Μεγάλη Τεσσαρακοστή';
    if (key === '03-25' || o === P.vaion) return info('fish', period);
    if (o === P.holyFriday || o === P.holySaturday) return info('strict', period);
    if (o === P.holyThursday) return info('oil', period);
    if (weekend) return info('oil', period);
    return info('strict', period);
  }

  // Νηστεία των Αγίων Αποστόλων: Δευτέρα μετά των Αγίων Πάντων έως 28/6.
  const apostlesStart = addDays(pascha, P.agionPanton + 1);
  const apostlesEnd = ymd(year, 6, 28);
  if (diffDays(apostlesStart, d) >= 0 && diffDays(d, apostlesEnd) >= 0) {
    if (wedFri) return feastFish ? info('fish', 'Νηστεία των Αγίων Αποστόλων', FEAST_WHY) : info('oil', 'Νηστεία των Αγίων Αποστόλων');
    return info('fish', 'Νηστεία των Αγίων Αποστόλων');
  }

  // Δεκαπενταύγουστος.
  if (inRangeMMDD(d, '08-01', '08-14')) {
    if (key === '08-06') return info('fish', 'Νηστεία της Θεοτόκου');
    if (weekend) return info('oil', 'Νηστεία της Θεοτόκου');
    return info('strict', 'Νηστεία της Θεοτόκου');
  }

  // Νηστεία των Χριστουγέννων: 15/11–24/12.
  // Κατά το Τυπικό: έως 17/12 ψάρι μόνο Σάββατο και Κυριακή (και στα Εισόδια). 18–23/12 οίνου και ελαίου.
  // Μεγάλη εορτή ή Άγιος με πολυέλεο: κατάλυση ιχθύος.
  if (inRangeMMDD(d, '11-15', '12-24')) {
    const name = 'Νηστεία των Χριστουγέννων';
    // Πρώτη ημέρα και Παραμονή: ξηροφαγία, εκτός αν πέσουν Σάββατο ή Κυριακή (τότε οίνου και ελαίου).
    if (key === '12-24') return info(weekend ? 'oil' : 'strict', 'Παραμονή των Χριστουγέννων');
    if (key === '11-15') return info(weekend ? 'oil' : 'strict', name);
    // 18–23/12: οίνου και ελαίου, εκτός Τετάρτης και Παρασκευής (αυστηρά).
    if (inRangeMMDD(d, '12-18', '12-23')) return info(wedFri ? 'strict' : 'oil', name);
    // Τυπικό: ψάρι μόνο Σάββατο και Κυριακή, και στα Εισόδια (21/11) όποια ημέρα κι αν πέσουν.
    if (weekend) return info('fish', name);
    if (key === '11-21') return info('fish', name, FEAST_WHY);
    if (wedFri) return info('strict', name);
    return info('oil', name);
  }

  // Τετάρτη και Παρασκευή.
  if (wedFri) {
    const name = wd === 3 ? 'Νηστεία της Τετάρτης' : 'Νηστεία της Παρασκευής';
    // Από του Θωμά ως την Πεντηκοστή: οίνου και ελαίου. Ιχθύς μόνο στη Μεσοπεντηκοστή και στην απόδοση του Πάσχα
    // (Τετάρτη πριν από την Ανάληψη).
    if (greatFeast || o === 24 || o === 38) return info('fish', name, FEAST_WHY);
    if (o > 6 && o < P.pentikosti) return info('oil', name);
    return info('strict', name);
  }

  return info('none');
}
