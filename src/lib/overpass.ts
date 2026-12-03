import type { Church } from '../data/types';
import { matchChurchFeast } from '../typikon/church';

/**
 * Διακομιστές Overpass, με σειρά προτίμησης. Ο κεντρικός overpass-api.de απορρίπτει (406)
 * αιτήματα χωρίς δικό τους User-Agent, που ο browser δεν μπορεί να ορίσει. Γι' αυτό πρώτο είναι το mirror.
 */
const OVERPASS_ENDPOINTS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
/** Ανά αίτημα: τα mirrors ρωτώνται παράλληλα, οπότε αρκεί σύντομο όριο. */
const TIMEOUT_MS = 10_000;

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface NominatimPlace {
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
}

/** Απόσταση σε μέτρα (haversine). */
export function distanceMeters(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6_371_000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLon = rad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function fetchWithTimeout(url: string, init: RequestInit, outer?: AbortSignal, ms = TIMEOUT_MS): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  const stop = () => ctrl.abort();
  outer?.addEventListener('abort', stop);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener('abort', stop);
  }
}

/** Όνομα που δεν είναι ναός (τζαμί, συναγωγή κ.λπ.), σε όποια γλώσσα κι αν είναι γραμμένο. */
const NOT_CHURCH = /\b(cami|camii|camisi|mescid|mescit|mosque|moschee|mosquée|masjid|jami|synagogue|synagoge|sinagoga|temple|tempel|gurdwara|mandir)\b|τζαμ[ιί]|συναγωγ|τέμεν/i;
/** Όνομα που δείχνει ορθόδοξο ναό (όταν λείπει η ετικέτα θρησκεύματος). */
const CHURCH_NAME = /(^|\s)(ι\.?\s?ν\.?|ιερ[όο]ς\s+να[όο]ς|να[όο]ς|εκκλησ|μον[ήη]|παρεκκλ|ξωκκλ|κελλ[ίι]|[άα]γ(ιος|ία|ια|ιοι|ίων|ιων)|παναγ|ταξιαρχ|σωτ[ήη]ρ|μεταμ[όο]ρφ|ευαγγελ|κοιμ[ήη]σ|αγ\.)/i;
const OTHER_DENOMINATIONS = /catholic|protestant|lutheran|anglican|evangelical|baptist|methodist|pentecostal|reformed|jehovah|mormon|latter|adventist|presbyterian|calvinist/i;

/**
 * Ορθόδοξος (ή χριστιανικός χωρίς δόγμα) ναός: όχι τζαμιά/συναγωγές/άλλα δόγματα. Χωρίς ετικέτα θρησκεύματος
 * (πολλά εκκλησάκια δεν την έχουν) γίνεται δεκτό μόνο αν το όνομα δείχνει ναό.
 */
export function isOrthodoxChurch(tags: Record<string, string>, name: string): boolean {
  if (NOT_CHURCH.test(name)) return false;
  if (tags.religion && tags.religion !== 'christian') return false;
  if (tags.denomination && OTHER_DENOMINATIONS.test(tags.denomination)) return false;
  if (tags.religion === 'christian') return true;
  return CHURCH_NAME.test(name) || !!matchChurchFeast(name);
}

function toChurch(
  id: string,
  name: string,
  lat: number,
  lon: number,
  origin: { lat: number; lon: number },
  city?: string,
): Church {
  const c: Church = { id, name, lat, lon, distance: Math.round(distanceMeters(origin.lat, origin.lon, lat, lon)) };
  if (city) c.city = city;
  const feast = matchChurchFeast(name);
  if (feast) c.feastId = feast.id;
  return c;
}

/** Overpass: χώροι λατρείας, χωρίς υποχρεωτική ετικέτα θρησκεύματος (πολλά εκκλησάκια δεν την έχουν). */
async function viaOverpass(lat: number, lon: number, radius: number): Promise<Church[]> {
  const around = `(around:${radius},${lat},${lon})`;
  // Απλό ερώτημα (χωρίς regex σε building), για να απαντά γρήγορα και στα δημόσια mirrors.
  const query = `[out:json][timeout:15];nwr["amenity"="place_of_worship"]${around};out center tags;`;
  // Όλα τα mirrors μαζί: κερδίζει το πρώτο που απαντά σωστά, τα υπόλοιπα ακυρώνονται.
  const done = new AbortController();
  const ask = async (endpoint: string): Promise<Church[]> => {
    const res = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      },
      done.signal,
      // (Μεγάλη ακτίνα: τα δημόσια mirrors αργούν, ως και 15 δευτερόλεπτα. Το αποτέλεσμα κρατιέται 14 ημέρες στη συσκευή.)
      radius > 5000 ? 30_000 : TIMEOUT_MS,
    );
    if (!res.ok) throw new Error(`${endpoint}: ${res.status}`);
    const json = (await res.json()) as { elements?: OverpassElement[] };
    const out: Church[] = [];
    for (const el of json.elements ?? []) {
      const tags = el.tags ?? {};
      if (!isOrthodoxChurch(tags, tags['name:el'] ?? tags.name ?? '')) continue; // τζαμιά, συναγωγές, άλλα δόγματα
      const name = tags['name:el'] ?? tags.name;
      const elat = el.lat ?? el.center?.lat;
      const elon = el.lon ?? el.center?.lon;
      if (!name || elat === undefined || elon === undefined) continue;
      out.push(toChurch(`osm-${el.type}-${el.id}`, name, elat, elon, { lat, lon }, tags['addr:city']));
    }
    return out;
  };
  try {
    return await Promise.any(OVERPASS_ENDPOINTS.map(ask));
  } catch (e) {
    throw (e as AggregateError).errors?.[0] ?? e;
  } finally {
    done.abort();
  }
}

