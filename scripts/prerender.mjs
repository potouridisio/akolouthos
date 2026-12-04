// Στατικές σελίδες ανά ημέρα και ακολουθία (για τις μηχανές αναζήτησης), μετά το build της εφαρμογής.
//   dist/2026-11-09/index.html, dist/2026-11-09/orthros/index.html, …, dist/sitemap.xml, dist/404.html
// Διάστημα: από PRERENDER_FROM (YYYY-MM-DD, προεπιλογή: πριν από 7 ημέρες) για PRERENDER_DAYS ημέρες (προεπιλογή 400).
// Χρήση: npm run build (τρέχει αυτόματα μετά το vite build).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SITE = 'https://akolouthos.gr';
const DIST = 'dist';
const { dayPage, servicePage, servicesOf, isoDate, todayServicePage, todayFastPage, preloadAllData } = await import(pathToFileURL('dist-ssr/prerender.js').href);
await preloadAllData();

const template = readFileSync(join(DIST, 'index.html'), 'utf8');
if (!template.includes('<!--ssr-->')) throw new Error('Λείπει το <!--ssr--> από το index.html');

const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function html(page) {
  const url = SITE + page.path;
  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${attr(page.title)} | Ακόλουθος</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${attr(page.description)}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${attr(page.title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${attr(page.description)}$2`)
    .replace(/<!--ssr-->[\s\S]*<!--\/ssr-->/, `<!--ssr--><main class="ssr">${page.body}</main><!--/ssr-->`);
}

function write(path, content) {
  const file = join(DIST, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const today = new Date();
const from = process.env.PRERENDER_FROM
  ? new Date(`${process.env.PRERENDER_FROM}T00:00`)
  : new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7);
// Μόνο οι ημέρες για τις οποίες έχουμε πηγή (GOA Digital Chant Stand): 1/11/2026 – 30/6/2027 (src/lib/coverage.ts).
const COVER_FROM = new Date(2026, 10, 1);
const COVER_TO = new Date(2027, 5, 30);
if (from < COVER_FROM) from.setTime(COVER_FROM.getTime());
const days = Math.max(0, Math.min(Number(process.env.PRERENDER_DAYS ?? 400), Math.round((COVER_TO - from) / 86400000) + 1));

const urls = [{ loc: `${SITE}/`, freq: 'daily', priority: '1.0' }];

// Σελίδες «σήμερα» (σταθερές διευθύνσεις για αναζητήσεις «εσπερινός σήμερα», «νηστεία σήμερα» κ.λπ.).
const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
const todayPages = [...['orthros', 'liturgy', 'vespers', 'compline'].map((id) => todayServicePage(todayDate, id)), todayFastPage(todayDate)];
for (const p of todayPages) {
  write(p.path, html(p));
  urls.push({ loc: SITE + p.path, freq: 'daily', priority: '0.9' });
}
// Εφαρμογή για κινητό (σε αυτή οδηγεί το QR): σελίδα με κανονική απάντηση, όχι μέσω του 404.html. Και το απόρρητο
// (στατική σελίδα του public/) στο sitemap.
write('/efarmogi/', html({
  path: '/efarmogi/',
  title: 'Εφαρμογή για κινητό',
  description: 'Ο Ακόλουθος για Android: οι ακολουθίες της ημέρας, και χωρίς σύνδεση. Στο iPhone, στην οθόνη Αφετηρίας.',
  body: '<h1>Εφαρμογή για κινητό</h1><p>Ο Ακόλουθος και ως εφαρμογή για Android: ανοίγει κατευθείαν στην ακολουθία της ημέρας και λειτουργεί χωρίς σύνδεση. Στο iPhone προστίθεται στην οθόνη Αφετηρίας από τον Safari.</p>',
}));
urls.push({ loc: `${SITE}/efarmogi/`, freq: 'monthly', priority: '0.5' }, { loc: `${SITE}/aporrito/`, freq: 'yearly', priority: '0.2' });
let bytes = 0;
let count = 0;
for (let i = 0; i < days; i++) {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
  const pages = [dayPage(date), ...servicesOf(date).map((id) => servicePage(date, id))];
  for (const p of pages) {
    const out = html(p);
    write(p.path, out);
    bytes += Buffer.byteLength(out);
    count++;
    urls.push({ loc: SITE + p.path, freq: 'monthly', priority: p.path.split('/').length === 3 ? '0.8' : '0.6' });
  }
}

writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u.loc}</loc><changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`)
    .join('\n')}\n</urlset>\n`,
);

// Αρχική: η περιγραφή και σύνδεσμοι προς τις σελίδες των επόμενων ημερών (το build τρέχει καθημερινά).
const intro = /<!--ssr-->\s*<main class="ssr">([\s\S]*?)<\/main>/.exec(template)?.[1] ?? '';
const upcoming = Array.from({ length: 8 }, (_, i) => {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
  if (date < COVER_FROM || date > COVER_TO) return '';
  const p = dayPage(date);
  const links = servicesOf(date).map((id) => servicePage(date, id)).map((s) => `<a href="${s.path}">${s.title.split(' · ')[0]}</a>`);
  return `<li><a href="${p.path}">${p.title.split(' · Εορτολόγιο')[0]}</a><br>${links.join(' · ')}</li>`;
}).join('');
writeFileSync(
  join(DIST, 'index.html'),
  template.replace(/<!--ssr-->[\s\S]*<!--\/ssr-->/, `<!--ssr--><main class="ssr">${intro}<h2>Σήμερα</h2><ul>${todayPages.map((p) => `<li><a href="${p.path}">${p.title.split(' · ')[0]}</a></li>`).join('')}</ul><h2>Οι επόμενες ημέρες</h2><ul>${upcoming}</ul></main><!--/ssr-->`),
);

// Ημέρες εκτός διαστήματος (GitHub Pages → 404.html): η εφαρμογή διαβάζει τη διεύθυνση και δείχνει την ημέρα.
writeFileSync(join(DIST, '404.html'), template.replace('<meta name="robots" content="index, follow, max-image-preview:large" />', '<meta name="robots" content="noindex" />'));

console.log(`prerender: ${count} σελίδες (${isoDate(from)} + ${days} ημέρες), ${(bytes / 1048576).toFixed(1)} MB`);
