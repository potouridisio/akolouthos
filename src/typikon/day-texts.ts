// Τα μεταβλητά μιας ημέρας όπως στο αρχικό κείμενο: στίχοι, ύμνοι (με ετικέτα, ήχο και
// πηγή) και «Δόξα»/«Και νυν», με τη σειρά τους. Για τις ημέρες που καλύπτει το αρχικό κείμενο (src/lib/coverage.ts).
import type { Block, Role, Section, ServiceVariant } from '../data/types';
import { BOTH_NOW, GLORY, GLORY_BOTH_NOW, GLORY_OUR_HOPE, r, t, v } from '../data/build';
import { DAY_TEXTS, type DayTexts, type TextItem } from '../data/days';
import { patronDay, type PatronDay } from '../data/patron';
import { isoDate } from '../lib/route';
import { ref, type DayContext } from './context';
import { apolytikiaBlocks, dismissalText } from './hymns';
import { endingBeforeDismissal, ferventLitany, greatLitany, VESPERS_GREEK_ENDING } from '../data/horologion';
import { kathismaText } from '../data/days';
import { greekNumeral } from '../calendar';
import { loose, looseEquals } from '../lib/greek';
import { psalmVerses } from './psalm-verses';

export function dayTexts(ctx: DayContext): DayTexts | undefined {
  const raw = DAY_TEXTS[isoDate(ctx.date)];
  const day = raw && ctx.menaionApolytikia ? withMenaionApolytikia(raw) : raw;
  // (Του δεύτερου Αγίου μαζί με του Μηναίου, π.χ. 1/2: ο Τρύφων του Μηναίου και ο Αναστάσιος.)
  const patron = patronDay(isoDate(ctx.date), ctx.patron);
  const served = day?.ownService && patron?.genitive ? { ...day, ...day.ownService } : day;
  const own = served && patron?.own ? withOwnHymns(served, patron.own) : served;
  return own && patron?.apolytikion ? withPatronApolytikion(own, patron.apolytikion) : own;
}

/** Στη θέση των ύμνων της ημέρας οι δικοί του του Αγίου, ή η ένδειξη ότι λείπουν (src/data/patron.ts). */
function withOwnHymns(day: DayTexts, own: NonNullable<PatronDay['own']>): DayTexts {
  const replaced = (items: TextItem[]): TextItem[] => {
    const out: TextItem[] = [];
    const noticed = new Set<string>();
    let merge = false; // («Δόξα» χωρίς Δοξαστικό: «Δόξα, Και νυν».)
    for (const x of items) {
      const o = x.kind === 'hymn' ? own.find((y) => y.starts.some((s) => x.text?.startsWith(s))) : undefined;
      if (!o) {
        out.push(merge && x.kind === 'bothnow' ? { ...x, kind: 'glorybothnow' } : x);
        merge = false;
        continue;
      }
      const hymn = o.hymns?.[o.starts.findIndex((s) => x.text?.startsWith(s))];
      if (hymn) {
        out.push({ kind: 'hymn', role: 'X', ...hymn });
        continue;
      }
      if (out.at(-1)?.kind === 'glory') {
        out.pop();
        merge = true;
      }
      if (!o.notice || noticed.has(o.notice)) continue;
      noticed.add(o.notice);
      // (Πριν από τον στίχο του πρώτου.)
      out.splice(out.at(-1)?.kind === 'verse' ? out.length - 1 : out.length, 0, { kind: 'notice', text: o.notice });
    }
    return out;
  };
  const parts = (full?: { section: string; items: TextItem[] }[]) => full?.map((p) => ({ ...p, items: replaced(p.items) }));
  const { vespers: v, matins: m, liturgy: l } = day;
  return {
    ...day,
    ...(v && { vespers: { ...v, ...(v.full && { full: parts(v.full) }), ...(v.lordIHaveCried && { lordIHaveCried: replaced(v.lordIHaveCried) }) } }),
    ...(m && { matins: { ...m, ...(m.full && { full: parts(m.full) }) } }),
    ...(l && { liturgy: { ...l, ...(l.antiphons && { antiphons: l.antiphons.map(replaced) }), ...(l.entrance && { entrance: replaced(l.entrance) }) } }),
  };
}

