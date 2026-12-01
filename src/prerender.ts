// Στατικές σελίδες (κατά το build) για τις μηχανές αναζήτησης: μία ανά ημέρα και μία ανά ακολουθία.
// Παράγει απλό, σημασιολογικό HTML με τα κείμενα· η εφαρμογή το αντικαθιστά μόλις φορτώσει.
// Χρήση: vite build --ssr src/prerender.ts → scripts/prerender.mjs
import type { Block, ServiceId } from './data/types';
import { ROLE_LABELS } from './data/types';
import { addDays, eothinonName, fastFor, formatLong, inRangeMMDD, toneName } from './calendar';
import { buildDay, buildService, SERVICE_NAMES, SERVICE_ORDER } from './typikon';
import { isoDate, routePath } from './lib/route';
import { substitute } from './lib/format';

export { isoDate, routePath };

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
  return SERVICE_ORDER.filter((id) => id !== 'paraklisi' || inRangeMMDD(date, '08-01', '08-13'));
}

function block(b: Block): string {
  if (b.kind === 'rubric') return `<p><em>${para(b.text)}</em></p>`;
  const role = b.role ? `<b>${ROLE_LABELS[b.role]}</b> ` : '';
  if (b.kind === 'text') return `<p>${role}${para(b.text)}</p>`;
  const head = `<h3>${esc(b.label)}${b.tone ? ` · ${esc(b.tone)}` : ''}</h3>`;
  return `${head}${b.text ? `<p>${role}${para(b.text)}</p>` : `<p><em>${esc([b.ref.book, ...b.ref.path].join(' · '))}</em></p>`}`;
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
  const when = evening ? ` (τελείται το εσπέρας της ${formatLong(addDays(date, -1))})` : '';
  const apol = service.sections.flatMap((s) => s.blocks).find((b) => b.kind === 'var' && /^Απολυτίκιο/.test(b.label) && b.text);
  const title = `${name} · ${day}${memory ? ` · ${truncate(memory, 70)}` : ''}`;
  const description = truncate(
    `${name} ${day}${when}: τα κείμενα της ακολουθίας, όπως ψάλλονται στον ναό.${memory ? ` ${memory}.` : ''}${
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
  const orthros = buildService('orthros', ctx);
  const hymns = orthros.sections
    .flatMap((s) => s.blocks)
    .filter((b) => b.kind === 'var' && /^(Απολυτίκιο|Κοντάκιο)/.test(b.label) && b.text)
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
