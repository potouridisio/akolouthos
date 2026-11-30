import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Modal } from "./Modal";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button, Card, Choice, Hint, IconChurch, IconPin, MOTION } from "./kit";
import type { Church } from "../data/types";
import { CHURCHES } from "../data/churches";
import {
  feastById,
  feastHome,
  matchChurchFeast,
  normalizeGreek,
  selectableFeasts,
} from "../typikon/church";
import { useGeolocation } from "../hooks/useGeolocation";
import { distanceMeters, fetchNearbyChurches } from "../lib/overpass";
import { formatDistance } from "../lib/format";

interface Props {
  current: Church | null;
  custom: Church[];
  onSelect: (c: Church | null) => void;
  onAddCustom: (c: Church) => void;
  onClose: () => void;
}

function feastLabel(c: Church): string {
  const f = feastById(c.feastId) ?? matchChurchFeast(c.name);
  return f
    ? f.name.split(" · ")[0]!
    : "Εορτή άγνωστη (επιλέξτε «Δικός μου ναός»)";
}

const FEAST_OPTIONS = selectableFeasts()
  .map((f) => {
    const home = feastHome(f.id);
    const when =
      home?.kind === "fixed"
        ? home.key.split("-").reverse().join("/")
        : "κινητή";
    return {
      id: f.id,
      label: `${f.name.split(" · ")[0]} (${when})`,
      sort: home?.kind === "fixed" ? home.key : "zz",
    };
  })
  .sort((a, b) => a.sort.localeCompare(b.sort));

/** Λίστα ναών σε ScrollArea (shadcn/ui), με όριο ύψους. */
function ChurchList({ children }: { children: ReactNode }) {
  return (
    <ScrollArea
      className="rounded-lg border bg-card"
      viewportClassName="h-auto max-h-80"
    >
      <ul className="m-0 list-none divide-y p-0">{children}</ul>
    </ScrollArea>
  );
}

export function ChurchPicker({
  current,
  custom,
  onSelect,
  onAddCustom,
  onClose,
}: Props) {
  const [query, setQuery] = useState("");
  const [nearby, setNearby] = useState<Church[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newFeast, setNewFeast] = useState("");
  const geo = useGeolocation();

  const list = useMemo(() => {
    const all = [...custom, ...CHURCHES];
    const q = normalizeGreek(query.trim());
    let res = q
      ? all.filter((c) =>
          normalizeGreek(`${c.name} ${c.city ?? ""}`).includes(q),
        )
      : all;
    if (geo.position) {
      const { lat, lon } = geo.position;
      res = res
        .map((c) =>
          c.lat !== undefined && c.lon !== undefined
            ? {
                ...c,
                distance: Math.round(distanceMeters(lat, lon, c.lat, c.lon)),
              }
            : c,
        )
        .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    }
    return res;
  }, [custom, query, geo.position]);

  async function findNearby() {
    setError(null);
    setLoading(true);
    try {
      const pos = await geo.request();
      try {
        const found = await fetchNearbyChurches(pos.lat, pos.lon);
        setNearby(found);
        // Από προεπιλογή: ο πλησιέστερος, αν δεν έχει επιλεγεί ναός.
        if (!current && found[0]) onSelect(found[0]);
      } catch {
        setNearby(null);
        setError(
          "Δεν υπάρχει σύνδεση ή η υπηρεσία χαρτών δεν απαντά· δείτε παρακάτω την τοπική λίστα, ταξινομημένη κατά απόσταση.",
        );
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  // Αναζήτηση των κοντινότερων αμέσως μόλις ανοίξει το παράθυρο.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void findNearby();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addCustom() {
    const name = newName.trim();
    if (!name) return;
    const c: Church = { id: `custom-${Date.now()}`, name, custom: true };
    const feastId = newFeast || matchChurchFeast(name)?.id;
    if (feastId) c.feastId = feastId;
    onAddCustom(c);
    onSelect(c);
    onClose();
  }

  const row = (c: Church) => {
    const selected = current?.id === c.id;
    return (
      <li key={c.id}>
        <button
          type="button"
          onClick={() => {
            onSelect(c);
            onClose();
          }}
          className={`flex w-full items-center gap-4 px-4 py-2 text-left ${MOTION} ${selected ? "bg-gold-bg" : "hover:bg-paper-2"}`}
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold">{c.name}</span>
            <span className="truncate text-xs text-ink-soft">
              {feastLabel(c)}
              {c.city ? ` · ${c.city}` : ""}
            </span>
          </span>
          {c.distance !== undefined && (
            <span className="flex-none rounded-lg bg-paper-2 px-2 py-0.5 text-xs text-ink-soft ring-1 ring-line">
              {formatDistance(c.distance)}
            </span>
          )}
        </button>
      </li>
    );
  };

  return (
    <Modal title="Ναός" onClose={onClose}>
      {current && (
        <div className="mb-4 flex flex-col gap-2">
          <div className="flex items-center gap-4 rounded-2xl border border-gold-line bg-gold-bg p-4 shadow-sm">
            <IconChurch className="size-6 flex-none text-gold" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{current.name}</p>
              <p className="truncate text-xs text-ink-soft">
                {feastLabel(current)}
              </p>
            </div>
            {/* Καταργεί την επιλογή: χωρίς απολυτίκιο/κοντάκιο Ναού και θρονική εορτή. */}
            <Button
              variant="ghost"
              aria-label="Αφαίρεση ναού"
              onClick={() => onSelect(null)}
            >
              Αφαίρεση
            </Button>
          </div>
          <Hint>
            Με την αφαίρεση δεν λέγονται το απολυτίκιο και το κοντάκιο του Ναού
            και δεν τηρείται η εορτή του.
          </Hint>
        </div>
      )}
      <Button
        variant="primary"
        className="w-full"
        onClick={findNearby}
        disabled={loading}
      >
        <IconPin />
        {loading ? "Αναζήτηση κοντινών ναών…" : "Κοντινότεροι ναοί (3 χλμ.)"}
      </Button>
      {error && <p className="mt-2 text-sm text-rubric">{error}</p>}
      {nearby && (
        <Card title="Κοντά σας (OpenStreetMap)">
          {nearby.length === 0 ? (
            <Hint>Δεν βρέθηκαν ναοί σε ακτίνα 3 χλμ.</Hint>
          ) : (
            <ChurchList>{nearby.map(row)}</ChurchList>
          )}
        </Card>
      )}
      <div className="mt-4" />
      <Card title="Αναζήτηση στη λίστα">
        <Input
          type="search"
          className="bg-card"
          placeholder="Όνομα ή πόλη…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <ChurchList>{list.map(row)}</ChurchList>
      </Card>

      <Card title="Δικός μου ναός">
        <Input
          type="text"
          className="bg-card"
          placeholder="Όνομα ναού"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <Choice
          aria-label="Εορτή του ναού"
          value={newFeast || "auto"}
          onChange={(v) => setNewFeast(v === "auto" ? "" : v)}
          options={[
            { value: "auto", label: "Εορτή: αυτόματα από το όνομα" },
            ...FEAST_OPTIONS.map((o) => ({ value: o.id, label: o.label })),
          ]}
        />
        <Button
          className="w-full"
          onClick={addCustom}
          disabled={!newName.trim()}
        >
          Προσθήκη και επιλογή
        </Button>
      </Card>
    </Modal>
  );
}
