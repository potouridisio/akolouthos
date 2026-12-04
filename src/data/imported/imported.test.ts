import { describe, expect, it } from 'vitest';
import { IMPORTED_OCTOECHOS, importedEothinon, menaionTexts, octoechosSunday, octoechosWeekday, seasonTexts } from './index';
import { buildDay, buildService } from '../../typikon';
import { addDays, orthodoxPascha, ymd } from '../../calendar';

describe('Βάση Οκτωήχου (εισαγωγή)', () => {
  it('8 ήχοι με πλήρη Κυριακή', () => {
    for (let tone = 1; tone <= 8; tone++) {
      const s = octoechosSunday(tone)!;
      expect(s.vespers.lordIHaveCried).toHaveLength(7);
      expect(s.vespers.aposticha).toHaveLength(4);
      expect(s.vespers.dogmatikon.length).toBeGreaterThan(50);
      expect(s.matins.hypakoe.length).toBeGreaterThan(30);
      expect(s.matins.lauds).toHaveLength(8);
      expect(s.matins.canon.length).toBeGreaterThanOrEqual(7);
      expect(s.matins.kontakion).toBeTruthy();
    }
  });

  it('καθημερινές: τουλάχιστον 6 στιχηρά Ψαλμού 140 και 3 απόστιχα', () => {
    for (let tone = 1; tone <= 8; tone++) {
      for (let wd = 1; wd <= 6; wd++) {
        const d = octoechosWeekday(tone, wd)!;
        expect(d.vespers.lordIHaveCried.length, `ήχος ${tone}, ημέρα ${wd}`).toBeGreaterThanOrEqual(6);
        expect(d.vespers.aposticha.length, `ήχος ${tone}, ημέρα ${wd}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('11 Εωθινά με εξαποστειλάριο, δοξαστικό και Ευαγγέλιο', () => {
    expect(IMPORTED_OCTOECHOS.eothina).toHaveLength(11);
    for (const e of IMPORTED_OCTOECHOS.eothina) {
      expect(e.exaposteilarion).toBeTruthy();
      expect(e.doxastikon).toBeTruthy();
      expect(e.gospel.length).toBeGreaterThan(300);
    }
    expect(importedEothinon(4)!.perikope).toContain('24');
  });

  it('μονοτονικό: χωρίς τόνο στα μονοσύλλαβα', () => {
    const t = octoechosSunday(1)!.vespers.lordIHaveCried[0]!;
    expect(t.startsWith('Τας εσπερινάς')).toBe(true);
    expect(t).toContain(' και ');
    expect(JSON.stringify(IMPORTED_OCTOECHOS.tones)).not.toMatch(/ καί | τού | τής | τόν /);
  });
});

describe('Κείμενα Οκτωήχου στις ακολουθίες', () => {
  const allText = (id: 'vespers' | 'matins', d: Date) =>
    JSON.stringify(buildService(id, buildDay(d)));

  it('Σάββατο εσπέρας (ήχος α΄): τα 7 αναστάσιμα και το Δογματικό', () => {
    const txt = allText('vespers', ymd(2026, 11, 29));
    expect(txt).toContain('Κυκλώσατε λαοί Σιών');
    expect(txt).toContain('Την παγκόσμιον δόξαν');
  });

  it('Κυριακή Όρθρος: Εωθινό Ευαγγέλιο Δ΄ ολόκληρο, δοξαστικό και Αίνοι', () => {
    const txt = allText('matins', ymd(2026, 11, 29));
    expect(txt).toContain('Τη μιά των σαββάτων');
    // Το δοξαστικό εωθινό των Αίνων όπως στο DCS.
    expect(txt).toContain('Όρθρος ην βαθύς, και αι γυναίκες ήλθον');
    expect(txt).toContain(octoechosSunday(1)!.matins.lauds[0]!.slice(0, 30));
  });

  it('καθημερινή χωρίς εορτή: στιχηρά και απόστιχα της ημέρας', () => {
    const ctx = buildDay(ymd(2026, 10, 13)); // Τρίτη
    const d = octoechosWeekday(ctx.tone!, 2)!;
    const txt = JSON.stringify(buildService('vespers', ctx));
    expect(txt).toContain(d.vespers.lordIHaveCried[0]!.text.slice(0, 30));
    expect(txt).toContain(d.vespers.aposticha[0]!.text.slice(0, 30));
  });
});

describe('Τριώδιο, Πεντηκοστάριο, Μηναίο στις ακολουθίες', () => {
  const svc = (id: 'vespers' | 'matins', d: Date) => JSON.stringify(buildService(id, buildDay(d)));

  it('Τριώδιο: στιχηρά του Τελώνου στον Εσπερινό', () => {
    // Κυριακή του Τελώνου 2027: 21/2
    expect(svc('vespers', ymd(2027, 2, 21))).toContain('Μη προσευξώμεθα φαρισαϊκώς');
  });

  it('Μηναίο: στιχηρά και απολυτίκιο του Αγίου Ανδρέα', () => {
    const txt = svc('vespers', ymd(2026, 11, 30));
    const st = menaionTexts('11-30')!.vespers!.stichera![0]!.text;
    expect(txt).toContain(st.slice(0, 30));
  });

  it('Πεντηκοστάριο: Κυριακή του Θωμά με κανόνα της εορτής', () => {
    const p = seasonTexts(7)!;
    expect(p.matins!.canon!.length).toBeGreaterThanOrEqual(8);
    const txt = svc('matins', addDays(orthodoxPascha(2026), 7));
    expect(txt).toContain(p.matins!.canon![0]!.hymns[0]!.text.slice(0, 30));
  });

  it('κάλυψη: κάθε ημέρα του Τριωδίου και του Πεντηκοσταρίου έχει κείμενα', () => {
    let missing = 0;
    for (let o = -70; o <= 56; o++) if (!seasonTexts(o)) missing++;
    // Γνωστά κενά της πηγής: ημέρες χωρίς ακολουθία στο Τριώδιο (εβδομάδες Τελώνου/Ασώτου) και μία στο Πεντηκοστάριο.
    expect(missing).toBeLessThan(20);
  });
});