/** Εφεδρικά: Nominatim, σε τετράγωνο γύρω από το σημείο. */
async function viaNominatim(lat: number, lon: number, radius: number): Promise<Church[]> {
  const dLat = radius / 111_320;
  const dLon = radius / (111_320 * Math.cos((lat * Math.PI) / 180));
  const params = new URLSearchParams({
    format: 'jsonv2',
    amenity: 'place_of_worship',
    viewbox: `${lon - dLon},${lat + dLat},${lon + dLon},${lat - dLat}`,
    bounded: '1',
    limit: '50',
    'accept-language': 'el',
  });
  const res = await fetchWithTimeout(`${NOMINATIM}?${params.toString()}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Nominatim: ${res.status}`);
  const json = (await res.json()) as NominatimPlace[];
  return json
    .filter((p) => p.name && isOrthodoxChurch({}, p.name))
    .map((p) => toChurch(`osm-${p.osm_type}-${p.osm_id}`, p.name!, Number(p.lat), Number(p.lon), { lat, lon }))
    .filter((c) => (c.distance ?? 0) <= radius);
}

/** Τελευταία αναζήτηση (για άμεση απάντηση στο ίδιο σημείο): ναοί σπάνια αλλάζουν. */
// (v2: φίλτρο ορθόδοξων ναών, τα παλιά αποτελέσματα περιείχαν τζαμιά.)
const CACHE_KEY = 'analogion.nearby.v2';
const CACHE_DAYS = 14;
const CACHE_METERS = 300;

interface Cached {
  lat: number;
  lon: number;
  radius: number;
  at: number;
  list: Church[];
}

function readCache(lat: number, lon: number, radius: number): Church[] | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as Cached | null;
    if (!c || c.radius !== radius || Date.now() - c.at > CACHE_DAYS * 86_400_000) return null;
    if (distanceMeters(lat, lon, c.lat, c.lon) > CACHE_METERS) return null;
    // Αποστάσεις από τη νέα θέση.
    return c.list
      .map((x) => (x.lat !== undefined && x.lon !== undefined ? { ...x, distance: Math.round(distanceMeters(lat, lon, x.lat, x.lon)) } : x))
      .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
  } catch {
    return null;
  }
}

function writeCache(lat: number, lon: number, radius: number, list: Church[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ lat, lon, radius, at: Date.now(), list } satisfies Cached));
  } catch {
    /* χωρίς αποθήκευση */
  }
}

/** Ναοί σε ακτίνα (μέτρα) από το σημείο, από το OpenStreetMap, ταξινομημένοι κατά απόσταση. */
export async function fetchNearbyChurches(lat: number, lon: number, radius = 3000): Promise<Church[]> {
  const cached = readCache(lat, lon, radius);
  if (cached) return cached;
  const result = await fetchFresh(lat, lon, radius);
  if (result.length) writeCache(lat, lon, radius, result);
  return result;
}

