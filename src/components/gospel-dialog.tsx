import type { DayGospel } from '../typikon/gospel';
import { substitute } from '../lib/format';
import { LABEL } from './kit';
import { Modal } from './modal';

interface Props {
  open?: boolean;
  /** Το Ευαγγέλιο της ημέρας (null: δε διαβάζεται, undefined: δεν υπάρχουν κείμενα). */
  gospel: DayGospel | null | undefined;
  onClose: () => void;
}

/** Το Ευαγγέλιο της ημέρας σε παράθυρο: η παραπομπή και απλό κείμενο, για διάβασμα (χωρίς κάρτα και ρόλους). */
export function GospelDialog({ open, gospel, onClose }: Props) {
  return (
    <Modal open={open} title="Ευαγγέλιο" onClose={onClose}>
      {gospel ? (
        <>
          {/* (Απόσταση και ύψος γραμμής όπως οι ετικέτες των πεδίων: FieldLabel.) */}
          <p className={`mb-2 mt-0 leading-none ${LABEL}`}>{gospel.cite}</p>
          {/* (Το μέγεθος και το διάστιχο των Ρυθμίσεων, όπως στην ανάγνωση.) */}
          <div data-part="gospel-text" className="flex flex-col gap-4 text-pretty text-(length:--text-size) leading-(--text-leading)">
            {substitute(gospel.block.text ?? '').split('\n').map((line, i) => (
              <p key={i} className="m-0">{line}</p>
            ))}
          </div>
        </>
      ) : (
        <p className="m-0 text-sm text-ink-soft">{gospel === null ? 'Σήμερα δε διαβάζεται Ευαγγέλιο.' : 'Το κείμενο δεν υπάρχει ακόμη στην εφαρμογή.'}</p>
      )}
    </Modal>
  );
}
