// Τα μεταβλητά μιας ημέρας όπως στο GOA Digital Chant Stand (dcs.goarch.org): στίχοι, ύμνοι (με ετικέτα, ήχο και
// πηγή) και «Δόξα»/«Και νυν», με τη σειρά τους. Για τις ημέρες που καλύπτει το DCS (src/lib/coverage.ts).
import type { Block, Role, Section } from '../data/types';
import { BOTH_NOW, GLORY, GLORY_BOTH_NOW, GLORY_TO_CHRIST, r, secret, t, v } from '../data/build';
import { DCS_DAYS, SECRET_TEXTS, type DcsDay, type DcsItem } from '../data/imported';
import { norm } from './tips';
import { isoDate } from '../lib/route';
import { ref, type DayContext } from './context';
import { apolytikiaBlocks, dismissalText } from './hymns';
import { endingBeforeDismissal, ferventLitany, greatLitany, VESPERS_ENTRANCE, VESPERS_GREEK_ENDING } from '../data/horologion';
import { kathismaText } from '../data/imported';
import { greekNumeral } from '../calendar';

export function dcsDay(ctx: DayContext): DcsDay | undefined {
  return DCS_DAYS[isoDate(ctx.date)];
}

/** Τα στοιχεία του DCS ως μπλοκ. `place`: η θέση στην ακολουθία (για την παραπομπή και την προεπιλεγμένη ετικέτα). */
/** Για τα σημάδια του DCS που συνθέτει η εφαρμογή (απόλυση). */
export interface DcsRenderContext {
  ctx: DayContext;
  service: 'vespers' | 'matins' | 'liturgy' | 'compline';
}

/** Ο ρόλος όπως τον δίνει το DCS (κανένας αν δεν τον δίνει: δε συμπεραίνεται). */
const role = (x: DcsItem): Role | undefined => x.role as Role | undefined;

/** Τα αναγνώσματα κατά βιβλίο (από το κλειδί του DCS). */
const LECTION: Record<string, { label: string; book: string }> = {
  'le.go': { label: 'Ευαγγέλιον', book: 'Ευαγγέλιον' },
  'le.ep': { label: 'Απόστολος', book: 'Απόστολος' },
};
const lection = (src: string) => LECTION[src] ?? { label: 'Ανάγνωσμα', book: 'Παλαιά Διαθήκη' };
const isLection = (x: DcsItem | undefined) => !!x?.src?.startsWith('le');

/** Το βιβλίο του προκειμένου: του Μηναίου, αλλιώς όπου είναι τυπωμένο για την ακολουθία (Απόστολος, Ωρολόγιον, Οκτώηχος). */
function prokeimenonBook(src: string | undefined, place: string, render?: DcsRenderContext, book?: string): string {
  if (src === 'menaion.verses') return 'Μηναίον';
  const service = render?.service ?? (/Λειτουργ|Απόστολος|Ευαγγέλιον/.test(place) ? 'liturgy' : /Εσπερ|Προκείμενον|Αναγνώσματα/.test(place) ? 'vespers' : 'matins');
  if (service === 'liturgy') return 'Απόστολος';
  // Του κινητού κύκλου: Τριώδιον ή Πεντηκοστάριον.
  if (src === 'movable.verses') return render && render.ctx.offset >= 0 ? 'Πεντηκοστάριον' : 'Τριώδιον';
  // Του Όρθρου: το βιβλίο που γράφει το DCS πριν από αυτό (Μηναίον σε εορτή, Οκτώηχος την Κυριακή).
  return service === 'vespers' ? 'Ωρολόγιον' : (book ?? 'Οκτώηχος');
}

/**
 * Ό,τι αλλάζει κάθε ημέρα είναι κάρτα, όπως οι ύμνοι: το ανάγνωσμα (με την παραπομπή του), το προκείμενο με τους στίχους
 * του και το Συναξάριο. Επιστρέφει την κάρτα και πού συνεχίζει, ή null.
 */
