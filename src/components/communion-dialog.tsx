import { useMemo, useState } from 'react';
import { Modal } from './modal';
import { Section } from './section';
import { TextBlock } from './text-block';
import { FOCUS } from './kit';
import { communionAfter, communionBefore } from '../typikon/communion';
import { sameSpeaker } from '../typikon/tips';

interface Props {
  open?: boolean;
  onClose: () => void;
}

type Part = 'before' | 'after';
const PARTS: { value: Part; label: string }[] = [
  { value: 'before', label: 'Πριν' },
  { value: 'after', label: 'Μετά' },
];

/**
 * Ακολουθία της Θείας Μεταλήψεως: «Πριν» (Κανών, Ψαλμοί, Ευχές) και «Μετά» (Ευχαριστία), σε παράθυρο όπως η «Νηστεία».
 * Τα κείμενα με την ίδια εμφάνιση με την ανάγνωση των ακολουθιών.
 */
export function CommunionDialog({ open = true, onClose }: Props) {
  const [part, setPart] = useState<Part>('before');
  const sections = useMemo(() => (part === 'before' ? communionBefore() : communionAfter()), [part]);
  return (
    <Modal open={open} title="Θεία Μετάληψη" onClose={onClose}>
      {/* Επιλογή όπως οι καρτέλες μέσα στις ακολουθίες. */}
      <div role="radiogroup" aria-label="Πριν ή μετά τη Θεία Μετάληψη" className="grid grid-cols-2 gap-1 rounded-lg border bg-card p-1">
        {PARTS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={part === o.value}
            data-state={part === o.value ? 'active' : 'inactive'}
            onClick={() => setPart(o.value)}
            className={`h-8 cursor-pointer rounded-md text-sm font-medium text-muted-foreground hover:text-ink data-[state=active]:bg-gold-bg data-[state=active]:text-brand ${FOCUS}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="text-base leading-7 [&>section:first-child]:mt-8">
        {sections.map((s, si) => (
          <Section key={`${part}-${s.id}`} id={`communion-${part}-${si}`} title={s.title}>
            {s.blocks.map((b, bi) =>
              b.kind === 'text' || b.kind === 'rubric' ? (
                <li key={bi}>
                  <TextBlock
                    block={b}
                    code=""
                    here={false}
                    checkMode={false}
                    text={b.text}
                    onTap={() => {}}
                    continued={sameSpeaker(s.blocks[bi - 1], b)}
                    first={bi === 0}
                  />
                </li>
              ) : null,
            )}
          </Section>
        ))}
      </div>
    </Modal>
  );
}
