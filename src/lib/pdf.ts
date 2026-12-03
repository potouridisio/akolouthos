// PDF μιας ακολουθίας, φτιαγμένο από την εφαρμογή με PDFKit (όχι εκτύπωση του browser), με την εμφάνιση της σελίδας.
// Φορτώνεται μόνο όταν ζητηθεί (import()), ώστε να μη βαραίνει την εφαρμογή.
import PDFDocument from 'pdfkit';
import interRegular from '@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf?url';
import interItalic from '@expo-google-fonts/inter/400Regular_Italic/Inter_400Regular_Italic.ttf?url';
import interSemi from '@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf?url';
import manropeBold from '@expo-google-fonts/manrope/700Bold/Manrope_700Bold.ttf?url';
import { PDF_OPTIONS, pdfFileName, renderServicePdf, type ServicePdfInput } from './pdf-doc';

let fonts: Promise<ArrayBuffer[]> | null = null;
const loadFonts = () => (fonts ??= Promise.all([interRegular, interItalic, interSemi, manropeBold].map(async (u) => (await fetch(u)).arrayBuffer())));

/** Φτιάχνει και κατεβάζει το PDF της ακολουθίας («Όρθρος · Τρίτη 1 Δεκεμβρίου 2026.pdf»). */
export async function downloadServicePdf(opts: ServicePdfInput) {
  const [regular, italic, bold, manrope] = await loadFonts();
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
  const url = URL.createObjectURL(new Blob(chunks as BlobPart[], { type: 'application/pdf' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = pdfFileName(opts);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
