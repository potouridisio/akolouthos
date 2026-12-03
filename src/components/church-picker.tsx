import { useEffect, useRef, useState } from "react";
import { Check as PhCheck } from "@phosphor-icons/react";
import { Modal } from "./modal";
import { Button as UIButton } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button, Hint, IconChurch, IconClose, IconPin, IconSaints, IconSpinner, NOTE } from "./kit";
import type { Church } from "../data/types";
import { SAINT_ORDER, type LocalMonastery, type LocalSaint } from "../data/local-saints";
import { feastById, matchChurchFeast, patronFeasts } from "../typikon/church";
import { dayMonth } from "../calendar";
import { useGeolocation } from "../hooks/use-geolocation";
import { fetchNearbyChurches, fetchNearestChurches, nameMatches, searchChurches } from "../lib/overpass";
import { formatDistance } from "../lib/format";
import { locationPermission } from "../lib/native";
import { cn } from "@/lib/utils";

function feastLabel(c: Church): string {
  const f = feastById(c.feastId) ?? matchChurchFeast(c.name);
  return f ? f.name.split(" · ")[0]! : "Εορτή άγνωστη";
}

/** Από πόσους χαρακτήρες ξεκινά η αναζήτηση σε όλη την Ελλάδα, και μετά από πόση παύση στην πληκτρολόγηση. */
const MIN_CHARS = 3;
const DEBOUNCE_MS = 500;
/** Ακτίνα των «κοντινών» ναών (μέτρα). */
const AROUND_M = 20_000;

/**
 * Αναζήτηση ναού (Command του shadcn). Με τη θέση της συσκευής: πρώτα οι ναοί γύρω (20 χλμ.), φιλτραρισμένοι αμέσως καθώς
 * γράφεις, και με μισές λέξεις («Αγίου Γεωρ»). Από κάτω οι ναοί σε όλη την Ελλάδα και την Κύπρο (με όνομα και περιοχή).
 * Το ίδιο στοιχείο στις Ρυθμίσεις και στο παράθυρο «Ναός».
 */
