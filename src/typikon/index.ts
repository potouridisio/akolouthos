import type { Block, Service, ServiceId, ServiceVariant } from '../data/types';
import { cleanText, findRepeats, repeatLabel } from '../lib/repeats';
import { addDays, startOfDay } from '../calendar';
import { buildDay, type BuildOptions, type DayContext } from './context';
import { buildVespers } from './vespers';
import { buildMatins } from './matins';
import { buildRoyalHours } from './hours';
import { DAY_TEXTS } from '../data/days';
import { isoDate } from '../lib/route';
import { buildLiturgy } from './liturgy';
import { buildCompline, complineInParish } from './compline';
import { buildParaklesis, noParaklesis, type ParaklesisKind } from './paraklesis';
import { inRangeMMDD } from '../calendar';
import { applyTips } from './tips';
import { applyRoles } from './roles';
import { forDisplay } from './split';
import { addMenaionChoice, dayTexts } from './day-texts';
import { isPatronChurch } from './vespers';
import { PATRON_DAYS } from '../data/patron';
import { splitPsalms } from './psalm-verses';
import { looseStarts } from '../lib/greek';

export * from './context';
export * from './hymns';
export * from './church';
export { forDisplay, splitParts } from './split';

export const SERVICE_ORDER: ServiceId[] = ['matins', 'hours', 'liturgy', 'vespers', 'compline', 'paraklesis'];

/** Οι ακολουθίες μιας ημέρας: οι Μεγάλες Ώρες μόνο όπου τις έχει το αρχικό κείμενο (Μ. Παρασκευή, Παραμονές). */
export function servicesOn(date: Date): ServiceId[] {
  return SERVICE_ORDER.filter((id) => id !== 'hours' || !!DAY_TEXTS[isoDate(date)]?.royalHours?.length);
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
  // Δεκαπενταύγουστος: η Παράκληση το απόγευμα (18:30–21:00), όχι Σάββατο και 5/8· στις 14/8 ο Εσπερινός της Κοιμήσεως.
  if (inRangeMMDD(now, '08-01', '08-13') && !noParaklesis(now) && m >= 18 * 60 + 30 && m < 21 * 60) return 'paraklesis';
  if (m >= 13 * 60 && m < 20 * 60) return 'vespers';
  // Μετά τα μεσάνυχτα, ακόμη το βράδυ της χθεσινής ημέρας.
  if (complineInParish(m < 4 * 60 ? addDays(startOfDay(now), -1) : startOfDay(now))) return 'compline';
  // Βράδυ χωρίς Απόδειπνο: ο Εσπερινός που τελέστηκε, και μετά τα μεσάνυχτα ο Όρθρος που έρχεται.
  return m < 4 * 60 ? 'matins' : 'vespers';
}

/** Η ακολουθία με την ένδειξη «Τώρα». Null τη νύχτα, όταν στην ενορία δεν τελείται τίποτα (20:00–04:00 χωρίς Απόδειπνο). */
export function celebratedAt(now: Date): ServiceId | null {
  const id = serviceForTime(now);
  const h = now.getHours();
  return (h >= 20 || h < 4) && id !== 'compline' && id !== 'paraklesis' ? null : id;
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
  /** Η παραλλαγή της ακολουθίας (αλλιώς η προεπιλογή: η πανηγυρική στον Ναό του Αγίου, αλλού του Μηναίου). */
  variant?: ServiceVariant;
  /** Μέγας Εσπερινός: με ή χωρίς Αρτοκλασία (αλλιώς η προεπιλογή: με). */
  artoklasia?: boolean;
}

export function buildService(id: ServiceId, ctx: DayContext, opts: ServiceOptions = {}): Service {
  return unifyRepeats(applyTips(withPsalmVerses(applyRoles(buildServiceRaw(id, ctx, opts))), ctx));
}

