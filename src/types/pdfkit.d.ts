// Το standalone build του PDFKit για browser (χωρίς τύπους): ο κώδικας το χειρίζεται ως any (βλ. pdfDoc.ts).
declare module 'pdfkit/js/pdfkit.standalone' {
  const PDFDocument: any;
  export default PDFDocument;
}
