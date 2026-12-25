// Server του Web Push για το akolouthos.gr: κρατά τις εγγραφές των browsers και στην ώρα που διάλεξε ο καθένας
// (12:00–22:00 ώρα Ελλάδας, αλλιώς 20:00) στέλνει την ειδοποίηση για την επόμενη ημέρα («Αύριο εορτή» / «Αύριο νηστεία»). Τα κείμενα έρχονται έτοιμα από τον
// ιστότοπο (notifications.json, από το build του): ο server δεν ξέρει τίποτα από το Τυπικό.
//
// POST /subscribe   { subscription, mode, hour }  εγγραφή ή αλλαγή επιλογής ('both' | 'feasts' | 'fasts') και ώρας (12–22)
// POST /unsubscribe { endpoint }            διαγραφή
// POST /test        { endpoint }            δοκιμή: η αυριανή ειδοποίηση τώρα, μόνο σε εγγραφή που ήδη υπάρχει
//
// Κρατά μόνο ό,τι χρειάζεται για την αποστολή: τη διεύθυνση εγγραφής του browser (endpoint της υπηρεσίας ειδοποιήσεων
// της Google/Mozilla/Apple/Microsoft), τα κλειδιά κρυπτογράφησης της εγγραφής, την επιλογή και την ώρα. Τίποτε άλλο.
import { WorkerEntrypoint } from 'cloudflare:workers';
import { buildPushPayload, type PushSubscription } from '@block65/webcrypto-web-push';

interface Env {
  SUBS: KVNamespace;
  SENDER: Service<Sender>;
  SITE: string;
  ALLOWED_ORIGINS: string;
  VAPID_SUBJECT: string;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
}

type Mode = 'both' | 'feasts' | 'fasts';
type Note = { title: string; body: string };
/** Τα κείμενα μιας ημέρας ανά επιλογή, και η σελίδα που ανοίγει με το πάτημα. */
type Entry = Partial<Record<Mode, Note>> & { url?: string };
type Feed = Record<string, Entry>;
/** Η εγγραφή στο KV: όλη στα metadata (≤ 1024 bytes), ώστε η λίστα να τη δίνει χωρίς επιπλέον αναγνώσεις. */
type Meta = { s: PushSubscription; m: Mode; /** Ώρα Ελλάδας (παλιές εγγραφές χωρίς ώρα: 20). */ h?: number };

const MODES = new Set<Mode>(['both', 'feasts', 'fasts']);
/** Οι υπηρεσίες ειδοποιήσεων των browsers: μόνο εγγραφές προς αυτές γίνονται δεκτές. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /\.notify\.windows\.com$/];
/** Εγγραφές ανά κλήση του αποστολέα (κάτω από το όριο των 50 αιτημάτων του δωρεάν πλάνου). */
const PAGE = 40;
/** Η ώρα της ειδοποίησης: προεπιλογή και όρια (ίδια με το src/lib/notifications.ts του ιστότοπου). */
const HOUR = 20;
const HOUR_MIN = 12;
const HOUR_MAX = 22;
/** Πόσο κρατά η υπηρεσία ειδοποιήσεων ένα μήνυμα για συσκευή εκτός σύνδεσης (δευτερόλεπτα): ως τις 8 το πρωί. */
const ttl = (hour: number) => (24 - hour + 8) * 60 * 60;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get('origin') ?? '';
    const allowed = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim());
    const cors: Record<string, string> = allowed.includes(origin)
      ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', vary: 'origin' }
      : {};
    const reply = (status: number, body = '') => new Response(body, { status, headers: cors });
    if (req.method === 'OPTIONS') return reply(204);
    if (req.method !== 'POST') return reply(405);
    if (!cors['access-control-allow-origin']) return reply(403);
    const url = new URL(req.url);
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return reply(400);
    }
    if (url.pathname === '/subscribe') {
      // (Χωρίς ώρα: παλιά έκδοση του ιστότοπου ακόμη ανοιχτή.)
      const { subscription: s, mode, hour = HOUR } = (body ?? {}) as { subscription?: PushSubscription; mode?: Mode; hour?: number };
      if (!s || !mode || !MODES.has(mode) || !validSubscription(s)) return reply(400);
      if (!Number.isInteger(hour) || hour < HOUR_MIN || hour > HOUR_MAX) return reply(400);
      const meta: Meta = { s: { endpoint: s.endpoint, expirationTime: null, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, m: mode, h: hour };
      if (JSON.stringify(meta).length > 1000) return reply(400);
      await env.SUBS.put(await keyOf(s.endpoint), '', { metadata: meta });
      return reply(204);
    }
    if (url.pathname === '/unsubscribe') {
      const { endpoint } = (body ?? {}) as { endpoint?: string };
      if (typeof endpoint !== 'string') return reply(400);
      await env.SUBS.delete(await keyOf(endpoint));
      return reply(204);
    }
    if (url.pathname === '/test') {
      // Μόνο σε browser που είναι ήδη γραμμένος (το endpoint του είναι μυστική διεύθυνση που ξέρει μόνο ο ίδιος).
      const { endpoint } = (body ?? {}) as { endpoint?: string };
      if (typeof endpoint !== 'string') return reply(400);
      const key = await keyOf(endpoint);
      const { metadata } = await env.SUBS.getWithMetadata<Meta>(key);
      if (!metadata) return reply(404);
      const now = athens(new Date());
      const date = new Date(Date.UTC(now.year, now.month - 1, now.day + 1)).toISOString().slice(0, 10);
      const entry = (await feed(env))[date];
      const note = entry?.[metadata.m] ?? { title: 'Ακόλουθος', body: 'Δοκιμή ειδοποίησης: αύριο δεν υπάρχει εορτή ή νηστεία για ειδοποίηση.' };
      const sent = await env.SENDER.send([{ key, meta: metadata }], { [metadata.m]: note, url: entry?.url }, `test-${date}`);
      return reply(sent ? 204 : 502);
    }
    return reply(404);
  },

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(sendNow(env));
  },
} satisfies ExportedHandler<Env>;