/** Στον Ναό του Αγίου: το απολυτίκιό του στην Είσοδο της Λειτουργίας, στη θέση ενός ή μετά από ένα (src/data/patron.ts). */
function withPatronApolytikion(day: DayTexts, { hymn, replace, after }: NonNullable<PatronDay['apolytikion']>): DayTexts {
  const entrance = [...(day.liturgy?.entrance ?? [])];
  const i = entrance.findIndex((x) => x.kind === 'hymn' && (x.text ?? '').startsWith(replace ?? after ?? '\0'));
  if (i < 0) return day;
  const item: TextItem = { kind: 'hymn', role: 'X', ...hymn };
  entrance.splice(replace ? i : i + 1, replace ? 1 : 0, item);
  return { ...day, liturgy: { ...day.liturgy, entrance } };
}

/** Η ημέρα με τα απολυτίκια του Μηναίου (ή της ημέρας) στον Όρθρο και τη Λειτουργία. */
function withMenaionApolytikia(day: DayTexts): DayTexts {
  const own = day.menaionApolytikia;
  if (!own) return day;
  const full = day.matins?.full?.map((p, i) => {
    const patch = own.matins.find((m) => m.part === i);
    return patch ? { ...p, items: [...p.items.slice(0, patch.at), ...patch.items, ...p.items.slice(patch.at + patch.count)] } : p;
  });
  const { antiphon3, entrance } = own.liturgy;
  return {
    ...day,
    matins: { ...day.matins, full },
    liturgy: day.liturgy && {
      ...day.liturgy,
      ...(antiphon3 && { antiphons: day.liturgy.antiphons?.map((x, i) => (i === 2 ? antiphon3 : x)) }),
      ...(entrance && { entrance }),
    },
  };
}

/** Η θέση μαζί με τον στίχο του ύμνου, αν προηγείται. (Η ένδειξη για κείμενο που λείπει είναι ήδη πριν από τον στίχο.) */
export function withItsVerse(blocks: Block[], at: number): number {
  const prev = blocks[at - 1];
  return blocks[at]?.kind === 'var' && prev?.kind === 'text' && prev.role === 'St' ? at - 1 : at;
}

/**
 * Οι καρτέλες «του Αγίου / του Μηναίου» στον Όρθρο και τη Λειτουργία: πριν από τα απολυτίκια κάθε ενότητας που αλλάζει.
 * changed: η ίδια ακολουθία με την άλλη επιλογή.
 */
export function addMenaionChoice(sections: Section[], others: Section[][], options: { value: ServiceVariant; label: string }[], value: ServiceVariant): void {
  // (Πρώτη καρτέλα του Μηναίου, όπως στα Δίπτυχα.)
  const pick = options.find((o) => o.value === value)!;
  const said = (b: Block | undefined) => (b && b.kind !== 'choice' ? `${b.kind === 'var' ? b.label : ''}|${b.text ?? ''}` : '');
  // Μαζί με το πρώτο απολυτίκιο που αλλάζει: όσα ψάλλονται πριν από αυτό (αναστάσιμο, «Δόξα») και οι στίχοι του Αντιφώνου.
  const sung = (b: Block | undefined) =>
    (b?.kind === 'var' && !loose(/^Θεός Κύριος/).test(b.label)) || (b?.kind === 'text' && (b.role === 'St' || loose(/^(Δόξα Πατρί|Και νυν)/).test(b.text)));
  // (Το ίδιο μέρος στην άλλη επιλογή: με το όνομά του, γιατί η ακολουθία του Αγίου μπορεί να έχει άλλα μέρη, π.χ. 10/4.)
  const part = (s: Section) => s.id.replace(/^(part-.+)-\d+$/, '$1');
  sections.forEach((s) => {
    // Η πρώτη θέση όπου διαφέρει από κάθε άλλη επιλογή (π.χ. 16/12, μετά τη Δοξολογία: του Αγίου από την αρχή, του Μηναίου
    // μόνο στο απολυτίκιο).
    const diffs = others.map((o) => o.find((x) => part(x) === part(s))).map((o) => s.blocks.findIndex((b, k) => said(b) !== said(o?.blocks[k]))).filter((k) => k >= 0);
    const places = diffs.map((d) => {
      let at = d;
      // (Στιχηρά και απόστιχα: στον στίχο του πρώτου που αλλάζει, όχι στην αρχή τους.)
      if (/^(lord-i-have-cried|aposticha)$/.test(s.id)) at = withItsVerse(s.blocks, at);
      else while (sung(s.blocks[at - 1])) at--;
      return at;
    });
    // (Από το τέλος, ώστε να μη μετακινούνται οι προηγούμενες θέσεις.)
    for (const at of [...new Set(places)].sort((a, b) => b - a)) s.blocks.splice(at, 0, { kind: 'choice', name: 'apolytikion', options, value: pick.value, text: pick.label });
  });
}

