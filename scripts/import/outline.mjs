// Εργαλείο ελέγχου: σκελετός (επικεφαλίδες) μιας σελίδας γύρω από ένα μοτίβο.
// Χρήση: node scripts/import/outline.mjs <σελίδα> <regex> [πριν] [μετά]
import { parsePage } from './parse-azbyka.mjs';

const [page, pattern, before = '5', after = '40'] = process.argv.slice(2);
const items = parsePage(page.endsWith('.html') ? page : `.cache/azbyka/okt-${page}.html`);
const re = new RegExp(pattern);
const hits = items.map((x, i) => (re.test(`${x.red ?? ''} ${x.text}`) ? i : -1)).filter((i) => i >= 0);
console.log(`ταιριάσματα: ${hits.length} → ${hits.slice(0, 20).join(', ')}`);
const at = hits[0] ?? 0;
for (let i = Math.max(0, at - Number(before)); i < Math.min(items.length, at + Number(after)); i++) {
  const x = items[i];
  console.log(String(i).padStart(5), x.kind.padEnd(5), (x.red ? `[${x.red}] ` : '') + x.text.slice(0, 70));
}
