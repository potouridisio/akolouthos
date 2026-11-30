import { useState } from 'react';
import { el } from 'date-fns/locale';
import { CalendarDays, RotateCcw } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { Modal } from './Modal';
import { Button, Card, Check, Choice, FieldLabel, Hint, IconChurch } from './kit';
import { formatLong } from '../calendar';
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
  const current = settings.testDateTime ?? toLocalDateTime(now);
  const selectedHour = Number(current.slice(11, 13)) || 0;
  const [y, m, d] = current.slice(0, 10).split('-').map(Number) as [number, number, number];
  const day = new Date(y, m - 1, d);
  const [pickDate, setPickDate] = useState(false);
  const setDay = (date: Date) => {
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    update({ testDateTime: `${iso}T${String(selectedHour).padStart(2, '0')}:00` });
  };
  return (
    <Modal title="Ρυθμίσεις" onClose={onClose}>
      <Card title="Ναός">
        <div className="flex gap-2">
          <Button variant="outline" onClick={onChurch} className="min-w-0 flex-1 justify-start bg-card font-normal">
            <IconChurch className="text-muted-foreground" />
            <span className="truncate">{settings.church?.name ?? 'Δεν έχει επιλεγεί ναός'}</span>
          </Button>
          <Button onClick={onChurch} className="flex-none">
            {settings.church ? 'Αλλαγή' : 'Επιλογή'}
          </Button>
        </div>
        <Hint>Ο ναός ορίζει το απολυτίκιο και το κοντάκιο του Ναού και την εορτή του.</Hint>
      </Card>

      <Card title="Ημερομηνία και ώρα">
        <div className="flex gap-2">
          {/* Ημερομηνία (ημερολόγιο) και ώρα (χωρίς λεπτά). */}
          <Popover open={pickDate} onOpenChange={setPickDate}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="min-w-0 flex-1 justify-start bg-card font-normal">
                <CalendarDays className="size-4 text-muted-foreground" strokeWidth={1.75} />
                <span className="truncate">{formatLong(day)}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                locale={el}
                selected={day}
                defaultMonth={day}
                onSelect={(date) => {
                  if (date) setDay(date);
                  setPickDate(false);
                }}
              />
            </PopoverContent>
          </Popover>
          <Choice
            aria-label="Ώρα"
            className="w-28 flex-none"
            value={String(selectedHour)}
            onChange={(h) => update({ testDateTime: `${current.slice(0, 10)}T${h.padStart(2, '0')}:00` })}
            options={Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: `${String(h).padStart(2, '0')}:00` }))}
          />
        </div>
        {/* Επιστροφή στην τρέχουσα στιγμή: μόνο όταν έχει επιλεγεί άλλη, στην ίδια γραμμή με την εξήγηση. */}
        {settings.testDateTime ? (
          <div className="flex items-center justify-between gap-4">
            <Hint>Δείχνει άλλη ημέρα ή ώρα από την τρέχουσα.</Hint>
            <Button variant="ghost" className="-my-2 flex-none text-primary" onClick={() => update({ testDateTime: null })}>
              <RotateCcw className="size-4" strokeWidth={1.75} />
              Τρέχουσα ώρα
            </Button>
          </div>
        ) : (
          <Hint>Ακολουθεί την τρέχουσα ημέρα και ώρα· αλλάξτε τες για δοκιμή.</Hint>
        )}
      </Card>

      <Card title="Ανάγνωση">
        <FieldLabel label={`Μέγεθος γραμμάτων · ${Math.round(settings.fontScale * 100)}%`}>
          <Slider
            aria-label="Μέγεθος γραμμάτων"
            min={0.85}
            max={1.5}
            step={0.05}
            value={[settings.fontScale]}
            onValueChange={([v]) => v !== undefined && update({ fontScale: v })}
            className="py-2"
          />
        </FieldLabel>
        <FieldLabel label="Θέμα">
          <Choice<Theme>
            value={settings.theme}
            onChange={(theme) => update({ theme })}
            options={[
              { value: 'auto', label: 'Αυτόματο' },
              { value: 'light', label: 'Φωτεινό' },
              { value: 'dark', label: 'Σκοτεινό' },
            ]}
          />
        </FieldLabel>
        <Check label="Μόνο τα μεταβλητά (για ψάλτες)" checked={settings.variablesOnly} onChange={(v) => update({ variablesOnly: v })} />
        <Check label="Βασιλικοί ψαλμοί του Όρθρου (19, 20)" checked={settings.royalPsalms} onChange={(v) => update({ royalPsalms: v })} />
        <FieldLabel label="Ψάρι στη νηστεία των Χριστουγέννων (έως 17/12)">
          <Choice<NativityFastPractice>
            value={settings.nativityFast}
            onChange={(nativityFast) => update({ nativityFast })}
            options={[
              { value: 'typikon', label: 'Σάββατο και Κυριακή (Τυπικό)' },
              { value: 'lenient', label: 'Εκτός Τετάρτης και Παρασκευής' },
            ]}
          />
        </FieldLabel>
        <FieldLabel label="Παράκληση">
          <Choice<'small' | 'great'>
            value={settings.paraklesis}
            onChange={(paraklesis) => update({ paraklesis })}
            options={[
              { value: 'small', label: 'Μικρός Παρακλητικός Κανών' },
              { value: 'great', label: 'Μέγας Παρακλητικός Κανών' },
            ]}
          />
        </FieldLabel>
      </Card>

      <Card title="Επίσκοπος (στις δεήσεις)">
        <div className="grid grid-cols-2 gap-2">
          <FieldLabel label="Τίτλος">
            <Choice<EpiskoposTitle>
              value={settings.episkoposTitle}
              onChange={(episkoposTitle) => update({ episkoposTitle })}
              options={(['Αρχιεπισκόπου', 'Μητροπολίτου', 'Επισκόπου'] as const).map((t) => ({ value: t, label: t }))}
            />
          </FieldLabel>
          <FieldLabel label="Όνομα (γενική)">
            <Input
              type="text"
              className="bg-card"
              placeholder="π.χ. Ιερωνύμου"
              value={settings.episkoposName}
              onChange={(e) => update({ episkoposName: e.target.value })}
            />
          </FieldLabel>
        </div>
        <Hint>Θα ακούγεται: «Υπέρ του {episkoposText(settings)}…»</Hint>
      </Card>

      <Card title="Διορθώσεις">
        <Check
          label="Λειτουργία ελέγχου"
          hint="Κάθε κομμάτι παίρνει κωδικό (π.χ. ΟΡΘ-4.12)· με πάτημα αντιγράφεται μαζί με τις πρώτες λέξεις."
          checked={settings.checkMode}
          onChange={(v) => update({ checkMode: v })}
        />
      </Card>
    </Modal>
  );
}
