import { useEffect, useRef } from 'react';
import type { ServiceId } from '../data/types';
import { SERVICE_NAMES, SERVICE_ORDER } from '../typikon';
import { Chip, IconCandle, IconChalice, IconMoon, IconSunrise, IconSunset, MOTION } from './ui';
import type { JSX } from 'react';

interface Props {
  active: ServiceId;
  current: ServiceId;
  onSelect: (id: ServiceId) => void;
}

const ICONS: Record<ServiceId, (p: { className?: string }) => JSX.Element> = {
  orthros: IconSunrise,
  liturgy: IconChalice,
  vespers: IconSunset,
  compline: IconMoon,
  paraklisi: IconCandle,
};

/**
 * Κάτω μπάρα ακολουθιών (όπως στις εφαρμογές του κινητού): εικονίδιο και όνομα.
 * Η ενεργή με το χρώμα της εφαρμογής· η ακολουθία που τελείται «τώρα» με χρυσό δαχτυλίδι γύρω από το εικονίδιο.
 */
export function ServiceTabs({ active, current, onSelect }: Props) {
  return (
    <nav className="grid grid-cols-5" role="tablist">
      {SERVICE_ORDER.map((id) => {
        const on = id === active;
        const now = id === current;
        const Icon = ICONS[id];
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onSelect(id)}
            className={`relative flex h-14 flex-col items-center justify-center gap-1 text-xs font-semibold ${MOTION} ${on ? 'text-brand' : 'text-ink-soft hover:text-ink'}`}
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full ${MOTION} ${on ? 'bg-brand/12' : ''} ${now ? 'text-gold ring-2 ring-flame' : ''}`}
            >
              <Icon className="size-5" />
            </span>
            <span className="truncate">{SERVICE_NAMES[id]}</span>
            {now && <span className="sr-only">(τώρα)</span>}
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
