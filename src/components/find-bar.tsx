import { useEffect, useRef, useState } from 'react';
import { IconButton, IconClose, IconFindNext, IconFindPrev, IconSearch, NOTE } from './kit';
import { FIND_MIN, findKey } from '../lib/find';

interface Props {
  /** Η φράση που ψάχνεται (μετά την πληκτρολόγηση). */
  onQuery: (q: string) => void;
  /** Το τρέχον σημείο (από 0) και πόσα βρέθηκαν. */
  index: number;
  count: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

/** Μετά από πόση παύση στην πληκτρολόγηση ψάχνει (για να μην κυλά η σελίδα σε κάθε γράμμα). */
const DEBOUNCE_MS = 300;

/**
 * Αναζήτηση στην ακολουθία: γραμμή κάτω στην οθόνη (στη θέση των πλωτών κουμπιών), όπως η «εύρεση» του browser· το
 * κείμενο μένει ορατό από πάνω. Enter: επόμενο, Shift+Enter: προηγούμενο, Esc: κλείσιμο.
 */
export function FindBar({ onQuery, index, count, onPrev, onNext, onClose }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  /** Η φράση που έχει ήδη ψαχτεί (το Enter δεν περιμένει την παύση). */
  const [sent, setSent] = useState('');
  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    const t = window.setTimeout(() => setSent(text), DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [text]);
  useEffect(() => onQuery(sent), [sent, onQuery]);
  const searching = findKey(sent).length >= FIND_MIN;
  return (
    // Η εστίαση στο πεδίο: ο δακτύλιος της εφαρμογής (3px) γύρω από όλη τη γραμμή, όχι μέσα της γύρω από το κείμενο.
    <div role="search" className="pointer-events-auto flex h-12 w-full items-center gap-1 rounded-lg border bg-card pl-3 pr-2 shadow-lg has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/30">
      <IconSearch className="flex-none text-muted-foreground" />
      <input
        ref={input}
        type="search"
        enterKeyHint="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            // Η φράση μόλις γράφτηκε: ψάχνεται τώρα (στο πρώτο σημείο). Αλλιώς το επόμενο/προηγούμενο.
            if (text !== sent) setSent(text);
            else if (e.shiftKey) onPrev();
            else onNext();
          } else if (e.key === 'Escape') onClose();
        }}
        aria-label="Αναζήτηση στην ακολουθία"
        placeholder="Αναζήτηση στην ακολουθία"
        className="h-full min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-muted-foreground focus-visible:shadow-none [&::-webkit-search-cancel-button]:hidden"
      />
      {/* (Ανακοινώνεται και στους αναγνώστες οθόνης.) */}
      <span aria-live="polite" className={`ml-2 flex-none whitespace-nowrap tabular-nums ${NOTE}`}>
        {searching ? (count ? `${index + 1}/${count}` : 'Δε βρέθηκε') : ''}
      </span>
      <IconButton size="icon-sm" aria-label="Προηγούμενο" onClick={onPrev} disabled={count < 2} className="ml-1">
        <IconFindPrev />
      </IconButton>
      <IconButton size="icon-sm" aria-label="Επόμενο" onClick={onNext} disabled={count < 2}>
        <IconFindNext />
      </IconButton>
      <IconButton size="icon-sm" aria-label="Κλείσιμο" onClick={onClose}>
        <IconClose />
      </IconButton>
    </div>
  );
}
