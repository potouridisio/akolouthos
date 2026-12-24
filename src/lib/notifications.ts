// Ειδοποιήσεις της εφαρμογής κινητού: «αύριο εορτή» και «αύριο νηστεία», στις 20:00 το βράδυ πριν. Τοπικές
// (@capacitor/local-notifications): τις προγραμματίζει η ίδια η συσκευή για τις επόμενες ημέρες, χωρίς server και χωρίς
// σύνδεση. Κάθε άνοιγμα της εφαρμογής (και κάθε αλλαγή της ρύθμισης) τις ξαναγράφει από την αρχή.
import { addDays, dayFeasts, fastFor, RANK_ORDER, rankValue, type FastInfo } from '../calendar';
import type { Feast } from '../data/types';
import { isNative } from './native';

export type NotifyMode = 'off' | 'feasts' | 'fasts' | 'both';

export interface PlannedNotification {
  /** yyyymmdd της ημέρας που αφορά (μοναδικό, χωράει σε int32). */
  id: number;
  /** Πότε φαίνεται: 20:00 της προηγούμενης ημέρας. */
  at: Date;
  title: string;
  body: string;
}

/** Ώρα της ειδοποίησης, το βράδυ πριν. */
export const NOTIFY_HOUR = 20;
/** Πόσες ημέρες μπροστά (το iOS κρατά ως 64 προγραμματισμένες). */
const DAYS_AHEAD = 60;

/** Η εορτή της ημέρας για ειδοποίηση: μεγάλη εορτή, ή μνήμη με πολυέλεο ή αγρυπνία (όχι οι απλές μνήμες). */
export function notableFeast(d: Date): Feast | null {
  const f = dayFeasts(d);
  const best = [f.main, f.movable, f.saint].reduce<Feast | null>((a, b) => (rankValue(b) > rankValue(a) ? b : a), null);
  return best && rankValue(best) >= RANK_ORDER.polyeleos ? best : null;
}

const FASTING = new Set<FastInfo['level']>(['strict', 'oil', 'fish']);

/**
 * Νηστεία της ημέρας για ειδοποίηση: μόνο όταν αρχίζει. Μεμονωμένη ημέρα (Τετάρτη, Παρασκευή, 29/8, 14/9, 5/1) ή η πρώτη
 * ημέρα μιας περιόδου (Τεσσαρακοστή, Χριστούγεννα, Απόστολοι, Δεκαπενταύγουστος). Όχι κάθε ημέρα μιας περιόδου.
 */
export function fastStarts(d: Date): FastInfo | null {
  const today = fastFor(d);
  if (!FASTING.has(today.level)) return null;
  const before = fastFor(addDays(d, -1));
  if (FASTING.has(before.level) && before.period && before.period === today.period) return null;
  return today;
}

/** Οι ειδοποιήσεις των ημερών μετά το `now` (ό,τι φαίνεται μετά από αυτό). */
export function planNotifications(now: Date, mode: NotifyMode, days = DAYS_AHEAD): PlannedNotification[] {
  if (mode === 'off') return [];
  const out: PlannedNotification[] = [];
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 1; i <= days; i++) {
    const d = addDays(start, i);
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, NOTIFY_HOUR, 0, 0);
    if (at <= now) continue;
    const feast = mode !== 'fasts' ? notableFeast(d) : null;
    const fast = mode !== 'feasts' ? fastStarts(d) : null;
    if (!feast && !fast) continue;
    const id = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    // (Τίτλος σύντομος· το όνομα της εορτής ολόκληρο στο κείμενο, όπως στην κεφαλίδα της ημέρας.)
    if (feast) out.push({ id, at, title: 'Αύριο εορτή', body: fast ? `${feast.name}\n${fast.label}` : feast.name });
    else out.push({ id, at, title: 'Αύριο νηστεία', body: fast!.label });
  }
  return out;
}

/** Οι ειδοποιήσεις υπάρχουν μόνο στην εφαρμογή κινητού. */
export const canNotify = isNative;

/** Ζητά την άδεια (την πρώτη φορά ρωτά ο χρήστης). true αν δόθηκε. */
export async function requestNotifyPermission(): Promise<boolean> {
  if (!isNative) return false;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const st = await LocalNotifications.checkPermissions();
  if (st.display === 'granted') return true;
  return (await LocalNotifications.requestPermissions()).display === 'granted';
}

/** Γράφει ξανά τις ειδοποιήσεις: σβήνει όσες είχαν προγραμματιστεί και βάζει τις νέες (καμία με «off» ή χωρίς άδεια). */
export async function syncNotifications(mode: NotifyMode, now = new Date()): Promise<void> {
  if (!isNative) return;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  if (mode === 'off' || (await LocalNotifications.checkPermissions()).display !== 'granted') return;
  const list = planNotifications(now, mode);
  if (!list.length) return;
  await LocalNotifications.schedule({
    notifications: list.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      schedule: { at: n.at, allowWhileIdle: true },
      smallIcon: 'ic_stat_akolouthos',
    })),
  });
}
