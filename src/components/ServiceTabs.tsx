import { useEffect, useRef, useState } from 'react';
import type { ServiceId } from '../data/types';
import { SERVICE_NAMES, SERVICE_ORDER } from '../typikon';
import { Chip, HEADING, SELECTED, IconCandle, IconChalice, IconMoon, IconSunrise, IconSunset, MOTION } from './kit';
import { animateIcon, useIconHover, type AnimatedIcon } from './ui/animated';
import { ScrollArea } from './ui/scroll-area';

interface Props {
  active: ServiceId;
  /** Η ακολουθία που τελείται τώρα· null όταν φαίνεται άλλη ημέρα. */
  current: ServiceId | null;
  onSelect: (id: ServiceId) => void;
}

/** Εικονίδια των ακολουθιών, με δικό τους animation στο hover (ανατολή, κλίση ποτηρίου, δύση, φεγγάρι, φλόγα). */
const ICONS: Record<ServiceId, AnimatedIcon> = {
  orthros: animateIcon(IconSunrise, { y: [0, -3, 0] }),
  liturgy: animateIcon(IconChalice, { rotate: [0, -10, 8, 0] }),
  vespers: animateIcon(IconSunset, { y: [0, 3, 0] }),
  compline: animateIcon(IconMoon, { rotate: [0, -20, 0] }),
  paraklisi: animateIcon(IconCandle, { scale: [1, 1.12, 0.96, 1] }),
};

/** Ένα πλακίδιο: το εικονίδιο κινείται όταν ο δείκτης περνά από όλο το πλακίδιο. */
function ServiceTile({ id, on, now, onSelect }: { id: ServiceId; on: boolean; now: boolean; onSelect: (id: ServiceId) => void }) {
  const hover = useIconHover();
  const Icon = ICONS[id];
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={() => onSelect(id)}
      {...hover.handlers}
      className={`flex min-h-24 flex-col justify-between gap-4 rounded-2xl p-4 text-left ${MOTION} ${
        on ? SELECTED : 'bg-card text-ink ring-1 ring-line hover:ring-brand'
      }`}
    >
      <span className="flex items-center justify-between">
        <Icon ref={hover.ref()} size={24} />
        {now && <span className="rounded-lg bg-brand px-2 py-0.5 text-xs font-semibold text-byz-ink">Τώρα</span>}
      </span>
      <span className="flex flex-col">
        <span className={`leading-tight ${HEADING}`}>{SERVICE_NAMES[id]}</span>
      </span>
    </button>
  );
}

/**
 * Πλακίδια ακολουθιών (πίνακας «Σήμερα»): εικονίδιο και όνομα. Η επιλεγμένη γεμάτη με το χρώμα έμφασης·
 * αυτή που τελείται τώρα με την ετικέτα «Τώρα».
 */
export function ServiceTabs({ active, current, onSelect }: Props) {
  return (
    <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="tablist">
      {SERVICE_ORDER.map((id) => (
        <ServiceTile key={id} id={id} on={id === active} now={id === current} onSelect={onSelect} />
      ))}
    </nav>
  );
}

/** Μάσκα για σταδιακό σβήσιμο στις δύο άκρες μιας οριζόντιας λωρίδας. */
/** Σβήσιμο στις άκρες της λωρίδας: μόνο από την πλευρά όπου υπάρχουν κι άλλα chips (32px). */
const edgeFade = (left: boolean, right: boolean) =>
  `linear-gradient(to right, ${left ? 'transparent, black 32px' : 'black, black'}, ${right ? 'black calc(100% - 32px), transparent' : 'black'})`;

interface ChipsProps {
  sections: { id: string; title: string; hasVariable: boolean }[];
  activeId: string | null;
  onJump: (id: string) => void;
}

/** Λίστα ενοτήτων· χρυσές όσες έχουν μεταβλητά, τονισμένη η τρέχουσα. */
export function SectionChips({ sections, activeId, onJump }: ChipsProps) {
  const bar = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: true });
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const update = () => setEdges({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [sections]);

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
    <ScrollArea
      orientation="horizontal"
      hideScrollbar
      viewportRef={bar}
      className="-mx-4"
      // Σβήνει σταδιακά στις άκρες, αντί να κόβεται απότομα.
      style={{ maskImage: edgeFade(edges.left, edges.right), WebkitMaskImage: edgeFade(edges.left, edges.right) }}
    >
      <div className="flex gap-2 px-4">
        {sections.map((s) => (
          <Chip key={s.id} gold={s.hasVariable} active={s.id === activeId} onClick={() => onJump(s.id)}>
            {s.title}
          </Chip>
        ))}
      </div>
    </ScrollArea>
  );
}