function ChurchSearch({ current, onSelect, className }: { current: Church | null; onSelect: (c: Church) => void; className?: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Church[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  /** Οι ναοί γύρω από τη θέση: η αναζήτηση φιλτράρει πρώτα αυτούς. */
  const [around, setAround] = useState<Church[] | null>(null);
  const [locating, setLocating] = useState(false);
  const [widening, setWidening] = useState(false);
  const [widened, setWidened] = useState(false);
  const [nearError, setNearError] = useState<string | null>(null);
  const origin = useRef<{ lat: number; lon: number } | undefined>(undefined);
  const geo = useGeolocation();

  async function locate(ask: boolean) {
    setNearError(null);
    setLocating(true);
    try {
      const pos = await geo.request();
      origin.current = { lat: pos.lat, lon: pos.lon };
      // Οι κοντινοί (γρήγορα, συνήθως ήδη αποθηκευμένοι). Η μεγάλη ακτίνα μόνο με το κουμπί (αργεί).
      try {
        setAround(await fetchNearestChurches(pos.lat, pos.lon));
      } catch {
        if (ask) setNearError("Δε βρέθηκαν κοντινοί ναοί αυτή τη στιγμή.");
      }
    } catch (e) {
      if (ask) setNearError((e as Error).message);
    } finally {
      setLocating(false);
    }
  }

  /** «Αναζήτηση σε μεγαλύτερη απόσταση»: οι ναοί σε όλη την ακτίνα, μαζί με όσους ήδη φαίνονται. */
  async function widen() {
    const pos = origin.current;
    if (!pos) return;
    setWidening(true);
    try {
      const wide = await fetchNearbyChurches(pos.lat, pos.lon, AROUND_M);
      setAround((prev) => {
        const ids = new Set(wide.map((c) => c.id));
        return [...wide, ...(prev ?? []).filter((c) => !ids.has(c.id))].sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
      });
      setWidened(true);
    } catch {
      setNearError("Η αναζήτηση σε μεγαλύτερη απόσταση δεν είναι διαθέσιμη αυτή τη στιγμή.");
    } finally {
      setWidening(false);
    }
  }

  // Αν η άδεια θέσης έχει ήδη δοθεί, η θέση και οι γύρω ναοί χωρίς ερώτηση. (Χωρίς άδεια δε ζητείται εδώ: μόνο με την
  // «Αναζήτηση κοντινών ναών».)
  useEffect(() => {
    void locationPermission().then((st) => {
      if (st === "granted") void locate(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const q = query.trim();
  // Κοντά: φίλτρο στους γύρω ναούς (άμεσο). Σε όλη την Ελλάδα: Nominatim, μόλις σταματήσει η πληκτρολόγηση.
  const near = q && around ? around.filter((c) => nameMatches(c.name, q)).slice(0, 30) : [];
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
  // (Όσοι είναι ήδη στα «Κοντά σας» δεν ξαναφαίνονται.)
  const nearIds = new Set(near.map((c) => c.id));
  const far = (results ?? []).filter((c) => !nearIds.has(c.id));

  // Όνομα και απόσταση. Από κάτω πού είναι (συνοικία, πόλη) και η εορτή του: ξεχωρίζουν οι πολλοί ναοί με το ίδιο όνομα.
  const item = (c: Church) => {
    const place = [c.area, c.city].filter(Boolean).join(", ");
    return (
      <CommandItem key={c.id} value={c.id} onSelect={() => onSelect(c)} className="items-start gap-4 px-3 py-2">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate font-medium">{c.name}</span>
          {place && <span className="truncate text-xs text-ink">{place}</span>}
          <span className={`truncate ${NOTE}`}>{feastLabel(c)}</span>
        </span>
        {/* (Ύψος γραμμής όσο του ονόματος: όνομα, απόσταση και τικ στην ίδια ευθεία.) */}
        {c.distance !== undefined && <span className={`flex-none leading-5 ${NOTE}`}>{formatDistance(c.distance)}</span>}
        <PhCheck className={cn("mt-0.5 size-4 text-brand", current?.id === c.id ? "opacity-100" : "opacity-0")} />
      </CommandItem>
    );
  };

  const status = (text: string) => <p className={`px-3 py-4 text-center ${NOTE}`}>{text}</p>;
  const locateItem = (
    <CommandItem value="__nearby" onSelect={() => void locate(true)} disabled={locating} className="px-3 py-2">
      {locating ? <IconSpinner className="animate-spin" /> : <IconPin />}
      {locating ? "Αναζήτηση…" : "Αναζήτηση κοντινών ναών"}
    </CommandItem>
  );

  return (
    // (Χωρίς φίλτρο του cmdk: τα αποτελέσματα έρχονται ήδη φιλτραρισμένα.)
    <Command shouldFilter={false} className={cn("bg-transparent", className)}>
      <CommandInput value={query} onValueChange={setQuery} aria-label="Αναζήτηση ναού" placeholder="Όνομα ναού ή περιοχή" className="focus-visible:shadow-none" />
      <CommandList className="max-h-80">
        {!q ? (
          // Χωρίς κείμενο: οι κοντινότεροι, ή η αναζήτησή τους.
          <CommandGroup heading="Κοντινοί ναοί">
            {around?.slice(0, 30).map(item)}
            {around && !widened && (
              <CommandItem value="__wider" onSelect={() => void widen()} disabled={widening} className="px-3 py-2">
                {widening ? <IconSpinner className="animate-spin" /> : <IconPin />}
                {widening ? "Αναζήτηση…" : "Αναζήτηση σε μεγαλύτερη απόσταση"}
              </CommandItem>
            )}
            {!around && locateItem}
            {(nearError || (around && around.length === 0)) && status(nearError ?? "Δε βρέθηκαν ναοί κοντά σας.")}
          </CommandGroup>
        ) : (
          <>
            {near.length > 0 && <CommandGroup heading="Κοντά σας">{near.map(item)}</CommandGroup>}
            {q.length >= MIN_CHARS && (
              <CommandGroup heading={around ? "Σε όλη την Ελλάδα" : "Αποτελέσματα"}>
                {searching ? (
                  <div className={`flex items-center justify-center gap-2 px-3 py-4 ${NOTE}`}>
                    <IconSpinner className="animate-spin" />
                    Αναζήτηση…
                  </div>
                ) : far.length > 0 ? (
                  far.map(item)
                ) : (
                  status(
                    searchError
                      ? "Η αναζήτηση δεν είναι διαθέσιμη αυτή τη στιγμή."
                      : near.length
                        ? "Δε βρέθηκαν άλλοι ναοί."
                        : "Δε βρέθηκαν ναοί με αυτό το όνομα.",
                  )
                )}
              </CommandGroup>
            )}
            {!around && <CommandGroup heading="Κοντινοί ναοί">{locateItem}</CommandGroup>}
          </>
        )}
      </CommandList>
    </Command>
  );
}

/**
 * Επιλογή ναού (Combobox του shadcn): πεδίο με τον επιλεγμένο ναό που ανοίγει την αναζήτηση σε Popover. Μέσα στο πεδίο,
 * δεξιά, Χ για αφαίρεση του ναού. Στις Ρυθμίσεις και στο παράθυρο «Ναός».
 */
export function ChurchSelect({ id, current, onSelect }: { id?: string; current: Church | null; onSelect: (c: Church | null) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="relative">
          <PopoverTrigger asChild>
            <Button id={id} role="combobox" aria-expanded={open} className={cn("w-full justify-start font-normal", current && "pr-12 has-[>svg]:pr-12")}>
              <IconChurch className="text-muted-foreground" />
              {current ? (
                <span className="min-w-0 truncate">{current.name}</span>
              ) : (
                <span className="min-w-0 truncate text-muted-foreground">Επιλογή ναού</span>
              )}
            </Button>
          </PopoverTrigger>
          {/* Καταργεί την επιλογή: χωρίς απολυτίκιο/κοντάκιο Ναού και θρονική εορτή. (Πάνω στο πεδίο, όχι μέσα στο κουμπί του:
              κουμπί μέσα σε κουμπί δεν επιτρέπεται.) */}
          {current && (
            <UIButton
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Καθαρισμός ναού"
              onClick={() => onSelect(null)}
              className="absolute top-1 right-1 text-muted-foreground"
            >
              <IconClose />
            </UIButton>
          )}
        </div>
      </PopoverAnchor>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <ChurchSearch
          current={current}
          onSelect={(c) => {
            onSelect(c);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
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

/**
 * Άγιοι κοντινών μονών για την απόλυση: dropdown με πολλαπλή επιλογή (Popover και Command του shadcn), ανά μονή, με
 * «Επιλογή όλων» πάνω. Το πεδίο δείχνει ποιοι έχουν επιλεγεί.
 */
export function SaintsSelect({
  id,
  monasteries,
  selected,
  onChange,
}: {
  id?: string;
  monasteries: (LocalMonastery & { distance: number })[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const saints = monasteries.flatMap((m) => m.saints);
  const ids = saints.map((x) => x.id);
  const chosen = saints.filter((x) => selected.includes(x.id));
  const all = ids.length > 0 && chosen.length === ids.length;
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  // Σύνοψη στο πεδίο: «Όλοι», ή ο πρώτος (με τη σειρά της απόλυσης) και «+N ακόμη».
  const short = (x: LocalSaint) => x.name.replace(/ \(.*\)$/, "");
  const first = [...chosen].sort((a, b) => SAINT_ORDER.indexOf(a.order) - SAINT_ORDER.indexOf(b.order) || a.year - b.year)[0];
  const more = !all && chosen.length > 1 ? `+${chosen.length - 1} ακόμη` : "";
  const summary = all ? "Όλοι" : first ? short(first) : "";
  const box = (on: boolean) => (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-4 flex-none items-center justify-center rounded-sm border",
        on ? "border-primary bg-primary text-primary-foreground" : "border-input",
      )}
    >
      {on && <PhCheck className="size-3 text-current" />}
    </span>
  );
  return (
    // (Ίδιο πεδίο με την Ημερομηνία και τον Ναό: εικονίδιο αριστερά, «Επιλογή …» όταν είναι κενό, Χ για καθαρισμό.)
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="relative">
          <PopoverTrigger asChild>
            <Button id={id} role="combobox" aria-expanded={open} className={cn("w-full justify-start font-normal", chosen.length && "pr-12 has-[>svg]:pr-12")}>
              <IconSaints className="text-muted-foreground" />
              {chosen.length ? (
                <>
                  <span className="min-w-0 truncate">{summary}</span>
                  {/* («+N ακόμη» δεν κόβεται ποτέ: κόβεται μόνο το όνομα.) */}
                  {more && <span className="flex-none text-muted-foreground">{more}</span>}
                </>
              ) : (
                <span className="min-w-0 truncate text-muted-foreground">Επιλογή Αγίων</span>
              )}
            </Button>
          </PopoverTrigger>
          {chosen.length > 0 && (
            <UIButton
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Καθαρισμός Αγίων"
              onClick={() => onChange([])}
              className="absolute top-1 right-1 text-muted-foreground"
            >
              <IconClose />
            </UIButton>
          )}
        </div>
      </PopoverAnchor>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command className="bg-transparent">
          <CommandList className="max-h-80">
            {ids.length > 1 && (
              <CommandGroup>
                <CommandItem value="__all" onSelect={() => onChange(all ? [] : ids)} className="gap-3 px-3 py-2">
                  {box(all)}
                  Επιλογή όλων
                </CommandItem>
              </CommandGroup>
            )}
            {monasteries.map((m) => (
              <CommandGroup key={m.id} heading={`${m.name}, ${m.place} · ${formatDistance(m.distance)}`}>
                {m.saints.map((x) => (
                  <CommandItem key={x.id} value={x.id} onSelect={() => toggle(x.id)} className="gap-3 px-3 py-2">
                    {box(selected.includes(x.id))}
                    {x.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Δεύτερος Άγιος του ναού (ναοί με δύο Αγίους): επιλογή από τις εορτές του Μηναίου, με αναζήτηση χωρίς τόνους και
 * καταλήξεις. Ίδιο πεδίο με τα άλλα: εικονίδιο, «Επιλογή …» όταν είναι κενό, Χ για καθαρισμό.
 */
export function PatronSelect({ id, value, exclude, onChange }: { id?: string; value?: string; exclude?: string; onChange: (feastId?: string) => void }) {
  const [open, setOpen] = useState(false);
  const all = patronFeasts().filter(({ feast }) => feast.id !== exclude);
  const current = all.find(({ feast }) => feast.id === value)?.feast ?? null;
  const dateOf = (key: string) => dayMonth(new Date(2024, Number(key.slice(0, 2)) - 1, Number(key.slice(3, 5))));
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="relative">
          <PopoverTrigger asChild>
            <Button id={id} role="combobox" aria-expanded={open} className={cn("w-full justify-start font-normal", current && "pr-12 has-[>svg]:pr-12")}>
              <IconChurch className="text-muted-foreground" />
              {current ? (
                <span className="min-w-0 truncate">{current.name}</span>
              ) : (
                <span className="min-w-0 truncate text-muted-foreground">Επιλογή Αγίου</span>
              )}
            </Button>
          </PopoverTrigger>
          {current && (
            <UIButton
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Καθαρισμός Αγίου"
              onClick={() => onChange(undefined)}
              className="absolute top-1 right-1 text-muted-foreground"
            >
              <IconClose />
            </UIButton>
          )}
        </div>
      </PopoverAnchor>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        {/* (Φίλτρο χωρίς τόνους και καταλήξεις: «Αγίου Χαραλ» βρίσκει «Του αγίου ιερομάρτυρος Χαραλάμπους».) */}
        <Command className="bg-transparent" filter={(v, search) => (nameMatches(v, search) ? 1 : 0)}>
          <CommandInput aria-label="Αναζήτηση Αγίου" placeholder="Όνομα Αγίου" className="focus-visible:shadow-none" />
          <CommandList className="max-h-80">
            <CommandEmpty>Δε βρέθηκε Άγιος με αυτό το όνομα.</CommandEmpty>
            {all.map(({ feast, key }) => (
              <CommandItem
                key={feast.id}
                value={`${feast.name} ${dateOf(key)}`}
                onSelect={() => {
                  onChange(feast.id);
                  setOpen(false);
                }}
                className="items-start gap-4 px-3 py-2"
              >
                <span className="min-w-0 flex-1 truncate font-medium">{feast.name}</span>
                <span className={`flex-none leading-5 ${NOTE}`}>{dateOf(key)}</span>
                <PhCheck className={cn("mt-0.5 size-4 text-brand", feast.id === value ? "opacity-100" : "opacity-0")} />
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
