import { describe, expect, it } from 'vitest';
import { parseRoute, routeMoment, routePath } from './route';
import { liturgicalDate } from '../typikon';

describe('διευθύνσεις ημέρας/ακολουθίας', () => {
  it('διαβάζει ημέρα και ακολουθία', () => {
    const r = parseRoute('/2026-11-09/esperinos/');
    expect(r?.service).toBe('vespers');
    expect(r?.date.getDate()).toBe(9);
    expect(parseRoute('/2026-11-09')?.service).toBeNull();
    expect(parseRoute('/2026-02-30/')).toBeNull();
    expect(parseRoute('/2026-11-09/xyz/')).toBeNull();
    expect(parseRoute('/')).toBeNull();
  });

  it('γράφει και ξαναδιαβάζει την ίδια διεύθυνση', () => {
    const d = new Date(2027, 0, 6);
    expect(routePath(d, 'liturgy')).toBe('/2027-01-06/leitourgia/');
    expect(routePath(d, null)).toBe('/2027-01-06/');
  });

  it('η στιγμή κάθε ακολουθίας ανήκει στη λειτουργική ημέρα της διεύθυνσης', () => {
    const d = new Date(2026, 10, 9);
    for (const s of ['orthros', 'liturgy', 'vespers', 'compline', 'paraklisi'] as const) {
      expect(liturgicalDate(s, routeMoment(d, s)).getTime()).toBe(d.getTime());
    }
  });
});
