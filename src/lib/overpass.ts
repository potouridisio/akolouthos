import type { Church } from '../data/types';
import { matchChurchFeast } from '../typikon/church';

const ENDPOINT = 'https://overpass-api.de/api/interpreter';

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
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

/** Χριστιανικοί ναοί σε ακτίνα (μέτρα) από το σημείο, από το OpenStreetMap. */
export async function fetchNearbyChurches(lat: number, lon: number, radius = 3000): Promise<Church[]> {
  const sel = `["amenity"="place_of_worship"]["religion"="christian"](around:${radius},${lat},${lon})`;
  const query = `[out:json][timeout:20];(node${sel};way${sel};relation${sel};);out center tags;`;
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!res.ok) throw new Error(`Overpass: ${res.status}`);
  const json = (await res.json()) as { elements?: OverpassElement[] };
  const out: Church[] = [];
  for (const el of json.elements ?? []) {
    const name = el.tags?.['name:el'] ?? el.tags?.name;
    const elat = el.lat ?? el.center?.lat;
    const elon = el.lon ?? el.center?.lon;
    if (!name || elat === undefined || elon === undefined) continue;
    const feast = matchChurchFeast(name);
    const church: Church = {
      id: `osm-${el.type}-${el.id}`,
      name,
      lat: elat,
      lon: elon,
      distance: Math.round(distanceMeters(lat, lon, elat, elon)),
    };
    const city = el.tags?.['addr:city'];
    if (city) church.city = city;
    if (feast) church.feastId = feast.id;
    out.push(church);
  }
  return out.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
}
