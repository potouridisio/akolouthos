import type { Block, Service, ServiceId, TextBlock } from '../data/types';
import { collapseRepeats, findRepeats, normalizeRepeats, repeatLabel } from '../lib/repeats';
import { addDays, startOfDay } from '../calendar';
import { buildDay, type BuildOptions, type DayContext } from './context';
import { buildVespers } from './vespers';
import { buildMatins } from './matins';
import { buildRoyalHours } from './hours';
import { DCS_DAYS } from '../data/imported';
import { isoDate } from '../lib/route';
import { buildLiturgy } from './liturgy';
import { buildCompline } from './compline';
import { buildParaklesis, type ParaklesisKind } from './paraklesis';
import { inRangeMMDD } from '../calendar';
import { applyTips } from './tips';
import { applyRoles } from './roles';

export * from './context';
export * from './hymns';
export * from './church';

export const SERVICE_ORDER: ServiceId[] = ['matins', 'hours', 'liturgy', 'vespers', 'compline', 'paraklesis'];

/** Οι ακολουθίες μιας ημέρας: οι Μεγάλες Ώρες μόνο όπου τις έχει το DCS (Μ. Παρασκευή, Παραμονές). */
export function servicesOn(date: Date): ServiceId[] {
  return SERVICE_ORDER.filter((id) => id !== 'hours' || !!DCS_DAYS[isoDate(date)]?.royalHours?.length);
}

export const SERVICE_NAMES: Record<ServiceId, string> = {
  matins: 'Όρθρος',
  hours: 'Μεγάλες Ώρες',
  liturgy: 'Λειτουργία',
  vespers: 'Εσπερινός',
  compline: 'Απόδειπνο',
  paraklesis: 'Παράκληση',
};

/** Κωδικός για τη «Λειτουργία ελέγχου». */
export const SERVICE_CODES: Record<ServiceId, string> = {
  matins: 'ΟΡΘ',
  hours: 'ΩΡΕ',
  liturgy: 'ΛΕΙ',
  vespers: 'ΕΣΠ',
  compline: 'ΑΠΟ',
  paraklesis: 'ΠΑΡ',
};

/**
 * Ποια ακολουθία τελείται τώρα:
 * 04:00–08:30 Όρθρος (Κυριακή έως 09:00), μετά Λειτουργία έως 13:00,
 * 13:00–20:00 Εσπερινός, μετά Απόδειπνο.
 */
export function serviceForTime(now: Date): ServiceId {
  const m = now.getHours() * 60 + now.getMinutes();
  const matinsEnd = now.getDay() === 0 ? 9 * 60 : 8 * 60 + 30;
  if (m >= 4 * 60 && m < matinsEnd) return 'matins';
  if (m >= matinsEnd && m < 13 * 60) return 'liturgy';
  // Δεκαπενταύγουστος: η Παράκληση το απόγευμα (18:30–21:00).
  if (inRangeMMDD(now, '08-01', '08-14') && m >= 18 * 60 + 30 && m < 21 * 60) return 'paraklesis';
  if (m >= 13 * 60 && m < 20 * 60) return 'vespers';
  return 'compline';
}

/**
 * Λειτουργική ημέρα της ακολουθίας. Ο Εσπερινός και το Απόδειπνο ανήκουν
 * στην ΕΠΟΜΕΝΗ ημέρα. Μετά τα μεσάνυχτα (πριν τις 04:00) η «επόμενη» είναι ήδη η σημερινή.
 */
export function liturgicalDate(service: ServiceId, now: Date): Date {
  const day = startOfDay(now);
  // Ο Εσπερινός: πάντα ο επόμενος, του σημερινού απογεύματος (μετά τα μεσάνυχτα ο χθεσινός έχει ήδη τελεστεί).
  if (service === 'vespers') return addDays(day, 1);
  // Το Απόδειπνο: μετά τα μεσάνυχτα (πριν τις 04:00) ακόμη της χθεσινής νύχτας.
  if (service === 'compline') return now.getHours() < 4 ? day : addDays(day, 1);
  return day;
}

