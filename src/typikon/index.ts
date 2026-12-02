import type { Service, ServiceId } from '../data/types';
import { addDays, startOfDay } from '../calendar';
import { buildDay, type BuildOptions, type DayContext } from './context';
import { buildVespers, kekragarionPlan } from './vespers';
import { buildOrthros } from './orthros';
import { buildLiturgy } from './liturgy';
import { buildCompline } from './compline';
import { buildParaklesis, type ParaklesisKind } from './paraklesis';
import { inRangeMMDD } from '../calendar';
import { FEAST_KAI_NYN } from '../data/imported';
import { applyTips } from './tips';
import { applyRoles } from './roles';

export * from './context';
export * from './hymns';
export * from './stichera';
export * from './church';
export { buildVespers, buildOrthros, buildLiturgy, buildCompline, kekragarionPlan };

export const SERVICE_ORDER: ServiceId[] = ['orthros', 'liturgy', 'vespers', 'compline', 'paraklisi'];

export const SERVICE_NAMES: Record<ServiceId, string> = {
  orthros: 'Όρθρος',
  liturgy: 'Λειτουργία',
  vespers: 'Εσπερινός',
  compline: 'Απόδειπνο',
  paraklisi: 'Παράκληση',
};

/** Κωδικός για τη «Λειτουργία ελέγχου». */
export const SERVICE_CODES: Record<ServiceId, string> = {
  orthros: 'ΟΡΘ',
  liturgy: 'ΛΕΙ',
  vespers: 'ΕΣΠ',
  compline: 'ΑΠΟ',
  paraklisi: 'ΠΑΡ',
};

/**
 * Ποια ακολουθία τελείται τώρα:
 * 04:00–08:30 Όρθρος (Κυριακή έως 09:00), μετά Λειτουργία έως 13:00,
 * 13:00–20:00 Εσπερινός, μετά Απόδειπνο.
 */
export function serviceForTime(now: Date): ServiceId {
  const m = now.getHours() * 60 + now.getMinutes();
  const orthrosEnd = now.getDay() === 0 ? 9 * 60 : 8 * 60 + 30;
  if (m >= 4 * 60 && m < orthrosEnd) return 'orthros';
  if (m >= orthrosEnd && m < 13 * 60) return 'liturgy';
  // Δεκαπενταύγουστος: η Παράκληση το απόγευμα (18:30–21:00).
  if (inRangeMMDD(now, '08-01', '08-14') && m >= 18 * 60 + 30 && m < 21 * 60) return 'paraklisi';
  if (m >= 13 * 60 && m < 20 * 60) return 'vespers';
  return 'compline';
}

/**
 * Λειτουργική ημέρα της ακολουθίας. Ο Εσπερινός και το Απόδειπνο ανήκουν
 * στην ΕΠΟΜΕΝΗ ημέρα. Μετά τα μεσάνυχτα (πριν τις 04:00) η «επόμενη» είναι ήδη η σημερινή.
 */
export function liturgicalDate(service: ServiceId, now: Date): Date {
  const day = startOfDay(now);
  if (service === 'vespers' || service === 'compline') {
    return now.getHours() < 4 ? day : addDays(day, 1);
  }
  return day;
}

export interface ServiceOptions extends BuildOptions {
  paraklesis?: ParaklesisKind;
}

export function buildService(id: ServiceId, ctx: DayContext, opts: ServiceOptions = {}): Service {
  return applyTips(applyRoles(relabelFeastKaiNyn(buildServiceRaw(id, ctx, opts))), ctx);
}

/** Το «Και νυν» που το βιβλίο ορίζει «Της εορτής» δεν είναι θεοτοκίο: διορθώνεται η ετικέτα. */
function relabelFeastKaiNyn(s: Service): Service {
  for (const sec of s.sections)
    for (const b of sec.blocks)
      if (b.kind === 'var' && b.text && b.label.startsWith('Θεοτοκίο') && FEAST_KAI_NYN.has(b.text)) b.label = 'Της εορτής';
  return s;
}

function buildServiceRaw(id: ServiceId, ctx: DayContext, opts: ServiceOptions): Service {
  switch (id) {
    case 'vespers':
      return buildVespers(ctx);
    case 'orthros':
      return buildOrthros(ctx);
    case 'liturgy':
      return buildLiturgy(ctx);
    case 'compline':
      return buildCompline(ctx);
    case 'paraklisi':
      return buildParaklesis(ctx, opts.paraklesis);
  }
}

/** Σύνθεση ακολουθίας για συγκεκριμένη στιγμή. */
export function composeAt(id: ServiceId, now: Date, opts: ServiceOptions = {}): { ctx: DayContext; service: Service } {
  const ctx = buildDay(liturgicalDate(id, now), opts);
  return { ctx, service: buildService(id, ctx, opts) };
}
