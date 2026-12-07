import type { ReactNode } from 'react';
import { findRepeats, repeatHint, repeatLabel } from '../lib/repeats';
import { TapTip } from './kit';

/**
 * Κείμενο με σημειωμένα τα σημάδια επανάληψης, ενιαία («(3)»), με εξήγηση πόσες φορές λέγεται.
 * Τα tooltip ανοίγουν με hover στον υπολογιστή και με πάτημα στο κινητό.
 */
export function WithAbbreviations({ text }: { text: string }) {
  const marks = findRepeats(text);
  if (!marks.length) return <>{text}</>;
  const out: ReactNode[] = [];
  let pos = 0;
  marks.forEach((m, i) => {
    if (m.start < pos) return;
    out.push(text.slice(pos, m.start));
    out.push(
      <TapTip key={i} inline title="Επανάληψη" text={repeatHint(m.times)} className="mx-0">
        <span className="whitespace-nowrap underline decoration-line decoration-dotted underline-offset-4">{repeatLabel(m.times)}</span>
      </TapTip>,
    );
    pos = m.end;
  });
  out.push(text.slice(pos));
  return <>{out}</>;
}
