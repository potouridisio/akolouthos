import type { ReactNode } from 'react';

interface Props {
  id: string;
  /** Αύξων αριθμός της ενότητας μέσα στην ακολουθία (1, 2, …). */
  index: number;
  title: string;
  /** Ενότητα που συχνά παραλείπεται στις ενορίες (π.χ. ο Κανών του Αποδείπνου). */
  optional?: boolean;
  children: ReactNode;
}

/** Ενότητα (ομαδοποιημένη λίστα, όπως στο iPhone): μικρός τίτλος πάνω από λευκή κάρτα, πάντα ανοιχτή. */
export function Section({ id, index, title, optional, children }: Props) {
  return (
    <section data-part="section" className="mt-7">
      <h2 id={id} className="mb-2 flex items-baseline gap-2 px-1 font-sans text-xs font-semibold uppercase tracking-wider text-ink-soft">
        <span className="text-brand">{index}</span>
        <span className="flex-1">{title}</span>
        {optional && <span className="normal-case tracking-normal">συχνά παραλείπεται</span>}
      </h2>
      <div className="rounded-2xl bg-card px-4 py-3 ring-1 ring-line">{children}</div>
    </section>
  );
}
