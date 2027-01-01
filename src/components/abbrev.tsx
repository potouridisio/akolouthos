import type { ReactNode } from 'react';
import { findAbbreviations } from '../lib/abbrev';
import { findRepeats, repeatHint, repeatLabel } from '../lib/repeats';
import { IconInfo, InfoPopover } from './kit';

/**
 * Κείμενο με σημειωμένα:
 *  · τις συντομογραφίες του («Δόξα… Και νυν…»): δίπλα ένα εικονίδιο πληροφορίας με το πλήρες κείμενο·
 *  · τα σημάδια επανάληψης, ενιαία («(τρις)» αντί για «(γ΄)»), με εξήγηση πόσες φορές λέγεται.
 * Ανοίγουν με πάτημα, σε popover (InfoPopover).
 */
export function WithAbbreviations({ text }: { text: string }) {
  const marks = [
    ...findAbbreviations(text).map((a) => ({ ...a, kind: 'abbr' as const, times: 0 })),
    ...findRepeats(text).map((r) => ({ ...r, kind: 'repeat' as const, full: '' })),
  ].sort((a, b) => a.start - b.start);
  if (!marks.length) return <>{text}</>;
  const out: ReactNode[] = [];
  let pos = 0;
  marks.forEach((m, i) => {
    if (m.start < pos) return;
    if (m.kind === 'abbr') {
      out.push(text.slice(pos, m.end));
      out.push(
        <InfoPopover key={i} title="Ολόκληρο το κείμενο" text={m.full} aria-label="Ολόκληρο το κείμενο" className="mx-1 inline-flex rounded-sm align-middle">
          <IconInfo className="size-4 text-brand" />
        </InfoPopover>,
      );
    } else {
      out.push(text.slice(pos, m.start));
      out.push(
        <InfoPopover key={i} title="Επανάληψη" text={repeatHint(m.times)} className="rounded-sm whitespace-nowrap underline decoration-line decoration-dotted underline-offset-4">
          {repeatLabel(m.times)}
        </InfoPopover>,
      );
    }
    pos = m.end;
  });
  out.push(text.slice(pos));
  return <>{out}</>;
}
