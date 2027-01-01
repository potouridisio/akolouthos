import { useEffect, useMemo, useRef, useState } from 'react';
import { Separator } from '@/components/ui/separator';
import { Command as CommandPrimitive } from 'cmdk';
import { Modal } from './modal';
import { COARSE, Hint, IconClose, IconSearch, NOTE } from './kit';
import { Button as UIButton } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import type { Section } from '../data/types';
import { type ReadingStore, useReading } from '../lib/reading-state';
import { FIND_MIN, findKey, findMatches, findSnippet, type FindMatch } from '../lib/find';

/** Η ετικέτα του cmdk ορατή (αναιρεί το inline sr-only), με το στυλ των ετικετών (LABEL). */
const VISIBLE_LABEL = [
  '[&_[cmdk-label]]:static! [&_[cmdk-label]]:m-0! [&_[cmdk-label]]:size-auto! [&_[cmdk-label]]:overflow-visible!',
  '[&_[cmdk-label]]:[clip:auto]! [&_[cmdk-label]]:whitespace-normal!',
  // (Οι κλάσεις του LABEL και του Label του shadcn, γραμμένες ολόκληρες για το Tailwind.)
  '[&_[cmdk-label]]:font-display [&_[cmdk-label]]:text-sm [&_[cmdk-label]]:font-medium [&_[cmdk-label]]:text-ink-soft [&_[cmdk-label]]:leading-none [&_[cmdk-label]]:select-none',
].join(' ');

/** Πόσα αποτελέσματα φαίνονται το πολύ. */
const LIMIT = 100;

/**
 * Αναζήτηση στην ακολουθία: το Command του shadcn σε παράθυρο. Τα σημεία με τη φράση, ανά ενότητα, με απόσπασμα· με την
 * επιλογή η σελίδα πηγαίνει εκεί και το τονίζει. Χωρίς τόνους και πνεύματα. Κάθε άνοιγμα ξεκινά από άδειο πεδίο, με όλες
 * τις ενότητες της ακολουθίας (περιεχόμενα), τονισμένη αυτή που διαβάζεται.
 */