function card(items: DcsItem[], i: number, place: string, render?: DcsRenderContext): { block: Block; next: number } | null {
  const x = items[i]!;
  // Ανάγνωσμα: η παραπομπή («Λουκ. 6:17 – 23») και το κείμενο (μία ή περισσότερες παράγραφοι).
  if (isLection(x) && (x.kind === 'heading' || x.kind === 'say' || x.kind === 'read')) {
    const src = x.src!;
    const cite = x.kind === 'heading' ? x.text : undefined;
    let j = x.kind === 'heading' ? i + 1 : i;
    const lines: string[] = [];
    let who: string | undefined;
    while (j < items.length && items[j]!.src === src && (items[j]!.kind === 'say' || items[j]!.kind === 'read')) {
      lines.push(items[j]!.text ?? '');
      who ??= items[j]!.role ?? (items[j]!.kind === 'read' ? 'An' : undefined);
      j++;
    }
    if (!lines.length) return null;
    const { book } = lection(src);
    // (Στον Εσπερινό όλα λέγονται «Ανάγνωσμα», και όσα είναι από τις Επιστολές.)
    const label = src !== 'le.go' && /Εσπερ|Αναγνώσματα/.test(place) ? 'Ανάγνωσμα' : lection(src).label;
    return { block: v(cite ? `${label} · ${cite}` : label, ref(book, place), lines.join('\n'), who ? { role: who as Role } : {}), next: j };
  }
  // Προκείμενον: ο τίτλος, το προκείμενο και οι στίχοι του.
  if (x.kind === 'heading' && x.src === 'prokeimenon') {
    let j = i + 1;
    const lines: string[] = [];
    let src: string | undefined;
    let who: string | undefined = x.role;
    while (j < items.length && (items[j]!.kind === 'refrain' || items[j]!.kind === 'verse')) {
      const y = items[j]!;
      lines.push(y.kind === 'verse' ? `Στίχ. ${y.text ?? ''}` : (y.text ?? ''));
      src ??= y.src;
      if (y.kind === 'refrain') who ??= y.role;
      j++;
    }
    if (!lines.length) return null;
    const label = (x.text ?? 'Προκείμενον').replace(/\. /, ' · ');
    return { block: v(label, ref(prokeimenonBook(src, place, render, x.book), place), lines.join('\n'), { role: (who ?? 'X') as Role }), next: j };
  }
  // Συναξάριον: όλες οι παράγραφοι μαζί (Μηναίον, ή του κινητού κύκλου: Τριώδιον, Πεντηκοστάριον).
  if (x.kind === 'read' && (x.src === 'sy.me' || x.src === 'sy.mv')) {
    let j = i;
    const lines: string[] = [];
    while (j < items.length && items[j]!.kind === 'read' && items[j]!.src === x.src) lines.push(items[j++]!.text ?? '');
    const book = x.src === 'sy.me' ? 'Μηναίον' : render && render.ctx.offset >= 0 ? 'Πεντηκοστάριον' : 'Τριώδιον';
    return { block: v('Συναξάριον', ref(book, place), lines.join('\n'), { role: 'An' }), next: j };
  }
  return null;
}