export interface ServiceOptions extends BuildOptions {
  paraklesis?: ParaklesisKind;
}

export function buildService(id: ServiceId, ctx: DayContext, opts: ServiceOptions = {}): Service {
  return foldSecret(unifyRepeats(applyTips(applyRoles(buildServiceRaw(id, ctx, opts)), ctx)));
}

/**
 * Τα σημάδια επανάληψης ενιαία («(3)»), στην εφαρμογή και στο PDF· και ό,τι είναι γραμμένο ολόκληρο πολλές φορές, μία
 * φορά με το σημάδι: μέσα στο ίδιο κείμενο («Κύριε, ελέησον. Κύριε, ελέησον. Κύριε, ελέησον.») ή σε διαδοχικά ίδια
 * κείμενα του ίδιου προσώπου.
 */
function unifyRepeats(service: Service): Service {
  return {
    ...service,
    sections: service.sections.map((s) => {
      const blocks: Block[] = [];
      for (const b0 of s.blocks) {
        const b = b0.text ? ({ ...b0, text: collapseRepeats(normalizeRepeats(b0.text)) } as Block) : b0;
        const prev = blocks.at(-1);
        // Διαδοχικά ίδια κείμενα: το προηγούμενο με «(n)».
        if (b.kind === 'text' && prev?.kind === 'text' && prev.role === b.role && !!prev.secret === !!b.secret && prev.fold === b.fold) {
          const m = prev.text.match(/^(.*) \((\d+)\)$/su);
          const base = m && m[1] === b.text ? m[1] : prev.text === b.text && !findRepeats(b.text).length ? b.text : null;
          if (base !== null) {
            blocks[blocks.length - 1] = { ...prev, text: `${base} ${repeatLabel((m && m[1] === b.text ? Number(m[2]) : 1) + 1)}` };
            continue;
          }
        }
        blocks.push(b);
      }
      return { ...s, blocks };
    }),
  };
}

/**
 * Οι μυστικές ευχές (ό,τι λέγεται χαμηλοφώνως) κλειστές, όπως ό,τι δεν ακούγεται πάντα: κάθε σειρά διαδοχικών
 * μυστικών κειμένων μία γραμμή («Μυστικώς») που ανοίγει. Στο PDF τυπώνονται όλα.
 */
function foldSecret(service: Service): Service {
  const isSecret = (b: Block | undefined) => b?.kind === 'text' && !!b.secret && !b.fold;
  return {
    ...service,
    sections: service.sections.map((s) => {
      const blocks = [...s.blocks];
      for (let i = 0; i < blocks.length; ) {
        if (!isSecret(blocks[i])) {
          i++;
          continue;
        }
        let j = i;
        while (isSecret(blocks[j])) j++;
        const fold = j - i === 1 ? 'Μυστικώς' : `Μυστικώς (${j - i})`;
        for (let k = i; k < j; k++) blocks[k] = { ...(blocks[k] as TextBlock), fold };
        i = j;
      }
      return { ...s, blocks };
    }),
  };
}

function buildServiceRaw(id: ServiceId, ctx: DayContext, opts: ServiceOptions): Service {
  switch (id) {
    case 'vespers':
      return buildVespers(ctx);
    case 'matins':
      return buildMatins(ctx);
    case 'hours':
      return buildRoyalHours(ctx);
    case 'liturgy':
      return buildLiturgy(ctx);
    case 'compline':
      return buildCompline(ctx);
    case 'paraklesis':
      return buildParaklesis(ctx, opts.paraklesis);
  }
}

/** Σύνθεση ακολουθίας για συγκεκριμένη στιγμή. */
export function composeAt(id: ServiceId, now: Date, opts: ServiceOptions = {}): { ctx: DayContext; service: Service } {
  const ctx = buildDay(liturgicalDate(id, now), opts);
  return { ctx, service: buildService(id, ctx, opts) };
}
