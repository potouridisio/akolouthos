// Στατικές σελίδες (κατά το build) για τις μηχανές αναζήτησης: μία ανά ημέρα και μία ανά ακολουθία.
// Παράγει απλό, σημασιολογικό HTML με τα κείμενα. Η εφαρμογή το αντικαθιστά μόλις φορτώσει.
// Χρήση: vite build --ssr src/prerender.ts → scripts/prerender.mjs
import type { Block, ServiceId } from './data/types';
import { ROLE_LABELS } from './data/types';
import { addDays, eothinonName, fastFor, formatLong, formatLongGen, inRangeMMDD, toneName } from './calendar';
import { buildDay, buildService, SERVICE_NAMES, servicesOn } from './typikon';
import { isoDate, routePath, SERVICE_SLUGS } from './lib/route';
import { substitute } from './lib/format';

export { isoDate, routePath };
/** Όλα τα κομμάτια των βιβλίων, πριν από τις σελίδες. */
export { preloadAllData } from './data/imported';

export interface Page {
  path: string;
  title: string;
  description: string;
  body: string;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const para = (s: string) => esc(substitute(s, '(του δείνος)')).replace(/\n/g, '<br>');

/** Οι ακολουθίες που έχουν σελίδα την ημέρα αυτή (η Παράκληση μόνο τον Δεκαπενταύγουστο). */
export function servicesOf(date: Date): ServiceId[] {
  return servicesOn(date).filter((id) => id !== 'paraklesis' || inRangeMMDD(date, '08-01', '08-13'));
}

function block(b: Block): string {
  // Οδηγία για τους πιστούς (όρθιοι, σταυρός…): μικρή γραμμή πριν από το κομμάτι (και πριν από τυπική διάταξη).
  const tip = b.tip ? `<p><small>${esc(b.tip.text)}</small></p>` : '';
  if (b.kind === 'rubric') return `${tip}<p><em>${para(b.text)}</em></p>`;
  return tip + blockBody(b);
}

function blockBody(b: Exclude<Block, { kind: 'rubric' }>): string {
  const role = b.role ? `<b>${ROLE_LABELS[b.role]}</b> ` : '';
  if (b.kind === 'text') return `<p>${role}${b.secret ? '<em>(Μυστικώς)</em> ' : ''}${para(b.text)}</p>`;
  const head = `<h3>${esc(b.label)}${b.tone ? ` · ${esc(b.tone)}` : ''}</h3>`;
  return `${head}${b.text ? `<p>${role}${para(b.text)}</p>` : `<p><em>${esc([b.ref.book, ...b.ref.path].filter(Boolean).join(' · '))}</em></p>`}`;
}

const truncate = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);

function nav(date: Date, active: ServiceId | null): string {
  const links = servicesOf(date).map((id) =>
    id === active ? `<b>${SERVICE_NAMES[id]}</b>` : `<a href="${routePath(date, id)}">${SERVICE_NAMES[id]}</a>`,
  );
  const day = active ? `<a href="${routePath(date, null)}">Η ημέρα</a>` : '<b>Η ημέρα</b>';
  const prev = addDays(date, -1);
  const next = addDays(date, 1);
  return (
    `<nav aria-label="Ακολουθίες">${[day, ...links].join(' · ')}</nav>` +
    `<nav aria-label="Ημέρες"><a href="${routePath(prev, active)}" rel="prev">← ${esc(formatLong(prev))}</a> · ` +
    `<a href="${routePath(next, active)}" rel="next">${esc(formatLong(next))} →</a> · <a href="/">Σήμερα</a></nav>`
  );
}

function dayFacts(date: Date) {
  const ctx = buildDay(date);
  const fast = fastFor(date);
  const tone = ctx.tone ? toneName(ctx.tone) + (ctx.eothinon ? ` · ${eothinonName(ctx.eothinon)}` : '') : '';
  return { ctx, fast, tone, memory: ctx.commemorations.join(' · ') };
}

export function servicePage(date: Date, id: ServiceId): Page {
  const { ctx, memory } = dayFacts(date);
  const service = buildService(id, ctx);
  const name = SERVICE_NAMES[id];
  const day = formatLong(date);
  const evening = id === 'vespers' || id === 'compline';
  const when = evening ? ` (τελείται το εσπέρας ${formatLongGen(addDays(date, -1))})` : '';
  const apol = service.sections.flatMap((s) => s.blocks).find((b) => b.kind === 'var' && /^Απολυτίκιον/.test(b.label) && b.text);
  const title = `${name} · ${day}${memory ? ` · ${truncate(memory, 70)}` : ''}`;
  const description = truncate(
    `${name} ${day}${when}: τα κείμενα της ακολουθίας, όπως ψάλλονται στον ναό, με οδηγίες για τους πιστούς, και σε PDF.${memory ? ` ${memory}.` : ''}${
      apol && apol.kind === 'var' ? ` ${apol.label}: ${apol.text}` : ''
    }`,
    300,
  );
  const sections = service.sections
    .map((s) => `<section><h2>${esc(s.title)}</h2>${s.blocks.map(block).join('')}</section>`)
    .join('');
  const body =
    `<header><p><a href="/">Ακόλουθος</a></p><h1>${esc(name)} · ${esc(day)}</h1>` +
    `${memory ? `<p>${esc(memory)}</p>` : ''}${when ? `<p>${esc(when.trim().replace(/^\(|\)$/g, ''))}</p>` : ''}${nav(date, id)}</header>` +
    sections;
  return { path: routePath(date, id), title, description, body };
}

