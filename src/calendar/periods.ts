import { addDays, diffDays, greekNumeral, sundayAfter, toISODate, WEEKDAYS, ymd } from './dates';
import { orthodoxPascha, paschaOffset, P } from './pascha';

export type Period = 'ordinary' | 'triodion' | 'lent' | 'holyweek' | 'bright' | 'pentecostarion';

/** Περίοδος του λειτουργικού έτους για τη λειτουργική ημέρα. */
export function periodOf(d: Date): Period {
  const o = paschaOffset(d);
  if (o >= P.telonou && o < P.cleanMonday) return 'triodion';
  if (o >= P.cleanMonday && o < P.vaion) return 'lent';
  if (o >= P.vaion && o < 0) return 'holyweek';
  if (o >= 0 && o <= 6) return 'bright';
  if (o > 6 && o <= P.agionPanton) return 'pentecostarion';
  return 'ordinary';
}

/** Η πρώτη Κυριακή μετά την Ύψωση (14/9) του έτους. */
function sundayAfterElevation(year: number): Date {
  return sundayAfter(ymd(year, 9, 14));
}

/** Οι Κυριακές από το Τριώδιο ως την Πεντηκοστή, με απόσταση από το Πάσχα. */
const MOVABLE_SUNDAYS: Record<number, string> = {
  [P.telonou]: 'Κυριακή του Τελώνου και Φαρισαίου',
  [P.asotou]: 'Κυριακή του Ασώτου',
  [P.apokreo]: 'Κυριακή της Απόκρεω',
  [P.tyrini]: 'Κυριακή της Τυρινής',
  [P.orthodoxias]: 'Κυριακή Α΄ των Νηστειών',
  [P.palama]: 'Κυριακή Β΄ των Νηστειών',
  [P.stavroproskynisi]: 'Κυριακή Γ΄ των Νηστειών',
  [P.klimakos]: 'Κυριακή Δ΄ των Νηστειών',
  [P.mariasAigyptias]: 'Κυριακή Ε΄ των Νηστειών',
  [P.vaion]: 'Κυριακή των Βαΐων',
  [P.pascha]: 'Κυριακή του Αγίου Πάσχα',
  [P.thoma]: 'Κυριακή του Αντίπασχα',
  [P.myroforon]: 'Κυριακή Γ΄ από του Πάσχα',
  [P.paralytou]: 'Κυριακή Δ΄ από του Πάσχα',
  [P.samareitidos]: 'Κυριακή Ε΄ από του Πάσχα',
  [P.tyflou]: 'Κυριακή Ϛ΄ από του Πάσχα',
  [P.pateron]: 'Κυριακή Ζ΄ από του Πάσχα',
  [P.pentikosti]: 'Κυριακή της Πεντηκοστής',
};

/** Καθημερινές και Σάββατα με δικό τους όνομα, με απόσταση από το Πάσχα. */
const MOVABLE_DAYS: Record<number, string> = {
  [P.apokreo - 1]: 'Ψυχοσάββατο',
  [P.cleanMonday]: 'Καθαρά Δευτέρα',
  [P.klimakos + 4]: 'Πέμπτη του Μεγάλου Κανόνος',
  [P.mariasAigyptias - 1]: 'Σάββατο του Ακαθίστου Ύμνου',
  [P.vaion - 1]: 'Σάββατο του Λαζάρου',
  [-1]: 'Μέγα Σάββατο',
  24: 'Τετάρτη της Μεσοπεντηκοστής',
  39: 'Πέμπτη της Αναλήψεως',
  [P.pentikosti - 1]: 'Σάββατο προ της Πεντηκοστής',
  [P.pentikosti + 1]: 'Δευτέρα του Αγίου Πνεύματος',
};

/**
 * Κυριακές του Λουκά και του χειμώνα. Η σειρά τους αλλάζει κάθε χρόνο και δεν βγαίνει με αρίθμηση (π.χ. η ΙΓ΄ πριν από την
 * Ι΄), γι' αυτό γράφονται μία μία. Για νέο έτος συμπληρώνονται εδώ· το ελέγχει το calendar.test.ts.
 */
const DATED_SUNDAYS: Record<string, string> = {
  '2026-11-01': 'Κυριακή Ε΄ Λουκά',
  '2026-11-08': 'Κυριακή Ζ΄ Λουκά',
  '2026-11-15': 'Κυριακή Η΄ Λουκά',
  '2026-11-22': 'Κυριακή Θ΄ Λουκά',
  '2026-11-29': 'Κυριακή ΙΓ΄ Λουκά',
  '2026-12-06': 'Κυριακή Ι΄ Λουκά',
  '2026-12-13': 'Κυριακή ΙΑ΄ Λουκά',
  '2026-12-20': 'Κυριακή προ της Χριστού Γεννήσεως',
  '2026-12-27': 'Κυριακή μετά την Χριστού Γέννηση',
  '2027-01-03': 'Κυριακή προ των Φώτων',
  '2027-01-10': 'Κυριακή μετά τα Φώτα',
  '2027-01-17': 'Κυριακή ΙΒ΄ Λουκά',
  '2027-01-24': 'Κυριακή ΙΔ΄ Λουκά',
  '2027-01-31': 'Κυριακή ΙΕ΄ Λουκά',
  '2027-02-07': 'Κυριακή μετά την εορτή',
  '2027-02-14': 'Κυριακή ΙΖ΄ Ματθαίου',
};

