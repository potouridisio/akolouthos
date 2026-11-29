import { useMemo, useState } from 'react';
import { Modal } from './Modal';
import type { Church } from '../data/types';
import { CHURCHES } from '../data/churches';
import { feastById, matchChurchFeast, normalizeGreek, selectableFeasts, feastHome } from '../typikon/church';
import { useGeolocation } from '../hooks/useGeolocation';
import { distanceMeters, fetchNearbyChurches } from '../lib/overpass';
import { formatDistance } from '../lib/format';

interface Props {
  current: Church | null;
  custom: Church[];
  onSelect: (c: Church | null) => void;
  onAddCustom: (c: Church) => void;
  onClose: () => void;
}

function feastLabel(c: Church): string {
  const f = feastById(c.feastId) ?? matchChurchFeast(c.name);
  return f ? f.name.split(' · ')[0]! : 'Εορτή άγνωστη (επιλέξτε «Δικός μου ναός»)';
}

const FEAST_OPTIONS = selectableFeasts()
  .map((f) => {
    const home = feastHome(f.id);
    const when = home?.kind === 'fixed' ? home.key.split('-').reverse().join('/') : 'κινητή';
    return { id: f.id, label: `${f.name.split(' · ')[0]} (${when})`, sort: home?.kind === 'fixed' ? home.key : 'zz' };
  })
  .sort((a, b) => a.sort.localeCompare(b.sort));

export function ChurchPicker({ current, custom, onSelect, onAddCustom, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [nearby, setNearby] = useState<Church[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newFeast, setNewFeast] = useState('');
  const geo = useGeolocation();

  const list = useMemo(() => {
    const all = [...custom, ...CHURCHES];
    const q = normalizeGreek(query.trim());
    let res = q ? all.filter((c) => normalizeGreek(`${c.name} ${c.city ?? ''}`).includes(q)) : all;
    if (geo.position) {
      const { lat, lon } = geo.position;
      res = res
        .map((c) => (c.lat !== undefined && c.lon !== undefined ? { ...c, distance: Math.round(distanceMeters(lat, lon, c.lat, c.lon)) } : c))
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
        setNearby(await fetchNearbyChurches(pos.lat, pos.lon));
      } catch {
        setNearby(null);
        setError('Δεν υπάρχει σύνδεση ή η υπηρεσία δεν απαντά· δείτε παρακάτω την τοπική λίστα, ταξινομημένη κατά απόσταση.');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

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

  const row = (c: Church) => (
    <li key={c.id}>
      <button
        type="button"
        className={`church${current?.id === c.id ? ' selected' : ''}`}
        onClick={() => {
          onSelect(c);
          onClose();
        }}
      >
        <span className="church-name">{c.name}</span>
        <span className="church-meta">
          {feastLabel(c)}
          {c.city ? ` · ${c.city}` : ''}
          {c.distance !== undefined ? ` · ${formatDistance(c.distance)}` : ''}
        </span>
      </button>
    </li>
  );

  return (
    <Modal title="Ναός" onClose={onClose}>
      {current && (
        <p className="current-church">
          Τώρα: <strong>{current.name}</strong> — {feastLabel(current)}{' '}
          <button type="button" className="link" onClick={() => onSelect(null)}>
            Χωρίς ναό
          </button>
        </p>
      )}
      <button type="button" className="btn primary wide" onClick={findNearby} disabled={loading}>
        {loading ? 'Αναζήτηση…' : '📍 Κοντινότεροι ναοί (3 χλμ.)'}
      </button>
      {error && <p className="error">{error}</p>}
      {nearby && (
        <>
          <h3>Κοντά σας (OpenStreetMap)</h3>
          {nearby.length === 0 ? <p>Δεν βρέθηκαν ναοί σε ακτίνα 3 χλμ.</p> : <ul className="church-list">{nearby.map(row)}</ul>}
        </>
      )}
      <h3>Αναζήτηση στη λίστα</h3>
      <input type="search" placeholder="Όνομα ή πόλη…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul className="church-list">{list.map(row)}</ul>

      <h3>Δικός μου ναός</h3>
      <input type="text" placeholder="Όνομα ναού" value={newName} onChange={(e) => setNewName(e.target.value)} />
      <select value={newFeast} onChange={(e) => setNewFeast(e.target.value)}>
        <option value="">Εορτή: αυτόματα από το όνομα</option>
        {FEAST_OPTIONS.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <button type="button" className="btn wide" onClick={addCustom} disabled={!newName.trim()}>
        Προσθήκη και επιλογή
      </button>
    </Modal>
  );
}
