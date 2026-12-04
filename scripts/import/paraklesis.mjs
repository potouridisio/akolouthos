// Εισαγωγή του Μικρού και του Μεγάλου Παρακλητικού Κανόνα (Ωρολόγιο, azbyka.ru, σύγχρονη ορθογραφία)
// → src/data/imported/paraklesis.json, ως έτοιμη ακολουθία (ενότητες με κείμενα, ρόλους και τυπικές διατάξεις).
// Διαβάζει μόνο τα αποθηκευμένα .cache/azbyka/hor-11.html (Μεγάλη) και hor-12.html (Μικρή, με ιερέα).
import { writeFileSync, mkdirSync } from 'node:fs';
import { parsePage } from './parse-azbyka.mjs';
import { toMonotonic, normalizeLabel } from './monotonic.mjs';

const CACHE = '.cache/azbyka';
const OUT = 'src/data/imported/paraklesis.json';

const ROLES = [
  [/^Ιερεύς|^Ο Ιερεύς/, 'I'],
  [/^Διάκονος|^Ο Διάκονος/, 'D'],
  [/^Χορός|^Ο Χορός|^Οι Χοροί/, 'X'],
  [/^Λαός|^Ο Λαός/, 'L'],
  [/^Αναγνώστης|^Ο Αναγνώστης/, 'An'],
  [/^Στ[ιί]χ/, 'St'],
];

/** Αρχή νέας ενότητας και ο τίτλος της. */
function sectionTitle(head) {
  const h = head.replace(/[.,]$/, '');
  if (/^Ψαλμός \d+/.test(h)) return h.match(/^Ψαλμός \d+/)[0];
  if (/^Θεός Κύριος/.test(h)) return 'Θεός Κύριος · Τροπάρια';
  const ode = /Ωδή (στ|[αβγδεςζηθ])΄/.exec(h);
  if (ode) return `Ωδή ${ode[1] === 'στ' ? 'ς' : ode[1]}΄`;
  if (/^Εξαποστειλάρια|^Εξαποστειλάριον/.test(h)) return 'Εξαποστειλάρια';
  if (/^Ευαγγέλιον|Ευαγγελίου/.test(h)) return 'Ευαγγέλιον';
  if (/^Άξιόν εστιν/.test(h)) return 'Άξιόν εστιν · Μεγαλυνάρια';
  return null;
}

function build(file, title) {
  const items = parsePage(file).map((x) => ({ ...x, text: toMonotonic(x.text), ...(x.red ? { red: toMonotonic(x.red) } : {}) }));
  const sections = [];
  let cur = { id: 's1', title: 'Αρχή', blocks: [] };
  const push = (b) => cur.blocks.push(b);
  for (const x of items) {
    const head = x.kind === 'red' || x.kind === 'tone' ? x.text : (x.red ?? '');
    const st = sectionTitle(head) ?? (x.kind === 'text' ? sectionTitle(x.text) : null);
    if (st && cur.title !== st && (cur.blocks.length > 0 || cur.title === 'Αρχή')) {
      if (cur.blocks.length) sections.push(cur);
      cur = { id: `s${sections.length + 1}`, title: st, blocks: [] };
    }
    if (x.kind === 'red' || x.kind === 'tone') {
      push({ kind: 'rubric', text: normalizeLabel(x.text) });
      continue;
    }
    if (x.kind === 'verse') {
      push({ kind: 'text', text: x.text, role: 'An' });
      continue;
    }
    if (x.red) {
      const role = ROLES.find(([re]) => re.test(x.red))?.[1];
      if (role) push({ kind: 'text', text: x.text, role });
      else {
        push({ kind: 'rubric', text: normalizeLabel(x.red) });
        push({ kind: 'text', text: x.text });
      }
      continue;
    }
    push({ kind: 'text', text: x.text });
  }
  if (cur.blocks.length) sections.push(cur);
  // Μοναδικά αναγνωριστικά ενοτήτων
  sections.forEach((s, i) => (s.id = `p${i + 1}`));
  return { title, sections };
}

const data = {
  source: {
    title: 'Ωρολόγιο (σύγχρονη ορθογραφία) · Παρακλητικοί Κανόνες',
    url: 'https://azbyka.ru/otechnik/greek/chasoslov-na-grecheskom-jazyke-v-sovremennoj-orfografii/',
    retrieved: new Date().toISOString().slice(0, 10),
  },
  small: build(`${CACHE}/hor-12.html`, 'Μικρός Παρακλητικός Κανών'),
  great: build(`${CACHE}/hor-11.html`, 'Μέγας Παρακλητικός Κανών'),
};
mkdirSync('src/data/imported', { recursive: true });
writeFileSync(OUT, JSON.stringify(data));
for (const k of ['small', 'great']) {
  console.log(data[k].title, '—', data[k].sections.map((s) => `${s.title} (${s.blocks.length})`).join(' · '));
}
