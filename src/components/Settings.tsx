import { Modal } from './Modal';
import { Button, Card, FieldLabel, Hint, Switch } from './ui';
import type { EpiskoposTitle, Settings as S, Theme } from '../hooks/useSettings';
import { episkoposText } from '../hooks/useSettings';
import { toLocalDateTime } from '../hooks/useNow';
import type { NativityFastPractice } from '../calendar/fasting';

interface Props {
  settings: S;
  update: (patch: Partial<S>) => void;
  now: Date;
  onClose: () => void;
  /** Ανοίγει την επιλογή ναού. */
  onChurch: () => void;
}

export function Settings({ settings, update, now, onClose, onChurch }: Props) {
  return (
    <Modal title="Ρυθμίσεις" onClose={onClose}>
      <Card title="Ναός">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-base font-semibold">{settings.church?.name ?? 'Δεν έχει επιλεγεί ναός'}</p>
          <Button onClick={onChurch}>{settings.church ? 'Αλλαγή' : 'Επιλογή'}</Button>
        </div>
        <Hint>Ο ναός ορίζει το απολυτίκιο και το κοντάκιο του Ναού και την εορτή του.</Hint>
      </Card>

      <Card title="Ημερομηνία και ώρα">
        <div className="flex gap-2">
          <input
            type="datetime-local"
            className="field"
            value={settings.testDateTime ?? toLocalDateTime(now)}
            onChange={(e) => update({ testDateTime: e.target.value || null })}
          />
          <Button onClick={() => update({ testDateTime: null })} disabled={!settings.testDateTime}>
            Τώρα
          </Button>
        </div>
        <Hint>Για δοκιμή άλλης ημέρας· το «Τώρα» επιστρέφει στην πραγματική ώρα.</Hint>
      </Card>

      <Card title="Ανάγνωση">
        <FieldLabel label={`Μέγεθος γραμμάτων · ${Math.round(settings.fontScale * 100)}%`}>
          <input
            type="range"
            min={0.85}
            max={1.5}
            step={0.05}
            value={settings.fontScale}
            onChange={(e) => update({ fontScale: Number(e.target.value) })}
            className="h-11 w-full accent-brand"
          />
        </FieldLabel>
        <FieldLabel label="Θέμα">
          <select className="field" value={settings.theme} onChange={(e) => update({ theme: e.target.value as Theme })}>
            <option value="auto">Αυτόματο</option>
            <option value="light">Φωτεινό</option>
            <option value="dark">Σκοτεινό</option>
          </select>
        </FieldLabel>
        <Switch label="Μόνο τα μεταβλητά (για ψάλτες)" checked={settings.variablesOnly} onChange={(v) => update({ variablesOnly: v })} />
        <Switch label="Βασιλικοί ψαλμοί του Όρθρου (19, 20)" checked={settings.royalPsalms} onChange={(v) => update({ royalPsalms: v })} />
        <FieldLabel label="Ψάρι στη νηστεία των Χριστουγέννων (έως 17/12)">
          <select className="field" value={settings.nativityFast} onChange={(e) => update({ nativityFast: e.target.value as NativityFastPractice })}>
            <option value="typikon">Μόνο Σάββατο και Κυριακή (κατά το Τυπικό)</option>
            <option value="lenient">Όλες τις ημέρες εκτός Τετάρτης και Παρασκευής</option>
          </select>
        </FieldLabel>
        <FieldLabel label="Παράκληση">
          <select className="field" value={settings.paraklesis} onChange={(e) => update({ paraklesis: e.target.value as 'small' | 'great' })}>
            <option value="small">Μικρός Παρακλητικός Κανών</option>
            <option value="great">Μέγας Παρακλητικός Κανών</option>
          </select>
        </FieldLabel>
      </Card>

      <Card title="Επίσκοπος (στις δεήσεις)">
        <div className="grid grid-cols-2 gap-2">
          <FieldLabel label="Τίτλος">
            <select className="field" value={settings.episkoposTitle} onChange={(e) => update({ episkoposTitle: e.target.value as EpiskoposTitle })}>
              <option>Αρχιεπισκόπου</option>
              <option>Μητροπολίτου</option>
              <option>Επισκόπου</option>
            </select>
          </FieldLabel>
          <FieldLabel label="Όνομα (γενική)">
            <input
              type="text"
              className="field"
              placeholder="π.χ. Ιερωνύμου"
              value={settings.episkoposName}
              onChange={(e) => update({ episkoposName: e.target.value })}
            />
          </FieldLabel>
        </div>
        <Hint>Θα ακούγεται: «Υπέρ του {episkoposText(settings)}…»</Hint>
      </Card>

      <Card title="Διορθώσεις">
        <Switch
          label="Λειτουργία ελέγχου"
          hint="Κάθε κομμάτι παίρνει κωδικό (π.χ. ΟΡΘ-4.12)· με πάτημα αντιγράφεται μαζί με τις πρώτες λέξεις."
          checked={settings.checkMode}
          onChange={(v) => update({ checkMode: v })}
        />
      </Card>
    </Modal>
  );
}
