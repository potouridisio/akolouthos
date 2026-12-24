// Ειδοποιήσεις: «αύριο εορτή» και «αύριο νηστεία», στις 20:00 το βράδυ πριν. Στην εφαρμογή κινητού τοπικές
// (@capacitor/local-notifications): τις προγραμματίζει η ίδια η συσκευή για τις επόμενες ημέρες, χωρίς server και χωρίς
// σύνδεση· κάθε άνοιγμα της εφαρμογής (και κάθε αλλαγή της ρύθμισης) τις ξαναγράφει από την αρχή. Στον browser Web Push:
// τις στέλνει ο server (push/) από το dist/notifications.json του ιστότοπου (pushFeed).
import { addDays, dayFeasts, fastFor, RANK_ORDER, rankValue, type FastInfo } from '../calendar';
import type { Feast } from '../data/types';
import { isNative } from './native';
import { PUSH_URL, VAPID_PUBLIC_KEY } from './push-config';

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

/** Η ειδοποίηση για την ημέρα `d` (φαίνεται το βράδυ πριν), ή null. Ίδιο κείμενο στην εφαρμογή και στο Web Push. */
export function notificationFor(d: Date, mode: NotifyMode): { title: string; body: string } | null {
  if (mode === 'off') return null;
  const feast = mode !== 'fasts' ? notableFeast(d) : null;
  const fast = mode !== 'feasts' ? fastStarts(d) : null;
  // (Τίτλος σύντομος· το όνομα της εορτής ολόκληρο στο κείμενο, όπως στην κεφαλίδα της ημέρας.)
  if (feast) return { title: 'Αύριο εορτή', body: fast ? `${feast.name}\n${fast.label}` : feast.name };
  if (fast) return { title: 'Αύριο νηστεία', body: fast.label };
  return null;
}

/** Οι ειδοποιήσεις των ημερών μετά το `now` (ό,τι φαίνεται μετά από αυτό). */
export function planNotifications(now: Date, mode: NotifyMode, days = DAYS_AHEAD): PlannedNotification[] {
  const out: PlannedNotification[] = [];
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 1; i <= days; i++) {
    const d = addDays(start, i);
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, NOTIFY_HOUR, 0, 0);
    if (at <= now) continue;
    const n = notificationFor(d, mode);
    if (n) out.push({ id: d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), at, ...n });
  }
  return out;
}

/**
 * Οι ειδοποιήσεις του Web Push, για τον server (push/): ανά ημέρα (yyyy-mm-dd) το κείμενο για κάθε επιλογή. Γράφεται στο
 * build του ιστότοπου (dist/notifications.json), για τις επόμενες `days` ημέρες.
 */
export function pushFeed(today: Date, days = 730): Record<string, Partial<Record<Exclude<NotifyMode, 'off'>, { title: string; body: string }>>> {
  const out: ReturnType<typeof pushFeed> = {};
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  for (let i = 0; i <= days; i++) {
    const d = addDays(start, i);
    const entry: ReturnType<typeof pushFeed>[string] = {};
    for (const m of ['both', 'feasts', 'fasts'] as const) {
      const n = notificationFor(d, m);
      if (n) entry[m] = n;
    }
    if (entry.both) out[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`] = entry;
  }
  return out;
}

/** Web Push διαθέσιμο: ο server έχει στηθεί και ο browser το υποστηρίζει (στο iPhone μόνο από την αρχική οθόνη). */
const webPush =
  !isNative &&
  !!PUSH_URL &&
  !!VAPID_PUBLIC_KEY &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

/** Οι ειδοποιήσεις: στην εφαρμογή κινητού (τοπικές), και στον browser με Web Push. */
export const canNotify = isNative || webPush;

/**
 * Ζητά την άδεια (την πρώτη φορά ρωτά ο χρήστης). «granted»: δόθηκε· «denied»: αποκλεισμένη (ο browser ή η συσκευή δεν
 * ξαναρωτά: αλλάζει μόνο από τις ρυθμίσεις τους)· «default»: το παράθυρο έκλεισε χωρίς απάντηση (ξαναρωτά).
 */
export async function requestNotifyPermission(): Promise<NotificationPermission> {
  if (webPush) return Notification.requestPermission();
  if (!isNative) return 'denied';
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const st = await LocalNotifications.checkPermissions();
  if (st.display === 'granted') return 'granted';
  const r = (await LocalNotifications.requestPermissions()).display;
  return r === 'granted' ? 'granted' : r === 'denied' ? 'denied' : 'default';
}

/** Γράφει ξανά τις ειδοποιήσεις: σβήνει όσες είχαν προγραμματιστεί και βάζει τις νέες (καμία με «off» ή χωρίς άδεια). */
export async function syncNotifications(mode: NotifyMode, now = new Date()): Promise<void> {
  if (webPush) return syncWebPush(mode);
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

/** Τι έχει σταλεί τελευταία στον server («endpoint|επιλογή»): ξαναστέλνεται μόνο όταν αλλάξει. */
const SENT_KEY = 'analogion.push.v1';

/**
 * Web Push: εγγραφή του browser (PushManager) και αποστολή της στον server μαζί με την επιλογή· με «off», διαγραφή. Ο server
 * στέλνει την ειδοποίηση στις 20:00 (ώρα Ελλάδας) το βράδυ πριν.
 */
async function syncWebPush(mode: NotifyMode): Promise<void> {
  // (Χωρίς service worker, π.χ. στο dev: τίποτα.)
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) return;
  let sub = await reg.pushManager.getSubscription();
  const post = (path: string, body: unknown) =>
    fetch(`${PUSH_URL}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => {
      if (!r.ok) throw new Error(`push ${path}: ${r.status}`);
    });
  const sent = (() => {
    try {
      return localStorage.getItem(SENT_KEY);
    } catch {
      return null;
    }
  })();
  const remember = (v: string | null) => {
    try {
      if (v) localStorage.setItem(SENT_KEY, v);
      else localStorage.removeItem(SENT_KEY);
    } catch {
      /* (χωρίς αποθήκευση: ξαναστέλνεται στο επόμενο άνοιγμα) */
    }
  };
  if (mode === 'off' || Notification.permission !== 'granted') {
    if (sub) {
      await post('/unsubscribe', { endpoint: sub.endpoint }).catch(() => undefined);
      await sub.unsubscribe().catch(() => undefined);
    }
    remember(null);
    return;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(VAPID_PUBLIC_KEY) });
  const key = `${sub.endpoint}|${mode}`;
  if (sent === key) return;
  await post('/subscribe', { subscription: sub.toJSON(), mode });
  remember(key);
}

function base64UrlToBytes(s: string): Uint8Array<ArrayBuffer> {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  const out = new Uint8Array(new ArrayBuffer(b.length));
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}
