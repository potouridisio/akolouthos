import type { ReactNode } from 'react';
import { findAbbreviations } from '../lib/abbrev';
import { findRepeats, repeatHint, repeatLabel } from '../lib/repeats';
import { IconInfo, TapTip } from './kit';

/**
 * Κείμενο με σημειωμένα:
 *  · τις συντομογραφίες του («Δόξα… Και νυν…»): δίπλα ένα εικονίδιο πληροφορίας με το πλήρες κείμενο·
 *  · τα σημάδια επανάληψης, ενιαία («(τρις)» αντί για «(γ΄)»), με εξήγηση πόσες φορές λέγεται.
 * Τα tooltip ανοίγουν με hover στον υπολογιστή και με πάτημα στο κινητό.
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
        <TapTip key={i} inline title="Ολόκληρο" text={m.full}>
          <IconInfo className="size-3.5 text-brand" aria-label="Ολόκληρο το κείμενο" />
        </TapTip>,
      );
    } else {
      out.push(text.slice(pos, m.start));
      out.push(
        <TapTip key={i} inline title="Επανάληψη" text={repeatHint(m.times)} className="mx-0">
          <span className="whitespace-nowrap underline decoration-line decoration-dotted underline-offset-4">{repeatLabel(m.times)}</span>
        </TapTip>,
      );
    }
    pos = m.end;
  });
  out.push(text.slice(pos));
  return <>{out}</>;
}
