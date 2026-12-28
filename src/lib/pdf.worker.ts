// Το χτίσιμο του PDF μιας ακολουθίας με PDFKit, σε Web Worker: κρατά ώρα, και στο νήμα της σελίδας την πάγωνε (και το εικονίδιο
// φόρτωσης έμενε ακίνητο). Ο worker μένει ανοιχτός, με τις γραμματοσειρές στη μνήμη για την επόμενη λήψη.
import PDFDocument from 'pdfkit';
import interRegular from '@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf?url';
import interItalic from '@expo-google-fonts/inter/400Regular_Italic/Inter_400Regular_Italic.ttf?url';
import interSemi from '@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf?url';
import manropeBold from '@expo-google-fonts/manrope/700Bold/Manrope_700Bold.ttf?url';
import { PDF_OPTIONS, renderServicePdf, type ServicePdfInput } from './pdf-doc';

/** Η απάντηση: το αρχείο, ή null αν κάτι απέτυχε. */
export type PdfReply = Blob | null;

const loadFonts = () =>
  Promise.all(
    [interRegular, interItalic, interSemi, manropeBold].map(async (u) => {
      const r = await fetch(u);
      if (!r.ok) throw new Error(`Γραμματοσειρά: ${r.status}`);
      return r.arrayBuffer();
    }),
  );
let fonts: Promise<ArrayBuffer[]> | null = null;

async function build(opts: ServicePdfInput): Promise<Blob> {
  // (Αποτυχία δικτύου: δεν κρατιέται, η επόμενη λήψη ξαναδοκιμάζει.)
  fonts ??= loadFonts().catch((e: unknown) => {
    fonts = null;
    throw e;
  });
  const [regular, italic, bold, manrope] = await fonts;
  // Η Inter ως προεπιλογή: το browser build του PDFKit δεν έχει τη Helvetica, που ζητά αλλιώς στην αρχή.
  const doc = new PDFDocument({ ...PDF_OPTIONS, font: regular, info: { ...PDF_OPTIONS.info, Title: `${opts.service.title} · ${opts.day}` } });
  doc.registerFont('Inter', regular);
  doc.registerFont('Inter-Italic', italic);
  doc.registerFont('Inter-Bold', bold);
  doc.registerFont('Manrope', manrope);
  const chunks: Uint8Array[] = [];
  doc.on('data', (c: Uint8Array) => chunks.push(c));
  const done = new Promise<void>((resolve) => doc.on('end', () => resolve()));
  renderServicePdf(doc, opts);
  doc.end();
  await done;
  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}

self.onmessage = async (e: MessageEvent<ServicePdfInput>) => {
  let reply: PdfReply = null;
  try {
    reply = await build(e.data);
  } catch (err) {
    console.error(err);
  }
  self.postMessage(reply);
};
