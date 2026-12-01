import type { ReactNode } from 'react';

interface Props {
  id: string;
  /** Αύξων αριθμός της ενότητας και πλήθος ενοτήτων της ακολουθίας. */
  index: number;
  total: number;
  title: string;
  /** Ενότητα που συχνά παραλείπεται στις ενορίες (π.χ. ο Κανών του Αποδείπνου). */
  optional?: boolean;
  children: ReactNode;
}

/** Ενότητα της ανάγνωσης: διαχωριστικό με αρίθμηση («3 / 12») και τίτλο, και από κάτω η ροή του διαλόγου. */
export function Section({ id, index, total, title, optional, children }: Props) {
  return (
    <section data-part="section" className="mt-10">
      <div className="mb-4 flex items-center gap-4">
        <span className="flex-none rounded-lg bg-gold-bg px-2 py-1 text-xs font-bold text-brand">
          {index} / {total}
        </span>
        <h2 id={id} className="min-w-0 flex-1 font-display text-lg font-bold leading-snug">
          {title}
        </h2>
      </div>
      {optional && <p className="-mt-2 mb-4 text-xs font-medium text-ink-soft">Συχνά παραλείπεται στις ενορίες.</p>}
      <div className="space-y-0.5">{children}</div>
    </section>
  );
}
