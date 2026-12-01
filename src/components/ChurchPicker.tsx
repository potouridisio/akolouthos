import { useState, type ReactNode } from "react";
import { Modal } from "./Modal";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button, Hint, IconChurch, IconPin, MOTION, NOTE, SECTION_TITLE, VALUE } from "./kit";
import type { Church } from "../data/types";
import { feastById, matchChurchFeast } from "../typikon/church";
import { useGeolocation } from "../hooks/useGeolocation";
import { fetchNearestChurches } from "../lib/overpass";
import { formatDistance } from "../lib/format";

interface Props {
  current: Church | null;
  onSelect: (c: Church | null) => void;
  onClose: () => void;
}

function feastLabel(c: Church): string {
  const f = feastById(c.feastId) ?? matchChurchFeast(c.name);
  return f ? f.name.split(" · ")[0]! : "Εορτή άγνωστη";
}

/** Λίστα ναών σε ScrollArea, με όριο ύψους. */
function ChurchList({ children }: { children: ReactNode }) {
  return (
    <ScrollArea className="rounded-2xl border bg-card" viewportClassName="h-auto max-h-80">
      <ul className="m-0 list-none divide-y p-0">{children}</ul>
    </ScrollArea>
  );
}

/** Τίτλος ομάδας με προαιρετική ενέργεια δεξιά (π.χ. «Ξανά»). */
function Group({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-6 first:mt-0">
      <div className="mb-4 flex min-h-8 items-center justify-between gap-4">
        <h3 className={SECTION_TITLE}>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/**
 * Επιλογή ναού: ο επιλεγμένος (με «Αφαίρεση») και οι κοντινοί ναοί, με κουμπί «Αναζήτηση».
 */
export function ChurchPicker({ current, onSelect, onClose }: Props) {
  const [nearby, setNearby] = useState<Church[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const geo = useGeolocation();
  async function findNearby() {
    setError(null);
    setLoading(true);
    try {
      const pos = await geo.request();
      try {
        const found = await fetchNearestChurches(pos.lat, pos.lon);
        setNearby(found);
      } catch {
        setError("Δεν βρέθηκαν κοντινοί ναοί αυτή τη στιγμή.");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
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
          aria-current={selected || undefined}
          className={`flex w-full items-center gap-4 px-4 py-3 text-left ${MOTION} ${selected ? "bg-gold-bg text-brand" : "hover:bg-paper-2"}`}
        >
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className={`truncate ${VALUE}`}>{c.name}</span>
            <span className={`truncate ${NOTE}`}>
              {feastLabel(c)}
              {c.city ? ` · ${c.city}` : ""}
            </span>
          </span>
          {c.distance !== undefined && <span className={`flex-none ${NOTE}`}>{formatDistance(c.distance)}</span>}
        </button>
      </li>
    );
  };

  return (
    <Modal title="Ναός" onClose={onClose} size="narrow">
      {/* Ο επιλεγμένος ναός. */}
      {current && (
        <div className="mb-4 flex items-center gap-4 rounded-2xl border bg-card p-4">
          <IconChurch className="size-6 text-brand" />
          <div className="min-w-0 flex-1">
            <p className={`truncate ${VALUE}`}>{current.name}</p>
            <p className={`truncate ${NOTE}`}>{feastLabel(current)}</p>
          </div>
          {/* Καταργεί την επιλογή: χωρίς απολυτίκιο/κοντάκιο Ναού και θρονική εορτή. */}
          <Button variant="ghost" onClick={() => onSelect(null)}>
            Αφαίρεση
          </Button>
        </div>
      )}

      <Group
        title="Κοντά σας"
        action={
          <Button variant="outline" className="bg-card" onClick={() => void findNearby()} disabled={loading}>
            <IconPin />
            {loading ? "Αναζήτηση…" : nearby ? "Ξανά" : "Αναζήτηση"}
          </Button>
        }
      >
        {nearby && nearby.length > 0 ? (
          <ChurchList>{nearby.map(row)}</ChurchList>
        ) : error && !loading ? (
          <Hint>{error}</Hint>
        ) : nearby && !loading ? (
          <Hint>Δεν βρέθηκαν ναοί κοντά σας.</Hint>
        ) : loading ? (
          <Hint>Αναζήτηση κοντινών ναών…</Hint>
        ) : (
          <Hint>Πατήστε «Αναζήτηση» για να βρείτε τους ναούς κοντά σας.</Hint>
        )}
      </Group>
    </Modal>
  );
}
