import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchNearbyChurches } from './overpass';

const ORIGIN = { lat: 37.9755, lon: 23.7348 };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

afterEach(() => vi.unstubAllGlobals());

describe('Κοντινότεροι ναοί', () => {
  it('406 από έναν server → απαντά άλλος (όλοι ρωτώνται παράλληλα)· κρατά εκκλησάκια χωρίς religion, πετά συναγωγές, ενώνει διπλότυπα', async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        calls.push(url);
        if (calls.length === 1) return new Response('Not Acceptable', { status: 406 });
        return json({
          elements: [
            { type: 'node', id: 1, lat: 37.9760, lon: 23.7350, tags: { name: 'Άγιος Νικόλαος', religion: 'christian' } },
            { type: 'way', id: 2, center: { lat: 37.9760, lon: 23.7350 }, tags: { name: 'Άγιος Νικόλαος' } },
            { type: 'node', id: 3, lat: 37.9800, lon: 23.7300, tags: { name: 'Αγία Ειρήνη' } },
            { type: 'node', id: 4, lat: 37.9770, lon: 23.7330, tags: { name: 'Συναγωγή', religion: 'jewish' } },
            { type: 'node', id: 5, lat: 37.9771, lon: 23.7331, tags: { religion: 'christian' } },
          ],
        });
      }),
    );
    const res = await fetchNearbyChurches(ORIGIN.lat, ORIGIN.lon);
    expect(calls).toHaveLength(3);
    expect(res.map((c) => c.name)).toEqual(['Άγιος Νικόλαος', 'Αγία Ειρήνη']);
    expect(res[0]!.feastId).toBe('12-06-nicholas');
    expect(res[0]!.distance).toBeLessThan(res[1]!.distance!);
  });

  it('όταν πέσουν όλοι οι Overpass, χρησιμοποιεί το Nominatim', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('nominatim')) {
          return json([{ osm_type: 'way', osm_id: 9, lat: '37.9758', lon: '23.7351', name: 'Άγιοι Ανάργυροι' }]);
        }
        return new Response('', { status: 504 });
      }),
    );
    const res = await fetchNearbyChurches(ORIGIN.lat, ORIGIN.lon);
    expect(res.map((c) => c.name)).toEqual(['Άγιοι Ανάργυροι']);
    expect(res[0]!.feastId).toBe('11-01-unmercenaries');
  });
});

describe('μόνο ορθόδοξοι ναοί', () => {
  it('απορρίπτει τζαμιά (και χωρίς ετικέτα θρησκεύματος) και άλλα δόγματα', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        json({
          elements: [
            { type: 'node', id: 11, lat: 37.976, lon: 23.735, tags: { name: 'Camii' } },
            { type: 'node', id: 12, lat: 37.9761, lon: 23.7351, tags: { name: 'Nur Cami', religion: 'christian' } },
            { type: 'node', id: 13, lat: 37.9762, lon: 23.7352, tags: { name: 'St. Mary', religion: 'christian', denomination: 'catholic' } },
            { type: 'node', id: 14, lat: 37.9763, lon: 23.7353, tags: { name: 'Χώρος' } },
            { type: 'node', id: 15, lat: 37.9764, lon: 23.7354, tags: { name: 'Παναγία Καπνικαρέα' } },
          ],
        }),
      ),
    );
    const res = await fetchNearbyChurches(ORIGIN.lat, ORIGIN.lon, 2999);
    expect(res.map((c) => c.name)).toEqual(['Παναγία Καπνικαρέα']);
  });
});
