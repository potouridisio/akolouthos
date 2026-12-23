// Μ. Εβδομάδα, Πάσχα και Διακαινήσιμος: όπως στις φυλλάδες της Εκκλησίας της Ελλάδος (σύγκριση 2027 με 2024/2026).
import { describe, expect, it } from 'vitest';
import type { Service, ServiceId } from '../data/types';
import { ymd } from '../calendar';
import { loose } from '../lib/greek';
import { buildDay, buildService } from './index';

const svc = (id: ServiceId, m: number, d: number, y = 2027): Service => buildService(id, buildDay(ymd(y, m, d)));
const texts = (s: Service) => s.sections.flatMap((x) => x.blocks).map((b) => b.text ?? '');
const has = (s: Service, re: RegExp) => texts(s).some((x) => loose(re).test(x));

describe('Μ. Εβδομάδα: απολύσεις', () => {
  it('«Ερχόμενος ο Κύριος», «Ο δι᾽ υπερβάλλουσαν», «Ο εμπτυσμούς», «Ο δι᾽ ημάς»', () => {
    expect(has(svc('matins', 4, 27), /^Ερχόμενος ο Κύριος επί το εκούσιον πάθος/)).toBe(true);
    expect(has(svc('matins', 4, 29), /υπερβάλλουσαν αγαθότητα/)).toBe(true);
    expect(has(svc('matins', 4, 30), /^Ο εμπτυσμούς/)).toBe(true);
    expect(has(svc('vespers', 5, 1), /^Ο δι᾽ ημάς τους ανθρώπους/)).toBe(true);
  });
});

describe('Μ. Εβδομάδα: Προηγιασμένη', () => {
  it('το Ευαγγέλιο της ημέρας (Μ. Δευτέρα–Μ. Τετάρτη)', () => {
    for (const [d, start] of [
      [27, /^Τω καιρώ εκείνω, καθημένου του Ιησού επί του όρους/],
      [28, /^Είπεν ο Κύριος τοις εαυτού μαθηταίς/],
      [29, /^Του Ιησού γενομένου εν Βηθανία/],
    ] as const) {
      const g = svc('vespers', 4, d).sections.find((s) => s.id === 'gospel');
      expect(g, `${d}/4`).toBeTruthy();
      expect(g!.blocks.some((b) => b.kind === 'var' && loose(start).test(b.text ?? ''))).toBe(true);
    }
  });
});

describe('Μ. Εβδομάδα: Απόδειπνο', () => {
  it('στη συγχώρηση το «Σφαγήν σου» κάθε εσπέρα, όχι το «Πάντων προστατεύεις»', () => {
    for (const d of [27, 28, 29]) {
      const c = svc('compline', 4, d);
      expect(has(c, /^Σφαγήν σου την άδικον/), `${d}/4`).toBe(true);
      expect(has(c, /^Πάντων προστατεύεις/), `${d}/4`).toBe(false);
    }
  });
  it('το τριώδιο της Μ. Δευτέρας εσπέρας με όλα τα τροπάρια της φυλλάδας', () => {
    const c = svc('compline', 4, 27);
    expect(has(c, /^Άσωμεν, τω Θεώ, εκουσίως/)).toBe(true);
    expect(has(c, /^Εγείρεσθε· ο Νυμφίος εγγίζει/)).toBe(true);
    expect(has(c, /^Πάντως ήκουσας ψυχή/)).toBe(true);
    expect(has(svc('compline', 4, 28), /^Ανακειμένω γυνή/)).toBe(true);
  });
});

describe('Εκτενής', () => {
  it('στον Όρθρο από το «Ελέησον ημάς», μικρή στην αρχή και τη Μ. Εβδομάδα', () => {
    for (const [m, d, y] of [[11, 29, 2026], [4, 27, 2027], [4, 30, 2027]] as const) {
      const o = svc('matins', m, d, y);
      expect(has(o, /^Είπωμεν πάντες/), `${d}/${m}`).toBe(false);
      expect(has(o, /^Ελέησον ημάς, ο Θεός, κατά το μέγα έλεός σου/), `${d}/${m}`).toBe(true);
    }
  });
  it('στον Εσπερινό και στη Λειτουργία ολόκληρη', () => {
    expect(has(svc('liturgy', 11, 29, 2026), /^Είπωμεν πάντες/)).toBe(true);
    expect(has(svc('vespers', 11, 29, 2026), /^Είπωμεν πάντες/)).toBe(true);
  });
});

