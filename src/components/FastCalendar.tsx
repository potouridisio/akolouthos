import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { COARSE, FOCUS, IconButton, IconChevron, IconChevronLeft, useTapTip } from './kit';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { fastFor, formatLong, startOfDay, type FastLevel } from '../calendar';

const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
const WEEK = ['Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σα', 'Κυ'];
/** Χωρίς νηστεία: ίδιο στο ημερολόγιο και στο υπόμνημα (λευκό με περίγραμμα, για να φαίνεται στο φόντο). */
const NONE = 'border bg-card text-ink';

/** Χρώμα ανά βαθμό νηστείας: μία κλίμακα του πετρόλ, πιο σκούρο όσο αυστηρότερη η νηστεία. */
const LEVEL: Record<FastLevel, { cls: string; legend: string } | null> = {
  strict: { cls: 'bg-fast-strict text-fast-ink-strong', legend: 'Αυστηρή νηστεία' },
  oil: { cls: 'bg-fast-oil text-fast-ink-strong', legend: 'Λάδι και κρασί' },
  fish: { cls: 'bg-fast-fish text-ink', legend: 'Ψάρι' },
  dairy: { cls: 'bg-fast-dairy text-ink', legend: 'Τυροφάγος' },
  free: { cls: 'bg-fast-free text-ink', legend: 'Κατάλυση εις πάντα' },
  none: null,
};

interface Props {
  open?: boolean;
  now: Date;
  onClose: () => void;
}

/**
 * Μία ημέρα του ημερολογίου: τι ισχύει φαίνεται σε tooltip του shadcn (έξω από το παράθυρο, ώστε να μην κόβεται).
 * Ανοίγει με hover στον υπολογιστή και με πάτημα στο κινητό. Η ημέρα δεν επιλέγεται: δεν αλλάζει τίποτα στη σελίδα.
 */
function Day({ date, today }: { date: Date; today: boolean }) {
  const fast = fastFor(date);
  const cls = LEVEL[fast.level]?.cls ?? NONE;
  // Ανοιχτό με hover (το διαχειρίζεται το Radix) ή «καρφωμένο» με πάτημα, ώσπου να πατηθεί κάτι άλλο. (Το Radix κλείνει
  // το tooltip στο πάτημα του κουμπιού: χωρίς το «καρφωμένο» θα άνοιγε και θα έκλεινε αμέσως.)
  const [hover, setHover] = useState(false);
  const { open: pinned, setOpen: setPinned, toggle } = useTapTip();
  return (
    <Tooltip open={hover || pinned} onOpenChange={setHover}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`${formatLong(date)}: ${fast.label}`}
          onClick={() => COARSE && toggle()}
          onBlur={() => setPinned(false)}
          className={cn(
            'flex aspect-square w-full cursor-default items-center justify-center rounded-lg text-sm font-medium',
            FOCUS,
            cls,
            today && 'relative',
          )}
        >
          {date.getDate()}
          {/* Η σημερινή ημέρα: σήμα «Σήμερα» πάνω στην άκρη του τετραγώνου, λευκό με περίγραμμα, για να ξεχωρίζει σε κάθε χρώμα νηστείας. Όχι
              δακτύλιος (θα έμοιαζε με επιλεγμένη ημέρα, ενώ οι ημέρες δεν επιλέγονται) ούτε γέμισμα (το φόντο είναι το
              χρώμα της νηστείας). */}
          {today && (
            <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-lg border bg-card px-1.5 text-xs leading-4 font-semibold text-ink shadow-sm">
              Σήμερα
            </span>
          )}
        </button>
      </TooltipTrigger>
      {/* Η ημερομηνία, η περίοδος και (με το χρώμα του υπομνήματος) τι ισχύει, σε γραμμές. */}
      <TooltipContent side="top" sideOffset={8} collisionPadding={16} className="flex max-w-64 flex-col gap-1 px-3 py-2 text-left">
        <span className="font-semibold">{formatLong(date)}</span>
        {fast.period && <span className="opacity-80">{fast.period}</span>}
        <span className="flex items-center gap-2">
          <span className={cn('size-3 flex-none rounded-sm', cls)} />
          <span className="opacity-80">{fast.text}</span>
        </span>
      </TooltipContent>
    </Tooltip>
  );
}

/** Ημερολόγιο νηστείας: ο μήνας με χρώμα ανά ημέρα. Τι ισχύει κάθε ημέρα φαίνεται σε tooltip. Χωράει χωρίς κύλιση. */
export function FastCalendar({ open = true, now, onClose }: Props) {
  const today = startOfDay(now);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  // Σε κάθε άνοιγμα ο τρέχων μήνας (το παράθυρο μένει στη σελίδα και κρατά τον μήνα που κοιτάχτηκε τελευταίος).
  useEffect(() => {
    if (open) setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const first = (month.getDay() + 6) % 7; // Δευτέρα πρώτη
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const same = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  return (
    <Modal open={open} title="Νηστεία" onClose={onClose} size="narrow">
      <div className="mb-4 flex items-center justify-between gap-2">
        <IconButton aria-label="Προηγούμενος μήνας" onClick={() => shift(-1)}>
          <IconChevronLeft />
        </IconButton>
        <p className="font-display text-base font-semibold">
          {MONTHS[month.getMonth()]} {month.getFullYear()}
        </p>
        <IconButton aria-label="Επόμενος μήνας" onClick={() => shift(1)}>
          <IconChevron />
        </IconButton>
      </div>
      {/* Τετράγωνα σε όλο το πλάτος (7 στήλες), με ίσα κενά (8px) οριζόντια και κάθετα. */}
      <div className="grid grid-cols-7 gap-2 text-center">
        {WEEK.map((w) => (
          <span key={w} className="pb-1 text-xs font-medium text-muted-foreground">
            {w}
          </span>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          return <Day key={d.getDate()} date={d} today={same(d, today)} />;
        })}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
        {Object.values(LEVEL)
          .filter((x) => x !== null)
          .map((x) => (
            <li key={x.legend} className="flex items-center gap-2">
              <span className={cn('size-4 flex-none rounded', x.cls)} />
              {x.legend}
            </li>
          ))}
        <li className="flex items-center gap-2">
          <span className={cn("size-4 flex-none rounded", NONE)} />
          Χωρίς νηστεία
        </li>
      </ul>
    </Modal>
  );
}