/** Τα στοιχεία του αρχικού κειμένου ως μπλοκ. `place`: η θέση στην ακολουθία (για την παραπομπή και την προεπιλεγμένη ετικέτα). */
/** Για τα σημάδια του αρχικού κειμένου που συνθέτει η εφαρμογή (απόλυση). */
export interface RenderContext {
  ctx: DayContext;
  service: 'vespers' | 'matins' | 'liturgy' | 'compline';
}

/** Ο ρόλος όπως τον δίνει το αρχικό κείμενο (κανένας αν δεν τον δίνει: δε συμπεραίνεται). */
const role = (x: TextItem): Role | undefined => x.role as Role | undefined;

/** Τα αναγνώσματα κατά βιβλίο (από το κλειδί του αρχικού κειμένου). */
const LECTION: Record<string, { label: string; book: string }> = {
  'gospel': { label: 'Ευαγγέλιον', book: 'Ευαγγέλιον' },
  'apostle': { label: 'Απόστολος', book: 'Απόστολος' },
};
const lection = (source: string) => LECTION[source] ?? { label: 'Ανάγνωσμα', book: 'Παλαιά Διαθήκη' };
const isLection = (x: TextItem | undefined) => ['gospel', 'apostle', 'prophecy'].includes(x?.source ?? '');

/** Το βιβλίο του προκειμένου: του Μηναίου, αλλιώς όπου είναι τυπωμένο για την ακολουθία (Απόστολος, Ωρολόγιον, Οκτώηχος). */
function prokeimenonBook(source: string | undefined, place: string, render?: RenderContext, book?: string): string {
  if (source === 'menaion-verses') return 'Μηναίον';
  const service = render?.service ?? (/Λειτουργ|Απόστολος|Ευαγγέλιον/.test(place) ? 'liturgy' : /Εσπερ|Προκείμενον|Αναγνώσματα/.test(place) ? 'vespers' : 'matins');
  if (service === 'liturgy') return 'Απόστολος';
  // Του κινητού κύκλου: Τριώδιον ή Πεντηκοστάριον.
  if (source === 'movable-verses') return render && render.ctx.offset >= 0 ? 'Πεντηκοστάριον' : 'Τριώδιον';
  // Του Όρθρου: το βιβλίο που γράφει το αρχικό κείμενο πριν από αυτό (Μηναίον σε εορτή, Οκτώηχος την Κυριακή).
  return service === 'vespers' ? 'Ωρολόγιον' : (book ?? 'Οκτώηχος');
}

/**
 * Ό,τι αλλάζει κάθε ημέρα είναι κάρτα, όπως οι ύμνοι: το ανάγνωσμα (με την παραπομπή του), το προκείμενο με τους στίχους
 * του και το Συναξάριο. Επιστρέφει την κάρτα και πού συνεχίζει, ή null.
 */