/** Οι εβδομάδες του χειμώνα ως το Τριώδιο, με την Κυριακή πριν από αυτές. */
const DATED_WEEKS: Record<string, string> = {
  '2027-01-10': 'ΙΒ΄ εβδομάδος Ματθαίου',
  '2027-01-17': 'ΙΓ΄ εβδομάδος Ματθαίου',
  '2027-01-24': 'ΙΔ΄ εβδομάδος Ματθαίου',
  '2027-01-31': 'ΙΕ΄ εβδομάδος Ματθαίου',
  '2027-02-07': 'ΙϚ΄ εβδομάδος Ματθαίου',
  '2027-02-14': 'ΙϚ΄ εβδομάδος Λουκά',
};

/** Ημέρες γύρω από τα Χριστούγεννα και τα Φώτα, που έχουν όνομα από την εορτή και όχι από την εβδομάδα. */
function feastDayLabel(d: Date): string | null {
  const day = d.getDate();
  const saturday = d.getDay() === 6;
  if (d.getMonth() === 11) {
    if (saturday && day >= 18 && day <= 24) return 'Σάββατο προ των Χριστουγέννων';
    if (saturday && day >= 26) return 'Σάββατο μετά τα Χριστούγεννα';
    return null;
  }
  if (d.getMonth() !== 0) return null;
  if (saturday && day >= 2 && day <= 5) return 'Σάββατο προ των Φώτων';
  if (saturday && day >= 7 && day <= 13) return 'Σάββατο μετά τα Φώτα';
  if (day >= 2 && day <= 5) return 'Προεόρτια των Φώτων';
  if (day === 6) return 'Τα Άγια Θεοφάνεια';
  if (day >= 7 && day <= 13) return 'Μεθέορτα των Θεοφανείων';
  if (day === 14) return 'Απόδοση των Θεοφανείων';
  return null;
}

/** Η ονομασία από το Τριώδιο ως το Σάββατο πριν από την Πεντηκοστή, και η Δευτέρα του Αγίου Πνεύματος. */
function movableLabel(o: number, wd: number, dayName: string): string | null {
  const own = wd === 0 ? MOVABLE_SUNDAYS[o] : MOVABLE_DAYS[o];
  if (own) return own;
  const sunday = o - wd;
  if (sunday === P.telonou) return `${dayName} της ΙΖ΄ εβδομάδος Λουκά`;
  if (sunday === P.asotou) return `${dayName} της Απόκρεω`;
  if (sunday === P.apokreo) return `${dayName} της Τυρινής`;
  if (sunday === P.mariasAigyptias) return `${dayName} προ των Βαΐων`;
  if (sunday === P.vaion) return `Μεγάλη ${dayName}`;
  if (sunday === P.pascha) return `${dayName} της Διακαινησίμου`;
  // Η εβδομάδα των Νηστειών τελειώνει στην ομώνυμη Κυριακή· του Ιωάννου αρχίζει μετά την Κυριακή της.
  if (sunday >= P.tyrini && sunday < P.mariasAigyptias) {
    const week = greekNumeral((sunday - P.tyrini) / 7 + 1, true);
    return wd === 6 ? `Σάββατο ${week} των Νηστειών` : `${dayName} της ${week} εβδομάδος των Νηστειών`;
  }
  if (sunday >= P.thoma && sunday < P.pentikosti) {
    return `${dayName} της ${greekNumeral(sunday / 7 + 1, true)} εβδομάδος Ιωάννου`;
  }
  return null;
}

/**
 * Ονομασία της ημέρας μέσα στο λειτουργικό έτος: «Κυριακή Ι΄ Λουκά», «Τρίτη της Ι΄ εβδομάδος Λουκά», «Σάββατο του Λαζάρου».
 * Κάθε ημέρα για την οποία έχουμε κείμενα έχει όνομα· το «(κατά το Αποστολοευαγγέλιον)» μένει μόνο για ημέρες έξω από αυτές.
 */
export function lectionLabel(d: Date): string {
  const year = d.getFullYear();
  const pascha = orthodoxPascha(year);
  const o = diffDays(pascha, d);
  const wd = d.getDay();
  const dayName = WEEKDAYS[wd] ?? '';
  const unnamed = `${dayName} (κατά το Αποστολοευαγγέλιον)`;

  if (o >= P.telonou && o <= P.pentikosti + 1) return movableLabel(o, wd, dayName) ?? unnamed;

  const feast = feastDayLabel(d);
  if (feast) return feast;

  const iso = toISODate(d);
  if (wd === 0 && DATED_SUNDAYS[iso]) return DATED_SUNDAYS[iso];

  // Ματθαίος: από την Τρίτη μετά την Πεντηκοστή ως την Κυριακή μετά την Ύψωση.
  const sincePentecost = o - P.pentikosti;
  const lukeStart = addDays(sundayAfterElevation(year), 1);
  if (sincePentecost > 0 && diffDays(lukeStart, d) < 0) {
    return wd === 0
      ? `Κυριακή ${greekNumeral(sincePentecost / 7, true)} Ματθαίου`
      : `${dayName} της ${greekNumeral(Math.floor(sincePentecost / 7) + 1, true)} εβδομάδος Ματθαίου`;
  }
  if (wd === 0) return unnamed;

  // Λουκάς: οι καθημερινές με τη σειρά, από τη Δευτέρα μετά την Κυριακή μετά την Ύψωση ως και την Πρωτοχρονιά.
  const newYear = d.getMonth() === 0 && d.getDate() === 1;
  const since = diffDays(newYear ? addDays(sundayAfterElevation(year - 1), 1) : lukeStart, d);
  if (since >= 0) return `${dayName} της ${greekNumeral(Math.floor(since / 7) + 1, true)} εβδομάδος Λουκά`;

  const week = DATED_WEEKS[toISODate(addDays(d, -wd))];
  return week ? `${dayName} της ${week}` : unnamed;
}
