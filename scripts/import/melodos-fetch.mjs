// Κατεβάζει τα PDF κειμένου («Κειμ») του melodos.com για αγίους του ελληνικού εορτολογίου που λείπουν
// από το Μηναίο της πηγής μας, και εξάγει το κείμενο (pdftotext -raw) στο .cache/melodos.
// Χρήση: node scripts/import/melodos-fetch.mjs
import { existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const BASE = 'https://melodos.com/bibliothiki/wp-content/uploads/';
export const MELODOS = [
  { key: '11-11', file: 'orthros-1111', path: '2018/09/11-11-2024-Όρθρος-Αγίου-Μηνά-Κειμ.pdf' },
  { key: '10-03', file: 'orthros-1003', path: '2018/09/03-10-2024-Ορθρος-Αγίου-Διονυσίου-του-Αρεοπαγείτου-Κειμ.pdf' },
  { key: '08-24', file: 'orthros-0824', path: '2018/09/24-08-2026-Όρθρος-Αγίου-Κοσμά-του-Αιτωλού-Κειμ.pdf' },
  { key: '07-20', file: 'orthros-0720', path: '2018/09/20-07-2024-Όρθρος-Προφήτου-Ηλιού-Κειμ.pdf' },
  { key: '11-09', file: 'orthros-1109', path: '2018/09/09-11-2026-Ορθρος-Αγίου-Νεκταρίου.pdf' },
];

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('melodos-fetch.mjs')) {
  mkdirSync('.cache/melodos', { recursive: true });
  for (const m of MELODOS) {
    const pdf = `.cache/melodos/${m.file}.pdf`;
    if (!existsSync(pdf)) {
      const res = await fetch(BASE + encodeURI(m.path), { headers: { 'User-Agent': 'analogio-import (liturgical texts)' } });
      if (!res.ok) {
        console.log(`${m.key}: HTTP ${res.status}`);
        continue;
      }
      writeFileSync(pdf, Buffer.from(await res.arrayBuffer()));
    }
    execFileSync('pdftotext', ['-raw', '-enc', 'UTF-8', pdf, `.cache/melodos/${m.file}.raw.txt`]);
    console.log(`${m.key}: εντάξει`);
  }
}
