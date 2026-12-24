// Server του Web Push για το akolouthos.gr: κρατά τις εγγραφές των browsers και κάθε βράδυ στις 20:00 (ώρα Ελλάδας)
// στέλνει την ειδοποίηση για την επόμενη ημέρα («Αύριο εορτή» / «Αύριο νηστεία»). Τα κείμενα έρχονται έτοιμα από τον
// ιστότοπο (notifications.json, από το build του): ο server δεν ξέρει τίποτα από το Τυπικό.
//
// POST /subscribe   { subscription, mode }  εγγραφή ή αλλαγή επιλογής ('both' | 'feasts' | 'fasts')
// POST /unsubscribe { endpoint }            διαγραφή
// POST /test        { endpoint }            δοκιμή: η αυριανή ειδοποίηση τώρα, μόνο σε εγγραφή που ήδη υπάρχει
//
// Κρατά μόνο ό,τι χρειάζεται για την αποστολή: τη διεύθυνση εγγραφής του browser (endpoint της υπηρεσίας ειδοποιήσεων
// της Google/Mozilla/Apple/Microsoft), τα κλειδιά κρυπτογράφησης της εγγραφής και την επιλογή. Τίποτε άλλο.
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
type Feed = Record<string, Partial<Record<Mode, Note>>>;
/** Η εγγραφή στο KV: όλη στα metadata (≤ 1024 bytes), ώστε η λίστα να τη δίνει χωρίς επιπλέον αναγνώσεις. */
type Meta = { s: PushSubscription; m: Mode };

const MODES = new Set<Mode>(['both', 'feasts', 'fasts']);
/** Οι υπηρεσίες ειδοποιήσεων των browsers: μόνο εγγραφές προς αυτές γίνονται δεκτές. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /\.notify\.windows\.com$/];
/** Εγγραφές ανά κλήση του αποστολέα (κάτω από το όριο των 50 αιτημάτων του δωρεάν πλάνου). */
const PAGE = 40;
/** Πόσο κρατά η υπηρεσία ειδοποιήσεων ένα μήνυμα για συσκευή εκτός σύνδεσης (δευτερόλεπτα): ως το πρωί. */
const TTL = 12 * 60 * 60;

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
      const { subscription: s, mode } = (body ?? {}) as { subscription?: PushSubscription; mode?: Mode };
      if (!s || !mode || !MODES.has(mode) || !validSubscription(s)) return reply(400);
      const meta: Meta = { s: { endpoint: s.endpoint, expirationTime: null, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, m: mode };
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
      const sent = await env.SENDER.send([{ key, meta: metadata }], { [metadata.m]: note }, `test-${date}`);
      return reply(sent ? 204 : 502);
    }
    return reply(404);
  },

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(sendTonight(env));
  },
} satisfies ExportedHandler<Env>;

/** Ο αποστολέας: μία σελίδα εγγραφών ανά κλήση (RPC από τον ίδιο τον worker, όχι από το διαδίκτυο). */
export class Sender extends WorkerEntrypoint<Env> {
  async send(subs: { key: string; meta: Meta }[], feedEntry: Partial<Record<Mode, Note>>, tag: string): Promise<number> {
    const vapid = { subject: this.env.VAPID_SUBJECT, publicKey: this.env.VAPID_PUBLIC_KEY, privateKey: this.env.VAPID_PRIVATE_KEY };
    let sent = 0;
    await Promise.all(
      subs.map(async ({ key, meta }) => {
        const note = feedEntry[meta.m];
        if (!note) return;
        try {
          const payload = await buildPushPayload({ data: { ...note, tag }, options: { ttl: TTL, urgency: 'normal', topic: 'akolouthos' } }, meta.s, vapid);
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

/** Αν είναι 20:00 στην Ελλάδα: η ειδοποίηση της αυριανής ημέρας σε όλες τις εγγραφές. */
async function sendTonight(env: Env): Promise<void> {
  const now = athens(new Date());
  if (now.hour !== 20) return;
  const tomorrow = new Date(Date.UTC(now.year, now.month - 1, now.day + 1));
  const date = tomorrow.toISOString().slice(0, 10);
  const entry = (await feed(env))[date];
  if (!entry) return;
  let cursor: string | undefined;
  do {
    const page: KVNamespaceListResult<Meta> = await env.SUBS.list<Meta>({ limit: PAGE, cursor });
    const subs = page.keys.filter((k) => k.metadata).map((k) => ({ key: k.name, meta: k.metadata! }));
    if (subs.length) await env.SENDER.send(subs, entry, date);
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
