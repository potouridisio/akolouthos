import { describe, expect, it } from 'vitest';
import { DCS_DAYS, kathismaText, type DcsItem } from './index';
import { buildDay, buildService } from '../../typikon';
import { addDays, ymd } from '../../calendar';
import { COVERAGE_FROM, COVERAGE_TO } from '../../lib/coverage';
import { isoDate } from '../../lib/route';
import { loose } from '../../lib/greek';

const allText = (id: 'vespers' | 'matins' | 'liturgy', d: Date) => JSON.stringify(buildService(id, buildDay(d)));
const firstHymn = (items?: DcsItem[]) => items?.find((x) => x.kind === 'hymn')?.text;

describe('GOA Digital Chant Stand: κάλυψη', () => {
  it('κάθε ημέρα της κάλυψης έχει κείμενα του DCS', () => {
    const missing: string[] = [];
    for (let d = COVERAGE_FROM; d <= COVERAGE_TO; d = addDays(d, 1)) if (!DCS_DAYS[isoDate(d)]) missing.push(isoDate(d));
    // (Μ. Παρασκευή: ο Όρθρος της, από τη σελίδα της Μ. Πέμπτης εσπέρας.)
    expect(missing).toEqual([]);
  });
});

describe('Κείμενα του DCS στις ακολουθίες', () => {
  it('Σάββατο εσπέρας (ήχος α΄): τα αναστάσιμα και το Δογματικό', () => {
    const txt = allText('vespers', ymd(2026, 11, 29));
    expect(txt).toMatch(loose(/Κυκλώσατε λαοί Σιών/));
    expect(txt).toMatch(loose(/Την παγκόσμιον δόξαν/));
  });

  it('Κυριακή Όρθρος: Εωθινό Ευαγγέλιο και το δοξαστικό των Αίνων', () => {
    const txt = allText('matins', ymd(2026, 11, 29));
    expect(txt).toMatch(loose(/Τη μιά των σαββάτων/));
    expect(txt).toMatch(loose(/Όρθρος ην βαθύς, και αι γυναίκες ήλθον/));
  });

  it('κάθε εβδομάδα: τα στιχηρά του Εσπερινού, ο πρώτος ύμνος του Όρθρου και ο Απόστολος της ημέρας', () => {
    for (let d = COVERAGE_FROM; d <= COVERAGE_TO; d = addDays(d, 9)) {
      const day = DCS_DAYS[isoDate(d)];
      if (!day) continue;
      const k = firstHymn(day.vespers?.lordIHaveCried);
      if (k && !day.presanctified) expect(allText('vespers', d), `${isoDate(d)} Εσπερινός`).toContain(k.slice(0, 40));
      const ap = firstHymn(day.matins?.full?.flatMap((p) => p.items));
      if (ap) expect(allText('matins', d), `${isoDate(d)} Όρθρος`).toContain(ap.slice(0, 40));
      const apostle = day.liturgy?.readings?.find((x) => x.kind === 'read')?.text;
      if (apostle) expect(allText('liturgy', d), `${isoDate(d)} Λειτουργία`).toContain(apostle.slice(0, 40));
    }
  });

  it('Μηναίο: απολυτίκιο του Αγίου Ανδρέα', () => {
    expect(allText('vespers', ymd(2026, 11, 30))).toMatch(loose(/Ως των Αποστόλων Πρωτόκλητος/));
  });
});

describe('Ψαλτήριο (GOA)', () => {
  it('όλοι οι ψαλμοί, ο 118ος ολόκληρος', () => {
    expect(kathismaText('Κάθισμα ιζ΄')!.split('\n').length).toBeGreaterThanOrEqual(176);
    // Κάθε Κάθισμα τρεις στάσεις (δύο φορές ανάμεσά τους το «Κύριε, ελέησον»).
    for (let n = 1; n <= 20; n++) expect(kathismaText(n)!.split('(3) Δόξα').length).toBe(3);
    for (const k of ['α', 'ε', 'ι', 'ιε', 'κ']) expect(kathismaText(`Κάθισμα ${k}΄`)).toBeTruthy();
  });
  it('πολυτονικό: με πνεύματα και περισπωμένες (όπως όλα τα λειτουργικά κείμενα)', () => {
    expect(kathismaText('Κάθισμα α΄')!.normalize('NFD')).toMatch(/[̓̔]/);
    expect(kathismaText('Κάθισμα α΄')!.normalize('NFD')).toMatch(/͂/);
  });
});