export function dcsBlocks(items: DcsItem[], place: string, fallbackLabel: string, church: Block[] = [], render?: DcsRenderContext): Block[] {
  const out: Block[] = [];
  let after: 'glory' | 'bothnow' | null = null;
  // (Μετά το «Στερεώσαι» των ελληνικών ενοριών: και ο αναγνώστης μετά το «Δόξα σοι, Χριστέ ο Θεός».)
  let greekEnding = false;
  for (let i = 0; i < items.length; i++) {
    const c = card(items, i, place, render);
    if (c) {
      out.push(c.block);
      i = c.next - 1;
      continue;
    }
    const x = items[i]!;
    if (greekEnding && x.kind === 'say' && x.text === GLORY_TO_CHRIST) {
      out.push(t(x.text!, role(x)), ...VESPERS_GREEK_ENDING.reader);
      greekEnding = false;
      continue;
    }
    if (x.kind === 'church') out.push(...church);
    else if (x.kind === 'kathisma') {
      // Η οδηγία του DCS «Αναγινώσκεται το οικείον Κάθισμα»: το κείμενο από το Ψαλτήριο.
      const k = `Κάθισμα ${greekNumeral(Number(x.text))}`;
      out.push(v(`Στιχολογία · ${k}`, ref('Ψαλτήριον', k), kathismaText(Number(x.text))));
    } else if (x.kind === 'ektenia') out.push(...ferventLitany());
    else if (x.kind === 'greatLitany') out.push(...greatLitany());
    // (Το «Ευλογημένη η είσοδος» το έχει ήδη το DCS.)
    else if (x.kind === 'entrancePrayer') out.push(...VESPERS_ENTRANCE.filter((b) => !(b.kind === 'text' && /^Ευλογημένη η είσοδος/.test(b.text))));
    else if (x.kind === 'stereosai') {
      const s = endingBeforeDismissal().find((b) => b.kind === 'text' && /Στερεώσαι/.test(b.text));
      if (s?.kind === 'text') out.push(t(s.text.replace(/^Αμήν\. /, ''), role(x)));
      // Εσπερινός, στις ελληνικές ενορίες (Ωρολόγιον), μετά το «Αμήν»: «Υπεραγία Θεοτόκε, σώσον ημάς» και «Την τιμιωτέραν». Το DCS
      // (GOA) περνά κατευθείαν στο «Δόξα σοι, Χριστέ ο Θεός».
      const amen = items[i + 1];
      if (render?.service === 'vespers' && amen?.kind === 'say' && amen.text === 'Αμήν.' && !/^Υπεραγία Θεοτόκε/.test(items[i + 2]?.text ?? '')) {
        // (Όπου το DCS έχει ήδη την «Τιμιωτέρα» μετά το «Αμήν», π.χ. στη Σαρακοστή: μόνο το «Υπεραγία Θεοτόκε».)
        const honorable = /^Την τιμιωτέραν/.test(items[i + 2]?.text ?? '');
        out.push(t(amen.text, role(amen)), ...VESPERS_GREEK_ENDING.theotokos.filter((b) => !(honorable && b.kind === 'text' && /^Την τιμιωτέραν/.test(b.text))));
        i++;
        greekEnding = true;
      }
    } else if (x.kind === 'dismissal') {
      // (Χωρίς σύνθεση από την εφαρμογή: η απόλυση όπως στο DCS.)
      if (render) out.push(v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(render.ctx, render.service), x.role ? { role: role(x) } : {}));
      else if (x.text) out.push(t(x.text, role(x)));
    }
    else if (x.kind === 'verse') out.push(t(x.text ?? '', 'St'));
    else if (x.kind === 'refrain') out.push(t(x.text ?? '', role(x) ?? 'X')); // (Επωδός: ψάλλεται.)
    else if (x.kind === 'heading') out.push(r(x.text ?? ''));
    else if (x.kind === 'read') out.push(t(x.text ?? '', 'An'));
    else if (x.kind === 'say') out.push(x.secret ? secret(x.text ?? '', role(x)) : t(x.text ?? '', role(x)));
    else if (x.kind === 'glory') (out.push(t(GLORY, 'X')), (after = 'glory'));
    else if (x.kind === 'bothnow') (out.push(t(BOTH_NOW, 'X')), (after = 'bothnow'));
    else if (x.kind === 'glorybothnow') (out.push(t(GLORY_BOTH_NOW, 'X')), (after = 'bothnow'));
    else {
      const label = (x.label ?? (after === 'glory' ? 'Δοξαστικόν' : after === 'bothnow' ? 'Θεοτοκίον' : fallbackLabel)).replace(/\. /, ' · '); // (μόνο ο πρώτος διαχωρισμός: όχι οι συντομογραφίες, π.χ. «Αγ. Βαρβάρας»)
      out.push(
        // (Χωρίς βιβλίο όταν δεν το γράφει το DCS: όχι εικασία.)
        v(label, ref(x.book ?? '', place), x.text, {
          ...(x.tone ? { tone: `Ήχος ${x.tone}` } : {}),
          ...(x.melody ? { note: x.melody } : {}),
          // Ύμνος: ο ρόλος του DCS, αλλιώς ψάλλεται (χορός).
          role: role(x) ?? 'X',
        }),
      );
    }
  }
  return out;
}

/** Το απολυτίκιο του ναού του χρήστη (το DCS δεν το γνωρίζει). */
function churchApolytikion(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy'): Block[] {
  return apolytikiaBlocks(ctx, service).filter((b) => b.kind === 'var' && /του Ναού/.test(b.label));
}

