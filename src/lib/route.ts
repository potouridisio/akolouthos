// Διευθύνσεις ανά ημέρα και ακολουθία: «/2026-11-09/» και «/2026-11-09/orthros/».
// Η ημερομηνία είναι η ΛΕΙΤΟΥΡΓΙΚΗ ημέρα (ο Εσπερινός της 9/11 τελείται το εσπέρας της 8/11).
import type { ServiceId } from '../data/types';

export const SERVICE_SLUGS: Record<ServiceId, string> = {
  orthros: 'orthros',
  liturgy: 'leitourgia',
  vespers: 'esperinos',
  compline: 'apodeipno',
  paraklisi: 'paraklisi',
};

const BY_SLUG = Object.fromEntries(Object.entries(SERVICE_SLUGS).map(([id, slug]) => [slug, id as ServiceId]));

export interface Route {
  /** Λειτουργική ημέρα (μεσάνυχτα, τοπική ώρα). */
  date: Date;
  /** Η ακολουθία· null για τη σελίδα της ημέρας. */
  service: ServiceId | null;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** «/2026-11-09/orthros/» → Route· οτιδήποτε άλλο → null. */
export function parseRoute(pathname: string): Route | null {
  const m = /^\/(\d{4})-(\d{2})-(\d{2})(?:\/([a-z]+))?\/?$/.exec(pathname);
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (isoDate(date) !== `${m[1]}-${m[2]}-${m[3]}`) return null;
  if (m[4] && !BY_SLUG[m[4]]) return null;
  return { date, service: m[4] ? BY_SLUG[m[4]]! : null };
}

export function routePath(date: Date, service: ServiceId | null): string {
  return `/${isoDate(date)}/${service ? `${SERVICE_SLUGS[service]}/` : ''}`;
}

/**
 * Μια στιγμή που αντιστοιχεί στην ακολουθία της λειτουργικής ημέρας: ο Εσπερινός και το Απόδειπνο
 * το προηγούμενο απόγευμα/βράδυ, ο Όρθρος το πρωί, η Λειτουργία πριν το μεσημέρι, η Παράκληση το απόγευμα.
 */
export function routeMoment(date: Date, service: ServiceId): Date {
  const at = (dayShift: number, h: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + dayShift, h, 0);
  switch (service) {
    case 'orthros':
      return at(0, 6);
    case 'liturgy':
      return at(0, 10);
    case 'vespers':
      return at(-1, 18);
    case 'compline':
      return at(-1, 21);
    case 'paraklisi':
      return at(0, 19);
  }
}

/**
 * Σελίδες «σήμερα»: «/orthros/», «/esperinos/» κ.λπ. → η ακολουθία (για σήμερα, χωρίς καρφωμένη ημερομηνία),
 * «/nisteia/» → το ημερολόγιο νηστείας. Οτιδήποτε άλλο → null.
 */
export function parseTodayRoute(pathname: string): ServiceId | 'nisteia' | null {
  const m = /^\/([a-z]+)\/?$/.exec(pathname);
  if (!m) return null;
  if (m[1] === 'nisteia') return 'nisteia';
  return BY_SLUG[m[1]!] ?? null;
}
