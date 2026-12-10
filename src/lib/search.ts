// Αναζήτηση στα κείμενα όλων των ημερών, χωρίς σύνδεση: ανεξάρτητα από τόνους, πνεύματα και κεφαλαία. Κάθε κείμενο μία
// φορά, με τις ημέρες και τις ακολουθίες όπου ψάλλεται (π.χ. ένα απολυτίκιο που ακούσατε: πού ανήκει).
import type { ServiceId } from '../data/types';
import { DCS_DAYS, preloadAllData } from '../data/imported';
import { buildDay, buildService, liturgicalDate, servicesOn } from '../typikon';
import { isoDate } from './route';

export interface SearchHit {
  /** Λειτουργική ημέρα («2026-12-10»). */
  date: string;
  service: ServiceId;
}

export interface SearchEntry {
  text: string;
  label?: string;
  /** Το κείμενο χωρίς σημάδια, πεζά, με «σ» αντί «ς»: ίδιο μήκος με το text (για την επισήμανση). */
  norm: string;
  hits: SearchHit[];
}

export interface SearchResult {
  entry: SearchEntry;
  /** Απόσπασμα γύρω από το πρώτο ταίριασμα, με τα σημεία που ταιριάζουν. */
  parts: { text: string; mark: boolean }[];
}

const charCache = new Map<string, string>();
/** Ένας χαρακτήρας χωρίς σημάδια, πεζός (ένας προς έναν, ώστε οι θέσεις να μένουν ίδιες με του κειμένου). */
function bareChar(c: string): string {
  let b = charCache.get(c);
  if (b === undefined) {
    const x = c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    b = x.length === 1 ? (x === 'ς' ? 'σ' : x) : c.toLowerCase().length === 1 ? c.toLowerCase() : ' ';
    charCache.set(c, b);
  }
  return b;
}

export function normalize(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i++) out += bareChar(s[i]!);
  return out;
}

/** Οι λέξεις της αναζήτησης (από 2 γράμματα), χωρίς σημάδια. */
export function queryWords(q: string): string[] {
  return (normalize(q).match(/\p{L}+/gu) ?? []).filter((w) => w.length >= 2);
}

/** Οι ακολουθίες του DCS στις καρτέλες της εφαρμογής (η Προηγιασμένη είναι στον Εσπερινό). */
const SERVICE_OF: Record<string, ServiceId> = {
  vespers: 'vespers',
  presanctified: 'vespers',
  matins: 'matins',
  liturgy: 'liturgy',
  compline: 'compline',
  royalHours: 'hours',
};

/** Πολύ σύντομα κείμενα («Αμήν.», «Σοφία.») δε βοηθούν στην αναζήτηση. */
const MIN_LENGTH = 12;

export function buildIndexFrom(days: [string, unknown][], fixed: { text: string; label?: string; hit: SearchHit }[] = []): SearchEntry[] {
  const byText = new Map<string, SearchEntry>();
  const add = (text: string, label: string | undefined, hit: SearchHit) => {
    if (text.length < MIN_LENGTH) return;
    let e = byText.get(text);
    if (!e) {
      e = { text, label, norm: normalize(text), hits: [] };
      byText.set(text, e);
    }
    if (!e.label && label) e.label = label;
    const last = e.hits.at(-1);
    if (!last || last.date !== hit.date || last.service !== hit.service) e.hits.push(hit);
  };
  const walk = (o: unknown, date: string, service: ServiceId) => {
    if (Array.isArray(o)) for (const x of o) walk(x, date, service);
    else if (o && typeof o === 'object') {
      const r = o as Record<string, unknown>;
      if (typeof r.text === 'string') add(r.text, typeof r.label === 'string' ? r.label : undefined, { date, service });
      for (const [k, v] of Object.entries(r)) if (k !== 'text' && typeof v === 'object') walk(v, date, service);
    }
  };
  for (const [date, day] of days) {
    if (!day || typeof day !== 'object') continue;
    for (const [key, v] of Object.entries(day as Record<string, unknown>)) {
      const service = SERVICE_OF[key];
      if (service) walk(v, date, service);
    }
  }
  for (const f of fixed) add(f.text, f.label, f.hit);
  return [...byText.values()];
}

