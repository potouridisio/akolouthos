// Το Ευαγγέλιο της ημέρας (κελί της κεφαλίδας): η παραπομπή του και σε ποια ακολουθία διαβάζεται.
import type { ServiceId, VariableBlock } from '../data/types';
import { DAY_TEXTS } from '../data/days';
import { addDays } from '../calendar';
import { isoDate } from '../lib/route';
import { buildDay, type DayContext } from './context';
import { buildService, type ServiceOptions } from './index';

export interface DayGospel {
  /** «Μαρκ. 8:30 – 34». */
  cite: string;
  service: ServiceId;
  /** Η κάρτα με το κείμενο, όπως μέσα στην ακολουθία. */
  block: VariableBlock;
}

/**
 * Οι περικοπές που δεν έχουν παραπομπή στο κείμενο, κατά το Τυπικό. Μεγάλη Πέμπτη και Παρασκευή: σύνθετο Ευαγγέλιο.
 * Κλειδί: η λειτουργική ημέρα, κινητή (από το Πάσχα) ή «ΜΜ-ΗΗ».
 */
const CITES: Record<string, string> = {
  '12-24': 'Λουκ. 2:1 – 20',
  '01-05': 'Λουκ. 3:1 – 18',
  '-3': 'Ματθ. 26:2 – 20, Ιωάν. 13:3 – 17, Ματθ. 26:21 – 39, Λουκ. 22:43 – 44, Ματθ. 26:40 – 27:2',
  // (Ο Εσπερινός της Αποκαθηλώσεως, το πρωί ή το μεσημέρι της Μεγάλης Παρασκευής.)
  '-1:vespers': 'Ματθ. 27:1 – 38, Λουκ. 23:39 – 43, Ματθ. 27:39 – 54, Ιωάν. 19:31 – 37, Ματθ. 27:55 – 61',
  '-1': 'Ματθ. 28:1 – 20',
};

const GOSPEL = /^Ευαγγέλιον/;

function gospelIn(id: ServiceId, ctx: DayContext): DayGospel | undefined {
  // (Το πρώτο: τα Θεοφάνεια έχουν και του Μεγάλου Αγιασμού.)
  const block = buildService(id, ctx).sections.flatMap((s) => s.blocks).find((b) => b.kind === 'var' && GOSPEL.test(b.label));
  if (block?.kind !== 'var') return undefined;
  const cite = block.label.split(' · ')[1] ?? CITES[`${ctx.offset}:${id}`] ?? CITES[String(ctx.offset)] ?? CITES[isoDate(ctx.date).slice(5)];
  return cite ? { cite, service: id, block } : undefined;
}

/**
 * Της Λειτουργίας· όπου δεν τελείται, του Εσπερινού της ημέρας (Προηγιασμένη της Μεγάλης Εβδομάδας, Αποκαθήλωση), που
 * ανήκει λειτουργικά στην επομένη. null: δε διαβάζεται (καθημερινές της Τεσσαρακοστής). undefined: δεν υπάρχουν τα κείμενα.
 */
export function gospelOfDay(date: Date, opts: ServiceOptions = {}): DayGospel | null | undefined {
  if (!DAY_TEXTS[isoDate(date)]) return undefined;
  return gospelIn('liturgy', buildDay(date, opts)) ?? gospelIn('vespers', buildDay(addDays(date, 1), opts)) ?? null;
}
