// Σελιδοποίηση του PDF μιας ακολουθίας με PDFKit, με την εμφάνιση της εφαρμογής: χαρτί, λογότυπο «α», τίτλοι Manrope,
// κείμενο Inter, σήματα ρόλων, στρογγυλεμένα πλαίσια για τα μεταβλητά, τυπικά σε ανοιχτό πλαίσιο, διαχωριστικά που σβήνουν.
// Καθαρή συνάρτηση πάνω σε ένα PDFDocument (browser ή Node): οι γραμματοσειρές «Inter», «Inter-Italic», «Inter-Bold»,
// «Manrope» καταχωρίζονται από όποιον το καλεί.
import type { Block, Role, Service } from '../data/types';
import { substitute } from './format';
import { DOXA_MARK, DOXA_TIP, isDoxaHeading, lineTip, sameSpeaker, splitDoxaHeading } from '../typikon/tips';
import { loose } from './greek';

export interface ServicePdfInput {
  service: Service;
  day: string;
  commemorations: string[];
  /** «Τελείται το απόγευμα της Τρίτης 1 Δεκεμβρίου» (Εσπερινός/Απόδειπνο, που ανήκουν στην επόμενη ημέρα). */
  servedOn?: string;
}

/** Τα χρώματα του (φωτεινού) θέματος. */
const C = {
  paper: '#f7f7f4',
  paper2: '#edf1f0',
  card: '#ffffff',
  ink: '#1a2426',
  inkSoft: '#5c6a6c',
  line: '#dfe5e4',
  brand: '#1f4e5a',
  /** Ανοιχτό petrol (role-d): οδηγίες για τους πιστούς. */
  brandSoft: '#3f7f8c',
  tint: '#e7f0f0',
  tintLine: '#c3d6d8',
  cream: '#fff8ea',
};

const ROLE: Record<Role, { letter: string; fill: string; color: string }> = {
  I: { letter: 'Ι', fill: '#1f4e5a', color: '#ffffff' },
  D: { letter: 'Δ', fill: '#3f7f8c', color: '#ffffff' },
  X: { letter: 'Χ', fill: '#1a2426', color: '#ffffff' },
  An: { letter: 'Α', fill: '#5c6a6c', color: '#ffffff' },
  L: { letter: 'Λ', fill: '#8c9a9c', color: '#ffffff' },
  St: { letter: 'Σ', fill: '#c3d6d8', color: '#1a2426' },
};

/** Το εικονίδιο των οδηγιών για τους πιστούς (Phosphor «Lightbulb», regular, πλαίσιο 256), όπως στην εφαρμογή. */
const LIGHTBULB =
  'M176,232a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h80A8,8,0,0,1,176,232Zm40-128a87.55,87.55,0,0,1-33.64,69.21A16.24,16.24,0,0,0,176,186v6a16,16,0,0,1-16,16H96a16,16,0,0,1-16-16v-6a16,16,0,0,0-6.23-12.66A87.59,87.59,0,0,1,40,104.49C39.74,56.83,78.26,17.14,125.88,16A88,88,0,0,1,216,104Zm-16,0a72,72,0,0,0-73.74-72c-39,.92-70.47,33.39-70.26,72.39a71.65,71.65,0,0,0,27.64,56.3A32,32,0,0,1,96,186v6h64v-6a32.15,32.15,0,0,1,12.47-25.35A71.65,71.65,0,0,0,200,104Zm-16.11-9.34a57.6,57.6,0,0,0-46.56-46.55,8,8,0,0,0-2.66,15.78c16.57,2.79,30.63,16.85,33.44,33.45A8,8,0,0,0,176,104a9,9,0,0,0,1.35-.11A8,8,0,0,0,183.89,94.66Z';

const LOGO_ALPHA = 'M17.5 7.2C16.3 13.6 13.6 18.6 9.9 18.6a4.9 5.7 0 0 1 0-11.4c3.7 0 5.6 4.6 6.9 8.2.8 2.2 1.6 3.2 2.9 3.2';

const PAGE = { w: 595.28, h: 841.89, m: 48, bottom: 56 };
const W = PAGE.w - 2 * PAGE.m;
const BODY = 10.5;
const GAP = 3.5; // διάστιχο (lineGap)

/* eslint-disable @typescript-eslint/no-explicit-any */
type Doc = any;

