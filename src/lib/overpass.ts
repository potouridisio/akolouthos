import type { Church } from '../data/types';
import { matchChurchFeast } from '../typikon/church';

/**
 * Διακομιστές Overpass, με σειρά προτίμησης. Ο κεντρικός overpass-api.de απορρίπτει (406)
 * αιτήματα χωρίς δικό τους User-Agent, που ο browser δεν μπορεί να ορίσει· γι' αυτό πρώτο είναι το mirror.
 */
const OVERPASS_ENDPOINTS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const TIMEOUT_MS = 20_000;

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

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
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
  let lastError: unknown = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!res.ok) throw new Error(`${endpoint}: ${res.status}`);
      const json = (await res.json()) as { elements?: OverpassElement[] };
      const out: Church[] = [];
      for (const el of json.elements ?? []) {
        const tags = el.tags ?? {};
        if (tags.religion && tags.religion !== 'christian') continue; // συναγωγές, τζαμιά κ.λπ.
        const name = tags['name:el'] ?? tags.name;
        const elat = el.lat ?? el.center?.lat;
        const elon = el.lon ?? el.center?.lon;
        if (!name || elat === undefined || elon === undefined) continue;
        out.push(toChurch(`osm-${el.type}-${el.id}`, name, elat, elon, { lat, lon }, tags['addr:city']));
      }
      return out;
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError ?? new Error('Overpass');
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
    .filter((p) => p.name)
    .map((p) => toChurch(`osm-${p.osm_type}-${p.osm_id}`, p.name!, Number(p.lat), Number(p.lon), { lat, lon }))
    .filter((c) => (c.distance ?? 0) <= radius);
}

/** Ναοί σε ακτίνα (μέτρα) από το σημείο, από το OpenStreetMap, ταξινομημένοι κατά απόσταση. */
export async function fetchNearbyChurches(lat: number, lon: number, radius = 3000): Promise<Church[]> {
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
