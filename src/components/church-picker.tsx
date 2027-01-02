import { useEffect, useRef, useState } from "react";
import { Check as PhCheck } from "@phosphor-icons/react";
import { Modal } from "./modal";
import { Button as UIButton } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button, FieldLabel, Hint, IconChurch, IconClose, IconPin, IconSpinner, NOTE } from "./kit";
import type { Church } from "../data/types";
import { feastById, matchChurchFeast, patronFeasts } from "../typikon/church";
import { dayMonth } from "../calendar";
import { useGeolocation } from "../hooks/use-geolocation";
import { fetchNearbyChurches, fetchNearestChurches, nameMatches, searchChurches } from "../lib/overpass";
import { formatDistance } from "../lib/format";
import { locationPermission } from "../lib/native";
import { cn } from "@/lib/utils";

function feastLabel(c: Church): string {
  const f = feastById(c.feastId) ?? matchChurchFeast(c.name);
  return f ? f.name.split(" · ")[0]! : "Άγνωστη εορτή";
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
        if (ask) setNearError("Δεν ήταν δυνατή η αναζήτηση κοντινών ναών.");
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
      setNearError("Δεν ήταν δυνατή η αναζήτηση σε μεγαλύτερη απόσταση.");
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
  // (Όσοι είναι ήδη στους «Κοντινοί ναοί» δεν ξαναφαίνονται.)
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
            {(nearError || (around && around.length === 0)) && status(nearError ?? "Δε βρέθηκαν κοντινοί ναοί.")}
          </CommandGroup>
        ) : (
          <>
            {near.length > 0 && <CommandGroup heading="Κοντινοί ναοί">{near.map(item)}</CommandGroup>}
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
                      ? "Δεν ήταν δυνατή η αναζήτηση."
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

/** Αναγνωριστικό του «ναού» που ορίζεται μόνο από την εορτή του. */
const FEAST_CHURCH = "feast:";
/** Ο «ναός» είναι μόνο η εορτή του (από το πεδίο «Εορτή του Ναού»). */
export const isFeastChurch = (c: Church | null) => !!c?.id.startsWith(FEAST_CHURCH);

/**
 * Ναός που δεν υπάρχει στη λίστα: μόνο η εορτή του (η ίδια λίστα Αγίων με τους «Άλλους Αγίους»). Γίνεται ναός με το όνομα της
 * εορτής, για το απολυτίκιο, το κοντάκιο και τη μνημόνευση στην απόλυση. Με ναό από τη λίστα δε φαίνεται. Το ίδιο στις
 * Ρυθμίσεις και στο παράθυρο «Ναός».
 */
export function ChurchFeastField({ current, onSelect }: { current: Church | null; onSelect: (c: Church | null) => void }) {
  const feastOnly = isFeastChurch(current);
  if (current && !feastOnly) return null;
  return (
    <FieldLabel label="Εορτή του Ναού">
      {(id) => (
        <>
          <PatronSelect
            id={id}
            value={feastOnly && current?.feastId ? [current.feastId] : []}
            onChange={([feastId]) => {
              const feast = feastById(feastId);
              onSelect(feast ? { id: `${FEAST_CHURCH}${feast.id}`, name: feast.name, feastId: feast.id, custom: true } : null);
            }}
          />
          <Hint>Αν ο ναός σας δεν είναι στη λίστα, διαλέξτε τον Άγιο ή την εορτή του.</Hint>
        </>
      )}
    </FieldLabel>
  );
}

interface Props {
  open?: boolean;
  current: Church | null;
  onSelect: (c: Church | null) => void;
  onClose: () => void;
}

/** Παράθυρο «Ναός» (από το απολυτίκιο του Ναού, μέσα στο κείμενο): η ίδια επιλογή με τις Ρυθμίσεις. */
export function ChurchPicker({ open = true, current, onSelect, onClose }: Props) {
  const select = (c: Church | null) => {
    onSelect(c);
    if (c) onClose();
  };
  return (
    <Modal open={open} title="Ναός" onClose={onClose} size="narrow">
      <div className="flex flex-col gap-6">
      {/* Ετικέτα συνδεδεμένη με το πεδίο, όπως σε όλα τα πεδία των παραθύρων. */}
      <FieldLabel label="Ναός">
        {(id) => (
      <>
        <ChurchSelect
          id={id}
          current={isFeastChurch(current) ? null : current}
          onSelect={select}
        />
        <Hint>Ορίζει το απολυτίκιο, το κοντάκιο και την εορτή του Ναού.</Hint>
      </>
        )}
      </FieldLabel>
      <ChurchFeastField current={current} onSelect={select} />
      </div>
    </Modal>
  );
}

/**
 * Επιλογή Αγίου από τις εορτές του Μηναίου, με αναζήτηση χωρίς τόνους και καταλήξεις: ενός (η εορτή του Ναού) ή, με
 * «multiple», πολλών (οι άλλοι Άγιοι του Ναού): η λίστα μένει ανοιχτή και κάθε πάτημα βάζει ή βγάζει έναν. Ίδιο πεδίο με
 * τα άλλα: εικονίδιο, «Επιλογή …» όταν είναι κενό, Χ για καθαρισμό.
 */
export function PatronSelect({ id, value, exclude, multiple = false, onChange }: { id?: string; value: string[]; exclude?: string; multiple?: boolean; onChange: (feastIds: string[]) => void }) {
  const [open, setOpen] = useState(false);
  /** Όσοι ήταν επιλεγμένοι στο άνοιγμα: πρώτοι στη λίστα, για να βγαίνουν εύκολα (δε μετακινούνται όσο πατιούνται). */
  const [pinned, setPinned] = useState<string[]>([]);
  const feasts = patronFeasts().filter(({ feast }) => feast.id !== exclude);
  const selected = value.flatMap((v) => feasts.find(({ feast }) => feast.id === v)?.feast ?? []);
  const all = [...feasts.filter(({ feast }) => pinned.includes(feast.id)), ...feasts.filter(({ feast }) => !pinned.includes(feast.id))];
  const dateOf = (key: string) => dayMonth(new Date(2024, Number(key.slice(0, 2)) - 1, Number(key.slice(3, 5))));
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        if (o) setPinned(multiple ? value : []);
        setOpen(o);
      }}
    >
      <PopoverAnchor asChild>
        <div className="relative">
          <PopoverTrigger asChild>
            <Button id={id} role="combobox" aria-expanded={open} className={cn("h-auto min-h-10 w-full justify-start font-normal", selected.length > 0 && "pr-12 has-[>svg]:pr-12", selected.length > 1 && "items-start [&>svg]:mt-0.5")}>
              <IconChurch className="text-muted-foreground" />
              {selected.length > 0 ? (
                // Ένας σε κάθε γραμμή: φαίνονται όλοι.
                <span className="flex min-w-0 flex-col gap-1 text-left">
                  {selected.map((f) => (
                    <span key={f.id} className="truncate">{f.name}</span>
                  ))}
                </span>
              ) : (
                <span className="min-w-0 truncate text-muted-foreground">{multiple ? "Επιλογή Αγίων" : "Επιλογή Αγίου"}</span>
              )}
            </Button>
          </PopoverTrigger>
          {selected.length > 0 && (
            <UIButton
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={multiple ? "Καθαρισμός Αγίων" : "Καθαρισμός Αγίου"}
              onClick={() => onChange([])}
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
          <CommandList aria-multiselectable={multiple || undefined} className="max-h-80">
            <CommandEmpty>Δε βρέθηκε Άγιος με αυτό το όνομα.</CommandEmpty>
            {/* Σε CommandGroup όπως οι άλλες λίστες: το ίδιο κενό γύρω από το επιλεγμένο. */}
            <CommandGroup>
            {all.map(({ feast, key }) => (
              <CommandItem
                key={feast.id}
                value={`${feast.name} ${dateOf(key)}`}
                onSelect={() => {
                  if (multiple) return onChange(value.includes(feast.id) ? value.filter((v) => v !== feast.id) : [...value, feast.id]);
                  onChange([feast.id]);
                  setOpen(false);
                }}
                className="items-start gap-4 px-3 py-2"
              >
                <span className="min-w-0 flex-1 truncate font-medium">{feast.name}</span>
                <span className={`flex-none leading-5 ${NOTE}`}>{dateOf(key)}</span>
                <PhCheck className={cn("mt-0.5 size-4 text-brand", value.includes(feast.id) ? "opacity-100" : "opacity-0")} />
              </CommandItem>
            ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
