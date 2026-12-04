// Τα μεταβλητά μιας ημέρας όπως στο GOA Digital Chant Stand (dcs.goarch.org): στίχοι, ύμνοι (με ετικέτα, ήχο και
// πηγή) και «Δόξα»/«Και νυν», με τη σειρά τους. Για τις ημέρες που καλύπτει το DCS (src/lib/coverage.ts).
import type { Block, Role, Section } from '../data/types';
import { BOTH_NOW, GLORY, GLORY_BOTH_NOW, r, t, v } from '../data/build';
import { DCS_DAYS, type DcsDay, type DcsItem } from '../data/imported';
import { isoDate } from '../lib/route';
import { ref, type DayContext } from './context';
import { apolytikiaBlocks } from './hymns';

export function dcsDay(ctx: DayContext): DcsDay | undefined {
  return DCS_DAYS[isoDate(ctx.date)];
}

/** Τα στοιχεία του DCS ως μπλοκ. `place`: η θέση στην ακολουθία (για την παραπομπή και την προεπιλεγμένη ετικέτα). */
export function dcsBlocks(items: DcsItem[], place: string, fallbackLabel: string, church: Block[] = []): Block[] {
  const out: Block[] = [];
  let after: 'glory' | 'bothnow' | null = null;
  for (const x of items) {
    if (x.kind === 'church') out.push(...church);
    else if (x.kind === 'verse') out.push(t(x.text ?? '', 'St'));
    else if (x.kind === 'refrain') out.push(t(x.text ?? '', 'X'));
    else if (x.kind === 'heading') out.push(r(x.text ?? ''));
    else if (x.kind === 'read') out.push(t(x.text ?? '', 'An'));
    else if (x.kind === 'say') out.push(t(x.text ?? '', (x.role ?? 'X') as Role));
    else if (x.kind === 'glory') (out.push(t(GLORY, 'X')), (after = 'glory'));
    else if (x.kind === 'bothnow') (out.push(t(BOTH_NOW, 'X')), (after = 'bothnow'));
    else if (x.kind === 'glorybothnow') (out.push(t(GLORY_BOTH_NOW, 'X')), (after = 'bothnow'));
    else {
      const label = (x.label ?? (after === 'glory' ? 'Δοξαστικόν' : after === 'bothnow' ? 'Θεοτοκίον' : fallbackLabel)).replace(/\. /g, ' · ');
      out.push(
        v(label, ref(x.book ?? 'Μηναίον', place), x.text, {
          ...(x.tone ? { tone: `Ήχος ${x.tone}` } : {}),
          ...(x.melody ? { note: x.melody } : {}),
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
  const i = blocks.findIndex((b) => b.kind === 'text' && /^Δόξα Πατρί/.test(b.text));
  return i < 0 ? [...blocks, ...church] : [...blocks.slice(0, i), ...church, ...blocks.slice(i)];
}

/** Το απολυτίκιο του ναού του χρήστη (το DCS δεν το γνωρίζει). */
export function churchApolytikion(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy'): Block[] {
  return apolytikiaBlocks(ctx, service).filter((b) => b.kind === 'var' && /του Ναού/.test(b.label));
}

/** Λειτουργία: εισοδικό, απολυτίκια και κοντάκιο, προκείμενο, Απόστολος, Ευαγγέλιο και κοινωνικό του DCS. */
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
  const ep = sec('epistle');
  if (ep) {
    ep.blocks = ep.blocks.flatMap((b): Block | Block[] => {
      if (b.kind === 'var' && b.label === 'Προκείμενον' && d.prokeimenon)
        return v('Προκείμενον', ref('Απόστολος', 'Προκείμενον'), [d.prokeimenon.text, ...d.prokeimenon.verses.map((x) => `Στίχ. ${x}`)].join('\n'), d.prokeimenon.tone ? { tone: `Ήχος ${d.prokeimenon.tone}` } : {});
      if (b.kind === 'text' && b.role === 'An' && / το ανάγνωσμα\.$/.test(b.text) && d.apostle) return t(d.apostle.announce, 'An');
      // Χωρίς ανάγνωσμα στη βάση μας: και η αναγγελία από το DCS.
      if (b.kind === 'var' && b.label === 'Απόστολος' && d.apostle?.text) return [t(d.apostle.announce, 'An'), t('Πρόσχωμεν.', 'D'), v(`Απόστολος${d.apostle.ref ? ` · ${d.apostle.ref}` : ''}`, b.ref, d.apostle.text)];
      if (b.kind === 'var' && b.label.startsWith('Απόστολος') && d.apostle?.text) return v(`Απόστολος${d.apostle.ref ? ` · ${d.apostle.ref}` : ''}`, b.ref, d.apostle.text);
      return b;
    });
  }
  const go = sec('gospel');
  if (go && d.gospel) {
    go.blocks = go.blocks.flatMap((b): Block | Block[] => {
      if (b.kind === 'text' && / αγίου Ευαγγελίου το ανάγνωσμα\.$/.test(b.text)) return t(d.gospel!.announce, 'D');
      if (b.kind === 'var' && b.label === 'Ευαγγέλιον' && d.gospel!.text) return [t(d.gospel!.announce, 'D'), t('Πρόσχωμεν.', 'I'), t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'), v(`Ευαγγέλιον${d.gospel!.ref ? ` · ${d.gospel!.ref}` : ''}`, b.ref, d.gospel!.text)];
      if (b.kind === 'var' && b.label.startsWith('Ευαγγέλιον') && d.gospel!.text) return v(`Ευαγγέλιον${d.gospel!.ref ? ` · ${d.gospel!.ref}` : ''}`, b.ref, d.gospel!.text);
      return b;
    });
  }
  const ch = sec('communion-hymn');
  if (ch && d.communionHymn) ch.blocks = ch.blocks.map((b) => (b.kind === 'var' && b.label.startsWith('Κοινωνικόν') ? v(b.label, b.ref, d.communionHymn) : b));
}
