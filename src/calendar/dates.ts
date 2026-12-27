/** Βοηθητικά ημερομηνιών. Όλες οι ημερομηνίες είναι τοπικές, στα μεσάνυχτα. */

export function ymd(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day);
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Ημέρες από το a έως το b (b − a), ανεξάρτητα από θερινή ώρα. */
export function diffDays(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / 86_400_000);
}

/** Κλειδί «MM-DD» για το Μηναίο. */
export function mmdd(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${m}-${day}`;
}

/** Η Κυριακή την ίδια ή την προηγούμενη ημέρα. */
export function sundayOnOrBefore(d: Date): Date {
  return addDays(d, -d.getDay());
}

/** Η πρώτη Κυριακή μετά (αυστηρά) από την ημερομηνία. */
export function sundayAfter(d: Date): Date {
  return addDays(d, 7 - d.getDay());
}

/** Ημερομηνία μέσα στο διάστημα [από, έως] σε μορφή MM-DD (ίδιο έτος). */
export function inRangeMMDD(d: Date, from: string, to: string): boolean {
  const k = mmdd(d);
  return k >= from && k <= to;
}

export const WEEKDAYS = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'] as const;
/** Γενική πτώση για φράσεις όπως «της Δευτέρας». */
const WEEKDAYS_GEN = ['Κυριακής', 'Δευτέρας', 'Τρίτης', 'Τετάρτης', 'Πέμπτης', 'Παρασκευής', 'Σαββάτου'] as const;

export const MONTHS_GEN = [
  'Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου',
  'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου',
] as const;

export function weekdayName(d: Date): string {
  return WEEKDAYS[d.getDay()] ?? '';
}

function monthGen(d: Date): string {
  return MONTHS_GEN[d.getMonth()] ?? '';
}

/** «29 Νοεμβρίου» */
export function dayMonth(d: Date): string {
  return `${d.getDate()} ${monthGen(d)}`;
}

const MONTHS_SHORT = ['Ιαν.', 'Φεβ.', 'Μαρ.', 'Απρ.', 'Μαΐου', 'Ιουν.', 'Ιουλ.', 'Αυγ.', 'Σεπ.', 'Οκτ.', 'Νοε.', 'Δεκ.'];
/** «25 Σεπ.»: όπου δε χωρά ολόκληρος ο μήνας. */
export function dayMonthShort(d: Date): string {
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

/** «Κυριακή 29 Νοεμβρίου 2026» */
/** Πότε τελείται μια ακολουθία της ημέρας date, αν τελείται την παραμονή της (Εσπερινός, Απόδειπνο). */
export function servedOnText(serviceId: string, date: Date): string | undefined {
  const when = serviceId === 'vespers' ? 'το απόγευμα' : serviceId === 'compline' ? 'το βράδυ' : '';
  if (!when) return undefined;
  const eve = addDays(date, -1);
  return `Τελείται ${when} ${eve.getDay() === 6 ? 'του' : 'της'} ${WEEKDAYS_GEN[eve.getDay()]} ${dayMonth(eve)}`;
}

/** «του Σαββάτου 5 Δεκεμβρίου 2026», «της Παρασκευής 4 Δεκεμβρίου 2026» (γενική, με το άρθρο). */
export function formatLongGen(d: Date): string {
  return `${d.getDay() === 6 ? 'του' : 'της'} ${WEEKDAYS_GEN[d.getDay()]} ${dayMonth(d)} ${d.getFullYear()}`;
}

export function formatLong(d: Date): string {
  return `${weekdayName(d)} ${dayMonth(d)} ${d.getFullYear()}`;
}

/** «Μηναίο Νοεμβρίου» */
export function menaionBook(d: Date): string {
  return `Μηναίον ${monthGen(d)}`;
}

const UNITS = ['', 'α', 'β', 'γ', 'δ', 'ε', 'ς', 'ζ', 'η', 'θ'];
const TENS = ['', 'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'ο', 'π', 'ϙ'];

/** Ελληνική αρίθμηση με κεραία: 1 → «α΄», 16 → «ις΄». */
export function greekNumeral(n: number, upper = false): string {
  if (n <= 0 || n >= 100) return String(n);
  const s = (TENS[Math.floor(n / 10)] ?? '') + (UNITS[n % 10] ?? '');
  return (upper ? s.toUpperCase().replace('Σ', 'Ϛ') : s) + '΄';
}

/** Μετατροπή ημερομηνίας σε «YYYY-MM-DD» για input type=date. */
export function toISODate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