function card(items: TextItem[], i: number, place: string, render?: RenderContext): { block: Block; next: number } | null {
  const x = items[i]!;
  // Ανάγνωσμα: η παραπομπή («Λουκ. 6:17 – 23») και το κείμενο (μία ή περισσότερες παράγραφοι).
  if (isLection(x) && (x.kind === 'heading' || x.kind === 'say' || x.kind === 'read')) {
    const source = x.source!;
    const cite = x.kind === 'heading' ? x.text : undefined;
    let j = x.kind === 'heading' ? i + 1 : i;
    const lines: string[] = [];
    let who: string | undefined;
    while (j < items.length && items[j]!.source === source && (items[j]!.kind === 'say' || items[j]!.kind === 'read')) {
      lines.push(items[j]!.text ?? '');
      who ??= items[j]!.role ?? (items[j]!.kind === 'read' ? 'An' : undefined);
      j++;
    }
    if (!lines.length) return null;
    const { book } = lection(source);
    // (Στον Εσπερινό όλα λέγονται «Ανάγνωσμα», και όσα είναι από τις Επιστολές.)
    const label = source !== 'gospel' && /Εσπερ|Αναγνώσματα/.test(place) ? 'Ανάγνωσμα' : lection(source).label;
    return { block: v(cite ? `${label} · ${cite}` : label, ref(book, place), lines.join('\n'), who ? { role: who as Role } : {}), next: j };
  }
  // Προκείμενον: ο τίτλος, το προκείμενο και οι στίχοι του.
  // (Η πηγή το δίνει ως επωδό ή ως ύμνο χωρίς ετικέτα.)
  if (x.kind === 'heading' && (x.source === 'prokeimenon' || /^Προκείμενον\. Ήχος/.test(x.text ?? ''))) {
    let j = i + 1;
    const lines: string[] = [];
    let source: string | undefined;
    let who: string | undefined = x.role;
    let hymnBook: string | undefined;
    const isRefrain = (y: TextItem) => y.kind === 'refrain' || (y.kind === 'hymn' && !y.label && !y.tone);
    while (j < items.length && (isRefrain(items[j]!) || items[j]!.kind === 'verse')) {
      const y = items[j]!;
      lines.push(y.kind === 'verse' ? `Στίχ. ${y.text ?? ''}` : (y.text ?? ''));
      source ??= y.source;
      if (isRefrain(y)) who ??= y.role;
      if (y.kind === 'hymn') hymnBook ??= y.book;
      j++;
    }
    if (!lines.length) return null;
    const label = (x.text ?? 'Προκείμενον').replace(/\. /, ' · ');
    return { block: v(label, ref(hymnBook ?? (x.source ? prokeimenonBook(source, place, render, x.book) : (x.book ?? prokeimenonBook(source, place, render))), place), lines.join('\n'), { role: (who ?? 'X') as Role }), next: j };
  }
  // Συναξάριον: όλες οι παράγραφοι μαζί (Μηναίον, ή του κινητού κύκλου: Τριώδιον, Πεντηκοστάριον).
  if (x.kind === 'read' && (x.source === 'synaxarion' || x.source === 'movable-synaxarion')) {
    let j = i;
    const lines: string[] = [];
    while (j < items.length && items[j]!.kind === 'read' && items[j]!.source === x.source) lines.push(items[j++]!.text ?? '');
    const book = x.source === 'synaxarion' ? 'Μηναίον' : render && render.ctx.offset >= 0 ? 'Πεντηκοστάριον' : 'Τριώδιον';
    return { block: v('Συναξάριον', ref(book, place), lines.join('\n'), { role: 'An' }), next: j };
  }
  return null;
}

/**
 * Το «Δόξα» πριν από Δοξαστικό (και το «Και νυν» πριν από Θεοτοκίο) ψάλλεται αργά, στον ήχο του ύμνου που ακολουθεί:
 * ο ήχος στη γραμμή του, όπως στις φυλλάδες
 * («Δόξα. Ἦχος πλ. β´.»).
 */
function gloryTone(next: TextItem | undefined): { tone?: string } {
  return next?.kind === 'hymn' && next.tone ? { tone: `Ήχος ${next.tone}` } : {};
}

/** Στους κανόνες (ωδές) το «Δόξα… Και νυν…» πριν από το τροπάριο διαβάζεται μαζί του, όχι αργά στον ήχο του. */
const isCanon = (items: TextItem[]) => items.some((x) => /^Ωδή /.test(x.label ?? ''));

/** «Ύμνος» που είναι μόνο η συντομογραφία «Δόξα...» / «Καὶ νῦν...» (π.χ. σε κανόνες του Μηναίου): το «Δόξα» / «Και νυν». */
function abbreviatedGlory(x: TextItem): TextItem['kind'] | null {
  if (x.kind !== 'hymn' || !x.text) return null;
  const m = /^(Δόξα\s*(?:\.\.\.|…)\s*)?(Κα[ὶι] ν[ῦυ]ν\s*(?:\.\.\.|…)\s*)?$/.exec(x.text.trim());
  if (!m || (!m[1] && !m[2])) return null;
  return m[1] && m[2] ? 'glorybothnow' : m[1] ? 'glory' : 'bothnow';
}

