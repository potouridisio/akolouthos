// Οι ακολουθίες κάθε ημέρας από το melodos.com («Ακολουθίες της Εκκλησίας κάθε ημέρα»), με τις προεπιλογές για ενορίες,
// ως κείμενο στο .cache/melodos/days/<ακολουθία>-<YYYY-MM-DD>.txt, για σύγκριση με τις δικές μας (melodos-compare.mjs).
// Ένα αίτημα κάθε 2 δευτερόλεπτα (robots.txt: επιτρέπεται). Όσα υπάρχουν ήδη δεν ξαναζητούνται.
// Χρήση: node scripts/import/melodos-days.mjs <esperinos_aplos|orthros> <από YYYY-MM-DD> <ως YYYY-MM-DD>
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const URL = 'https://melodos.com/akolouthies/action_page.php';
const [kind = 'esperinos_aplos', from = '2026-09-01', to = '2027-08-31'] = process.argv.slice(2);
// Οι προεπιλογές της σελίδας επιλογών για ενορίες (στιχολογία επιλυχνίων).
const OPTIONS = { esperinos_aplos: { stixologia_epilixnion: '1' }, orthros: {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const text = (h) =>
  h
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<\/(p|div|h\d|li|tr)>/g, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n');

mkdirSync('.cache/melodos/days', { recursive: true });
for (let d = new Date(`${from}T12:00:00`); d <= new Date(`${to}T12:00:00`); d.setDate(d.getDate() + 1)) {
  const iso = d.toISOString().slice(0, 10);
  const file = `.cache/melodos/days/${kind}-${iso}.txt`;
  if (existsSync(file)) continue;
  const body = new URLSearchParams({
    selida: '3',
    imera: String(d.getDate()),
    minas: String(d.getMonth() + 1),
    etos: String(d.getFullYear()),
    palaio: '',
    tipos_akolouthias: kind,
    arxeio_extra_eortis_imeras: '',
    mono_gia_emena: '',
    ...OPTIONS[kind],
  });
  try {
    const res = await fetch(URL, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Mozilla/5.0 (akolouthos.gr comparison)' } });
    if (res.ok) writeFileSync(file, text(await res.text()));
    else console.log(iso, res.status);
  } catch (e) {
    console.log(iso, 'σφάλμα', e.message);
  }
  await sleep(2000);
}
console.log('done');
