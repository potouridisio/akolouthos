import { describe, expect, it } from 'vitest';
import type { Service } from '../data/types';
import { r, secret, t, v } from '../data/build';
import { buildDay } from '../typikon';
import { formatLong, servedOnText } from '../calendar';
import { PDF_OPTIONS, pdfFileName, renderServicePdf } from './pdf-doc';

// (Οι μονάδες του Node φορτώνονται δυναμικά: το tsconfig της εφαρμογής δεν έχει τύπους Node.)
type Req = ((id: string) => any) & { resolve: (id: string) => string };
const nodeImport = (id: string) => import(/* @vite-ignore */ id);

describe('PDF ακολουθίας', () => {
  // Ίδιος δρόμος με την εφαρμογή (lib/pdf.ts): browser build του PDFKit, γραμματοσειρές ως ArrayBuffer, Inter προεπιλογή.
  it('φτιάχνει έγκυρο PDF με ελληνικά (ρόλοι, τυπικά, μυστικά και μεταβλητά)', async () => {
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
    // (Δοκιμαστική ακολουθία: όλα τα είδη κομματιών, με ελληνικά και τονισμένα γράμματα.)
    const service: Service = {
      id: 'vespers',
      title: 'Εσπερινός',
      fixedBook: 'Ωρολόγιον',
      notes: ['Σημείωση της ημέρας.'],
      sections: [
        {
          id: 'start',
          title: 'Αρχή',
          blocks: [
            r('Οδηγία για την τάξη της ακολουθίας.'),
            t('Κείμενο του ιερέα, με τόνους και διαλυτικά: ϊ ΰ ά έ ή ί ό ύ ώ.', 'I'),
            t('Κείμενο του χορού. (3)', 'X'),
            secret('Κείμενο που λέγεται μυστικώς.', 'I'),
            v('Απολυτίκιον', { book: 'Μηναίον', path: ['Απολυτίκιον'] }, 'Μεταβλητό κείμενο της ημέρας.', { tone: 'Ήχος δ΄' }),
          ],
        },
      ],
    };
    const input = { service, day: formatLong(ctx.date), servedOn: servedOnText('vespers', ctx.date), commemorations: ctx.commemorations, bishop: 'Μητροπολίτου ημών (του δείνος)' };
    const doc = new PDFDocument({ ...PDF_OPTIONS, font: regular });
    doc.registerFont('Inter', regular);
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
    // Για οπτικό έλεγχο: PDF_OUT=διαδρομή npx vitest run src/lib/pdf-doc.test.ts (γράφεται πριν από τους ελέγχους).
    const out = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.PDF_OUT;
    if (out) {
      const { writeFileSync } = (await nodeImport('node:fs')) as { writeFileSync: (p: string, b: Uint8Array) => void };
      writeFileSync(out, buf);
    }
    expect(new TextDecoder().decode(buf.subarray(0, 5))).toBe('%PDF-');
    expect(size).toBeGreaterThan(5_000);
    expect(pdfFileName(input)).toBe('Εσπερινός · Κυριακή 6 Δεκεμβρίου 2026.pdf');
  }, 60_000);
});
