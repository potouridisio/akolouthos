import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { Modal } from './modal';
import { Hint, IconClose, IconSearch, NOTE } from './kit';
import { Button as UIButton } from '@/components/ui/button';
import { Command } from '@/components/ui/command';
import { addDays, dayMonth, nameDaysOn, nameKey, startOfDay, weekdayName, whenCelebrates } from '../calendar';

/** Η ετικέτα του cmdk ορατή, με το στυλ των ετικετών (όπως στην αναζήτηση της ακολουθίας). */
const VISIBLE_LABEL = [
  '[&_[cmdk-label]]:static! [&_[cmdk-label]]:m-0! [&_[cmdk-label]]:size-auto! [&_[cmdk-label]]:overflow-visible!',
  '[&_[cmdk-label]]:[clip:auto]! [&_[cmdk-label]]:whitespace-normal!',
  '[&_[cmdk-label]]:font-display [&_[cmdk-label]]:text-sm [&_[cmdk-label]]:font-medium [&_[cmdk-label]]:text-ink-soft [&_[cmdk-label]]:leading-none [&_[cmdk-label]]:select-none',
].join(' ');

/** Ομάδα με επικεφαλίδα, όπως οι ομάδες του Command (CommandGroup). */
function Group({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="py-1">
      <h3 className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{heading}</h3>
      <ul className="m-0 list-none p-0">{children}</ul>
    </section>
  );
}

/** «Σήμερα», «Αύριο» ή η ημέρα («Τρίτη 15 Δεκεμβρίου»). */
function dayName(d: Date, today: Date): string {
  const t = startOfDay(today);
  if (d.getTime() === t.getTime()) return 'Σήμερα';
  if (d.getTime() === addDays(t, 1).getTime()) return 'Αύριο';
  return `${weekdayName(d)} ${dayMonth(d)}`;
}

/**
 * Ονομαστικές εορτές: ποιοι γιορτάζουν την ημέρα της σελίδας και την επόμενη, και «Πότε γιορτάζει;» με όνομα (χωρίς
 * τόνους). Ίδιο πεδίο και λίστα με την αναζήτηση της ακολουθίας (Command του shadcn).
 */
export function NameDaysDialog({ open, day, today, onClose }: { open: boolean; day: Date; today: Date; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    setQuery('');
  }, [open]);
  const matches = useMemo(() => whenCelebrates(query, today), [query, today]);
  const searching = nameKey(query).length > 0;
  const days = [startOfDay(day), addDays(startOfDay(day), 1)].map((d) => ({ d, entries: nameDaysOn(d) }));
  return (
    <Modal open={open} title="Γιορτές" onClose={onClose} size="narrow">
      <Command shouldFilter={false} label="Πότε γιορτάζει;" className={`gap-2 overflow-visible bg-transparent ${VISIBLE_LABEL}`}>
        <div className="flex h-10 items-center gap-2 rounded-lg border border-input bg-card pl-3 pr-1 has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/30 dark:bg-input/30">
          <IconSearch className="size-4 flex-none text-muted-foreground" />
          <CommandPrimitive.Input
            ref={input}
            value={query}
            onValueChange={setQuery}
            placeholder="π.χ. Γιώργος"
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
        <Hint>Βρίσκει και χωρίς τόνους. Μόνο τα συνηθισμένα ονόματα.</Hint>
        {/* Λίστα μόνο για ανάγνωση (δεν επιλέγεται τίποτα): οι ομάδες με την επικεφαλίδα του Command, χωρίς «επιλεγμένη» γραμμή. */}
        <div className="p-1">
          {searching ? (
            matches.length === 0 ? (
              <p className="py-6 text-center text-sm">Δε βρέθηκε γιορτή με αυτό το όνομα.</p>
            ) : (
              <Group heading="Επόμενη γιορτή">
                {matches.map((m) => (
                  <li key={m.name} className="flex items-baseline justify-between gap-4 px-3 py-2 text-sm leading-snug">
                    <span className="min-w-0">
                      <span className="font-semibold text-ink">{m.name}</span>
                      <span className={`block ${NOTE}`}>{m.of}</span>
                    </span>
                    <span className="flex-none text-ink-soft">{dayName(m.date, today)}</span>
                  </li>
                ))}
              </Group>
            )
          ) : (
            days.map(({ d, entries }) => (
              <Group key={d.getTime()} heading={dayName(d, today)}>
                {entries.length === 0 ? (
                  <li className={`px-3 py-2 ${NOTE}`}>Δε γιορτάζει κάποιο συνηθισμένο όνομα.</li>
                ) : (
                  entries.map((e) => (
                    <li key={e.of} className="px-3 py-2 text-sm leading-snug">
                      <span className="font-semibold text-ink">{e.names.join(', ')}</span>
                      <span className={`block ${NOTE}`}>{e.of}</span>
                    </li>
                  ))
                )}
              </Group>
            ))
          )}
        </div>
      </Command>
    </Modal>
  );
}
