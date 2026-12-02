import type { ReactNode } from 'react';
import { HEADING, NOTE } from './kit';

interface Props {
  id: string;
  title: string;
  /** Ενότητα που συχνά παραλείπεται στις ενορίες (π.χ. ο Κανών του Αποδείπνου). */
  optional?: boolean;
  children: ReactNode;
}

/** Ενότητα της ανάγνωσης: ο τίτλος της, και από κάτω η ροή του διαλόγου. */
export function Section({ id, title, optional, children }: Props) {
  return (
    <section data-part="section" className="mt-12">
      <h2 id={id} className={`mb-6 text-balance text-center leading-snug ${HEADING}`}>
        {title}
      </h2>
      {optional && <p className={`-mt-2 mb-4 ${NOTE}`}>Συχνά παραλείπεται στις ενορίες.</p>}
      {/* Τα κομμάτια της ενότητας ως λίστα (με τη σειρά τους). */}
      <ol className="m-0 list-none p-0">{children}</ol>
    </section>
  );
}
