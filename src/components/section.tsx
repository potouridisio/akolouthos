import type { ReactNode } from 'react';
import { HEADING } from './kit';

interface Props {
  id: string;
  title: string;
  children: ReactNode;
}

/** Ενότητα της ανάγνωσης: ο τίτλος της, και από κάτω η ροή του διαλόγου. */
export function Section({ id, title, children }: Props) {
  return (
    <section data-part="section" className="mt-12">
      <h2 id={id} className={`mb-6 text-balance text-center leading-snug ${HEADING}`}>
        {title}
      </h2>
      {/* Τα κομμάτια της ενότητας ως λίστα (με τη σειρά τους). */}
      <ol className="m-0 list-none p-0">{children}</ol>
    </section>
  );
}
