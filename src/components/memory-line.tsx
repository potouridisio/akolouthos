import { cn } from '@/lib/utils';
import { shortMemory } from '../typikon';
import { IconChevron, InfoPopover, MOTION, TapTip } from './kit';

/**
 * Η μνήμη της ημέρας σε μία γραμμή: η κύρια, σύντομα, και με πάτημα στη γραμμή ανοίγουν όλες οι μνήμες σε popover.
 * Απλό κείμενο, χωρίς βέλος, όταν δεν έχει τίποτα παραπάνω να δείξει (αν κόβεται, ολόκληρο σε tooltip).
 */
export function MemoryLine({ commemorations, className }: { commemorations: string[]; className?: string }) {
  const short = shortMemory(commemorations);
  const plain = (s: string) => s.replace(/^Μνήμη /, '').replace(/\.$/, '').toLowerCase();
  const more = commemorations.length > 1 || (!!short && plain(commemorations[0] ?? '') !== plain(short));
  if (!short) return null;
  const text = <span className="min-w-0 truncate">{short}</span>;
  return (
    <div className={cn('flex h-6 min-w-0 items-center leading-6 text-ink-soft', className)}>
      {more ? (
        // (24px στη γραμμή, με μεγαλύτερη περιοχή αφής προς τα κάτω: από πάνω είναι η ημερομηνία.)
        <InfoPopover
          data-part="memory"
          aria-label={`Όλες οι μνήμες: ${short}`}
          title="Μνήμη"
          text={
            <ul className={commemorations.length > 1 ? 'list-disc space-y-1 pl-4' : ''}>
              {commemorations.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          }
          className={`group relative flex min-w-0 items-center gap-1 rounded-lg text-left after:absolute after:inset-x-0 after:top-0 after:-bottom-4 hover:text-brand ${MOTION}`}
        >
          {text}
          <IconChevron className={`text-ink-soft group-hover:text-brand ${MOTION}`} />
        </InfoPopover>
      ) : (
        <TapTip text={short}>{text}</TapTip>
      )}
    </div>
  );
}