export function dayPage(date: Date): Page {
  const { ctx, fast, tone, memory } = dayFacts(date);
  const day = formatLong(date);
  const matins = buildService('matins', ctx);
  const hymns = matins.sections
    .flatMap((s) => s.blocks)
    .filter((b) => b.kind === 'var' && /^(Απολυτίκιον|Κοντάκιον)/.test(b.label) && b.text)
    .slice(0, 6);
  const title = `${day}${memory ? ` · ${truncate(memory, 80)}` : ''} · Εορτολόγιο, ακολουθίες, νηστεία`;
  const description = truncate(
    `${day}: ${memory ? `${memory}. ` : ''}${tone ? `${tone}. ` : ''}Νηστεία: ${fast.label}. Τα κείμενα του Εσπερινού, του Όρθρου και της Θείας Λειτουργίας.`,
    300,
  );
  const facts = [
    memory && `<li><b>Μνήμες:</b> ${esc(memory)}</li>`,
    tone && `<li><b>Ήχος:</b> ${esc(tone)}</li>`,
    `<li><b>Νηστεία:</b> ${esc(fast.label)}</li>`,
    ctx.lection && `<li><b>Περίοδος:</b> ${esc(ctx.lection)}</li>`,
  ]
    .filter(Boolean)
    .join('');
  const body =
    `<header><p><a href="/">Ακόλουθος</a></p><h1>${esc(day)}</h1>${nav(date, null)}</header>` +
    `<ul>${facts}</ul>` +
    hymns.map(block).join('');
  return { path: routePath(date, null), title, description, body };
}

// ───────────── Σελίδες «σήμερα» (σταθερή διεύθυνση, περιεχόμενο της ημέρας, ξαναχτίζονται καθημερινά) ─────────────

/** Διεύθυνση της σελίδας «σήμερα» μιας ακολουθίας (π.χ. «/esperinos/») ή της νηστείας («/nisteia/»). */
export function todayPath(what: ServiceId | 'fast'): string {
  return what === 'fast' ? '/nisteia/' : `/${SERVICE_SLUGS[what]}/`;
}

/**
 * «Όρθρος σήμερα», «Εσπερινός σήμερα» κ.λπ.: η ακολουθία που τελείται σήμερα (ο Εσπερινός και το Απόδειπνο
 * απόψε, που ανήκουν λειτουργικά στην αυριανή ημέρα), σε σταθερή διεύθυνση για αναζητήσεις «… σήμερα».
 */
export function todayServicePage(today: Date, id: ServiceId): Page {
  const evening = id === 'vespers' || id === 'compline';
  const date = evening ? addDays(today, 1) : today;
  const p = servicePage(date, id);
  // Όπως το αναζητούν: «Θεία Λειτουργία σήμερα».
  const name = id === 'liturgy' ? 'Θεία Λειτουργία' : SERVICE_NAMES[id];
  const { memory } = dayFacts(date);
  const day = formatLong(today);
  const title = `${name} σήμερα · ${day}${memory ? ` · ${truncate(memory, 60)}` : ''}`;
  const description = truncate(`${name} σήμερα, ${day}${evening ? ' (απόψε)' : ''}: ${p.description}`, 300);
  const body = p.body.replace(/<h1>[\s\S]*?<\/h1>/, `<h1>${esc(name)} σήμερα · ${esc(day)}</h1>`);
  return { path: todayPath(id), title, description, body };
}

/** «Νηστεία σήμερα»: τι ισχύει σήμερα και τις επόμενες 30 ημέρες. */
export function todayFastPage(today: Date): Page {
  const fast = fastFor(today);
  const day = formatLong(today);
  const rows = Array.from({ length: 30 }, (_, i) => {
    const d = addDays(today, i);
    return `<li><a href="${routePath(d, null)}">${esc(formatLong(d))}</a>: ${esc(fastFor(d).label)}</li>`;
  }).join('');
  return {
    path: todayPath('fast'),
    title: `Νηστεία σήμερα · ${day} · ${truncate(fast.label, 60)}`,
    description: truncate(`Νηστεία σήμερα, ${day}: ${fast.label}. Η νηστεία κάθε ημέρας κατά το Τυπικό, και ημερολόγιο νηστείας για τις επόμενες ημέρες.`, 300),
    body:
      `<header><p><a href="/">Ακόλουθος</a></p><h1>Νηστεία σήμερα · ${esc(day)}</h1><p><strong>${esc(fast.label)}</strong></p></header>` +
      `<h2>Οι επόμενες ημέρες</h2><ul>${rows}</ul>`,
  };
}