/** Η ετικέτα «Δόξα… Και νυν…» (συντομογραφία, με το «Δόξα Πατρί… Και νυν…» ήδη ολόκληρο από πάνω): το είδος του ύμνου. */
const ABBR_GLORY_LABEL = /^Δόξα(…|\.\.\.)\s*Και νυν(…|\.\.\.)$/;

export function textBlocks(rawItems: TextItem[], place: string, fallbackLabel: string, church: Block[] = [], render?: RenderContext): Block[] {
  const items = rawItems.map((x) => {
    const k = abbreviatedGlory(x);
    return k ? { kind: k } : x;
  });
  const out: Block[] = [];
  let after: 'glory' | 'bothnow' | null = null;
  const tone = isCanon(items) ? () => ({}) : gloryTone;
  // (Μετά το «Στερεώσαι» των ελληνικών ενοριών: και ο αναγνώστης μετά το «Δόξα σοι, ο Θεός, η ελπίς ημών».)
  let greekEnding = false;
  for (let i = 0; i < items.length; i++) {
    const c = card(items, i, place, render);
    if (c) {
      out.push(c.block);
      i = c.next - 1;
      continue;
    }
    const x = items[i]!;
    if (greekEnding && x.kind === 'say' && looseEquals(x.text, GLORY_OUR_HOPE)) {
      // Όπως στην ενορία (8/12/2026): πρώτα ο αναγνώστης («Δόξα… Πάτερ άγιε, ευλόγησον»), μετά ο ιερέας και η απόλυση.
      out.push(...VESPERS_GREEK_ENDING.reader, t(x.text!, role(x)));
      greekEnding = false;
      continue;
    }
    if (x.kind === 'church') out.push(...church);
    else if (x.kind === 'kathisma') {
      // Η οδηγία του αρχικού κειμένου «Αναγινώσκεται το οικείον Κάθισμα»: το κείμενο από το Ψαλτήριο.
      const k = `Κάθισμα ${greekNumeral(Number(x.text))}`;
      out.push(v(`Στιχολογία · ${k}`, ref('Ψαλτήριον', k), kathismaText(Number(x.text))));
    } else if (x.kind === 'ektenia') out.push(...ferventLitany(render?.service === 'vespers' ? 'An' : 'X', render?.service === 'vespers', render?.service === 'matins'));
    else if (x.kind === 'greatLitany') out.push(...greatLitany());
    else if (x.kind === 'stereosai') {
      const s = endingBeforeDismissal().find((b) => b.kind === 'text' && loose(/Στερεώσαι/).test(b.text));
      if (s?.kind === 'text') out.push(t(s.text.replace(loose(/^Αμήν\. /), ''), role(x)));
      // Εσπερινός, στις ελληνικές ενορίες (Ωρολόγιον), μετά το «Αμήν»: «Υπεραγία Θεοτόκε, σώσον ημάς» και «Την τιμιωτέραν». Το αρχικό κείμενο
      // περνά κατευθείαν στο «Δόξα σοι, ο Θεός, η ελπίς ημών».
      const amen = items[i + 1];
      if (render?.service === 'vespers' && amen?.kind === 'say' && looseEquals(amen.text, 'Αμήν.') && !loose(/^Υπεραγία Θεοτόκε/).test(items[i + 2]?.text ?? '')) {
        // (Όπου το αρχικό κείμενο έχει ήδη την «Τιμιωτέρα» μετά το «Αμήν», π.χ. στη Σαρακοστή: μόνο το «Υπεραγία Θεοτόκε».)
        const honorable = loose(/^Την τιμιωτέραν/).test(items[i + 2]?.text ?? '');
        out.push(t(amen.text ?? '', role(amen)), ...VESPERS_GREEK_ENDING.theotokos.filter((b) => !(honorable && b.kind === 'text' && loose(/^Την τιμιωτέραν/).test(b.text))));
        i++;
        greekEnding = true;
      }
    } else if (x.kind === 'dismissal') {
      // (Χωρίς σύνθεση από την εφαρμογή: η απόλυση όπως στο αρχικό κείμενο.)
      // Η Εσπερινή Λειτουργία (Παραμονές Χριστουγέννων και Φώτων, Μ. Πέμπτη, Μ. Σάββατο) ανήκει στην εορτή: η αρχή της
      // απόλυσης όπως στο αρχικό κείμενο και στα Δίπτυχα («Ο εν σπηλαίω γεννηθείς…»), όχι της ημέρας.
      const festal = render?.service === 'liturgy' ? x.text?.match(loose(/^(Ο .+?), Χριστός ο αληθινός Θεός ημών/))?.[0] : undefined;
      if (render) out.push(v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(render.ctx, render.service, festal), x.role ? { role: role(x) } : {}));
      else if (x.text) out.push(t(x.text, role(x)));
    }
    else if (x.kind === 'verse') out.push(t(x.text ?? '', 'St'));
    else if (x.kind === 'refrain') out.push(t(x.text ?? '', role(x) ?? 'X')); // (Επωδός: ψάλλεται.)
    else if (x.kind === 'heading' || x.kind === 'notice') out.push(r(x.text ?? ''));
    // (Ψαλμός σε ένα κείμενο: στίχο προς στίχο, όπως στο Ωρολόγιο.)
    else if (x.kind === 'read') out.push(...psalmVerses(items[i - 1]?.kind === 'heading' ? items[i - 1]!.text : undefined, x.text ?? '').map((v) => t(v, 'An')));
    else if (x.kind === 'say') out.push(t(x.text ?? '', role(x)));
    else if (x.kind === 'glory') (out.push({ ...t(GLORY, 'X'), ...tone(items[i + 1]) }), (after = 'glory'));
    else if (x.kind === 'bothnow') (out.push({ ...t(BOTH_NOW, 'X'), ...tone(items[i + 1]) }), (after = 'bothnow'));
    else if (x.kind === 'glorybothnow') (out.push({ ...t(GLORY_BOTH_NOW, 'X'), ...tone(items[i + 1]) }), (after = 'bothnow'));
    else {
      // («Δόξα… Και νυν…» ως ετικέτα: στους Αναβαθμούς το αντίφωνο που κλείνει, αλλού Δοξαστικόν.)
      const prevVar = [...out].reverse().find((b) => b.kind === 'var');
      const own = x.label && ABBR_GLORY_LABEL.test(x.label)
        ? (prevVar?.kind === 'var' && /^Αντίφωνον/.test(prevVar.label) ? prevVar.label.replace(/ · Ήχος.*$/, '') : 'Δοξαστικόν')
        : x.label;
      const label = (own ?? (after === 'glory' ? 'Δοξαστικόν' : after === 'bothnow' ? 'Θεοτοκίον' : fallbackLabel)).replace(/\. /, ' · '); // (μόνο ο πρώτος διαχωρισμός: όχι οι συντομογραφίες, π.χ. «Αγ. Βαρβάρας»)
      out.push(
        // (Χωρίς βιβλίο όταν δεν το γράφει το αρχικό κείμενο: όχι εικασία.)
        v(label, ref(x.book ?? '', place), x.text, {
          ...(x.tone ? { tone: `Ήχος ${x.tone}` } : {}),
          // Το προσόμοιο: ο ύμνος στη μελωδία του οποίου ψάλλεται (με εξήγηση, όχι σκέτη η αρχή του).
          // (Όχι στα ιδιόμελα: έχουν δική τους μελωδία. Η πηγή κάπου τους δίνει κατά λάθος προσόμοιο, π.χ. 30/5/2027.)
          ...(x.melody && !/Ιδιόμελ/.test(label) ? { note: `Ψάλλεται όπως το «${x.melody}»` } : {}),
          // Ύμνος: ο ρόλος του αρχικού κειμένου, αλλιώς ψάλλεται (χορός).
          role: role(x) ?? 'X',
        }),
      );
    }
  }
  return out;
}