/** Ο αποστολέας: μία σελίδα εγγραφών ανά κλήση (RPC από τον ίδιο τον worker, όχι από το διαδίκτυο). */
export class Sender extends WorkerEntrypoint<Env> {
  async send(subs: { key: string; meta: Meta }[], feedEntry: Entry, tag: string): Promise<number> {
    const vapid = { subject: this.env.VAPID_SUBJECT, publicKey: this.env.VAPID_PUBLIC_KEY, privateKey: this.env.VAPID_PRIVATE_KEY };
    let sent = 0;
    await Promise.all(
      subs.map(async ({ key, meta }) => {
        const note = feedEntry[meta.m];
        if (!note) return;
        try {
          const payload = await buildPushPayload({ data: { ...note, tag, url: feedEntry.url ?? '/' }, options: { ttl: ttl(meta.h ?? HOUR), urgency: 'normal', topic: 'akolouthos' } }, meta.s, vapid);
          const res = await fetch(meta.s.endpoint, payload);
          // 404/410: η εγγραφή έληξε ή καταργήθηκε (π.χ. ο χρήστης έβγαλε την άδεια): σβήνεται.
          if (res.status === 404 || res.status === 410) await this.env.SUBS.delete(key);
          else if (res.ok) sent++;
        } catch {
          /* (μία αποτυχία δεν σταματά τις άλλες) */
        }
      }),
    );
    return sent;
  }
}

/** Η ειδοποίηση της αυριανής ημέρας, σε όσες εγγραφές έχουν διαλέξει αυτή την ώρα (Ελλάδας). */
async function sendNow(env: Env): Promise<void> {
  const now = athens(new Date());
  if (now.hour < HOUR_MIN || now.hour > HOUR_MAX) return;
  const tomorrow = new Date(Date.UTC(now.year, now.month - 1, now.day + 1));
  const date = tomorrow.toISOString().slice(0, 10);
  const entry = (await feed(env))[date];
  if (!entry) return;
  let cursor: string | undefined;
  do {
    const page: KVNamespaceListResult<Meta> = await env.SUBS.list<Meta>({ cursor });
    const subs = page.keys.filter((k) => k.metadata && (k.metadata.h ?? HOUR) === now.hour).map((k) => ({ key: k.name, meta: k.metadata! }));
    for (let i = 0; i < subs.length; i += PAGE) await env.SENDER.send(subs.slice(i, i + PAGE), entry, date);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
}

/** Τα κείμενα από τον ιστότοπο (notifications.json, από το build του). */
async function feed(env: Env): Promise<Feed> {
  const res = await fetch(`${env.SITE}/notifications.json`, { cf: { cacheTtl: 3600 } });
  if (!res.ok) throw new Error(`notifications.json: ${res.status}`);
  return (await res.json()) as Feed;
}

/** Η ώρα και η ημέρα στην Ελλάδα (με τη θερινή ώρα). */
function athens(d: Date): { year: number; month: number; day: number; hour: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Athens', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return { year: +parts.year!, month: +parts.month!, day: +parts.day!, hour: +parts.hour! };
}

function validSubscription(s: PushSubscription): boolean {
  if (typeof s.endpoint !== 'string' || typeof s.keys?.p256dh !== 'string' || typeof s.keys?.auth !== 'string') return false;
  try {
    const u = new URL(s.endpoint);
    return u.protocol === 'https:' && PUSH_HOSTS.some((h) => h.test(u.hostname));
  } catch {
    return false;
  }
}

/** Το κλειδί στο KV: SHA-256 του endpoint (σταθερό μήκος, όχι η ίδια η διεύθυνση ως όνομα). */
async function keyOf(endpoint: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
