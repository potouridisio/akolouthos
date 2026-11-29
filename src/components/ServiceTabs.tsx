import type { ServiceId } from '../data/types';
import { SERVICE_NAMES, SERVICE_ORDER } from '../typikon';

interface Props {
  active: ServiceId;
  current: ServiceId;
  onSelect: (id: ServiceId) => void;
}

/** Καρτέλες ακολουθιών με ένδειξη «τώρα». */
export function ServiceTabs({ active, current, onSelect }: Props) {
  return (
    <nav className="tabs" role="tablist">
      {SERVICE_ORDER.map((id) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={id === active}
          className={`tab${id === active ? ' active' : ''}`}
          onClick={() => onSelect(id)}
        >
          {SERVICE_NAMES[id]}
          {id === current && <span className="now">τώρα</span>}
        </button>
      ))}
    </nav>
  );
}

interface ChipsProps {
  sections: { id: string; title: string; hasVariable: boolean }[];
  onJump: (id: string) => void;
}

/** Λίστα ενοτήτων· χρυσές όσες έχουν μεταβλητά. */
export function SectionChips({ sections, onJump }: ChipsProps) {
  return (
    <div className="chips">
      {sections.map((s) => (
        <button key={s.id} type="button" className={`chip${s.hasVariable ? ' gold' : ''}`} onClick={() => onJump(s.id)}>
          {s.title}
        </button>
      ))}
    </div>
  );
}