/** Το απολυτίκιο του ναού του χρήστη (το αρχικό κείμενο δεν το γνωρίζει). */
function churchApolytikion(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy'): Block[] {
  return apolytikiaBlocks(ctx, service).filter((b) => b.kind === 'var' && /του Ναού/.test(b.label));
}

/**
 * Το προεόρτιο κοντάκιο των Χριστουγέννων («Η Παρθένος σήμερον, τον προαιώνιον Λόγον…») για ημέρα από την πρώτη που το
 * δίνει το αρχικό κείμενο στη Λειτουργία (μετά την 21η Νοεμβρίου) ώς τις 23 Δεκεμβρίου· αλλιώς τίποτα.
 */
function nativityForefeastKontakion(date: Date): TextItem | undefined {
  const y = date.getMonth() === 11 || date.getMonth() === 10 ? date.getFullYear() : -1;
  if (y < 0) return undefined;
  const from = `${y}-11-21`;
  const to = `${y}-12-23`;
  const iso = isoDate(date);
  if (iso < from || iso > to) return undefined;
  const isIt = (x: TextItem) => x.kind === 'hymn' && /^Κοντάκιον/.test(x.label ?? '') && loose(/^Η Παρθένος σήμερον,? τον προαιώνιον/).test(x.text ?? '');
  // (Ημέρα προς ημέρα, όχι τα φορτωμένα κλειδιά: τα κείμενα φορτώνονται ανά μήνα.)
  const days: string[] = [];
  for (let d = new Date(y, 10, 21); isoDate(d) <= to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) days.push(isoDate(d));
  const first = days.find((k) => DAY_TEXTS[k]?.liturgy?.entrance?.some(isIt));
  if (!first || iso < first) return undefined;
  return DAY_TEXTS[first]!.liturgy!.entrance!.find(isIt);
}

