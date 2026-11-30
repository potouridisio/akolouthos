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
    // Αραιογραμμένες λέξεις («Α ί ν ο υ ς»): τουλάχιστον 4 μεμονωμένα γράμματα στη σειρά → μία λέξη.
    .replace(/(?<![\p{L}\p{M}])(?:[\p{L}][\p{M}]* ){3,}[\p{L}][\p{M}]*(?![\p{L}\p{M}])/gu, (m) => m.replace(/ /g, ''))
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

/**
 * Παράγραφος με εσωτερικές αλλαγές γραμμής (<span class="break">): χωρίζεται σε κομμάτια.
 * Παρακολουθούμε τα ανοιχτά <span> για να ξέρουμε τι είναι κόκκινο (η κόκκινη επικεφαλίδα
 * μπορεί να περιέχει break) και τα <b> για τους στίχους.
 */
function splitBreaks(inner) {
  const segs = [[]];
  const stack = [];
  let bold = 0;
  for (const t of inner.matchAll(/<(\/?)(span|b|strong)\b([^>]*)>|([^<]+)|<[^>]*>/g)) {
    const [, close, tag, attrs, txt] = t;
    if (txt !== undefined) {
      const s = decode(txt);
      if (s.trim() || s.includes(' ')) segs.at(-1).push({ s, red: stack.includes('color-red'), bold: bold > 0 });
      continue;
    }
    if (!tag) continue;
    if (tag === 'b' || tag === 'strong') {
      bold += close ? -1 : 1;
      continue;
    }
    if (close) {
      stack.pop();
      continue;
    }
    const cls = /class="([^"]*)"/.exec(attrs)?.[1] ?? '';
    stack.push(cls);
    if (cls === 'break') segs.push([]);
  }
  const out = [];
  for (const runs of segs) {
    const join = (rs) => rs.map((r) => r.s).join('').replace(/\s+/g, ' ').trim();
    const full = join(runs);
    if (!full) continue;
    const red = join(runs.filter((r) => r.red));
    const plain = join(runs.filter((r) => !r.red));
    if (!red) out.push({ kind: 'text', text: plain });
    else if (!plain) out.push({ kind: 'red', text: red });
    // Στίχος: «Στίχ.» (κόκκινο) + έντονο κείμενο.
    else if (/^Στίχ/.test(red) && runs.some((r) => r.bold)) out.push({ kind: 'text', text: plain, red });
    // Σύντομη γραμμή με κόκκινο (π.χ. «Καὶ νῦν... Θεοτοκίον»): επικεφαλίδα.
    else if (plain.length < 30) out.push({ kind: 'red', text: full });
    else out.push({ kind: 'text', text: plain, red });
  }
  return out;
}

export function parsePage(file) {
  const html = readFileSync(file, 'utf8');
  const body = bookBody(html);
  const out = [];
  for (const m of body.matchAll(/<(p|h\d)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const cls = /class="([^"]*)"/.exec(m[2])?.[1] ?? '';
    const inner = m[3];
    if (cls.includes('txt') && inner.includes('class="break"')) {
      const parts = splitBreaks(inner);
      if (parts.some((x) => /[А-Яа-яЁё]/.test(x.text))) continue;
      out.push(...parts);
      continue;
    }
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
