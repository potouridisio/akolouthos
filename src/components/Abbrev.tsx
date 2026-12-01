import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import { findAbbreviations } from '../lib/abbrev';
import { TapTip } from './kit';

/**
 * Κείμενο με τις συντομογραφίες του («Δόξα… Και νυν…») σημειωμένες: δίπλα σε καθεμιά ένα εικονίδιο πληροφορίας
 * που ανοίγει το πλήρες κείμενο (hover στον υπολογιστή, πάτημα στο κινητό).
 */
export function WithAbbreviations({ text }: { text: string }) {
  const found = findAbbreviations(text);
  if (!found.length) return <>{text}</>;
  const out: ReactNode[] = [];
  let pos = 0;
  found.forEach((f, i) => {
    out.push(text.slice(pos, f.end));
    out.push(
      <TapTip key={i} inline title="Ολόκληρο" text={f.full}>
        <Info className="size-3.5 text-brand" strokeWidth={1.75} aria-label="Ολόκληρο το κείμενο" />
      </TapTip>,
    );
    pos = f.end;
  });
  out.push(text.slice(pos));
  return <>{out}</>;
}
