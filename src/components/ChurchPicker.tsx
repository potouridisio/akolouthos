import { useEffect, useRef, useState } from "react";
import { Check as PhCheck } from "@phosphor-icons/react";
import { Modal } from "./Modal";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button, Hint, IconChurch, IconPin, IconSpinner, NOTE } from "./kit";
import type { Church } from "../data/types";
import { feastById, matchChurchFeast } from "../typikon/church";
import { useGeolocation } from "../hooks/useGeolocation";
import { fetchNearestChurches, searchChurches } from "../lib/overpass";
import { formatDistance } from "../lib/format";
import { cn } from "@/lib/utils";

function feastLabel(c: Church): string {
  const f = feastById(c.feastId) ?? matchChurchFeast(c.name);
  return f ? f.name.split(" · ")[0]! : "Εορτή άγνωστη";
}

/** Από πόσους χαρακτήρες ξεκινά η αναζήτηση με όνομα, και μετά από πόση παύση στην πληκτρολόγηση. */
const MIN_CHARS = 3;
const DEBOUNCE_MS = 500;

/**
 * Αναζήτηση ναού (Command του shadcn): με όνομα και περιοχή (σε όλη την Ελλάδα και την Κύπρο), ή οι κοντινοί ναοί από τη
 * θέση της συσκευής. Το ίδιο στοιχείο στις Ρυθμίσεις (μέσα σε Popover) και στο παράθυρο «Ναός».
 */
export function ChurchSearch({ current, onSelect, className }: { current: Church | null; onSelect: (c: Church) => void; className?: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Church[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [nearby, setNearby] = useState<Church[] | null>(null);
  const [locating, setLocating] = useState(false);
  const [nearError, setNearError] = useState<string | null>(null);
  const origin = useRef<{ lat: number; lon: number } | undefined>(undefined);
  const geo = useGeolocation();

  const q = query.trim();
  useEffect(() => {
    if (q.length < MIN_CHARS) {
      setResults(null);
      setSearching(false);
      return;
    }
    const ctrl = new AbortController();
    setSearching(true);
    setSearchError(false);
    const timer = window.setTimeout(() => {
      searchChurches(q, ctrl.signal, origin.current)
        .then((r) => setResults(r))
        .catch(() => !ctrl.signal.aborted && (setResults([]), setSearchError(true)))
        .finally(() => !ctrl.signal.aborted && setSearching(false));
    }, DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [q]);

  async function findNearby() {
    setNearError(null);
    setLocating(true);
    try {
      const pos = await geo.request();
      origin.current = { lat: pos.lat, lon: pos.lon };
      try {
        setNearby(await fetchNearestChurches(pos.lat, pos.lon));
      } catch {
        setNearError("Δε βρέθηκαν κοντινοί ναοί αυτή τη στιγμή.");
      }
    } catch (e) {
      setNearError((e as Error).message);
    } finally {
      setLocating(false);
    }
  }

  const item = (c: Church) => (
    <CommandItem key={c.id} value={c.id} onSelect={() => onSelect(c)} className="gap-4 px-3 py-2">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{c.name}</span>
        <span className={`truncate ${NOTE}`}>
          {feastLabel(c)}
          {c.city ? ` · ${c.city}` : ""}
        </span>
      </span>
      {c.distance !== undefined && <span className={`flex-none ${NOTE}`}>{formatDistance(c.distance)}</span>}
      <PhCheck className={cn("size-4 text-brand", current?.id === c.id ? "opacity-100" : "opacity-0")} />
    </CommandItem>
  );

  const status = (text: string) => <p className={`px-3 py-6 text-center ${NOTE}`}>{text}</p>;

  return (
    // (Χωρίς φίλτρο του cmdk: τα αποτελέσματα έρχονται ήδη φιλτραρισμένα από την αναζήτηση.)
    <Command shouldFilter={false} className={cn("bg-transparent", className)}>
      <CommandInput value={query} onValueChange={setQuery} placeholder="Όνομα ναού ή περιοχή" className="focus-visible:shadow-none" />
      <CommandList className="max-h-80">
        {q.length >= MIN_CHARS ? (
          searching ? (
            <div className={`flex items-center justify-center gap-2 px-3 py-6 ${NOTE}`}>
              <IconSpinner className="animate-spin" />
              Αναζήτηση…
            </div>
          ) : results && results.length > 0 ? (
            <CommandGroup heading="Αποτελέσματα">{results.map(item)}</CommandGroup>
          ) : (
            status(searchError ? "Η αναζήτηση δεν είναι διαθέσιμη αυτή τη στιγμή." : "Δε βρέθηκαν ναοί με αυτό το όνομα.")
          )
        ) : (
          <CommandGroup heading="Κοντινοί ναοί">
            {nearby?.map(item)}
            <CommandItem value="__nearby" onSelect={() => void findNearby()} disabled={locating} className="px-3 py-2">
              {locating ? <IconSpinner className="animate-spin" /> : <IconPin />}
              {locating ? "Αναζήτηση…" : nearby ? "Νέα αναζήτηση κοντινών ναών" : "Αναζήτηση κοντινών ναών"}
            </CommandItem>
            {(nearError || (nearby && nearby.length === 0)) && status(nearError ?? "Δε βρέθηκαν ναοί κοντά σας.")}
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
}

/**
 * Επιλογή ναού για τις Ρυθμίσεις: κουμπί με τον επιλεγμένο ναό που ανοίγει την αναζήτηση σε Popover, και «Αφαίρεση»
 * δίπλα (όπως η ημερομηνία με το «Σήμερα»).
 */
export function ChurchSelect({ current, onSelect }: { current: Church | null; onSelect: (c: Church | null) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button role="combobox" aria-expanded={open} className="min-w-0 flex-1 justify-start font-normal">
            <IconChurch className="text-muted-foreground" />
            <span className="truncate">{current?.name ?? "Δεν έχει επιλεγεί ναός"}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
          <ChurchSearch
            current={current}
            onSelect={(c) => {
              onSelect(c);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {/* Καταργεί την επιλογή: χωρίς απολυτίκιο/κοντάκιο Ναού και θρονική εορτή. */}
      <Button onClick={() => onSelect(null)} disabled={!current} className="flex-none">
        Αφαίρεση
      </Button>
    </div>
  );
}

interface Props {
  open?: boolean;
  current: Church | null;
  onSelect: (c: Church | null) => void;
  onClose: () => void;
}

/** Παράθυρο «Ναός» (από την κεφαλίδα, το υποσέλιδο, το απολυτίκιο του Ναού): η ίδια επιλογή με τις Ρυθμίσεις. */
export function ChurchPicker({ open = true, current, onSelect, onClose }: Props) {
  return (
    <Modal open={open} title="Ναός" onClose={onClose} size="narrow">
      <div className="flex flex-col gap-2">
        <ChurchSelect
          current={current}
          onSelect={(c) => {
            onSelect(c);
            if (c) onClose();
          }}
        />
        <Hint>Ορίζει το απολυτίκιο, το κοντάκιο και την εορτή του Ναού.</Hint>
      </div>
    </Modal>
  );
}
