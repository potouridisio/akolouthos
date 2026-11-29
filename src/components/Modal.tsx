import type { ReactNode } from 'react';
import { IconButton, IconClose } from './ui';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Bottom sheet στο κινητό, κεντραρισμένο παράθυρο σε μεγάλη οθόνη. */
export function Modal({ title, onClose, children }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 pt-8 backdrop-blur-sm sm:items-center sm:p-8"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-2xl flex-col rounded-t-3xl bg-paper pb-safe shadow-2xl sm:rounded-3xl"
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-line sm:hidden" />
        <div className="flex items-center justify-between px-4 pb-2 pt-3">
          <h2 className="font-serif text-2xl font-normal text-rubric">{title}</h2>
          <IconButton onClick={onClose} aria-label="Κλείσιμο">
            <IconClose />
          </IconButton>
        </div>
        <div className="overflow-y-auto px-4 pb-5 pt-1">{children}</div>
      </div>
    </div>
  );
}