/** Λειτουργία: εισοδικό, απολυτίκια και κοντάκιο και κοινωνικό του αρχικού κειμένου. */
export function applyDayLiturgy(sections: Section[], ctx: DayContext): void {
  const d = dayTexts(ctx)?.liturgy;
  if (!d) return;
  const sec = (id: string) => sections.find((x) => x.id === id);
  const ent = sec('entrance');
  if (ent && (d.entrance?.length || d.eisodikon)) {
    const head = ent.blocks.slice(0, 2);
    const eis = d.eisodikon ? [t(d.eisodikon, 'X')] : ent.blocks.slice(2, 3);
    // Καθημερινή με Άγιο: όχι το απολυτίκιο της Οκτωήχου (Ασωμάτων, Προδρόμου, Σταυρού, Αποστόλων) πριν από του Αγίου·
    // μόνο του Αγίου, όπως και στο Γ΄ αντίφωνο (ενορία, 8/12/2026).
    const octoechos = (x: TextItem) => x.kind === 'hymn' && /^(Του Προδρόμου|Του Σταυρού|Των Ασωμάτων|Των Αποστόλων)$/.test(x.label ?? '');
    // (Πέμπτη: Αποστόλων και Αγίου Νικολάου, της Οκτωήχου και τα δύο.)
    const saint = (x: TextItem) => x.kind === 'hymn' && /^(Απολυτίκιον\.? )?(Του|Της|Των) /.test(x.label ?? '') && !octoechos(x) && !/Νικολάου/.test(x.label ?? '');
    const entrance = (d.entrance?.some(saint) ? d.entrance.filter((x) => !octoechos(x)) : d.entrance)?.map((x) => {
      // Προεόρτια των Χριστουγέννων: αντί για το κοντάκιο της Οκτωήχου το «Η Παρθένος σήμερον, τον προαιώνιον Λόγον», όπως
      // το δίνει το αρχικό κείμενο τις άλλες ημέρες της περιόδου (ενορία, 8/12/2026).
      if (x.kind !== 'hymn' || !/^Κοντάκιον της Ημέρας/.test(x.label ?? '')) return x;
      const forefeast = nativityForefeastKontakion(ctx.date);
      return forefeast ? { ...forefeast } : x;
    });
    const rest = entrance?.length ? textBlocks(entrance, 'Θεία Λειτουργία', 'Απολυτίκιον', churchApolytikion(ctx, 'liturgy')) : ent.blocks.slice(3);
    ent.blocks = [...head, ...eis, ...rest];
  }
  const ch = sec('communion-hymn');
  // (Στον Ναό του Αγίου το δικό του, src/data/patron.ts.)
  if (ch && d.communionHymn) ch.blocks = ch.blocks.map((b) => (b.kind === 'var' && b.label.startsWith('Κοινωνικόν') && b.label !== 'Κοινωνικόν του Αγίου του Ναού' ? v(b.label, b.ref, d.communionHymn) : b));
}

