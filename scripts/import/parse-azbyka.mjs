// Μετατρέπει μια σελίδα ανάγνωσης του azbyka.ru σε σειρά από κομμάτια:
// { kind: 'red' | 'text' | 'verse' | 'tone', text, red? }  (red = κόκκινη επικεφαλίδα μέσα στην παράγραφο)
import { readFileSync } from 'node:fs';

const ENTITIES = { '&#39;': '΄', '&#039;': '΄', '&quot;': '"', '&amp;': '&', '&nbsp;': ' ', '&lt;': '<', '&gt;': '>' };

function decode(s) {
  return s.replace(/&#?\w+;/g, (e) => ENTITIES[e] ?? e);
}

function clean(s) {
  return decode(s.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

/** Το σώμα του βιβλίου: από την πρώτη παράγραφο κειμένου έως το τέλος του περιεχομένου. */
function bookBody(html) {
  const start = html.search(/<p class="(txt|h\d|bulleted)"/);
  const endMarkers = ['book-download', 'cackle', 'class="footer', '<footer'];
  let end = html.length;
  for (const m of endMarkers) {
    const i = html.indexOf(m, start);
    if (i > 0 && i < end) end = i;
  }
  return html.slice(start, end);
}

export function parsePage(file) {
  const html = readFileSync(file, 'utf8');
  const body = bookBody(html);
  const out = [];
  for (const m of body.matchAll(/<(p|h\d)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const cls = /class="([^"]*)"/.exec(m[2])?.[1] ?? '';
    const inner = m[3];
    const reds = [...inner.matchAll(/<span class="color-red">([\s\S]*?)<\/span>/g)].map((r) => clean(r[1])).filter(Boolean);
    const plain = clean(inner.replace(/<span class="color-red">[\s\S]*?<\/span>/g, ''));
    const full = clean(inner);
    if (!full) continue;
    // Κείμενα του ίδιου του site (ρωσικά: «Социальные медиа», «Вам может быть интересно» κ.λπ.): εκτός βιβλίου.
    if (/[А-Яа-яЁё]/.test(full)) continue;
    if (cls.includes('bulleted')) out.push({ kind: 'verse', text: full });
    else if (/^h\d/.test(cls)) out.push({ kind: 'tone', text: full });
    else if (reds.length && !plain) out.push({ kind: 'red', text: reds.join(' ') });
    else if (reds.length) out.push({ kind: 'text', text: plain, red: reds.join(' ') });
    else out.push({ kind: 'text', text: full });
  }
  return out;
}

// CLI: node parse-azbyka.mjs <file.html>  → τυπώνει τις κόκκινες επικεφαλίδες
if (process.argv[1] && process.argv[1].endsWith('parse-azbyka.mjs')) {
  const items = parsePage(process.argv[2]);
  console.log('κομμάτια:', items.length);
  for (const it of items) {
    if (it.kind === 'red' || it.kind === 'tone' || it.red) {
      console.log(`${it.kind.padEnd(5)} | ${it.red ?? it.text}${it.red ? '  ⟶ ' + it.text.slice(0, 50) : ''}`);
    }
  }
}
