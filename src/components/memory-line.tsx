import { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { shortMemory } from '../typikon';
import { FOCUS, IconChevron, MOTION } from './kit';

/**
 * Η μνήμη της ημέρας σε μία γραμμή: η κύρια, σύντομα, και με πάτημα στη γραμμή ανοίγουν όλες οι μνήμες σε popover.
 * Απλό κείμενο, χωρίς βέλος, όταν δεν έχει τίποτα παραπάνω να δείξει.
 */
export function MemoryLine({ commemorations, className }: { commemorations: string[]; className?: string }) {
  const short = shortMemory(commemorations);
  const plain = (s: string) => s.replace(/^Μνήμη /, '').replace(/\.$/, '').toLowerCase();
  const line = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);
  const more = cut || commemorations.length > 1 || (!!short && plain(commemorations[0] ?? '') !== plain(short));
  useLayoutEffect(() => {
    const el = line.current;
    if (!el) return;
    const measure = () => setCut(el.scrollWidth > el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [short, more]);
  if (!short) return null;
  const text = (
    <span ref={line} className="min-w-0 truncate">
      {short}
    </span>
  );
  return (
    <div className={cn('flex h-6 min-w-0 items-center leading-6 text-ink-soft', className)}>
      {more ? (
        <Popover>
          {/* (24px στη γραμμή, με μεγαλύτερη περιοχή αφής προς τα κάτω: από πάνω είναι η ημερομηνία.) */}
          <PopoverTrigger
            data-part="memory"
            aria-label={`Όλες οι μνήμες: ${short}`}
            className={`group relative flex min-w-0 cursor-pointer items-center gap-1 rounded-lg text-left after:absolute after:inset-x-0 after:top-0 after:-bottom-4 hover:text-brand ${FOCUS} ${MOTION}`}
          >
            {text}
            <IconChevron className={`text-ink-soft group-hover:text-brand ${MOTION}`} />
          </PopoverTrigger>
          <PopoverContent align="start" collisionPadding={16} className="w-80 max-w-[calc(100vw-2rem)]">
            <PopoverHeader>
              <PopoverTitle>Μνήμη</PopoverTitle>
              <ul className="flex flex-col gap-2 text-muted-foreground">
                {commemorations.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </PopoverHeader>
          </PopoverContent>
        </Popover>
      ) : (
        text
      )}
    </div>
  );
}
