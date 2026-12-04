// Ενημέρωση των κειμένων από το GOA Digital Chant Stand (dcs.goarch.org): npm run dcs
//   1. κατεβάζει τα ευρετήρια ημερών και τις σελίδες των ακολουθιών (ελληνικά-αγγλικά), από την πρώτη ημέρα της
//      κάλυψης ώσπου το DCS να μην έχει άλλες ημέρες (ό,τι έχει ήδη κατέβει δεν ξανακατεβαίνει),
//   2. βγάζει τη «ροή» κάθε σελίδας (flow.cjs),
//   3. ξαναφτιάχνει το src/data/imported/dcs.json (mkdcs.cjs).
// Η κάλυψη της εφαρμογής (src/lib/coverage.ts) και οι μήνες βγαίνουν από το dcs.json: δεν αλλάζει τίποτε άλλο.
// Τα αρχεία του DCS μένουν στο .cache/dcs (idx, pages, flow), εκτός git.
// Επιλογές: --from YYYY-MM-DD (προεπιλογή 2026-11-01), --to YYYY-MM-DD (προεπιλογή: όσο έχει το DCS).
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CACHE = resolve(HERE, '../../.cache/dcs');
const BASE = 'https://dcs.goarch.org/goa/dcs';
// Οι ακολουθίες που χρησιμοποιούμε: Εσπερινός, Όρθρος, Λειτουργία, Απόδειπνα, Προηγιασμένη, Εσπερινή Λειτουργία,
// Όρθρος Μ. Εβδομάδας, Ώρες (Μεγάλες, του Πάσχα).
const CODES = /^(ve|ma|li|co[0-9]?|pl1|vl|em|h13)$/;
// Τόσες συνεχόμενες ημέρες χωρίς ευρετήριο: το DCS τελειώνει εκεί.
const END_GAP = 7;

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const iso = (d) => d.toISOString().slice(0, 10);
const nextDay = (s) => {
  const d = new Date(`${s}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return iso(d);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const has = (f) => existsSync(f) && statSync(f).size > 0;

for (const d of ['idx', 'pages', 'flow']) mkdirSync(`${CACHE}/${d}`, { recursive: true });

/** Κατεβάζει ένα αρχείο. null αν δεν υπάρχει (404). */
async function get(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      await sleep(500);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return await res.text();
    } catch (e) {
      if (attempt >= 3) throw e;
      await sleep(2000 * attempt);
    }
  }
}

const from = arg('from') ?? '2026-11-01';
const to = arg('to');
let gap = 0;
let last = null;
let fetched = 0;
const newPages = [];
for (let d = from; (!to || d <= to) && gap < END_GAP; d = nextDay(d)) {
  const idx = `${CACHE}/idx/${d.replaceAll('-', '')}.html`;
  if (!has(idx)) {
    const html = await get(`${BASE}/indexes/${d.replaceAll('-', '')}.html`);
    if (html === null) {
      gap++;
      continue;
    }
    writeFileSync(idx, html);
    fetched++;
  }
  gap = 0;
  last = d;
  const codes = new Set(
    [...readFileSync(idx, 'utf8').matchAll(/h\/s\/[0-9/]*\/([a-z0-9]*)\/gr-en\/index\.html/g)].map((m) => m[1]).filter((c) => CODES.test(c)),
  );
  for (const code of codes) {
    const page = `${CACHE}/pages/${d}-${code}.html`;
    if (has(page)) continue;
    const html = await get(`${BASE}/h/s/${d.replaceAll('-', '/')}/${code}/gr-en/index.html`);
    if (html === null) continue;
    writeFileSync(page, html);
    newPages.push(`${d}-${code}`);
    fetched++;
  }
  if (d.endsWith('-01')) console.log(d);
}
console.log(`DCS: ως ${last}, ${fetched} νέα αρχεία`);

// Ροή: για τις νέες σελίδες και όσες δεν την έχουν ακόμη.
for (const name of readdirSync(`${CACHE}/pages`)) {
  if (!/^\d{4}-\d\d-\d\d-[a-z0-9]+\.html$/.test(name)) continue;
  const base = name.replace(/\.html$/, '');
  const flow = `${CACHE}/flow/${base}.txt`;
  if (has(flow) && !newPages.includes(base)) continue;
  execFileSync('node', [`${HERE}/flow.cjs`, `${CACHE}/pages/${name}`, flow]);
}

execFileSync('node', [`${HERE}/mkdcs.cjs`], { stdio: 'inherit' });
console.log('Έτοιμο: src/data/imported/dcs.json. Τρέξε τα tests (npm test).');