async function fetchFresh(lat: number, lon: number, radius: number): Promise<Church[]> {
  let list: Church[];
  try {
    list = await viaOverpass(lat, lon, radius);
  } catch {
    list = await viaNominatim(lat, lon, radius);
  }
  // Ένα στοιχείο ανά όνομα και θέση (το ίδιο κτίριο εμφανίζεται συχνά ως node και ως way).
  const seen = new Set<string>();
  const unique = list.filter((c) => {
    const key = `${c.name}|${Math.round((c.distance ?? 0) / 30)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return unique.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
}

interface NominatimSearchPlace extends NominatimPlace {
  category?: string;
  type?: string;
  address?: Record<string, string>;
}

/**
 * Ναοί με όνομα (και προαιρετικά περιοχή: «Αγίου Δημητρίου Θεσσαλονίκη»), σε Ελλάδα και Κύπρο, από το Nominatim.
 * Μόνο χώροι λατρείας. Με θέση: και η απόσταση. (Το Nominatim ζητά το πολύ ένα αίτημα το δευτερόλεπτο: το πεδίο
 * αναζήτησης ρωτά μόνο όταν σταματήσει η πληκτρολόγηση.)
 */
export async function searchChurches(q: string, signal?: AbortSignal, origin?: { lat: number; lon: number }): Promise<Church[]> {
  // «church …»: φράση του Nominatim που περιορίζει στους χώρους λατρείας (αλλιώς έρχονται κυρίως δρόμοι και στάσεις με
  // το ίδιο όνομα). (Το Overpass με όνομα σε όλη τη χώρα αργεί πάνω από 30 δευτερόλεπτα: όχι για πεδίο αναζήτησης.)
  const out = await nominatimSearch(`church ${q}`, signal, origin);
  return origin ? out.sort((x, y) => (x.distance ?? 0) - (y.distance ?? 0)) : out;
}

/** Nominatim: ελεύθερο κείμενο (π.χ. «Αγία Σοφία Θεσσαλονίκη»), μόνο οι χώροι λατρείας. */
async function nominatimSearch(q: string, signal?: AbortSignal, origin?: { lat: number; lon: number }): Promise<Church[]> {
  const params = new URLSearchParams({
    q,
    format: 'jsonv2',
    countrycodes: 'gr,cy',
    addressdetails: '1',
    limit: '40',
    'accept-language': 'el',
  });
  // Με θέση: προτίμηση (όχι περιορισμός) στους ναούς της γύρω περιοχής (περίπου 50 χλμ.).
  if (origin) params.set('viewbox', `${origin.lon - 0.5},${origin.lat + 0.5},${origin.lon + 0.5},${origin.lat - 0.5}`);
  const res = await fetchWithTimeout(`${NOMINATIM}?${params.toString()}`, { headers: { Accept: 'application/json' } }, signal);
  if (!res.ok) throw new Error(`Nominatim: ${res.status}`);
  const json = (await res.json()) as NominatimSearchPlace[];
  const seen = new Set<string>();
  const out: Church[] = [];
  for (const p of json) {
    const worship = (p.category === 'amenity' && p.type === 'place_of_worship') || (p.category === 'building' && /church|chapel|cathedral|monastery/.test(p.type ?? ''));
    if (!worship || !p.name || !isOrthodoxChurch({}, p.name)) continue;
    const a = p.address ?? {};
    // (Χωρίς το «Δημοτική Ενότητα …» που βάζει το OpenStreetMap μπροστά από πολλές περιοχές.)
    const clean = (s?: string) => s?.replace(/^(Δημοτική Ενότητα|Δημοτική Κοινότητα|Τοπική Κοινότητα|Δήμος)\s+/, '');
    const city = clean(a.city ?? a.town ?? a.municipality ?? a.village);
    const area = clean(a.suburb ?? a.neighbourhood ?? a.quarter ?? a.village ?? a.hamlet);
    const key = `${p.name}|${area ?? ''}|${city ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const lat = Number(p.lat);
    const lon = Number(p.lon);
    const c = toChurch(`osm-${p.osm_type}-${p.osm_id}`, p.name, lat, lon, origin ?? { lat, lon }, city);
    if (area && area !== city) c.area = area;
    if (!origin) delete c.distance;
    out.push(c);
  }
  return out;
}

/** Χωρίς τόνους, πεζά, «ς» → «σ»: για σύγκριση ονομάτων. */
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ');

/**
 * Ταιριάζει το όνομα με όσα γράφτηκαν; Κάθε λέξη ως αρχή λέξης του ονόματος, χωρίς τόνους και κατάληξη: «Αγίου Γεωρ»
 * βρίσκει «Άγιος Γεώργιος» και «Ι.Ν. Αγίου Γεωργίου». (Η κατάληξη αφαιρείται μόνο από ολόκληρες λέξεις: «Γεωργίου» →
 * «γεωργι». Μισή λέξη, όπως «Γεωρ», μένει ως έχει.)
 */
export function nameMatches(name: string, query: string): boolean {
  const words = plain(name).split(/[^\p{L}\p{N}]+/u);
  return plain(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => {
      const stem = w.length >= 5 ? w.slice(0, -2) : w;
      return words.some((x) => x.startsWith(stem));
    });
}

/** Οι κοντινότεροι ναοί: πρώτα σε 3 χλμ., και αν δεν βρεθεί κανένας, σε 10 και 30 χλμ. */
export async function fetchNearestChurches(lat: number, lon: number): Promise<Church[]> {
  for (const radius of [3000, 10_000, 30_000]) {
    const found = await fetchNearbyChurches(lat, lon, radius);
    if (found.length) return found;
  }
  return [];
}
