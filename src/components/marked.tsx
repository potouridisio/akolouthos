import type { ReactNode } from 'react';
import { WithAbbreviations } from './abbrev';
import { loose } from '../lib/greek';

/**
 * Το κείμενο, με τη φράση μιας οδηγίας (π.χ. όπου κάνουμε το σταυρό) στο χρώμα της οδηγίας. Αλλιώς όπως είναι.
 * Μόνο η πρώτη εμφάνιση της φράσης. Οι συντομογραφίες («Δόξα…» κ.λπ.) δουλεύουν και μέσα στη φράση.
 */
export function Marked({ text, mark }: { text: string; mark?: RegExp }): ReactNode {
  // (Η φράση ταιριάζει και με πολυτονικό κείμενο. Χωρίς τη σημαία g: από την αρχή κάθε φορά.)
  const m = mark ? loose(new RegExp(mark.source)).exec(text) : null;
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