describe('Εσπερινή Λειτουργία του Μ. Βασιλείου', () => {
  it('Εκτενής, κατηχούμενοι, «εσπερινήν δέησιν», «Την εσπέραν πάσαν», «Πληρωθήτω»', () => {
    for (const [m, d, y] of [[4, 29, 2027], [5, 1, 2027], [12, 24, 2026], [1, 5, 2027]] as const) {
      const l = svc('liturgy', m, d, y);
      const at = `${d}/${m}`;
      expect(l.sections.some((s) => s.id === 'fervent-litany'), at).toBe(true);
      expect(has(l, /^Εύξασθε, οι κατηχούμενοι/), at).toBe(true);
      expect(has(l, /^Πληρώσωμεν την εσπερινήν δέησιν/), at).toBe(true);
      expect(has(l, /^Την ημέραν πάσαν/), at).toBe(false);
      expect(has(l, /^Αμήν\. Πληρωθήτω το στόμα ημών/), at).toBe(true);
      expect(texts(l).filter((x) => loose(/^Όπως υπό του κράτους σου/).test(x)).length, at).toBe(1);
    }
  });
});

describe('Μ. Παρασκευή', () => {
  it('Μεγάλες Ώρες: μετά την ευχή της θ΄ ώρας η απόλυση, χωρίς Τυπικά', () => {
    const h = svc('hours', 4, 30);
    expect(has(h, /^Χορός ο επουράνιος/)).toBe(false);
    expect(has(h, /^Ο εμπτυσμούς/)).toBe(true);
  });
  it('Εσπερινός της Αποκαθηλώσεως: χωρίς Κάθισμα και Αρτοκλασία, προκείμενο «Διεμερίσαντο»', () => {
    const v = svc('vespers', 5, 1);
    expect(v.sections.some((s) => s.id === 'kathisma' || s.id === 'artoklasia')).toBe(false);
    expect(has(v, /^Διεμερίσαντο τα ιμάτιά μου/)).toBe(true);
    expect(has(v, /^Ο Θεός, αντιλήπτωρ μου ει/)).toBe(false);
  });
});

describe('Πάσχα και Διακαινήσιμος', () => {
  it('«Πληρωθήτω», «Χριστός ανέστη» αντί του «Είη το όνομα» και του «Δι᾽ ευχών»', () => {
    for (const d of [2, 3]) {
      const l = svc('liturgy', 5, d);
      expect(has(l, /^Αμήν\. Πληρωθήτω/), `${d}/5`).toBe(true);
      expect(has(l, /^Είη το όνομα Κυρίου/), `${d}/5`).toBe(false);
      expect(has(l, /^Προσκυνούμεν αυτού την τριήμερον έγερσιν/), `${d}/5`).toBe(true);
      expect(has(l, /^Δι᾽ ευχών/), `${d}/5`).toBe(false);
    }
  });
  it('μετά τη Διακαινήσιμο το συνηθισμένο τέλος', () => {
    const l = svc('liturgy', 5, 9);
    expect(has(l, /^Είη το όνομα Κυρίου/)).toBe(true);
    expect(has(l, /^Δι᾽ ευχών/)).toBe(true);
    expect(has(l, /^Αμήν\. Πληρωθήτω/)).toBe(true);
  });
});

describe('Κείμενα όπως στις φυλλάδες', () => {
  it('«Την Θεοτόκον εν ύμνοις μεγαλύνομεν»', () => {
    const o = svc('matins', 11, 29, 2026);
    expect(has(o, /^Την Θεοτόκον εν ύμνοις μεγαλύνομεν/)).toBe(true);
    expect(has(o, /μητέρα του φωτός/)).toBe(false);
  });
});
