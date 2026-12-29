import { describe, expect, it } from 'vitest';
import { buildDay, buildService, forDisplay } from '../typikon';
import { formatLong, servedOnText } from '../calendar';
import { PDF_OPTIONS, pdfFileName, printable, renderServicePdf } from './pdf-doc';

// (Οι μονάδες του Node φορτώνονται δυναμικά: το tsconfig της εφαρμογής δεν έχει τύπους Node.)
type Req = ((id: string) => any) & { resolve: (id: string) => string };
const nodeImport = (id: string) => import(/* @vite-ignore */ id);

/** Τίτλοι (Manrope) που γράφτηκαν τελευταίοι σε μια σελίδα, και κείμενα που πέφτουν πάνω στο υποσέλιδο. */
function layoutErrors(doc: any, render: () => void): string[] {
  let font = '';
  let size = 0;
  let last = { font: '', text: '' };
  const errors: string[] = [];
  const setSize = doc.fontSize.bind(doc);
  const setFont = doc.font.bind(doc);
  const write = doc.text.bind(doc);
  doc.font = (f: string, ...a: unknown[]) => ((font = f), setFont(f, ...a));
  doc.fontSize = (n: number) => ((size = n), setSize(n));
  doc.text = (t: string, x: any, top: any, o: any) => {
    last = { font, text: t };
    write(t, x, top, o);
    // (7,5: το ίδιο το υποσέλιδο, που αρχίζει 44 στιγμές από το τέλος της σελίδας.)
    const end = o?.lineBreak === false ? top + doc.currentLineHeight() : doc.y;
    if (size !== 7.5 && end > doc.page.height - 44) errors.push(`υποσέλιδο: ${t.slice(0, 60)}`);
    return doc;
  };
  doc.on('pageAdded', () => last.font === 'Manrope' && errors.push(`μόνος τίτλος: ${last.text}`));
  render();
  return errors;
}

describe('PDF ακολουθίας', () => {
  it('γράφει μόνο χαρακτήρες που έχουν οι γραμματοσειρές του', () => {
    expect(printable('Ωδή \u03da΄')).toBe('Ωδή ΣΤ΄');
    expect(printable('ἐν ἔτει ͵αχ\u03deδ΄ (1694),')).toBe('ἐν ἔτει 1694,');
  });

  it('οι τίτλοι είναι μονοτονικοί (η Manrope δεν έχει πολυτονικά)', () => {
    // Κυριακή, και Καθαρά Δευτέρα (Μέγα Απόδειπνο).
    for (const day of [new Date(2026, 11, 6), new Date(2027, 2, 15)]) {
      const ctx = buildDay(day);
      for (const id of ['vespers', 'matins', 'liturgy', 'compline', 'paraklesis'] as const) {
        const service = buildService(id, ctx);
        for (const title of [service.title, ...service.sections.map((s) => s.title)]) expect(title).not.toMatch(/[\u1f00-\u1fff]/);
      }
    }
  }, 60_000);

  // Ίδιος δρόμος με την εφαρμογή (lib/pdf.ts): browser build του PDFKit, γραμματοσειρές ως ArrayBuffer, Inter προεπιλογή.
  it('φτιάχνει έγκυρο PDF με ελληνικά (Εσπερινός με ρόλους, τυπικά και μεταβλητά)', async () => {
    const { createRequire } = (await nodeImport('node:module')) as { createRequire: (u: string) => Req };
    const { readFileSync } = (await nodeImport('node:fs')) as { readFileSync: (p: string) => Uint8Array };
    const { pathToFileURL } = (await nodeImport('node:url')) as { pathToFileURL: (p: string) => { href: string } };
    const require = createRequire(import.meta.url);
    const font = (p: string) => {
      const b = readFileSync(require.resolve(`@expo-google-fonts/${p}`));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
    };
    const browserBuild = require.resolve('pdfkit').replace(/pdfkit\.js$/, 'pdfkit.browser.mjs');
    const { default: PDFDocument } = await nodeImport(pathToFileURL(browserBuild).href);
    const regular = font('inter/400Regular/Inter_400Regular.ttf');
    const ctx = buildDay(new Date(2026, 11, 6));
    const input = { service: forDisplay(buildService('vespers', ctx)), day: formatLong(ctx.date), servedOn: servedOnText('vespers', ctx.date), commemorations: ctx.commemorations };
    const doc = new PDFDocument({ ...PDF_OPTIONS, font: regular });
    doc.registerFont('Inter', regular);
    doc.registerFont('Inter-Italic', font('inter/400Regular_Italic/Inter_400Regular_Italic.ttf'));
    doc.registerFont('Inter-Bold', font('inter/600SemiBold/Inter_600SemiBold.ttf'));
    doc.registerFont('Manrope', font('manrope/700Bold/Manrope_700Bold.ttf'));
    const chunks: Uint8Array[] = [];
    doc.on('data', (c: Uint8Array) => chunks.push(c));
    const done = new Promise<void>((r) => doc.on('end', () => r()));
    const errors = layoutErrors(doc, () => renderServicePdf(doc, input));
    doc.end();
    await done;
    expect(errors).toEqual([]);
    const size = chunks.reduce((n, c) => n + c.length, 0);
    const buf = new Uint8Array(size);
    let o = 0;
    for (const c of chunks) {
      buf.set(c, o);
      o += c.length;
    }
    // Για οπτικό έλεγχο: PDF_OUT=διαδρομή npx vitest run src/lib/pdf-doc.test.ts (γράφεται πριν από τους ελέγχους).
    const out = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.PDF_OUT;
    if (out) {
      const { writeFileSync } = (await nodeImport('node:fs')) as { writeFileSync: (p: string, b: Uint8Array) => void };
      writeFileSync(out, buf);
    }
    expect(new TextDecoder().decode(buf.subarray(0, 5))).toBe('%PDF-');
    expect(size).toBeGreaterThan(20_000);
    expect(pdfFileName(input)).toBe('Μέγας Εσπερινός, Κυριακή 6 Δεκεμβρίου 2026.pdf');
  }, 60_000);
});