let cached: Promise<SearchEntry[]> | null = null;

/**
 * Το ευρετήριο (μία φορά): όλα τα κείμενα του DCS όλων των ημερών, και τα σταθερά των ακολουθιών (από τις σημερινές,
 * π.χ. Τρισάγιο, Αγιασμός), όσα δεν υπάρχουν ήδη.
 */
export function searchIndex(now: Date): Promise<SearchEntry[]> {
  cached ??= preloadAllData().then(() => {
    const days = Object.keys(DCS_DAYS)
      .sort()
      .map((k) => [k, DCS_DAYS[k]] as [string, unknown]);
    const fixed: { text: string; label?: string; hit: SearchHit }[] = [];
    for (const id of servicesOn(liturgicalDate('matins', now))) {
      const date = liturgicalDate(id, now);
      for (const s of buildService(id, buildDay(date)).sections)
        for (const b of s.blocks)
          if ((b.kind === 'text' || b.kind === 'var') && b.text) fixed.push({ text: b.text, label: b.kind === 'var' ? b.label : undefined, hit: { date: isoDate(date), service: id } });
    }
    return buildIndexFrom(days, fixed);
  });
  return cached;
}

const SNIPPET = 160;

/**
 * Τα κείμενα που έχουν όλες τις λέξεις. Πρώτα όσα αρχίζουν με την πρώτη λέξη (συνήθως ψάχνουμε την αρχή ενός ύμνου).
 */
export function search(index: SearchEntry[], q: string, limit = 40): SearchResult[] {
  const words = queryWords(q);
  if (!words.length) return [];
  const found = index.filter((e) => words.every((w) => e.norm.includes(w)));
  const starts = (e: SearchEntry) => (e.norm.trimStart().startsWith(words[0]!) ? 0 : 1);
  found.sort((a, b) => starts(a) - starts(b) || b.hits.length - a.hits.length);
  return found.slice(0, limit).map((entry) => ({ entry, parts: snippet(entry, words) }));
}

function snippet(e: SearchEntry, words: string[]): SearchResult['parts'] {
  const first = Math.min(...words.map((w) => e.norm.indexOf(w)).filter((i) => i >= 0));
  let from = Math.max(0, first - 40);
  if (from > 0) from = e.text.indexOf(' ', from) + 1 || from;
  const to = Math.min(e.text.length, from + SNIPPET);
  const marks = new Array<boolean>(to - from).fill(false);
  for (const w of words) {
    for (let i = e.norm.indexOf(w, from); i >= 0 && i < to; i = e.norm.indexOf(w, i + 1)) {
      for (let j = i; j < Math.min(i + w.length, to); j++) marks[j - from] = true;
    }
  }
  const parts: SearchResult['parts'] = [];
  if (from > 0) parts.push({ text: '…', mark: false });
  for (let i = from; i < to; i++) {
    const mark = marks[i - from]!;
    const last = parts.at(-1);
    if (last && last.mark === mark && last.text !== '…') last.text += e.text[i];
    else parts.push({ text: e.text[i]!, mark });
  }
  if (to < e.text.length) parts.push({ text: '…', mark: false });
  return parts;
}

/**
 * Οι ημέρες ενός κειμένου για εμφάνιση: οι επόμενες από σήμερα (οι πιο κοντινές πρώτες)· αν δεν υπάρχουν, οι πιο
 * πρόσφατες.
 */
export function nextHits(e: SearchEntry, today: string, n = 3): SearchHit[] {
  const upcoming = e.hits.filter((h) => h.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  if (upcoming.length) return upcoming.slice(0, n);
  return [...e.hits].sort((a, b) => b.date.localeCompare(a.date)).slice(0, n);
}
