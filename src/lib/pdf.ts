// PDF μιας ακολουθίας, φτιαγμένο από την εφαρμογή (όχι εκτύπωση του browser), με την εμφάνιση της σελίδας.
// Φορτώνεται μόνο όταν ζητηθεί (import()), ώστε να μη βαραίνει την εφαρμογή. Χτίζεται στο παρασκήνιο (pdf.worker.ts).
import { pdfFileName, type ServicePdfInput } from './pdf-doc';
import type { PdfReply } from './pdf.worker';
import { saveFile } from './native';

let worker: Worker | null = null;

/** Μία λήψη τη φορά (το κουμπί είναι κλειδωμένο ώσπου να τελειώσει). */
const buildPdf = (opts: ServicePdfInput) =>
  new Promise<Blob>((resolve, reject) => {
    const w = (worker ??= new Worker(new URL('./pdf.worker.ts', import.meta.url), { type: 'module' }));
    w.onmessage = (e: MessageEvent<PdfReply>) => (e.data ? resolve(e.data) : reject(new Error('PDF')));
    // (Δε φορτώθηκε ο ίδιος ο worker, π.χ. χωρίς δίκτυο: καινούργιος στην επόμενη λήψη.)
    w.onerror = () => {
      w.terminate();
      worker = null;
      reject(new Error('PDF worker'));
    };
    w.postMessage(opts);
  });

/** Φτιάχνει και κατεβάζει το PDF της ακολουθίας («Όρθρος · Τρίτη 1 Δεκεμβρίου 2026.pdf»). */
export async function downloadServicePdf(opts: ServicePdfInput) {
  const blob = await buildPdf(opts);
  // (Στον browser λήψη, στην εφαρμογή κινητού στις «Λήψεις» ή, σε παλιό Android, μενού κοινοποίησης.)
  return saveFile(blob, pdfFileName(opts));
}
