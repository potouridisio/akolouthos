import { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button as UIButton } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { shortMemory } from '../typikon';
import { IconInfo } from './kit';

/**
 * Η μνήμη της ημέρας σε μία γραμμή: η κύρια, σύντομα, και δίπλα κουμπί πληροφορίας που ανοίγει όλες τις μνήμες σε popover.
 * Το κουμπί λείπει όταν δεν έχει τίποτα παραπάνω να δείξει.
 */
export function MemoryLine({ commemorations, className }: { commemorations: string[]; className?: string }) {
  const short = shortMemory(commemorations);
  const plain = (s: string) => s.replace(/^Μνήμη /, '').replace(/\.$/, '').toLowerCase();
  const line = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const el = line.current;
    if (!el) return;
    const measure = () => setCut(el.scrollWidth > el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [short]);
  if (!short) return null;
  const more = cut || plain(commemorations.join(' · ')) !== plain(short);
  return (
    <div className={cn('flex h-6 min-w-0 items-center gap-1 leading-6 text-ink-soft', className)}>
      <span ref={line} className="min-w-0 truncate">
        {short}
      </span>
      {more && (
        <Popover>
          <PopoverTrigger asChild>
            {/* (24px στη γραμμή, με μεγαλύτερη περιοχή αφής γύρω.) */}
            <UIButton type="button" variant="ghost" size="icon-xs" aria-label="Όλες οι μνήμες" className="relative flex-none text-brand after:absolute after:-inset-2">
              <IconInfo className="size-4" />
            </UIButton>
          </PopoverTrigger>
          <PopoverContent collisionPadding={16} className="w-80 max-w-[calc(100vw-2rem)]">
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
      )}
    </div>
  );
}