/** Οι ψαλμοί παντού στίχο προς στίχο, όπως στο Ωρολόγιο (src/typikon/psalm-verses.ts). */
function withPsalmVerses(service: Service): Service {
  return { ...service, sections: service.sections.map((s) => ({ ...s, blocks: splitPsalms(s.blocks, s.title) })) };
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
        const b = b0.kind !== 'choice' && b0.text ? ({ ...b0, text: cleanText(b0.text) } as Block) : b0;
        const prev = blocks.at(-1);
        // Διαδοχικά ίδια κείμενα: το προηγούμενο με «(n)».
        if (b.kind === 'text' && prev?.kind === 'text' && prev.role === b.role && prev.fold === b.fold) {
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
 * Όρθρος, Λειτουργία: του Μηναίου, όπως στα Δίπτυχα, ή το δικό του απολυτίκιο του Αγίου· ή της ημέρας ή όπως στον Ναό
 * του Αγίου, όπου το προβλέπει το Τυπικό (src/data/patron.ts, προεπιλογή στον Ναό του). Καρτέλες όπου αλλάζει κάτι.
 */
function withMenaionChoice(ctx: DayContext, variant: ServiceVariant | undefined, build: (ctx: DayContext) => Service): Service {
  const choice = dayTexts(ctx)?.menaionApolytikia;
  const patron = PATRON_DAYS[isoDate(ctx.date)];
  if (!choice && !patron) return build(ctx);
  const labels: [string, string] = choice?.labels ?? [patron!.day ?? 'Της ημέρας', patron!.label];
  const second = patron?.also;
  // Της ημέρας (του Μηναίου), του Αγίου (ή του Ναού του) και, όπου υπάρχει, του Ναού του δεύτερου Αγίου (π.χ. 1/2).
  const all: { value: ServiceVariant; label: string; service: Service }[] = [
    { value: 'menaion', label: labels[0], service: build({ ...ctx, menaionApolytikia: true }) },
    { value: 'panegyric', label: labels[1], service: build({ ...ctx, patron: true }) },
    ...(second ? [{ value: 'common' as const, label: second.label, service: build({ ...ctx, menaionApolytikia: true, patron: 'second' }) }] : []),
  ];
  // Χωρίς διαφορά σε αυτή την ακολουθία (π.χ. ο Όρθρος, όπου αλλάζει μόνο το κοινωνικό): χωρίς αυτή την καρτέλα.
  const same = (a: Service, b: Service) => JSON.stringify(a.sections) === JSON.stringify(b.sections);
  const variants = all.filter((x, i) => i === 0 || !same(x.service, all[0]!.service));
  if (variants.length < 2) return build(ctx);
  const has = (v: ServiceVariant) => variants.some((x) => x.value === v);
  const pick: ServiceVariant =
    variant && has(variant)
      ? variant
      : second && has('common') && isPatronChurch(ctx, second)
        ? 'common'
        : patron && has('panegyric') && isPatronChurch(ctx, patron)
          ? 'panegyric'
          : 'menaion';
  // Ίδιοι τίτλοι σε όλες (οι ετικέτες της ημέρας, π.χ. «Των Αποστόλων», δε λένε «Απολυτίκιον»).
  // (Όχι όπου ο Άγιος έχει ολόκληρη δική του ακολουθία, με άλλα μέρη.)
  const titled = variants.filter((x) => !(x.value === 'panegyric' ? patron : x.value === 'common' ? second : undefined)?.genitive);
  const titles = titled[1]?.service.sections.map((s) => s.title) ?? [];
  for (const x of titled) x.service.sections.forEach((s, i) => (s.title = titles[i] ?? s.title));
  const service = variants.find((x) => x.value === pick)!.service;
  addMenaionChoice(
    service.sections,
    variants.filter((x) => x.value !== pick).map((x) => x.service.sections),
    variants.map(({ value, label }) => ({ value, label })),
    pick,
  );
  return service;
}

function buildServiceRaw(id: ServiceId, ctx: DayContext, opts: ServiceOptions): Service {
  switch (id) {
    case 'vespers':
      // Προηγιασμένη με ό,τι αλλάζει στον Ναό του Αγίου (src/data/patron.ts): καρτέλες όπως στον Όρθρο και τη Λειτουργία.
      // Ομοίως όπου ο Άγιος έχει δικούς του ύμνους (own).
      if (PATRON_DAYS[isoDate(ctx.date)]?.presanctified || PATRON_DAYS[isoDate(ctx.date)]?.own) return withMenaionChoice(ctx, opts.variant, (c) => buildVespers(c, undefined, opts.artoklasia));
      return buildVespers(ctx, opts.variant, opts.artoklasia);
    case 'matins':
      return withMenaionChoice(ctx, opts.variant, buildMatins);
    case 'hours':
      return buildRoyalHours(ctx);
    case 'liturgy':
      return withMenaionChoice(ctx, opts.variant, buildLiturgy);
    case 'compline':
      return buildCompline(ctx);
    case 'paraklesis':
      return buildParaklesis(ctx, opts.paraklesis);
  }
}

/**
 * Η ακολουθία που συνάπτεται αμέσως μετά, στην ίδια σύναξη. Μόνο όσες συνάπτει το Τυπικό (2021, 2022):
 * - Όρθρος → Λειτουργία, και τις παραμονές Όρθρος → Μεγάλες Ώρες → Εσπερινή Λειτουργία. Όχι τη Μ. Εβδομάδα (ο Όρθρος
 *   ψάλλεται το προηγούμενο βράδυ), ούτε όπου δεν τελείται Λειτουργία.
 * - Μ. Παρασκευή: Μεγάλες Ώρες → Εσπερινός της Αποκαθηλώσεως («ἀμέσως μετὰ τὴν ἀπόλυσιν τῆς θ΄ ὥρας»).
 * - Πεντηκοστή: Λειτουργία → Εσπερινός της Γονυκλισίας («ἐν συνεχείᾳ συνάπτεται συνήθως καὶ ὁ ἑσπερινός»).
 * - 1–13 Αυγούστου: Εσπερινός → Παράκληση, όχι Σάββατο και 5/8.
 * (Η Προηγιασμένη όχι: πριν από αυτήν λέγονται οι Ώρες, που δεν υπάρχουν στην εφαρμογή.)
 */
export function nextService(id: ServiceId, ctx: DayContext): ServiceId | null {
  if (id === 'vespers') {
    // (Ο Εσπερινός τελείται την προηγούμενη της λειτουργικής του ημέρας.)
    const evening = addDays(ctx.date, -1);
    return inRangeMMDD(evening, '08-01', '08-13') && !noParaklesis(evening) ? 'paraklesis' : null;
  }
  if (id === 'liturgy') return ctx.offset === 49 ? 'vespers' : null;
  if (id !== 'matins' && id !== 'hours') return null;
  if (id === 'hours' && ctx.offset === -2) return 'vespers';
  if (ctx.offset >= -6 && ctx.offset <= -1) return null;
  if (id === 'matins' && servicesOn(ctx.date).includes('hours')) return 'hours';
  return buildLiturgy(ctx).sections[0]?.id === 'no-liturgy' ? null : 'liturgy';
}

/**
 * Το σημείο όπου αρχίζει η επόμενη ακολουθία: πριν από το κομμάτι bi (ή, αν bi = πλήθος, στο τέλος της ενότητας). Null: στο
 * τέλος του κειμένου, μετά την απόλυση ή τη Μεγάλη Δοξολογία.
 * - Καθημερινή με Λειτουργία: η Εκτενής και η απόλυση του Όρθρου λέγονται μυστικώς (Τυπικόν 2022, §27)· μετά το απολυτίκιο
 *   και το θεοτοκίο αμέσως «Ευλογημένη η βασιλεία».
 * - Παράκληση: «"Νῦν ἀπολύεις" καὶ εὐθὺς ἡ παράκλησις», πριν από το Τρισάγιο του Εσπερινού.
 */
export function nextServiceAt(service: Service, next: ServiceId | null): { si: number; bi: number } | null {
  const find = (from: string, start: string, role?: string) => {
    for (let si = service.sections.length - 1; si >= 0; si--) {
      const { id, blocks } = service.sections[si]!;
      const bi = id.startsWith(from) ? blocks.findIndex((b) => b.kind === 'text' && (!role || b.role === role) && looseStarts(b.text, start)) : -1;
      if (bi >= 0) return { si, bi };
    }
    return null;
  };
  if (service.id === 'matins' && next === 'liturgy') return find('doxology', 'Ελέησον ημάς, ο Θεός, κατά το μέγα', 'D');
  if (service.id === 'vespers' && next === 'paraklesis') {
    const at = find('', 'Νυν απολύεις τον δούλόν σου');
    return at && { ...at, bi: at.bi + 1 };
  }
  return null;
}

/** Σύνθεση ακολουθίας για συγκεκριμένη στιγμή. */
export function composeAt(id: ServiceId, now: Date, opts: ServiceOptions = {}): { ctx: DayContext; service: Service } {
  const ctx = buildDay(liturgicalDate(id, now), opts);
  // Για την εμφάνιση (εφαρμογή, PDF): ένα chip και ένας τίτλος ανά μέρος.
  return { ctx, service: forDisplay(buildService(id, ctx, opts)) };
}
