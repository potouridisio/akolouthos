import { addDays, diffDays, greekNumeral, sundayAfter, WEEKDAYS, ymd } from './dates';
import { orthodoxPascha, paschaOffset, P } from './pascha';

export type Period = 'ordinary' | 'triodion' | 'lent' | 'holyweek' | 'bright' | 'pentecostarion';

/** Περίοδος του λειτουργικού έτους για τη λειτουργική ημέρα. */
export function periodOf(d: Date): Period {
  const o = paschaOffset(d);
  if (o >= P.telonou && o < P.katharaDeftera) return 'triodion';
  if (o >= P.katharaDeftera && o < P.vaion) return 'lent';
  if (o >= P.vaion && o < 0) return 'holyweek';
  if (o >= 0 && o <= 6) return 'bright';
  if (o > 6 && o <= P.agionPanton) return 'pentecostarion';
  return 'ordinary';
}

export const PERIOD_LABELS: Record<Period, string> = {
  ordinary: 'Οκτώηχος',
  triodion: 'Τριώδιο',
  lent: 'Τριώδιο · Μεγάλη Τεσσαρακοστή',
  holyweek: 'Τριώδιο · Μεγάλη Εβδομάδα',
  bright: 'Πεντηκοστάριο · Διακαινήσιμος',
  pentecostarion: 'Πεντηκοστάριο',
};

/** Το βιβλίο που αντικαθιστά την Οκτώηχο στην περίοδο. */
export function seasonalBook(p: Period): string {
  switch (p) {
    case 'triodion':
    case 'lent':
    case 'holyweek':
      return 'Τριώδιο';
    case 'bright':
    case 'pentecostarion':
      return 'Πεντηκοστάριο';
    default:
      return 'Οκτώηχος';
  }
}

/** Η πρώτη Κυριακή μετά την Ύψωση (14/9) του έτους. */
export function sundayAfterElevation(year: number): Date {
  return sundayAfter(ymd(year, 9, 14));
}

const MOVABLE_SUNDAY_NAMES: Record<number, string> = {
  [P.telonou]: 'του Τελώνου και του Φαρισαίου',
  [P.asotou]: 'του Ασώτου',
  [P.apokreo]: 'της Απόκρεω',
  [P.tyrini]: 'της Τυρινής',
  [P.orthodoxias]: 'Α΄ των Νηστειών',
  [P.palama]: 'Β΄ των Νηστειών',
  [P.stavroproskynisi]: 'Γ΄ των Νηστειών',
  [P.klimakos]: 'Δ΄ των Νηστειών',
  [P.mariasAigyptias]: 'Ε΄ των Νηστειών',
  [P.vaion]: 'των Βαΐων',
  [P.pascha]: 'του Πάσχα',
  [P.thoma]: 'του Θωμά',
  [P.myroforon]: 'των Μυροφόρων',
  [P.paralytou]: 'του Παραλύτου',
  [P.samareitidos]: 'της Σαμαρείτιδος',
  [P.tyflou]: 'του Τυφλού',
  [P.pateron]: 'των Αγίων Πατέρων',
  [P.pentikosti]: 'της Πεντηκοστής',
};

/**
 * Ονομασία της ημέρας κατά το Αποστολοευαγγέλιο, για παραπομπή:
 * «Κυριακή Ι΄ Λουκά», «Τρίτη της Ι΄ εβδομάδος Λουκά», «Κυριακή των Μυροφόρων».
 */
export function lectionLabel(d: Date): string {
  const year = d.getFullYear();
  const pascha = orthodoxPascha(year);
  const o = diffDays(pascha, d);
  const wd = d.getDay();
  const dayName = WEEKDAYS[wd] ?? '';

  // Τριώδιο και Πεντηκοστάριο: κατά την προηγούμενη κινητή Κυριακή.
  if (o >= P.telonou && o <= P.pentikosti + 6) {
    const sundayOffset = o - wd;
    const name = MOVABLE_SUNDAY_NAMES[sundayOffset];
    if (wd === 0) return name ? `Κυριακή ${name}` : 'Κυριακή (κατά το Τριώδιο/Πεντηκοστάριο)';
    if (sundayOffset === 0) return `${dayName} της Διακαινησίμου`;
    if (sundayOffset === P.vaion) return `Μεγάλη ${dayName}`;
    return name ? `${dayName} μετά την Κυριακή ${name}` : `${dayName} (κατά το Τριώδιο/Πεντηκοστάριο)`;
  }

  // Ματθαίος: από τη Δευτέρα μετά την Πεντηκοστή έως τον «Ανακοπή» (Λουκά).
  const pentecost = addDays(pascha, P.pentikosti);
  const lukeStart = addDays(sundayAfterElevation(year), 1);
  if (diffDays(pentecost, d) > 0 && diffDays(lukeStart, d) < 0) {
    const n = Math.floor(diffDays(pentecost, d) / 7);
    const week = Math.floor((diffDays(pentecost, d) - 1) / 7) + 1;
    return wd === 0
      ? `Κυριακή ${greekNumeral(n, true)} Ματθαίου`
      : `${dayName} της ${greekNumeral(week, true)} εβδομάδος Ματθαίου`;
  }

  // Λουκάς: από τη Δευτέρα μετά την Κυριακή μετά την Ύψωση.
  if (diffDays(lukeStart, d) >= 0) {
    const since = diffDays(lukeStart, d);
    const week = wd === 0 ? Math.floor((since + 1) / 7) : Math.floor(since / 7) + 1;
    if (d.getMonth() === 11 && d.getDate() > 10 && wd === 0) {
      return 'Κυριακή (κατά το Αποστολοευαγγέλιο, περίοδος Χριστουγέννων)';
    }
    return wd === 0
      ? `Κυριακή ${greekNumeral(week, true)} Λουκά`
      : `${dayName} της ${greekNumeral(week, true)} εβδομάδος Λουκά`;
  }

  // Ιανουάριος – αρχή Τριωδίου.
  if (o === P.telonou - 7) return 'Κυριακή ΙΕ΄ Λουκά (του Ζακχαίου)';
  return wd === 0
    ? 'Κυριακή μετά τα Φώτα (κατά το Αποστολοευαγγέλιο)'
    : `${dayName} (κατά το Αποστολοευαγγέλιο)`;
}
