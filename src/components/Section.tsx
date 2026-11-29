import type { ReactNode } from 'react';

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
    <section className={`section${collapsed ? ' collapsed' : ''}`}>
      <h2 id={id} className="section-title">
        <button type="button" onClick={onToggle} aria-expanded={!collapsed}>
          <span className="chev" aria-hidden>
            {collapsed ? '▸' : '▾'}
          </span>
          <span className="section-name">{title}</span>
          {hasVariable && <span className="dot" title="Περιέχει μεταβλητά" />}
        </button>
      </h2>
      {!collapsed && <div className="section-body">{children}</div>}
    </section>
  );
}
