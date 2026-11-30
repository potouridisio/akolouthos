import type { ReactNode } from 'react';
import { IconChevron } from './ui';

interface Props {
  id: string;
  /** Αύξων αριθμός της ενότητας μέσα στην ακολουθία (1, 2, …). */
  index: number;
  title: string;
  collapsed: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** Ενότητα ως κάρτα: αριθμός, τίτλος, και άνοιγμα/κλείσιμο με πάτημα στην κεφαλή. */
export function Section({ id, index, title, collapsed, onToggle, children }: Props) {
  return (
    <section data-part="section" className="mt-4 overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-line">
      <h2 id={id} className="font-normal">
        <button type="button" onClick={onToggle} aria-expanded={!collapsed} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left font-sans">
          <span className="flex size-8 flex-none items-center justify-center rounded-full bg-paper-2 text-xs font-bold text-brand ring-1 ring-line">
            {index}
          </span>
          <span className="flex-1 text-base font-semibold leading-snug text-ink">{title}</span>
          <IconChevron className={`size-4 flex-none text-ink-soft transition-transform duration-200 ease-out ${collapsed ? '' : 'rotate-90'}`} />
        </button>
      </h2>
      {!collapsed && <div className="border-t border-line px-4 pb-4 pt-2">{children}</div>}
    </section>
  );
}
