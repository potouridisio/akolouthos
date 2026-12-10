import { useEffect, useMemo, useState } from 'react';
import { Modal } from './modal';
import { Hint, IconSpinner, NOTE } from './kit';
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { SERVICE_NAMES } from '../typikon';
import { dayMonth, weekdayName } from '../calendar';
import { isoDate, servedDay } from '../lib/route';
import { nextHits, queryWords, search, searchIndex, type SearchEntry, type SearchHit } from '../lib/search';

const parseDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y!, m! - 1, d!);
};

/** «Πέμπτη 10 Δεκεμβρίου · Εσπερινός» (η ημέρα που τελείται: ο Εσπερινός την παραμονή). */
function hitLabel(h: SearchHit): string {
  const day = servedDay({ date: parseDate(h.date), service: h.service });
  return `${weekdayName(day)} ${dayMonth(day)} · ${SERVICE_NAMES[h.service]}`;
}

/**
 * Αναζήτηση στα κείμενα των ακολουθιών (Command του shadcn): γράφετε λίγες λέξεις από έναν ύμνο, χωρίς τόνους, και
 * βλέπετε πού και πότε ψάλλεται. Με την επιλογή ανοίγει η ακολουθία, στο κείμενο.
 */
export function Search({ open = true, now, onClose, onSelect }: { open?: boolean; now: Date; onClose: () => void; onSelect: (hit: SearchHit, entry: SearchEntry) => void }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  useEffect(() => {
    if (open && !index) void searchIndex(now).then(setIndex);
  }, [open, index, now]);
  const words = queryWords(query);
  const results = useMemo(() => (index ? search(index, query) : []), [index, query]);
  const today = isoDate(now);

  const status = (text: string) => <p className={`px-3 py-4 text-center ${NOTE}`}>{text}</p>;
  return (
    <Modal open={open} title="Αναζήτηση" onClose={onClose}>
      <Command shouldFilter={false} className="bg-transparent">
        <CommandInput value={query} onValueChange={setQuery} aria-label="Αναζήτηση στα κείμενα" placeholder="Λέξεις από ύμνο ή ανάγνωσμα" className="focus-visible:shadow-none" />
        <CommandList className="max-h-none">
          {!index ? (
            <div className={`flex items-center justify-center gap-2 px-3 py-4 ${NOTE}`}>
              <IconSpinner className="animate-spin" />
              Φόρτωση κειμένων…
            </div>
          ) : !words.length ? (
            <div className="px-3 py-4">
              <Hint>Γράψτε λίγες λέξεις, και χωρίς τόνους (π.χ. «η γεννησις σου»). Θα δείτε σε ποια ακολουθία και ποια ημέρα λέγεται το κείμενο.</Hint>
            </div>
          ) : results.length === 0 ? (
            status('Δε βρέθηκαν κείμενα με αυτές τις λέξεις.')
          ) : (
            <CommandGroup heading={results.length === 40 ? 'Τα πρώτα 40 αποτελέσματα' : `${results.length} ${results.length === 1 ? 'αποτέλεσμα' : 'αποτελέσματα'}`}>
              {results.map(({ entry, parts }, i) => {
                const hits = nextHits(entry, today);
                return (
                  <CommandItem key={i} value={String(i)} onSelect={() => onSelect(hits[0]!, entry)} className="flex-col items-start gap-1 px-3 py-2">
                    {entry.label && <span className="font-medium">{entry.label}</span>}
                    <span className="text-sm leading-snug">
                      {parts.map((p, j) => (p.mark ? <mark key={j} className="rounded-sm bg-gold-bg text-ink">{p.text}</mark> : <span key={j}>{p.text}</span>))}
                    </span>
                    <span className={NOTE}>
                      {hits.map(hitLabel).join(', ')}
                      {entry.hits.length > hits.length && ` και ${entry.hits.length - hits.length} ακόμη`}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </Modal>
  );
}

/** Τα γράμματα μόνο (χωρίς τόνους, κενά και σημεία στίξης): για να βρεθεί το κείμενο στη σελίδα. */
export function letters(s: string): string {
  return (s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ').match(/\p{L}/gu) ?? []).join('');
}