/** Όνομα αρχείου: «Όρθρος · Τρίτη 1 Δεκεμβρίου 2026.pdf». */
export const pdfFileName = (opts: ServicePdfInput) => `${opts.service.title} · ${opts.day}.pdf`;

/**
 * Χαρακτήρες που δεν έχει καμία γραμματοσειρά του PDF (στην εφαρμογή τους δίνει ο browser από άλλη): το στίγμα «Ϛ» γίνεται
 * «ΣΤ», έτη με «Ϟ» ή «Ϡ» γράφονται με τον αριθμό της παρένθεσής τους, η τελεία «∙» γίνεται άνω τελεία.
 */
export const printable = (s: string) =>
  s
    .replace(/͵[Α-Ωα-ω\u03da-\u03e1]*[\u03de\u03e0][Α-Ωα-ω\u03da-\u03e1]*΄?\s*\((\d{4})\)/g, '$1')
    .replace(/\u03da/g, 'ΣΤ')
    .replace(/\u2219/g, '·')
    .replace(/\u00ad/g, '');

/** Το printable σε όλα τα κείμενα της ακολουθίας (οι κανονικές εκφράσεις των οδηγιών μένουν όπως είναι). */
const printableAll = <T>(v: T): T => {
  if (typeof v === 'string') return printable(v) as T;
  if (Array.isArray(v)) return v.map(printableAll) as T;
  if (v && typeof v === 'object' && !(v instanceof RegExp)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, printableAll(x)])) as T;
  return v;
};

