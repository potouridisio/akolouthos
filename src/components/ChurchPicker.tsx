import { useState, type ReactNode } from "react";
import { Modal } from "./Modal";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button, IconChurch, IconSpinner, MOTION, NOTE, SECTION_TITLE, VALUE } from "./kit";
import type { Church } from "../data/types";
import { feastById, matchChurchFeast } from "../typikon/church";
import { useGeolocation } from "../hooks/useGeolocation";
import { fetchNearestChurches } from "../lib/overpass";
import { formatDistance } from "../lib/format";

interface Props {
  open?: boolean;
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
    <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-none">
      <ScrollArea viewportClassName="h-auto max-h-80">
        <ul className="m-0 list-none divide-y p-0">{children}</ul>
      </ScrollArea>
    </Card>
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
 * Επιλογή ναού: ο επιλεγμένος (με «Αφαίρεση») και οι κοντινοί ναοί (από τη θέση της συσκευής).
 */
export function ChurchPicker({ open = true, current, onSelect, onClose }: Props) {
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
        setError("Δε βρέθηκαν κοντινοί ναοί αυτή τη στιγμή.");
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
    <Modal open={open} title="Ναός" onClose={onClose} size="narrow">
      {/* Ο επιλεγμένος ναός. */}
      {current && (
        <Card className="mb-4 flex-row items-center gap-4 rounded-2xl p-4 shadow-none">
          <IconChurch className="size-6 text-brand" />
          <div className="min-w-0 flex-1">
            <p className={`truncate ${VALUE}`}>{current.name}</p>
            <p className={`truncate ${NOTE}`}>{feastLabel(current)}</p>
          </div>
          {/* Καταργεί την επιλογή: χωρίς απολυτίκιο/κοντάκιο Ναού και θρονική εορτή. */}
          <Button onClick={() => onSelect(null)}>
            Αφαίρεση
          </Button>
        </Card>
      )}

      {/* Πριν από την αναζήτηση (ή χωρίς αποτελέσματα): ένα κουμπί, χωρίς τίτλο που λέει το ίδιο. Μετά: ο τίτλος με τη
          «Νέα αναζήτηση» δεξιά και η λίστα. */}
      {nearby && nearby.length > 0 ? (
        <Group
          title="Κοντινοί ναοί"
          action={
            <Button onClick={() => void findNearby()} disabled={loading} className="flex-none">
              {loading && <IconSpinner className="animate-spin" />}
              Νέα αναζήτηση
            </Button>
          }
        >
          <ChurchList>{nearby.map(row)}</ChurchList>
        </Group>
      ) : (
        <div className="flex flex-col gap-2">
          <Button onClick={() => void findNearby()} disabled={loading} className="w-full">
            {loading && <IconSpinner className="animate-spin" />}
            {loading ? "Αναζήτηση…" : nearby || error ? "Νέα αναζήτηση" : "Αναζήτηση κοντινών ναών"}
          </Button>
          {/* Μήνυμα μόνο όταν έχει κάτι να πει (η άδεια θέσης ζητείται και εξηγείται από τον browser). */}
          {(error || nearby) && <p className={`text-center ${NOTE}`}>{error ?? "Δε βρέθηκαν ναοί κοντά σας."}</p>}
        </div>
      )}
    </Modal>
  );
}
