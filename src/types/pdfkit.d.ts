// PDFKit (browser build μέσω του πεδίου exports): ο κώδικας το χειρίζεται ως any (βλ. pdf-doc.ts).
declare module 'pdfkit' {
  const PDFDocument: any;
  export default PDFDocument;
}