/** Σχεδιάζει όλη την ακολουθία στο doc (A4, bufferPages: true). */
export function renderServicePdf(doc: Doc, opts: ServicePdfInput) {
  const { service, day, commemorations } = printableAll(opts);
  const sub = (s: string) => substitute(s);
  const bottom = PAGE.h - PAGE.bottom;
  let y = PAGE.m;

  const paint = () => doc.save().rect(0, 0, PAGE.w, PAGE.h).fill(C.paper).restore();
  paint();
  doc.on('pageAdded', paint);
  const newPage = () => {
    doc.addPage();
    y = PAGE.m;
  };
  const ensure = (h: number) => {
    if (y + h > bottom) newPage();
  };
  const height = (text: string, font: string, size: number, width: number, gap = GAP) =>
    doc.font(font).fontSize(size).heightOfString(text, { width, lineGap: gap });
  const write = (text: string, x: number, font: string, size: number, color: string, width: number, gap = GAP) => {
    doc.font(font).fontSize(size).fillColor(color).text(text, x, y, { width, lineGap: gap });
    y += height(text, font, size, width, gap);
  };
  /** Κείμενο με τη φράση μιας οδηγίας (π.χ. όπου κάνουμε το σταυρό) στο χρώμα της οδηγίας. Χωρίς φράση, όπως είναι. */
  const drawMarked = (t: string, x: number, top: number, width: number, font: string, size: number, color: string, mark: RegExp | undefined, markFont: string, gap = GAP) => {
    const m = mark ? loose(new RegExp(mark.source)).exec(t) : null;
    const all: [string, string, string][] = m
      ? [
          [t.slice(0, m.index), font, color],
          [m[0], markFont, C.brandSoft],
          [t.slice(m.index + m[0].length), font, color],
        ]
      : [[t, font, color]];
    const parts = all.filter(([p]) => p);
    doc.fontSize(size);
    parts.forEach(([p, f, c], i) => {
      const o = { width, lineGap: gap, continued: i < parts.length - 1 };
      doc.font(f).fillColor(c);
      if (i === 0) doc.text(p, x, top, o);
      else doc.text(p, o);
    });
  };
  /** Κομμάτι μιας γραμμής (dx: κενό πριν, dy: μετατόπιση προς τα κάτω). */
  type Seg = { text: string; font: string; size: number; color: string; dx?: number; dy?: number };
  type Line = Seg[];
  const lineH = () => doc.font('Inter').fontSize(BODY).currentLineHeight(true) + GAP;
  const lineWidth = (line: Line) => line.reduce((sum, s) => sum + (s.dx ?? 0) + doc.font(s.font).fontSize(s.size).widthOfString(s.text), 0);
  /** Σπάει ένα κείμενο (Inter) σε γραμμές, με τη φράση mark έντονη: έτσι μπορεί να συνεχίσει σε άλλη σελίδα. */
  const layoutLines = (t: string, width: number, mark?: RegExp): Line[] => {
    const m = mark ? loose(new RegExp(mark.source)).exec(t) : null;
    const from = m ? m.index : t.length;
    const to = m ? from + m[0].length : t.length;
    const seg = (a: number, b: number, bold: boolean): Line =>
      b > a ? [{ text: t.slice(a, b), font: bold ? 'Inter-Bold' : 'Inter', size: BODY, color: bold ? C.brandSoft : C.ink }] : [];
    const segs = (a: number, b: number): Line => [
      ...seg(a, Math.min(b, from), false),
      ...seg(Math.max(a, from), Math.min(b, to), true),
      ...seg(Math.max(a, to), b, false),
    ];
    const lines: Line[] = [];
    let offset = 0;
    for (const para of t.split('\n')) {
      let start = -1;
      let end = 0;
      let used = 0;
      for (const word of para.matchAll(/[^ ]+/g)) {
        const a = offset + word.index;
        const b = a + word[0].length;
        const more = start < 0 ? 0 : lineWidth(segs(end, b));
        if (start >= 0 && used + more <= width) used += more;
        else {
          if (start >= 0) lines.push(segs(start, end));
          start = a;
          used = lineWidth(segs(a, b));
        }
        end = b;
      }
      if (start >= 0) lines.push(segs(start, end));
      offset += para.length + 1;
    }
    return lines;
  };
  const drawLines = (lines: Line[], x: number, top: number) => {
    const lh = lineH();
    lines.forEach((line, i) => {
      let lx = x;
      for (const s of line) {
        lx += s.dx ?? 0;
        doc.font(s.font).fontSize(s.size).fillColor(s.color).text(s.text, lx, top + i * lh + (s.dy ?? 0), { lineBreak: false });
        lx += doc.widthOfString(s.text);
      }
    });
  };
  /** Πόσες από τις total γραμμές χωρούν σε ύψος space (τουλάχιστον μία). Δε μένει μία μόνη της για την επόμενη σελίδα. */
  const fitLines = (total: number, space: number, lh: number) => {
    const n = Math.max(1, Math.floor((space + GAP) / lh));
    if (n >= total) return total;
    return total - n === 1 && n > 2 ? n - 1 : n;
  };

  /** Υπότιτλος (π.χ. «Ψαλμός 50»): πεζά, έντονα, σε petrol, όπως στην εφαρμογή. */
  const SUB = { font: 'Manrope', size: 10.5 };
  const subtitleH = (t: string, width: number) => doc.font(SUB.font).fontSize(SUB.size).heightOfString(t, { width, lineGap: 2 });
  const subtitle = (t: string, x: number, top: number, width: number) =>
    doc.font(SUB.font).fontSize(SUB.size).fillColor(C.brand).text(t, x, top, { width, lineGap: 2 });
  /** Ετικέτα σε στρογγυλεμένο πλαίσιο (BADGE): επιστρέφει το πλάτος. */
  const badge = (text: string, x: number, top: number, fill: string, color: string, size = 8) => {
    doc.font('Inter-Bold').fontSize(size);
    const w = doc.widthOfString(text) + 10;
    doc.save().roundedRect(x, top, w, size + 7, 4).fill(fill).restore();
    doc.fillColor(color).text(text, x + 5, top + 3.6, { lineBreak: false });
    return w;
  };
  /** Διαχωριστικό που σβήνει στις άκρες. */
  /** Διαχωριστικό: συμπαγής λεπτή γραμμή (όπως το Separator της εφαρμογής). */
  const fadeLine = (x: number, top: number, width: number) => {
    doc.save().rect(x, top, width, 0.75).fill(C.line).restore();
  };

  // ── Κεφαλίδα (όπως η ζώνη της ημέρας στην εφαρμογή) ──
  {
    const s = 22;
    const g = doc.linearGradient(PAGE.m, y, PAGE.m + s, y + s);
    g.stop(0, '#2d6b78').stop(1, '#163a43');
    doc.save().roundedRect(PAGE.m, y, s, s, 5).fill(g).restore();
    doc
      .save()
      .translate(PAGE.m + s / 2, y + s * 0.52)
      .scale((s / 24) * 0.78)
      .translate(-12.5, -12.9)
      .path(LOGO_ALPHA)
      .lineWidth(1.75)
      .lineCap('round')
      .lineJoin('round')
      .stroke(C.cream)
      .restore();
    doc.font('Manrope').fontSize(12).fillColor(C.ink).text('Ακόλουθος', PAGE.m + s + 8, y + 4, { lineBreak: false });
    y += s + 22;
    write(service.title, PAGE.m, 'Manrope', 24, C.ink, W, 2);
    y += 4;
    write(day, PAGE.m, 'Inter-Bold', 11, C.brand, W);
    if (opts.servedOn) write(opts.servedOn, PAGE.m, 'Inter-Italic', 10, C.inkSoft, W);
    if (commemorations.length) write(commemorations.join(' · '), PAGE.m, 'Inter', 10.5, C.inkSoft, W);
    for (const n of service.notes) {
      y += 12;
      const h = height(n, 'Inter', 9.5, W - 24) + 16;
      doc.save().roundedRect(PAGE.m, y, W, h, 10).fill(C.tint).restore();
      doc.font('Inter').fontSize(9.5).fillColor(C.ink).text(n, PAGE.m + 12, y + 8, { width: W - 24, lineGap: GAP });
      y += h;
    }
  }

  // ── Κομμάτια ──
  /** Το σήμα ρόλου (16×16) στο κέντρο της πρώτης γραμμής: στα σταθερά κείμενα και στις στροφές των μεταβλητών. */
  const roleMark = (role: Role, x: number, lineTop: number) => {
    const r = ROLE[role];
    doc.font('Inter').fontSize(BODY);
    const line = doc.currentLineHeight(true) + GAP;
    const top = lineTop + (line - 16) / 2 - 2;
    doc.save().roundedRect(x, top, 16, 16, 4).fill(r.fill).restore();
    doc.font('Inter-Bold').fontSize(8.5).fillColor(r.color).text(r.letter, x, top + 3, { width: 16, align: 'center', lineBreak: false });
  };
  const text = (b: Extract<Block, { kind: 'text' }>, continued = false) => {
    const t = sub(b.text);
    const x = PAGE.m + 28;
    const w = W - 28;
    // Η φράση της οδηγίας (π.χ. όπου κάνουμε το σταυρό) στο χρώμα της οδηγίας, όπως στην εφαρμογή.
    let lines = layoutLines(t, w, b.tip?.mark);
    // Ο ήχος (π.χ. το «Δόξα» πριν από Δοξαστικό): δίπλα στην τελευταία σειρά, όπως στην εφαρμογή. Αν δε χωρά, από κάτω.
    if (b.tone) {
      doc.font('Inter-Italic').fontSize(8.5);
      const tone = { text: b.tone, font: 'Inter-Italic', size: 8.5, color: C.brand, dy: 1.5 };
      const last = lines[lines.length - 1];
      const lastW = last ? lineWidth(last) : 0;
      doc.font('Inter-Italic').fontSize(8.5);
      if (last && lastW + 8 + doc.widthOfString(b.tone) <= w) last.push({ ...tone, dx: 8 });
      else lines.push([tone]);
    }
    const lh = lineH();
    ensure(Math.min(lines.length * lh, 80) + 8);
    if (b.role && !continued) roleMark(b.role, PAGE.m, y);
    // Μεγάλο κείμενο: όσες γραμμές χωρούν, και οι υπόλοιπες στην επόμενη σελίδα.
    for (;;) {
      const n = fitLines(lines.length, bottom - y, lh);
      drawLines(lines.slice(0, n), x, y);
      y += n * lh;
      lines = lines.slice(n);
      if (!lines.length) break;
      newPage();
    }
    y += 7;
  };

  /** Σύντομη τυπική διάταξη χωρίς τελεία: υπότιτλος. */
  const isHeading = (t: string) => t.length <= 40 && !loose(/[.·;!…]$/).test(t.trim());

  /** Ύψος που χρειάζεται για να αρχίσει το κομμάτι i (χωρίς την οδηγία του). Ο υπότιτλος μετρά μαζί με ό,τι ακολουθεί. */
  const startH = (blocks: Block[], i: number): number => {
    const b = blocks[i];
    if (!b) return 0;
    if (b.kind === 'text') return Math.min(height(sub(b.text), 'Inter', BODY, W - 28), 80) + 8;
    if (b.kind === 'var') {
      const items = varItems(b);
      let n = 0;
      while (n < items.length - 1 && items[n]!.keep) n++;
      return 4 + 2 * PAD + items.slice(0, n + 1).reduce((h, it) => h + (it.split && it.h > CARD_MAX ? 80 : it.h), 0);
    }
    if (b.kind !== 'rubric') return leadH(blocks, i + 1);
    const t = sub(b.text);
    const gap = i === 0 ? 4 : 26;
    if (isHeading(t)) return gap + subtitleH(t, W) + 6 + leadH(blocks, i + 1);
    if (isDoxaHeading(t)) {
      const split = splitDoxaHeading(t);
      const said = gap + height(split ? split.said : t, 'Inter', BODY, W) + 8;
      return split?.title ? said + subtitleH(split.title, W) + 6 + leadH(blocks, i + 1) : said;
    }
    return 4 + height(t, 'Inter-Italic', 9.5, W - 24) + 14;
  };
  /** Το ίδιο, μαζί με την οδηγία που προηγείται. */
  const leadH = (blocks: Block[], i: number): number => {
    const tip = blocks[i]?.tip;
    return (tip ? tipLayout(tip.text, PAGE.m, W).h + 30 : 0) + startH(blocks, i);
  };
  /** Χώρος για κομμάτια που μένουν μαζί (το πολύ μία σελίδα). */
  const ensureTogether = (h: number) => ensure(Math.min(h, bottom - PAGE.m));

  const rubric = (b: Extract<Block, { kind: 'rubric' }>, blocks: Block[], i: number) => {
    const t = sub(b.text);
    const first = i === 0;
    if (isHeading(t)) {
      ensureTogether(startH(blocks, i));
      // Υπότιτλος (όπως στην εφαρμογή): πεζά έντονα σε petrol, χωρίς γραμμή. Μεγάλο κενό από το προηγούμενο κείμενο.
      y += first ? 4 : 26;
      subtitle(t, PAGE.m, y, W);
      y += subtitleH(t, W) + 6;
      return;
    }
    // «Δόξα… Και νυν…» (και «… Θεοτοκίο»): όπως στα μεταβλητά, κείμενο που λέγεται και ο τίτλος από κάτω, όχι κουτί.
    if (isDoxaHeading(t)) {
      const split = splitDoxaHeading(t);
      const said = split ? split.said : t;
      const title = split?.title ?? '';
      ensureTogether(startH(blocks, i));
      y += first ? 4 : 26;
      drawMarked(said, PAGE.m, y, W, 'Inter', BODY, C.ink, DOXA_MARK, 'Inter-Bold');
      y += height(said, 'Inter', BODY, W) + (title ? 8 : 6);
      if (title) {
        subtitle(title, PAGE.m, y, W);
        y += subtitleH(title, W) + 6;
      }
      return;
    }
    const h = height(t, 'Inter-Italic', 9.5, W - 24) + 14;
    ensure(h);
    y += 4;
    doc.save().roundedRect(PAGE.m, y, W, h, 8).fill(C.paper2).restore();
    doc.font('Inter-Italic').fontSize(9.5).fillColor(C.brand).text(t, PAGE.m + 12, y + 7, { width: W - 24, lineGap: GAP });
    y += h + 10;
  };

  /** Οδηγία για τους πιστούς: μπλοκ στο κέντρο, κείμενο αριστερά, λάμπα δίπλα στην πρώτη γραμμή (όπως στην εφαρμογή). */
  const tipLine = (t: string) => {
    const { h, draw } = tipLayout(t, PAGE.m, W);
    // Περισσότερο κενό από πάνω: η οδηγία αφορά το κομμάτι που ακολουθεί.
    ensure(h + 32);
    y += 22;
    draw(y);
    y += h + 8;
  };

  /** Μέτρηση και σχεδίαση μιας οδηγίας (ύψος χωρίς κενά): απαλό σήμα 16×16 με τη λάμπα, κείμενο σε ανοιχτό petrol. */
  function tipLayout(t: string, x0: number, width: number): { h: number; draw: (top: number) => void } {
    // Μπλοκ στο κέντρο, κείμενο στοιχισμένο αριστερά, η λάμπα μόνο δίπλα στην πρώτη γραμμή (όπως στην εφαρμογή).
    const ICON = 10;
    const GAP_ICON = 6;
    doc.font('Inter-Bold').fontSize(9.5);
    const max = Math.min(width - 40, 320) - ICON - GAP_ICON;
    // Οι γραμμές σπάνε εδώ και γράφονται μία-μία: το πλαίσιο έχει ακριβώς το πλάτος της μεγαλύτερης γραμμής.
    const lines: string[] = [];
    for (const word of t.split(/\s+/)) {
      const cur = lines[lines.length - 1];
      if (cur !== undefined && doc.widthOfString(`${cur} ${word}`) <= max) lines[lines.length - 1] = `${cur} ${word}`;
      else lines.push(word);
    }
    const tw = Math.max(...lines.map((l) => doc.widthOfString(l)));
    const lh = doc.currentLineHeight() + GAP;
    const th = lines.length * lh - GAP;
    // Πλαίσιο (όπως στην εφαρμογή): λευκό, με το περίγραμμα των μεταβλητών, εσωτερικό κενό 12×6.
    const PX = 12;
    const PY = 6;
    const bw = ICON + GAP_ICON + tw + 2 * PX;
    const bx = x0 + (width - bw) / 2;
    const h = th + 2 * PY;
    const draw = (top: number) => {
      doc.save().roundedRect(bx, top, bw, h, 8).lineWidth(0.75).fillAndStroke(C.card, '#c3d6d8').restore();
      doc.save().translate(bx + PX, top + PY + 1).scale(ICON / 256).path(LIGHTBULB).fill(C.brandSoft).restore();
      doc.font('Inter-Bold').fontSize(9.5).fillColor(C.brandSoft);
      lines.forEach((l, i) => doc.text(l, bx + PX + ICON + GAP_ICON, top + PY + i * lh, { lineBreak: false }));
    };
    return { h, draw };
  }

  /** Εσωτερικό κενό της κάρτας των μεταβλητών. */
  const PAD = 14;
  // after: το κενό κάτω από το κομμάτι (δεν μετρά στο τελευταίο της κάρτας: ίδιο κενό πάνω και κάτω).
  // keep: ετικέτα ή υπότιτλος, που μένει στην ίδια σελίδα με το επόμενο κομμάτι.
  // split: κείμενο μεγαλύτερο από μία σελίδα, που σπάει σε όσες γραμμές χωρούν στο ύψος space και στις υπόλοιπες.
  type Item = { h: number; after?: number; keep?: boolean; draw: (top: number) => void; split?: (space: number) => [Item, Item] | null };
  /** Το ύψος που χωρά μια κάρτα σε μια ολόκληρη σελίδα. */
  const CARD_MAX = bottom - PAGE.m - 2 * PAD;

  /** Τα κομμάτια ενός μεταβλητού, με το ύψος τους. */
  const varItems = (b: Extract<Block, { kind: 'var' }>): Item[] => {
    const pad = PAD;
    const iw = W - 2 * pad;
    const items: Item[] = [];
    // Μία σειρά, όπως στην εφαρμογή: η ετικέτα (και ο ήχος) αριστερά, το βιβλίο δεξιά (κομμένο με «…» αν δε χωρά).
    items.push({
      h: 22,
      keep: true,
      draw: (top) => {
        const x = PAGE.m + pad;
        const w = badge(b.label, x, top, C.tint, C.brand, 8);
        let used = w;
        if (b.tone) {
          doc.font('Inter').fontSize(8.5).fillColor(C.inkSoft).text(b.tone, x + w + 8, top + 3.2, { lineBreak: false });
          used += 8 + doc.widthOfString(b.tone);
        }
        const room = iw - used - 16;
        let book = b.ref.book ? [b.ref.book, ...b.ref.path].join(' · ') : '';
        doc.font('Inter').fontSize(8);
        if (doc.widthOfString(book) > room) {
          while (book.length > 1 && doc.widthOfString(`${book}…`) > room) book = book.slice(0, -1);
          book = `${book.trimEnd()}…`;
        }
        doc.fillColor(C.inkSoft).text(book, x + iw - doc.widthOfString(book), top + 3.6, { lineBreak: false });
      },
    });
    const lines = b.text ? sub(b.text).split('\n') : [];
    const para = (t: string, font = 'Inter', size = BODY, color = C.ink, after = 5): Item => ({
      h: height(t, font, size, iw) + after,
      after,
      draw: (top: number) => drawMarked(t, PAGE.m + pad, top, iw, font, size, color, DOXA_MARK, 'Inter-Bold'),
    });
    // Η στροφή: το σήμα του ρόλου αριστερά και το κείμενο μετά από αυτό (όπως τα σταθερά κείμενα). Ίδιος ομιλητής με την
    // προηγούμενη στροφή: χωρίς σήμα. Η πρώτη στροφή έχει πάντα σήμα, και ένας υπότιτλος (π.χ. «Δόξα…») ξεκινά από την αρχή.
    let prev: Role | undefined;
    const stanza = (t: string, role: Role | undefined, markRe: RegExp = DOXA_MARK) => {
      const mark = !!role && role !== prev;
      prev = role;
      const x = PAGE.m + pad + 28;
      const w = iw - 28;
      const lh = lineH();
      const item = (lines: Line[], first: boolean): Item => ({
        h: lines.length * lh + 5,
        after: 5,
        draw: (top) => {
          if (mark && first) roleMark(role!, PAGE.m + pad, top);
          drawLines(lines, x, top);
        },
        split: (space) => {
          const n = fitLines(lines.length, space, lh);
          return n < 3 || n >= lines.length ? null : [item(lines.slice(0, n), first), item(lines.slice(n), false)];
        },
      });
      return item(layoutLines(t, w, markRe), true);
    };
    if (lines.length) {
      lines.forEach((l, i) => {
        const labelled = /^\[\[(.+?)\]\]\s*([\s\S]*)$/.exec(l);
        if (labelled) {
          prev = undefined;
          const head = labelled[1] ?? '';
          // Υπότιτλος «Δόξα…»: η οδηγία του σταυρού πριν από αυτόν, μετά τη γραμμή (όπως στην εφαρμογή).
          const tl = isDoxaHeading(head) ? tipLayout(DOXA_TIP.text, PAGE.m + pad, iw) : null;
          const tipH = tl ? tl.h + 14 : 0;
          // «Δόξα… Και νυν… Σταυροθεοτοκίο»: το «Δόξα… Και νυν…» λέγεται (κείμενο), μόνο το υπόλοιπο είναι τίτλος.
          const split = splitDoxaHeading(head);
          const saidH = split ? height(split.said, 'Inter', BODY, iw) + (split.title ? 8 : 0) : 0;
          const title = split ? split.title : head;
          const titleH = title ? subtitleH(title, iw) : 0;
          items.push({
            h: (i > 0 ? 22 : 2) + tipH + saidH + titleH + 4,
            keep: true,
            draw: (top) => {
              let t = top;
              t += i > 0 ? 22 : 2;
              if (tl) {
                tl.draw(t + 4);
                t += tipH;
              }
              if (split) {
                drawMarked(split.said, PAGE.m + pad, t, iw, 'Inter', BODY, C.ink, DOXA_MARK, 'Inter-Bold');
                t += saidH;
              }
              if (title) subtitle(title, PAGE.m + pad, t, iw);
            },
          });
          if (labelled[2]) items.push(stanza(labelled[2], b.role));
        } else if (l.startsWith('Στίχ. ')) items.push(stanza(l.slice(6), 'St'));
        else {
          // Οδηγία μέσα στην κάρτα (π.χ. ο σταυρός στο «Δόξα Πατρί…» της Δοξολογίας), όπως στην εφαρμογή.
          const tip = i > 0 ? lineTip(l) : null;
          if (tip) {
            const tl = tipLayout(tip.text, PAGE.m + pad, iw);
            items.push({ h: tl.h + 18, draw: (top) => tl.draw(top + 12) });
          }
          items.push(stanza(l, b.role, tip?.mark));
        }
      });
    } else {
      items.push(
        para(
          b.needsChurch ? 'Δεν έχει επιλεγεί ναός. Εδώ λέγεται το απολυτίκιο του Ναού.' : 'Το κείμενο δεν υπάρχει ακόμη στην εφαρμογή. Δείτε το στο βιβλίο, στο σημείο που δείχνει η παραπομπή.',
          'Inter-Italic',
          9.5,
          C.inkSoft,
        ),
      );
    }
    if (b.note) items.push(para(b.note, 'Inter-Italic', 8, C.brand, 0));
    return items;
  };

  /** Μεταβλητό: λευκό στρογγυλεμένο πλαίσιο. Αν δεν χωρά, συνεχίζει σε νέο πλαίσιο στην επόμενη σελίδα. */
  const variable = (b: Extract<Block, { kind: 'var' }>) => {
    const pad = PAD;
    const items = varItems(b);
    y += 4;
    let i = 0;
    while (i < items.length) {
      // Πόσα κομμάτια χωρούν σε αυτή τη σελίδα (τουλάχιστον ένα, σε καινούργια σελίδα).
      let h = pad;
      let j = i;
      while (j < items.length && y + h + items[j]!.h - (items[j]!.after ?? 0) + pad <= bottom) h += items[j++]!.h;
      // Κείμενο μεγαλύτερο από μία σελίδα (π.χ. μεγάλο Ευαγγέλιο): αρχίζει εδώ και συνεχίζει στην επόμενη.
      const long = items[j];
      const parts = long?.split && long.h > CARD_MAX ? long.split(bottom - y - h - pad) : null;
      if (parts) {
        items.splice(j, 1, ...parts);
        h += items[j++]!.h;
      }
      // Η ετικέτα και οι υπότιτλοι όχι στο τέλος της σελίδας: μαζί με την επόμενη στροφή στην επόμενη.
      if (j < items.length) {
        let k = j;
        while (k > i && items[k - 1]!.keep) k--;
        // (Αν δε μένει τίποτε άλλο και είμαστε ήδη στην αρχή σελίδας, γράφονται όπως είναι.)
        if (k > i || y > PAGE.m + 5) {
          while (j > k) h -= items[--j]!.h;
        }
      }
      if (j === i) {
        if (y > PAGE.m + 5) {
          newPage();
          continue;
        }
        h += items[j++]!.h;
      }
      // Το κενό του τελευταίου κομματιού δεν μετρά: ίδιο κενό (pad) πάνω και κάτω.
      h += pad - (items[j - 1]!.after ?? 0);
      doc.save().roundedRect(PAGE.m, y, W, h, 12).fillAndStroke(C.card, C.tintLine).restore();
      let t = y + pad;
      for (let k = i; k < j; k++) {
        items[k]!.draw(t);
        t += items[k]!.h;
      }
      y += h;
      i = j;
      if (i < items.length) newPage();
    }
    y += 12;
  };

  service.sections.forEach((s, si) => {
    // Τίτλος ενότητας: στην ίδια σελίδα με την αρχή του κειμένου του.
    const gap = si === 0 ? 24 : 40;
    ensureTogether(gap + height(s.title, 'Manrope', 15, W, 2) + 20 + leadH(s.blocks, 0));
    y += gap;
    // Τίτλος ενότητας στο κέντρο, με περισσότερο κενό από κάτω (όπως στην εφαρμογή).
    doc.font('Manrope').fontSize(15).fillColor(C.ink).text(s.title, PAGE.m, y, { width: W, lineGap: 2, align: 'center' });
    y += height(s.title, 'Manrope', 15, W, 2) + 20;
    s.blocks.forEach((b, bi) => {
      // Η οδηγία πάντα πριν από το κομμάτι (και πριν από τυπική διάταξη, π.χ. «Δόξα… Και νυν…»).
      if (b.tip) {
        ensureTogether(leadH(s.blocks, bi));
        tipLine(b.tip.text);
      }
      // Ίδιος ομιλητής με το προηγούμενο: χωρίς σήμα (όπως στην εφαρμογή).
      if (b.kind === 'text') text(b, sameSpeaker(s.blocks[bi - 1], b));
      else if (b.kind === 'rubric') rubric(b, s.blocks, bi);
      // (Η επιλογή, π.χ. «Με/Χωρίς αρτοκλασία», δεν τυπώνεται: τυπώνεται ό,τι διάλεξε ο χρήστης.)
      else if (b.kind === 'var') variable(b);
    });
  });

  // ── Υποσέλιδο σε κάθε σελίδα: ακολουθία και ημέρα, akolouthos.gr · σελίδα ──
  doc.off?.('pageAdded', paint);
  const range = doc.bufferedPageRange();
  for (let p = range.start; p < range.start + range.count; p++) {
    doc.switchToPage(p);
    const fy = PAGE.h - 34;
    fadeLine(PAGE.m, fy - 10, W);
    doc.font('Inter').fontSize(7.5).fillColor(C.inkSoft);
    doc.text(`${service.title} · ${day}`, PAGE.m, fy, { lineBreak: false });
    const right = `akolouthos.gr · ${p - range.start + 1} / ${range.count}`;
    doc.text(right, PAGE.w - PAGE.m - doc.widthOfString(right), fy, { lineBreak: false });
  }
}

/** Ρυθμίσεις του εγγράφου για το PDFDocument. */
export const PDF_OPTIONS = {
  size: 'A4',
  margins: { top: PAGE.m, bottom: 0, left: PAGE.m, right: PAGE.m },
  bufferPages: true,
  info: { Author: 'Ακόλουθος', Creator: 'akolouthos.gr' },
};
