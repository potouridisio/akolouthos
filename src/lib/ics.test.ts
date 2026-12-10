import { describe, expect, it } from 'vitest';
import { calendarIcs, escapeText, fold } from './ics';
import { calendarFile } from '../prerender';

describe('Αρχείο ημερολογίου (iCalendar)', () => {
  it('διαφυγή και γραμμές έως 75 bytes χωρίς κομμένους χαρακτήρες', () => {
    expect(escapeText('α, β; γ\\δ\nε')).toBe('α\\, β\\; γ\\\\δ\\nε');
    const line = `SUMMARY:${'Σπυρίδωνος Τριμυθούντος του θαυματουργού '.repeat(4)}`;
    const parts = fold(line).split('\r\n');
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(75);
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join('')).toBe(line);
  });
  it('ολοήμερη εγγραφή ανά ημέρα', () => {
    const ics = calendarIcs([{ date: new Date(2026, 11, 12), summary: 'Σπυρίδωνος', description: 'Νηστεία: …', url: 'https://x/2026-12-12/' }], {
      name: 'Εορτολόγιο',
      host: 'x',
      stamp: new Date(Date.UTC(2026, 11, 10, 8)),
    });
    expect(ics).toContain('DTSTART;VALUE=DATE:20261212\r\nDTEND;VALUE=DATE:20261213');
    expect(ics).toContain('UID:20261212@x');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
  it('το εορτολόγιο: μία εγγραφή ανά ημέρα, «Νηστεία» στις ημέρες νηστείας', () => {
    const ics = calendarFile(new Date(2026, 11, 1), new Date(2026, 11, 7), 'https://akolouthos.gr', new Date());
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(7);
    // Τετάρτη 2/12, στη νηστεία των Χριστουγέννων.
    const wed = ics.split('BEGIN:VEVENT')[2]!.replace(/\r\n /g, '');
    expect(wed).toMatch(/SUMMARY:.*Νηστεία/);
    expect(wed).toContain('URL:https://akolouthos.gr/2026-12-02/');
  });
});
