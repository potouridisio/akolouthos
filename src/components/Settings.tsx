import { Modal } from './Modal';
import type { EpiskoposTitle, Settings as S, Theme } from '../hooks/useSettings';
import { episkoposText } from '../hooks/useSettings';
import { toLocalDateTime } from '../hooks/useNow';

interface Props {
  settings: S;
  update: (patch: Partial<S>) => void;
  now: Date;
  onClose: () => void;
}

function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

export function Settings({ settings, update, now, onClose }: Props) {
  return (
    <Modal title="Ρυθμίσεις" onClose={onClose}>
      <fieldset>
        <legend>Ημερομηνία και ώρα</legend>
        <input
          type="datetime-local"
          value={settings.testDateTime ?? toLocalDateTime(now)}
          onChange={(e) => update({ testDateTime: e.target.value || null })}
        />
        <button type="button" className="btn" onClick={() => update({ testDateTime: null })} disabled={!settings.testDateTime}>
          Τώρα
        </button>
        <small>Για δοκιμή άλλης ημέρας· το «Τώρα» επιστρέφει στην πραγματική ώρα.</small>
      </fieldset>

      <fieldset>
        <legend>Μέγεθος γραμμάτων</legend>
        <input
          type="range"
          min={0.85}
          max={1.7}
          step={0.05}
          value={settings.fontScale}
          onChange={(e) => update({ fontScale: Number(e.target.value) })}
        />
        <span className="value">{Math.round(settings.fontScale * 100)}%</span>
      </fieldset>

      <fieldset>
        <legend>Εμφάνιση</legend>
        <Toggle label="Μόνο τα μεταβλητά (για ψάλτες)" checked={settings.variablesOnly} onChange={(v) => update({ variablesOnly: v })} />
        <Toggle
          label="Βασιλικοί ψαλμοί του Όρθρου (19, 20)"
          checked={settings.royalPsalms}
          onChange={(v) => update({ royalPsalms: v })}
        />
        <label className="row">
          Θέμα
          <select value={settings.theme} onChange={(e) => update({ theme: e.target.value as Theme })}>
            <option value="auto">Αυτόματο</option>
            <option value="light">Φωτεινό</option>
            <option value="dark">Σκοτεινό</option>
          </select>
        </label>
      </fieldset>

      <fieldset>
        <legend>Επίσκοπος (στις δεήσεις)</legend>
        <label className="row">
          Τίτλος
          <select value={settings.episkoposTitle} onChange={(e) => update({ episkoposTitle: e.target.value as EpiskoposTitle })}>
            <option>Αρχιεπισκόπου</option>
            <option>Μητροπολίτου</option>
            <option>Επισκόπου</option>
          </select>
        </label>
        <label className="row">
          Όνομα (γενική)
          <input
            type="text"
            placeholder="π.χ. Ιερωνύμου"
            value={settings.episkoposName}
            onChange={(e) => update({ episkoposName: e.target.value })}
          />
        </label>
        <small>Θα ακούγεται: «Υπέρ του {episkoposText(settings)}…»</small>
      </fieldset>

      <fieldset>
        <legend>Διορθώσεις</legend>
        <Toggle
          label="Λειτουργία ελέγχου"
          hint="Κάθε κομμάτι παίρνει κωδικό (π.χ. ΟΡΘ-4.12)· με πάτημα αντιγράφεται μαζί με τις πρώτες λέξεις."
          checked={settings.checkMode}
          onChange={(v) => update({ checkMode: v })}
        />
      </fieldset>
    </Modal>
  );
}
