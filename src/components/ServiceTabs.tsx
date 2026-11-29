import { useEffect, useRef } from 'react';
import type { ServiceId } from '../data/types';
import { SERVICE_NAMES, SERVICE_ORDER } from '../typikon';
import { Chip, MOTION } from './ui';

interface Props {
  active: ServiceId;
  current: ServiceId;
  onSelect: (id: ServiceId) => void;
}

/** Καρτέλες ακολουθιών: υπογραμμισμένη η ενεργή, κουκκίδα στην ακολουθία που τελείται «τώρα». Κυλούν οριζόντια στο κινητό. */
export function ServiceTabs({ active, current, onSelect }: Props) {
  return (
    <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4" role="tablist">
      {SERVICE_ORDER.map((id) => {
        const on = id === active;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onSelect(id)}
            className={`relative flex h-11 flex-none items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-sm font-semibold ${MOTION} ${
              on ? 'border-tab-active text-tab-active' : 'border-transparent text-ink-soft hover:text-ink'
            }`}
          >
            {id === current && <span className="size-1.5 flex-none rounded-full bg-rubric" aria-hidden="true" />}
            {SERVICE_NAMES[id]}
            {id === current && <span className="sr-only">(τώρα)</span>}
          </button>
        );
      })}
    </nav>
  );
}

interface ChipsProps {
  sections: { id: string; title: string; hasVariable: boolean }[];
  activeId: string | null;
  onJump: (id: string) => void;
}

/** Λίστα ενοτήτων· χρυσές όσες έχουν μεταβλητά, τονισμένη η τρέχουσα. */
export function SectionChips({ sections, activeId, onJump }: ChipsProps) {
  const bar = useRef<HTMLDivElement>(null);

  // Κρατά το ενεργό chip ορατό, κυλώντας οριζόντια μόνο τη λωρίδα των chips.
  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>('[data-active="true"]');
    const container = bar.current;
    if (!el || !container) return;
    const left = el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2;
    if (typeof container.scrollTo === 'function') container.scrollTo({ left, behavior: 'smooth' });
    else container.scrollLeft = left;
  }, [activeId]);

  return (
    <div ref={bar} className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
      {sections.map((s) => (
        <Chip key={s.id} gold={s.hasVariable} active={s.id === activeId} onClick={() => onJump(s.id)}>
          {s.title}
        </Chip>
      ))}
    </div>
  );
}