export function FindDialog({
  open,
  sections,
  reading,
  onClose,
  onSelect,
  onSection,
}: {
  open: boolean;
  sections: Section[];
  reading: ReadingStore;
  onClose: () => void;
  onSelect: (m: FindMatch) => void;
  onSection: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const filled = sections.filter((s) => s.blocks.length > 0);
  const section = useReading(reading, 'section') ?? filled[0]?.id ?? '';
  // Η επιλογή του cmdk (βελάκια, Enter): στο άνοιγμα πάνω στην τρέχουσα ενότητα.
  const [picked, setPicked] = useState('');
  const input = useRef<HTMLInputElement>(null);
  // Στο άνοιγμα: άδειο πεδίο, με τον κέρσορα μέσα (όπως η αναζήτηση του shadcn). (Μετά την εστίαση του ίδιου του
  // παραθύρου από το Modal.)
  useEffect(() => {
    if (!open) return;
    setQuery('');
    setPicked(`s:${section}`);
    // (Στην αφή όχι: το πληκτρολόγιο θα έκρυβε τις ενότητες.)
    if (COARSE) return;
    const t = window.setTimeout(() => input.current?.focus(), 50);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const matches = useMemo(() => findMatches(sections, query), [sections, query]);
  // Ανά ενότητα, με τη σειρά της ακολουθίας.
  const groups: { si: number; items: { m: FindMatch; i: number }[] }[] = [];
  matches.slice(0, LIMIT).forEach((m, i) => {
    const g = groups.at(-1);
    if (g && g.si === m.si) g.items.push({ m, i });
    else groups.push({ si: m.si, items: [{ m, i }] });
  });
  const searching = findKey(query).length >= FIND_MIN;
  return (
    <Modal open={open} title="Αναζήτηση" onClose={onClose} size="narrow">
      {/* (Χωρίς φίλτρο του cmdk: τα αποτελέσματα έρχονται ήδη φιλτραρισμένα. overflow-visible: να μην κόβεται ο δακτύλιος
          εστίασης του πεδίου.) */}
      {/* Η ετικέτα: του cmdk (label), συνδεδεμένη από το ίδιο με το πεδίο (htmlFor, aria-labelledby). Είναι κρυφή από
          προεπιλογή (inline style): εδώ φαίνεται, με το στυλ των ετικετών (LABEL), όπως στα πεδία των Ρυθμίσεων. */}
      <Command shouldFilter={false} value={picked} onValueChange={setPicked} label="Αναζήτηση στην ακολουθία" className={`gap-2 overflow-visible bg-transparent ${VISIBLE_LABEL}`}>
        {/* Το πεδίο όπως τα πεδία των Ρυθμίσεων (Select): ετικέτα από πάνω, πλαίσιο, 40px, στρογγυλεμένο, σε κάρτα, με τον
            ίδιο δακτύλιο εστίασης. Μέσα δεξιά Χ για καθαρισμό, όπως στην επιλογή ναού. */}
        <div className="flex h-10 items-center gap-2 rounded-lg border border-input bg-card pl-3 pr-1 has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/30 dark:bg-input/30">
          <IconSearch className="size-4 flex-none text-muted-foreground" />
          <CommandPrimitive.Input
            ref={input}
            value={query}
            onValueChange={setQuery}
            placeholder="π.χ. Κύριε, εκέκραξα"
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground focus-visible:shadow-none"
          />
          {query && (
            <UIButton
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Καθαρισμός αναζήτησης"
              onClick={() => {
                setQuery('');
                input.current?.focus();
              }}
              className="flex-none text-muted-foreground"
            >
              <IconClose />
            </UIButton>
          )}
        </div>
        {/* Υπόδειξη κάτω από το πεδίο, όπως στις Ρυθμίσεις (γ΄ πρόσωπο: τι κάνει το πεδίο). */}
        <Hint>Βρίσκει και χωρίς τόνους.</Hint>
        {/* Κυλά μόνο η λίστα, με το ύψος της επιλογής ναού: το πεδίο μένει στη θέση του και το παράθυρο μικρό. */}
        {/* Γραμμή ανάμεσα στο σταθερό πεδίο και στη λίστα, σε όλο το πλάτος, όπως κάτω από τον τίτλο του παραθύρου. (-mb-2: η
            λίστα κυλά ώς τη γραμμή, χωρίς κενό.) */}
        <Separator className="-mx-4 mt-2 -mb-2 data-[orientation=horizontal]:w-auto" />
        <CommandList className="max-h-80">
          {!searching && (
            <CommandGroup heading="Ενότητες">
              {filled.map((s) => (
                <CommandItem
                  key={s.id}
                  value={`s:${s.id}`}
                  aria-current={s.id === section ? 'location' : undefined}
                  onSelect={() => onSection(s.id)}
                  className="px-3 py-2 aria-[current]:font-semibold aria-[current]:text-brand"
                >
                  {s.title}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {searching && <CommandEmpty>Δε βρέθηκαν αποτελέσματα στην ακολουθία.</CommandEmpty>}
          {groups.map((g) => (
            <CommandGroup key={g.si} heading={sections[g.si]?.title}>
              {g.items.map(({ m, i }) => (
                <CommandItem key={i} value={String(i)} onSelect={() => onSelect(m)} className="block px-3 py-2 leading-snug">
                  {findSnippet(m.text, query).map((p, j) =>
                    p.mark ? (
                      <mark key={j} className="bg-transparent font-semibold text-ink">
                        {p.text}
                      </mark>
                    ) : (
                      <span key={j}>{p.text}</span>
                    ),
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          {matches.length > LIMIT && (
            <p className={`px-3 py-2 ${NOTE}`}>
              Εμφανίζονται τα πρώτα {LIMIT} από {matches.length}. Γράψτε περισσότερες λέξεις.
            </p>
          )}
        </CommandList>
      </Command>
    </Modal>
  );
}