/** Λειτουργία: εισοδικό, απολυτίκια και κοντάκιο και κοινωνικό του DCS. */
export function applyDcsLiturgy(sections: Section[], ctx: DayContext): void {
  const d = dcsDay(ctx)?.liturgy;
  if (!d) return;
  const sec = (id: string) => sections.find((x) => x.id === id);
  const ent = sec('entrance');
  if (ent && (d.entrance?.length || d.eisodikon)) {
    const head = ent.blocks.slice(0, 2);
    const eis = d.eisodikon ? [t(d.eisodikon, 'X')] : ent.blocks.slice(2, 3);
    const rest = d.entrance?.length ? dcsBlocks(d.entrance, 'Θεία Λειτουργία', 'Απολυτίκιον', churchApolytikion(ctx, 'liturgy')) : ent.blocks.slice(3);
    ent.blocks = [...head, ...eis, ...rest];
  }
  const ch = sec('communion-hymn');
  if (ch && d.communionHymn) ch.blocks = ch.blocks.map((b) => (b.kind === 'var' && b.label.startsWith('Κοινωνικόν') ? v(b.label, b.ref, d.communionHymn) : b));
  withSecretPrayers(sections, d.secret ?? []);
}

/**
 * Οι μυστικές ευχές του DCS στη Λειτουργία: κάθε σειρά πριν από το κείμενο που λέγεται ακουστά αμέσως μετά από αυτήν
 * στο DCS (π.χ. η Ευχή του Α΄ Αντιφώνου πριν από το «Ότι πρέπει σοι…»), αλλιώς μετά από όσα λέγονται πριν.
 * Με τη σειρά του DCS: η αναζήτηση προχωρά μόνο προς τα εμπρός. (Όσες δεν βρίσκουν θέση, π.χ. η ευχή του Αγιασμού
 * των Θεοφανείων που δεν έχει η εφαρμογή, παραλείπονται.)
 */
function withSecretPrayers(sections: Section[], runs: NonNullable<NonNullable<DcsDay['liturgy']>['secret']>): void {
  const flat = sections.flatMap((s) => s.blocks.map((b) => ({ text: b.text })));
  const head = (s: string) => norm(s).slice(0, 40);
  const at = (from: number, anchor: string | undefined) => {
    if (!anchor) return -1;
    const h = head(anchor);
    return h ? flat.findIndex((x, i) => i >= from && !!x.text && norm(x.text.slice(0, 120)).startsWith(h)) : -1;
  };
  const before = new Map<number, Block[]>();
  const after = new Map<number, Block[]>();
  let cursor = 0;
  // (Όσες έχει ήδη η ακολουθία από το DCS, π.χ. η ευχή «Έλλαμψον» στα αναγνώσματα: όχι δεύτερη φορά.)
  const have = new Set(sections.flatMap((s) => s.blocks.flatMap((b) => (b.kind === 'text' && b.secret ? [b.text] : []))));
  for (const run of runs) {
    if (run.items.every((x) => have.has(SECRET_TEXTS[x.p] ?? ''))) continue;
    const blocks = run.items.map((x) => secret(SECRET_TEXTS[x.p] ?? '', x.role as Role | undefined));
    let i = at(cursor, run.before);
    if (i >= 0) {
      before.set(i, [...(before.get(i) ?? []), ...blocks]);
      cursor = i;
      continue;
    }
    // (Αλλιώς μετά από όσα ειπώθηκαν πριν από αυτήν, π.χ. το «Είη το όνομα», ή το Πάσχα την Ευχή Οπισθάμβωνος.)
    i = -1;
    for (const a of run.after) if (i < 0) i = at(cursor, a);
    if (i >= 0) {
      after.set(i, [...(after.get(i) ?? []), ...blocks]);
      cursor = i + 1;
    }
  }
  let k = 0;
  for (const s of sections) {
    const out: Block[] = [];
    for (const b of s.blocks) {
      out.push(...(before.get(k) ?? []), b, ...(after.get(k) ?? []));
      k++;
    }
    s.blocks = out;
  }
}
