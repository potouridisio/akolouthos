import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Modal } from "./Modal";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button, Card, Check, Hint, IconChurch, MOTION, NOTE, VALUE } from "./kit";
import { AnimPin, useIconHover } from "./ui/animated";
import type { Church } from "../data/types";
import { CHURCHES } from "../data/churches";
import {
  feastById,
  matchChurchFeast,
  normalizeGreek,
} from "../typikon/church";
import { useGeolocation } from "../hooks/useGeolocation";
import { distanceMeters, fetchNearbyChurches } from "../lib/overpass";
import { formatDistance } from "../lib/format";

interface Props {
  current: Church | null;
  /** Ο ναός ακολουθεί τη θέση (ο κοντινότερος). */
  auto: boolean;
  onAuto: (on: boolean) => void;
  onSelect: (c: Church | null) => void;
  onClose: () => void;
}

function feastLabel(c: Church): string {
  const f = feastById(c.feastId) ?? matchChurchFeast(c.name);
  return f
    ? f.name.split(" · ")[0]!
    : "Εορτή άγνωστη";
}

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
  auto,
  onAuto,
  onSelect,
  onClose,
}: Props) {
  const [query, setQuery] = useState("");
  const [nearby, setNearby] = useState<Church[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const geo = useGeolocation();
  const pinHover = useIconHover();

  const list = useMemo(() => {
    const all = CHURCHES;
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
  }, [query, geo.position]);

  // Η αυτόματη επιλογή δεν σβήνει το «αυτόματα» (σε αντίθεση με το πάτημα στη λίστα).
  const onAutoFound = (c: Church) => {
    onSelect(c);
    onAuto(true);
  };

  async function findNearby(forceAuto = false) {
    setError(null);
    setLoading(true);
    try {
      const pos = await geo.request();
      try {
        const found = await fetchNearbyChurches(pos.lat, pos.lon);
        setNearby(found);
        // Αυτόματα: ο πλησιέστερος (χωρίς να κλείσει το παράθυρο ή να σβήσει το «αυτόματα»).
        if ((auto || forceAuto) && found[0] && found[0].id !== current?.id) onAutoFound(found[0]);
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
          className={`flex w-full items-center gap-4 px-4 py-2 text-left ${MOTION} ${selected ? "bg-gold-bg text-brand" : "hover:bg-paper-2"}`}
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={`truncate ${VALUE}`}>{c.name}</span>
            <span className={`truncate ${NOTE}`}>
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
      <div className="mb-4">
        <Check
          label="Αυτόματα ο κοντινότερος ναός"
          hint="Σε κάθε άνοιγμα διαλέγεται ο πλησιέστερος ναός από τη θέση σας. Σβήνει όταν διαλέξετε ναό από τη λίστα."
          checked={auto}
          onChange={(on) => {
            onAuto(on);
            if (on) void findNearby(true);
          }}
        />
      </div>
      {current && (
        <div className="mb-4 flex flex-col gap-2">
          <div className="flex items-center gap-4 rounded-2xl border border-gold-line bg-gold-bg p-4 shadow-sm">
            <IconChurch className="size-6 flex-none text-gold" />
            <div className="min-w-0 flex-1">
              <p className={`truncate ${VALUE}`}>{current.name}</p>
              <p className={`truncate ${NOTE}`}>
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
        onClick={() => void findNearby()}
        disabled={loading}
        {...pinHover.handlers}
      >
        <AnimPin ref={pinHover.ref()} size={16} />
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

    </Modal>
  );
}
