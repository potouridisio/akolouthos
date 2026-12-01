import type { Tip } from '../data/types';
import { IconTip } from './kit';

/** Γραμμή που σβήνει προς τα έξω (προς την άκρη της στήλης), όπως τα διαχωριστικά της εφαρμογής. */
const FADE_LEFT = 'h-px min-w-8 flex-1 bg-linear-to-r from-transparent to-gold-line';
const FADE_RIGHT = 'h-px min-w-8 flex-1 bg-linear-to-l from-transparent to-gold-line';

/**
 * Οδηγία για τους πιστούς (όρθιοι, σταυρός, υπόκλιση…): στο κέντρο, ανάμεσα σε δύο λεπτές γραμμές που σβήνουν
 * προς τις άκρες. Όρθια (όχι πλάγια) γράμματα σε ανοιχτό petrol, χωρίς πλαίσιο, με κενό πάνω-κάτω· ξεχωρίζει από τις
 * τυπικές διατάξεις (πλάγια, σε πλαίσιο) και από τον διάλογο. Οι πολλές σειρές στοιχίζονται αριστερά (με το εικονίδιο
 * στα αριστερά τους) και ισορροπούν (text-balance)· οι γραμμές μένουν στη μέση του ύψους. Η πηγή μένει μόνο στα δεδομένα.
 */
export function TipLine({ tip }: { tip: Tip }) {
  return (
    <div data-part="tip" className="my-6 flex items-center gap-4">
      <span aria-hidden="true" className={FADE_LEFT} />
      <p className="m-0 flex max-w-64 items-start gap-2 text-sm font-medium leading-6 text-role-d sm:max-w-sm">
        <IconTip className="mt-1 size-4 flex-none" aria-hidden="true" />
        <span className="text-balance">{tip.text}</span>
      </p>
      <span aria-hidden="true" className={FADE_RIGHT} />
    </div>
  );
}
