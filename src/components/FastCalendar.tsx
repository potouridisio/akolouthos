import { useState } from 'react';
import { Modal } from './Modal';
import { IconButton, IconChevron, IconChevronLeft } from './kit';
import { cn } from '@/lib/utils';
import { fastFor, formatLong, startOfDay, type FastLevel, type NativityFastPractice } from '../calendar';

const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
const WEEK = ['Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σα', 'Κυ'];

/** Χρώμα ανά βαθμό νηστείας (όπως στα νηστειολόγια: κόκκινο αυστηρά, κίτρινο λάδι, μπλε ψάρι, πράσινο κατάλυση). */
const LEVEL: Record<FastLevel, { cls: string; legend: string } | null> = {
  strict: { cls: 'bg-fast-strict text-white', legend: 'Αυστηρή νηστεία' },
  oil: { cls: 'bg-fast-oil text-[#2a2016]', legend: 'Λάδι και κρασί' },
  fish: { cls: 'bg-fast-fish text-white', legend: 'Ψάρι' },
  dairy: { cls: 'bg-fast-dairy text-[#2a2016]', legend: 'Τυροφάγος (όχι κρέας)' },
  free: { cls: 'bg-fast-free text-[#2a2016]', legend: 'Κατάλυση εις πάντα' },
  none: null,
};

interface Props {
  now: Date;
  nativityFast?: NativityFastPractice;
  onClose: () => void;
}

/** Ημερολόγιο νηστείας: ο μήνας με χρώμα ανά ημέρα· με πάτημα σε ημέρα φαίνεται τι ισχύει. */
export function FastCalendar({ now, nativityFast, onClose }: Props) {
  const today = startOfDay(now);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [picked, setPicked] = useState<Date>(today);
  const first = (month.getDay() + 6) % 7; // Δευτέρα πρώτη
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const same = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const pickedFast = fastFor(picked, nativityFast);

  return (
    <Modal title="Νηστεία" onClose={onClose}>
      <div className="rounded-2xl border bg-card p-4 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-2">
          <IconButton aria-label="Προηγούμενος μήνας" onClick={() => shift(-1)}>
            <IconChevronLeft />
          </IconButton>
          <p className="font-serif text-lg font-bold">
            {MONTHS[month.getMonth()]} {month.getFullYear()}
          </p>
          <IconButton aria-label="Επόμενος μήνας" onClick={() => shift(1)}>
            <IconChevron />
          </IconButton>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEK.map((w, i) => (
            <span key={w} className={cn('pb-1 text-xs font-medium text-muted-foreground', i >= 5 && 'font-bold text-ink')}>
              {w}
            </span>
          ))}
          {cells.map((d, i) => {
            if (!d) return <span key={`e${i}`} />;
            const lv = LEVEL[fastFor(d, nativityFast).level];
            return (
              <button
                key={d.getDate()}
                type="button"
                onClick={() => setPicked(d)}
                aria-label={formatLong(d)}
                aria-pressed={same(d, picked)}
                className={cn(
                  'flex aspect-square items-center justify-center rounded-lg text-sm font-medium',
                  lv ? lv.cls : 'text-ink',
                  same(d, today) && 'font-bold underline underline-offset-4',
                  same(d, picked) && 'ring-2 ring-ink ring-offset-2 ring-offset-card',
                )}
              >
                {d.getDate()}
              </button>
            );
          })}
        </div>
        <div className="mt-4 rounded-lg bg-paper-2 px-4 py-2">
          <p className="text-xs font-medium text-muted-foreground">{formatLong(picked)}</p>
          <p className="text-sm font-semibold">{pickedFast.label}</p>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 text-xs">
        {Object.values(LEVEL)
          .filter((x) => x !== null)
          .map((x) => (
            <li key={x.legend} className="flex items-center gap-2">
              <span className={cn('size-4 flex-none rounded', x.cls)} />
              {x.legend}
            </li>
          ))}
        <li className="flex items-center gap-2">
          <span className="size-4 flex-none rounded border" />
          Χωρίς νηστεία
        </li>
      </ul>
    </Modal>
  );
}
