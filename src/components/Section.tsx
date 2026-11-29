import type { ReactNode } from 'react';
import { IconChevron } from './ui';

interface Props {
  id: string;
  title: string;
  hasVariable: boolean;
  collapsed: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** Ενότητα που ανοίγει/κλείνει με πάτημα στον τίτλο. */
export function Section({ id, title, hasVariable, collapsed, onToggle, children }: Props) {
  return (
    <section data-part="section" className="mt-6">
      <h2 id={id} className="font-normal">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          className="flex h-12 w-full items-center gap-2 border-b border-line text-left font-serif text-xl text-rubric"
        >
          <IconChevron className={`size-4 flex-none text-ink-soft transition-transform duration-200 ease-out ${collapsed ? '' : 'rotate-90'}`} />
          <span className="flex-1 truncate">{title}</span>
          {hasVariable && <span title="Περιέχει μεταβλητά" className="size-2 shrink-0 rounded-full bg-gold-line" />}
        </button>
      </h2>
      {!collapsed && <div className="pt-2">{children}</div>}
    </section>
  );
}
