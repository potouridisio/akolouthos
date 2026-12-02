import type { ReactNode } from 'react';
import { WithAbbreviations } from './Abbrev';

/**
 * Το κείμενο, με τη φράση μιας οδηγίας (π.χ. όπου κάνουμε το σταυρό) στο χρώμα της οδηγίας. Αλλιώς όπως είναι.
 * Μόνο η πρώτη εμφάνιση της φράσης. Οι συντομογραφίες («Δόξα…» κ.λπ.) δουλεύουν και μέσα στη φράση.
 */
export function Marked({ text, mark }: { text: string; mark?: RegExp }): ReactNode {
  const m = mark ? new RegExp(mark.source).exec(text) : null;
  if (!m) return <WithAbbreviations text={text} />;
  return (
    <>
      <WithAbbreviations text={text.slice(0, m.index)} />
      <span data-part="tip-mark" className="font-medium text-role-d">
        <WithAbbreviations text={m[0]} />
      </span>
      <WithAbbreviations text={text.slice(m.index + m[0].length)} />
    </>
  );
}
