import { describe, expect, it } from 'vitest';
import { buildDay, buildService } from '../typikon';
import { formatLong } from '../calendar';
import { PDF_OPTIONS, pdfFileName, renderServicePdf } from './pdfDoc';

// (Οι μονάδες του Node φορτώνονται δυναμικά: το tsconfig της εφαρμογής δεν έχει τύπους Node.)
type Req = ((id: string) => any) & { resolve: (id: string) => string };
const nodeImport = (id: string) => import(/* @vite-ignore */ id);

describe('PDF ακολουθίας', () => {
  it('φτιάχνει έγκυρο PDF με ελληνικά (Εσπερινός με ρόλους, τυπικά και μεταβλητά)', async () => {
    const { createRequire } = (await nodeImport('node:module')) as { createRequire: (u: string) => Req };
    const require = createRequire(import.meta.url);
    const font = (p: string) => require.resolve(`@expo-google-fonts/${p}`);
    const PDFDocument = require('pdfkit');
    const ctx = buildDay(new Date(2026, 11, 6));
    const input = { service: buildService('vespers', ctx), day: formatLong(ctx.date), commemorations: ctx.commemorations, episkopos: 'Μητροπολίτου ημών (του δείνος)' };
    const doc = new PDFDocument(PDF_OPTIONS);
    doc.registerFont('Inter', font('inter/400Regular/Inter_400Regular.ttf'));
    doc.registerFont('Inter-Italic', font('inter/400Regular_Italic/Inter_400Regular_Italic.ttf'));
    doc.registerFont('Inter-Bold', font('inter/600SemiBold/Inter_600SemiBold.ttf'));
    doc.registerFont('Manrope', font('manrope/700Bold/Manrope_700Bold.ttf'));
    const chunks: Uint8Array[] = [];
    doc.on('data', (c: Uint8Array) => chunks.push(c));
    const done = new Promise<void>((r) => doc.on('end', () => r()));
    renderServicePdf(doc, input);
    doc.end();
    await done;
    const size = chunks.reduce((n, c) => n + c.length, 0);
    const buf = new Uint8Array(size);
    let o = 0;
    for (const c of chunks) {
      buf.set(c, o);
      o += c.length;
    }
    expect(new TextDecoder().decode(buf.subarray(0, 5))).toBe('%PDF-');
    expect(size).toBeGreaterThan(20_000);
    expect(pdfFileName(input)).toBe('Μέγας Εσπερινός · Κυριακή 6 Δεκεμβρίου 2026.pdf');
    // Για οπτικό έλεγχο: PDF_OUT=διαδρομή npx vitest run src/lib/pdfDoc.test.ts
    const out = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.PDF_OUT;
    if (out) {
      const { writeFileSync } = (await nodeImport('node:fs')) as { writeFileSync: (p: string, b: Uint8Array) => void };
      writeFileSync(out, buf);
    }
  }, 60_000);
});
