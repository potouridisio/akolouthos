// Διευθύνσεις ανά ημέρα και ακολουθία: «/2026-11-09/» και «/2026-11-09/orthros/».
// Η ημερομηνία της διεύθυνσης είναι η ημέρα που ΤΕΛΕΙΤΑΙ η ακολουθία («/2026-11-27/esperinos/»: το βράδυ της 27/11, και
// ας ανήκει λειτουργικά στις 28/11). Το Route.date μέσα στην εφαρμογή μένει η λειτουργική ημέρα.
import type { ServiceId } from '../data/types';

export const SERVICE_SLUGS: Record<ServiceId, string> = {
  // Οι διευθύνσεις μένουν ελληνικές (δημόσιες, ήδη σε συνδέσμους και αναζητήσεις).
  matins: 'orthros',
  hours: 'megales-ores',
  liturgy: 'leitourgia',
  vespers: 'esperinos',
  compline: 'apodeipno',
  paraklesis: 'paraklisi',
};

/** Εσπερινός και Απόδειπνο τελούνται την παραμονή της λειτουργικής τους ημέρας. */
const EVENING = (s: ServiceId | null) => s === 'vespers' || s === 'compline';
const shift = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Η ημέρα που τελείται η ακολουθία της διεύθυνσης (ο Εσπερινός της 11/12 τελείται στις 10/12): αυτή δείχνει η κεφαλίδα. */
export const servedDay = (r: Route): Date => (EVENING(r.service) ? shift(r.date, -1) : r.date);

/** Η ακολουθία που τελείται την ημέρα day (Εσπερινός 10/12 → λειτουργική ημέρα 11/12, διεύθυνση «/2026-12-10/esperinos/»). */
export const routeOn = (day: Date, service: ServiceId): Route => ({ date: EVENING(service) ? shift(day, 1) : day, service });

const BY_SLUG = Object.fromEntries(Object.entries(SERVICE_SLUGS).map(([id, slug]) => [slug, id as ServiceId]));

export interface Route {
  /** Λειτουργική ημέρα (μεσάνυχτα, τοπική ώρα). */
  date: Date;
  /** Η ακολουθία. Null για τη σελίδα της ημέρας. */
  service: ServiceId | null;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** «/2026-11-09/orthros/» → Route. Οτιδήποτε άλλο → null. */
export function parseRoute(pathname: string): Route | null {
  const m = /^\/(\d{4})-(\d{2})-(\d{2})(?:\/([a-z-]+))?\/?$/.exec(pathname);
  if (!m) return null;
  const day = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (isoDate(day) !== `${m[1]}-${m[2]}-${m[3]}`) return null;
  if (m[4] && !BY_SLUG[m[4]]) return null;
  const service = m[4] ? BY_SLUG[m[4]]! : null;
  const date = service ? routeOn(day, service).date : day;
  // (Και ημέρα χωρίς κείμενα: η εφαρμογή δείχνει εκείνη την ημέρα με μήνυμα, όχι τη σημερινή ακολουθία.)
  return { date, service };
}

/** Η διεύθυνση της ακολουθίας της λειτουργικής ημέρας date, με την ημέρα που τελείται. */
export function routePath(date: Date, service: ServiceId | null): string {
  return `/${isoDate(servedDay({ date, service }))}/${service ? `${SERVICE_SLUGS[service]}/` : ''}`;
}

/** Το Ευαγγέλιο μιας ημέρας («/2027-01-02/evangelio/»): η ημέρα, με το παράθυρό του ανοιχτό (από την ειδοποίηση). */
export const gospelPath = (day: Date): string => `/${isoDate(day)}/evangelio/`;
/** «/2027-01-02/evangelio/» → «/2027-01-02/». Οτιδήποτε άλλο → null. */
export const gospelDayPath = (pathname: string): string | null => /^(\/\d{4}-\d{2}-\d{2}\/)evangelio\/?$/.exec(pathname)?.[1] ?? null;

/**
 * Μια στιγμή που αντιστοιχεί στην ακολουθία της λειτουργικής ημέρας: ο Εσπερινός και το Απόδειπνο
 * το προηγούμενο απόγευμα/βράδυ, ο Όρθρος το πρωί, η Λειτουργία πριν το μεσημέρι, η Παράκληση το απόγευμα.
 */
export function routeMoment(date: Date, service: ServiceId): Date {
  const at = (dayShift: number, h: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + dayShift, h, 0);
  switch (service) {
    case 'matins':
      return at(0, 6);
    case 'hours':
      return at(0, 8);
    case 'liturgy':
      return at(0, 10);
    case 'vespers':
      return at(-1, 18);
    case 'compline':
      return at(-1, 21);
    case 'paraklesis':
      return at(0, 19);
  }
}

/**
 * Σελίδες «σήμερα»: «/orthros/», «/esperinos/» κ.λπ. → η ακολουθία (για σήμερα, χωρίς καρφωμένη ημερομηνία),
 * «/nisteia/» → το ημερολόγιο νηστείας. Οτιδήποτε άλλο → null.
 */
export function parseTodayRoute(pathname: string): ServiceId | 'fast' | null {
  const m = /^\/([a-z-]+)\/?$/.exec(pathname);
  if (!m) return null;
  if (m[1] === 'nisteia') return 'fast';
  return BY_SLUG[m[1]!] ?? null;
}
