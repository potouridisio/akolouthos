// Τα μεταβλητά μιας ημέρας όπως στο GOA Digital Chant Stand (dcs.goarch.org): στίχοι, ύμνοι (με ετικέτα, ήχο και
// πηγή) και «Δόξα»/«Και νυν», με τη σειρά τους. Για τις ημέρες που καλύπτει το DCS (src/lib/coverage.ts).
import type { Block, Role, Section } from '../data/types';
import { BOTH_NOW, GLORY, GLORY_BOTH_NOW, r, t, v } from '../data/build';
import { DCS_DAYS, type DcsDay, type DcsItem } from '../data/imported';
import { isoDate } from '../lib/route';
import { ref, type DayContext } from './context';
import { apolytikiaBlocks, dismissalText } from './hymns';
import { endingBeforeDismissal, ferventLitany, greatLitany, VESPERS_ENTRANCE } from '../data/horologion';
import { kathismaText } from '../data/imported';
import { greekNumeral } from '../calendar';

export function dcsDay(ctx: DayContext): DcsDay | undefined {
  return DCS_DAYS[isoDate(ctx.date)];
}

/** Τα στοιχεία του DCS ως μπλοκ. `place`: η θέση στην ακολουθία (για την παραπομπή και την προεπιλεγμένη ετικέτα). */
/** Για τα σημάδια του DCS που συνθέτει η εφαρμογή (απόλυση). */
export interface DcsRenderContext {
  ctx: DayContext;
  service: 'vespers' | 'matins' | 'liturgy' | 'compline';
}

/** Ο ρόλος όπως τον δίνει το DCS (κανένας αν δεν τον δίνει: δε συμπεραίνεται). */
const role = (x: DcsItem): Role | undefined => x.role as Role | undefined;

export function dcsBlocks(items: DcsItem[], place: string, fallbackLabel: string, church: Block[] = [], render?: DcsRenderContext): Block[] {
  const out: Block[] = [];
  let after: 'glory' | 'bothnow' | null = null;
  for (const x of items) {
    if (x.kind === 'church') out.push(...church);
    else if (x.kind === 'kathisma') {
      // Η οδηγία του DCS «Αναγινώσκεται το οικείον Κάθισμα»: το κείμενο από το Ψαλτήριο.
      const k = `Κάθισμα ${greekNumeral(Number(x.text))}`;
      out.push(v(`Στιχολογία · ${k}`, ref('Ψαλτήριον', k), kathismaText(Number(x.text))));
    } else if (x.kind === 'ektenia') out.push(...ferventLitany());
    else if (x.kind === 'greatLitany') out.push(...greatLitany());
    // (Το «Ευλογημένη η είσοδος» το έχει ήδη το DCS.)
    else if (x.kind === 'entrancePrayer') out.push(...VESPERS_ENTRANCE.filter((b) => !(b.kind === 'text' && /^Ευλογημένη η είσοδος/.test(b.text))));
    else if (x.kind === 'stereosai') {
      const s = endingBeforeDismissal().find((b) => b.kind === 'text' && /Στερεώσαι/.test(b.text));
      if (s?.kind === 'text') out.push(t(s.text.replace(/^Αμήν\. /, ''), role(x)));
    } else if (x.kind === 'dismissal') {
      // (Χωρίς σύνθεση από την εφαρμογή: η απόλυση όπως στο DCS.)
      if (render) out.push(v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(render.ctx, render.service), x.role ? { role: role(x) } : {}));
      else if (x.text) out.push(t(x.text, role(x)));
    }
    else if (x.kind === 'verse') out.push(t(x.text ?? '', 'St'));
    else if (x.kind === 'refrain') out.push(t(x.text ?? '', role(x)));
    else if (x.kind === 'heading') out.push(r(x.text ?? ''));
    else if (x.kind === 'read') out.push(t(x.text ?? '', 'An'));
    else if (x.kind === 'say') out.push(t(x.text ?? '', role(x)));
    else if (x.kind === 'glory') (out.push(t(GLORY)), (after = 'glory'));
    else if (x.kind === 'bothnow') (out.push(t(BOTH_NOW)), (after = 'bothnow'));
    else if (x.kind === 'glorybothnow') (out.push(t(GLORY_BOTH_NOW)), (after = 'bothnow'));
    else {
      const label = (x.label ?? (after === 'glory' ? 'Δοξαστικόν' : after === 'bothnow' ? 'Θεοτοκίον' : fallbackLabel)).replace(/\. /, ' · '); // (μόνο ο πρώτος διαχωρισμός: όχι οι συντομογραφίες, π.χ. «Αγ. Βαρβάρας»)
      out.push(
        v(label, ref(x.book ?? 'Μηναίον', place), x.text, {
          ...(x.tone ? { tone: `Ήχος ${x.tone}` } : {}),
          ...(x.melody ? { note: x.melody } : {}),
          ...(x.role ? { role: role(x) } : {}),
        }),
      );
    }
  }
  return out;
}

/** Τα απολυτίκια του DCS με το απολυτίκιο του ναού του χρήστη πριν από το πρώτο «Δόξα Πατρί». */
export function withChurch(blocks: Block[], ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy'): Block[] {
  const church = churchApolytikion(ctx, service);
  if (!church.length) return blocks;
  // (Το «Δόξα» μετά το πρώτο απολυτίκιο: όχι αυτό των ευχών του Τρισαγίου που μπορεί να προηγούνται.)
  const first = blocks.findIndex((b) => b.kind === 'var');
  const i = blocks.findIndex((b, k) => k > first && b.kind === 'text' && /^Δόξα Πατρί/.test(b.text));
  return i < 0 ? [...blocks, ...church] : [...blocks.slice(0, i), ...church, ...blocks.slice(i)];
}

/** Το απολυτίκιο του ναού του χρήστη (το DCS δεν το γνωρίζει). */
export function churchApolytikion(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy'): Block[] {
  return apolytikiaBlocks(ctx, service).filter((b) => b.kind === 'var' && /του Ναού/.test(b.label));
}

/** Λειτουργία: εισοδικό, απολυτίκια και κοντάκιο και κοινωνικό του DCS. */
export function applyDcsLiturgy(sections: Section[], ctx: DayContext): void {
  const d = dcsDay(ctx)?.liturgy;
  if (!d) return;
  const sec = (id: string) => sections.find((x) => x.id === id);
  const ent = sec('entrance');
  if (ent && (d.entrance?.length || d.eisodikon)) {
    const head = ent.blocks.slice(0, 2);
    const eis = d.eisodikon ? [t(d.eisodikon, 'X')] : ent.blocks.slice(2, 3);
    const rest = d.entrance?.length ? dcsBlocks(d.entrance, 'Θεία Λειτουργία', 'Απολυτίκιον', churchApolytikion(ctx, 'liturgy')) : ent.blocks.slice(3);
    ent.blocks = [...head, ...eis, ...rest];
  }
  const ch = sec('communion-hymn');
  if (ch && d.communionHymn) ch.blocks = ch.blocks.map((b) => (b.kind === 'var' && b.label.startsWith('Κοινωνικόν') ? v(b.label, b.ref, d.communionHymn) : b));
}
