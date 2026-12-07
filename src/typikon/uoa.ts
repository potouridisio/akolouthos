// Οι ακολουθίες από τις φυλλάδες του uoa (users.uoa.gr/~nektar/fyllades), όπως είναι: κάθε ενότητα της φυλλάδας με τις
// οδηγίες της και τα κείμενα. Ο ρόλος κάθε κειμένου από την οδηγία που προηγείται («Ὁ διάκονος…», «Ὁ χορός…») ή από το
// «Στίχ.». Όπου η ημέρα δεν έχει ακόμη φυλλάδα, σημείωση.
import type { Block, Role, Section, Service, ServiceId } from '../data/types';
import { UOA_DAYS, type UoaSection } from '../data/imported';
import { isoDate } from '../lib/route';
import type { DayContext } from './context';

const TITLES: Partial<Record<ServiceId, string>> = { vespers: 'Εσπερινός', matins: 'Όρθρος', liturgy: 'Θεία Λειτουργία' };
const BOOKS: Partial<Record<ServiceId, string>> = { vespers: 'Ωρολόγιον', matins: 'Ωρολόγιον', liturgy: 'Ιερατικόν' };

/** Ο ρόλος που ορίζει μια οδηγία για τα κείμενα που ακολουθούν. */
function roleOf(rubric: string): Role | undefined {
  if (/^Ὁ διάκονος|^Διάκονος/.test(rubric)) return 'D';
  if (/^Ὁ ἱερεύς|^Ὁ ἱερεὺς|^Ἱερεύς/.test(rubric)) return 'I';
  if (/^Ὁ χορός|^Ὁ χορὸς|^Χορός/.test(rubric)) return 'X';
  if (/^Ὁ ἀναγνώστης|^Ἀναγνώστης|^Ὁ Προεστὼς ἢ ὁ Ἀναγνώστης/.test(rubric)) return 'An';
  return undefined;
}

function blocks(items: UoaSection[1]): Block[] {
  const out: Block[] = [];
  let role: Role | undefined;
  for (const [kind, text] of items) {
    if (kind === 'r') {
      out.push({ kind: 'rubric', text });
      role = roleOf(text);
      continue;
    }
    const verse = /^Στίχ\./.test(text);
    const r = verse ? 'St' : role;
    out.push(r ? { kind: 'text', text: verse ? text.replace(/^Στίχ\.\s*(\S+´\.\s*)?/, '') : text, role: r } : { kind: 'text', text });
  }
  return out;
}

export function buildUoaService(id: ServiceId, ctx: DayContext): Service {
  const day = UOA_DAYS[isoDate(ctx.date)];
  const title = TITLES[id] ?? id;
  const parts = day?.[id as 'vespers' | 'matins' | 'liturgy'];
  if (!parts?.length) {
    const text = 'Δεν υπάρχει ακόμη κείμενο για αυτή την ακολουθία.';
    return { id, title, fixedBook: BOOKS[id] ?? '', sections: [{ id: 'missing', title, blocks: [{ kind: 'rubric', text }] }], notes: [] };
  }
  const sections: Section[] = parts
    .map(([t, items], i) => ({ id: `s${i}`, title: t || title, blocks: blocks(items) }))
    .filter((s) => s.blocks.length);
  return { id, title, fixedBook: BOOKS[id] ?? '', sections, notes: [] };
}
