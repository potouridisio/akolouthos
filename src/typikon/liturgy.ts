import type { Block, SaintCategory, Section, Service } from '../data/types';
import { r, t, v } from '../data/build';
import { EKPH, ferventLitany, greatLitany, PSALM_103, smallLitany } from '../data/horologion';
import {
  AFTER_IT_IS_TRULY_RIGHT,
  ANAPHORA,
  BEFORE_APOSTLE,
  BEFORE_GOSPEL,
  CATECHUMENS_AND_FAITHFUL,
  COMMUNION,
  CREED,
  ENTRANCE_HYMN_PASCHA,
  ENTRANCE_HYMN_SUNDAY,
  ENTRANCE_HYMN_WEEKDAY,
  GREAT_ENTRANCE,
  LET_OUR_MOUTHS,
  LIT_START,
  ONLY_BEGOTTEN,
  AMBO_PRAYER,
  OFFERTORY_LITANY,
  afterCommunion,
  antiphonBlocks,
  antiphons,
  paschaAntiphons,
  trisagionBlocks,
} from '../data/liturgy';
import { CHRIST_IS_RISEN } from '../data/movable';
import { DAY_TEXTS, type TextItem } from '../data/days';
import { isoDate } from '../lib/route';
import { patronDay } from '../data/patron';
import { addDays, asTone, toneName } from '../calendar';
import { feastRef, ref, shortName, type DayContext } from './context';
import { applyDayLiturgy, textBlocks, dayTexts } from './day-texts';
import {
  apolytikiaBlocks,
  apolytikiaPicks,
  dismissalBlocks,
  paschalEnding,
  kontakionBlock,
  communionHymnBlock,
  megalynarionBlock,
  trisagionKind,
} from './hymns';
import { loose, looseStarts, unaccented } from '../lib/greek';

/**
 * Ο Μέγας Αγιασμός των Θεοφανείων: όπως στο αρχικό κείμενο της Παραμονής (μετά την Εσπερινή Λειτουργία), ώς το απολυτίκιο
 * «Εν Ιορδάνη» (χωρίς τα προεόρτια κοντάκια και την απόλυση της Παραμονής). Στις ελληνικές ενορίες τελείται και ανήμερα
 * (φυλλάδα του Μεγάλου Αγιασμού, 5–6/1/2026).
 */
function greatBlessing(ctx: DayContext): Block[] | null {
  const eve = DAY_TEXTS[isoDate(addDays(ctx.date, -1))]?.liturgy?.full ?? [];
  const items = eve.find((p) => loose(/^Φωνή Κυρίου επί των υδάτων/).test(p.items[0]?.text ?? ''))?.items;
  if (!items) return null;
  const last = items.filter((x) => x.kind === 'hymn' && loose(/^Εν Ιορδάνη βαπτιζομένου/).test(x.text ?? '')).at(-1);
  if (!last) return null;
  return textBlocks(items.slice(0, items.indexOf(last) + 1), 'Μέγας Αγιασμός', 'Τροπάριον', [], { ctx, service: 'liturgy' });
}

/**
 * Γ΄ αντίφωνο καθημερινής με Άγιο: το αρχικό κείμενο δίνει συχνά μόνο το απολυτίκιο της Οκτωήχου (Προδρόμου, Σταυρού…), ενώ
 * λέγεται του Αγίου, με τον στίχο «Τοις αγίοις τοις εν τη γη αυτού…» (Ψαλμός 15· ενορία, 8/12/2026). Το απολυτίκιο
 * όπως στο «Θεός Κύριος» του Όρθρου. Όπου το αρχικό κείμενο έχει στίχους (εορτές), όπως είναι.
 */
// Οι στίχοι του Γ΄ αντιφώνου με Άγιο, κατά την τάξη του (φυλλάδες, «Ἀντίφωνον Γ΄ (Ἐκλογή)»: π.χ.
// 11/11 μάρτυρες, 4/12 Αγία Βαρβάρα, 6/12 ιεράρχες, 5/12 όσιοι, 1/7 Ανάργυροι). Για τις άλλες τάξεις ο ένας στίχος
// «Τοῖς ἁγίοις…».
const THAUMASTOS = 'Θαυμαστὸς ὁ Θεὸς ἐν τοῖς ἁγίοις αὐτοῦ.';
const TOIS_AGIOIS = 'Τοῖς ἁγίοις τοῖς ἐν τῇ γῇ αὐτοῦ ἐθαυμάστωσεν ὁ Κύριος, πάντα τὰ θελήματα αὐτοῦ ἐν αὐτοῖς.';
const TIMIOS = 'Τίμιος ἐναντίον Κυρίου ὁ θάνατος τῶν ὁσίων αὐτοῦ.';
const MAKARIOS = 'Μακάριος ἀνὴρ ὁ φοβούμενος τὸν Κύριον, ἐν ταῖς ἐντολαῖς αὐτοῦ θελήσει σφόδρα.';
const THIRD_VERSES: Partial<Record<SaintCategory, string[]>> = {
  martyr: [THAUMASTOS, TOIS_AGIOIS, 'Προωρώμην τὸν Κύριον ἐνώπιόν μου διαπαντός, ὅτι ἐκ δεξιῶν μού ἐστιν, ἵνα μὴ σαλευθῶ.'],
  'female-martyr': [THAUMASTOS, TOIS_AGIOIS, 'Ἐν ἐκκλησίαις εὐλογεῖτε τὸν Θεόν, Κύριον ἐκ πηγῶν Ἰσραήλ.'],
  hierarch: [TIMIOS, MAKARIOS, 'Οἱ ἱερεῖς σου, Κύριε, ἐνδύσονται δικαιοσύνην, καὶ οἱ ὅσιοί σου ἀγαλλιάσονται.'],
  monastic: [TIMIOS, MAKARIOS, 'Τί ἀνταποδώσωμεν τῷ Κυρίῳ περὶ πάντων, ὧν ἀνταπέδωκεν ἡμῖν;'],
  unmercenary: [THAUMASTOS, TOIS_AGIOIS, 'Ἰδοὺ δὴ τί καλὸν ἢ τί τερπνόν, ἀλλ᾽ ἢ τὸ κατοικεῖν ἀδελφοὺς ἅμα.'],
};

/** Η τάξη του Αγίου από την ετικέτα του απολυτικίου («Του Μάρτυρος», «Του Οσίου»…), όταν δεν την ξέρει η βάση μας. */
function labelCategory(label: string): SaintCategory | undefined {
  const l = unaccented(label);
  if (/Αναργυρ/.test(l)) return 'unmercenary';
  if (/Της .*(Μαρτυρος|Βαρβαρας)/.test(l)) return 'female-martyr';
  if (/Μαρτυρ/.test(l)) return 'martyr';
  if (/Ιεραρχ/.test(l)) return 'hierarch';
  if (/Οσι(ου|ων|ας)/.test(l)) return 'monastic';
  return undefined;
}

function saintThirdAntiphon(
  texts: TextItem[],
  matins: { section: string; items: TextItem[] }[] | undefined,
  category: SaintCategory | undefined,
): TextItem[] {
  if (texts.some((x) => x.kind === 'verse')) return texts;
  const isSaint = (x: TextItem) => x.kind === 'hymn' && /^Απολυτίκιον\.? (Του|Της|Των) /.test(x.label ?? '') && !/Προεόρτ|Θεοτοκίον/.test(x.label ?? '');
  const withVerses = (own: TextItem[]): TextItem[] => {
    const verses = THIRD_VERSES[category ?? labelCategory(own[0]?.label ?? '') ?? 'other'];
    if (!verses) return [{ kind: 'verse', role: 'St', text: TOIS_AGIOIS.replace(/, πάντα .*/, '.') }, ...own];
    // (Μετά από κάθε στίχο το απολυτίκιο, όπως στις φυλλάδες.)
    return verses.flatMap((text) => [{ kind: 'verse', role: 'St', text } as TextItem, ...own]);
  };
  const own = texts.filter(isSaint);
  if (own.length) return withVerses(own);
  // Της Οκτωήχου (Δευτέρα Ασωμάτων, Τρίτη Προδρόμου, Τετάρτη/Παρασκευή Σταυρού, Πέμπτη Αποστόλων): του Αγίου του Όρθρου.
  if (!texts.some((x) => /^(Του Προδρόμου|Του Σταυρού|Των Ασωμάτων|Των Αποστόλων)$/.test(x.label ?? ''))) return texts;
  const saints = (matins?.find((p) => p.section === 'god-is-the-lord')?.items ?? []).filter(isSaint);
  return saints.length ? withVerses(saints) : texts;
}

/** Οι τίτλοι της Εσπερινής Λειτουργίας ανά μέρος (όπως στις άλλες ακολουθίες), όχι αριθμημένοι. */
function vesperalTitle(section: string, items: { text?: string }[]): string | undefined {
  const has = (re: RegExp) => items.some((x) => loose(re).test(x.text ?? ''));
  const last = items.at(-1)?.text ?? '';
  const titles: Record<string, string> = {
    'lord-i-have-cried': 'Κύριε εκέκραξα',
    entrance: 'Η Είσοδος · Φως Ιλαρόν',
    readings: loose(/^Όσοι εις Χριστόν/).test(last) ? 'Τα Αναγνώσματα · «Όσοι εις Χριστόν»' : 'Τα Αναγνώσματα · Ο Τρισάγιος Ύμνος',
    apostle: 'Προκείμενον · Απόστολος',
    gospel: 'Ευαγγέλιον',
    'great-entrance': 'Η Είσοδος των Τιμίων Δώρων',
    anaphora: 'Σύμβολο της Πίστεως · Η Αγία Αναφορά',
    communion: 'Η Κυριακή Προσευχή · Μετάληψις',
    dismissal: has(/^Φωνή Κυρίου επί των υδάτων/) ? 'Ο Μέγας Αγιασμός · Απόλυσις' : 'Ευχή Οπισθάμβωνος · Απόλυσις',
  };
  return titles[section];
}

/**
 * Οι ευχές πριν από τη Θεία Κοινωνία («Πιστεύω, Κύριε, και ομολογώ…», «Ιδού βαδίζω…» κ.λπ.) δεν ανήκουν στη ροή της
 * ακολουθίας: τις λέει ιδιωτικά ο ιερέας πριν κοινωνήσει και όποιος κοινωνεί. Οι φυλλάδες περνούν από το κοινωνικό στο
 * «Μετά φόβου Θεού…» χωρίς αυτές. Το αρχικό κείμενο τις έχει στον αναγνώστη, μετά το «Εις άγιος».
 */
function withoutPreCommunionPrayers(items: TextItem[]): TextItem[] {
  const i = items.findIndex((x) => loose(/^Πιστεύω, Κύριε, και ομολογώ/).test(x.text ?? ''));
  if (i < 0) return items;
  let j = i;
  while (j < items.length && items[j]!.kind === 'say' && items[j]!.role === 'An') j++;
  return [...items.slice(0, i), ...items.slice(j)];
}

/**
 * Εσπερινή Λειτουργία, όπως στις φυλλάδες: «Πληρώσωμεν τὴν ἑσπερινὴν δέησιν», «Τὴν ἑσπέραν πᾶσαν» και, μετά το
 * «Πάντοτε, νῦν καὶ ἀεὶ» της Κοινωνίας, το «Ἀμήν. Πληρωθήτω τὸ στόμα ἡμῶν» (το αρχικό κείμενο έχει σκέτο «Ἀμήν»).
 */
function vesperalItems(items: TextItem[]): TextItem[] {
  const out = items.map((x) =>
    x.text ? { ...x, text: x.text.replace('Πληρώσωμεν τὴν δέησιν ἡμῶν', 'Πληρώσωμεν τὴν ἑσπερινὴν δέησιν ἡμῶν').replace(/^Τὴν ἡμέραν πᾶσαν/, 'Τὴν ἑσπέραν πᾶσαν') } : x,
  );
  let k = out.length - 1;
  while (k >= 0 && !/^Πάντοτε, νῦν καὶ ἀεὶ καὶ εἰς τοὺς αἰῶνας τῶν αἰώνων/.test(out[k]!.text ?? '')) k--;
  if (k >= 0 && out[k + 1]?.text === 'Ἀμήν.') out[k + 1] = { ...out[k + 1]!, text: LET_OUR_MOUTHS };
  return out;
}

export function buildLiturgy(ctx: DayContext): Service {
  // Εσπερινή Λειτουργία (Παραμονές Χριστουγέννων και Φώτων, Μ. Πέμπτη, Μ. Σάββατο): ολόκληρη όπως στο αρχικό κείμενο.
  const vesperal = dayTexts(ctx)?.liturgy?.full;
  if (vesperal?.length) {
    const sections: Section[] = [];
    let catechumens = false;
    vesperal.forEach((p, i) => {
      let items = vesperalItems(p.items);
      // Μετά το Ευαγγέλιο το αρχικό κείμενο έχει μόνο την εκφώνηση «Ὅπως ὑπὸ τοῦ κράτους»· οι φυλλάδες (Μ. Πέμπτη, Μ. Σάββατο)
      // έχουν την Εκτενή και τα των κατηχουμένων και των πιστών, όπως σε κάθε Λειτουργία του Μ. Βασιλείου.
      const j = items.findIndex((x) => /^Ὅπως ὑπὸ τοῦ κράτους/.test(x.text ?? ''));
      if (j >= 0) items = [...items.slice(0, j), ...items.slice(j + (items[j + 1]?.text === 'Ἀμήν.' ? 2 : 1))];
      const render = (xs: TextItem[]) => textBlocks(xs, 'Θεία Λειτουργία', 'Τροπάριον', [], { ctx, service: 'liturgy' });
      // Η αρχή όπως στον Εσπερινό: «Αρχή», «Ο Προοιμιακός Ψαλμός» (ο Ψαλμός 103 του Ωρολογίου, στίχο προς στίχο, με τον
      // ίδιο τίτλο), «Τα Ειρηνικά».
      const psalm = p.section === 'start' ? items.findIndex((x) => x.kind === 'heading' && /^Ψαλμός 103$/.test(x.text ?? '')) : -1;
      const litany = items.findIndex((x) => x.kind === 'greatLitany');
      if (psalm > 0 && litany > psalm) {
        sections.push(
          { id: 'start', title: 'Αρχή', blocks: render(items.slice(0, psalm)) },
          { id: 'prooimiakos', title: 'Ο Προοιμιακός Ψαλμός', blocks: [r('Ψαλμός 103 (Προοιμιακός)'), ...PSALM_103.map((s) => t(s, 'An'))] },
          { id: 'peace-litany', title: 'Τα Ειρηνικά', blocks: render(items.slice(litany)) },
        );
        return;
      }
      const blocks = render(withoutPreCommunionPrayers(items));
      sections.push({
        id: `part-${p.section}-${i}`,
        title: vesperalTitle(p.section, p.items) ?? (i === 0 ? 'Εσπερινός' : `Εσπερινή Λειτουργία (${i + 1})`),
        blocks: catechumens ? [...CATECHUMENS_AND_FAITHFUL, ...blocks] : blocks,
      });
      catechumens = j >= 0;
      if (catechumens) sections.push({ id: 'fervent-litany', title: 'Η Εκτενής', blocks: ferventLitany() });
    });
    return { id: 'liturgy', title: 'Εσπερινή Λειτουργία του Μεγάλου Βασιλείου', fixedBook: 'Ιερατικόν', sections, notes: [] };
  }

  const f = ctx.feasts;
  const paschal = ctx.offset >= 0 && ctx.offset <= 38;
  const bright = ctx.offset >= 0 && ctx.offset <= 6;
  const feastAntiphons = ctx.despotic && f.main && f.main.id !== 'm-pascha';
  const sections: Section[] = [];
  const notes: string[] = [];
  for (const x of [f.main, f.movable, ...f.fixed]) if (x?.note && !notes.includes(x.note)) notes.push(x.note);

  // Καθημερινές της Τεσσαρακοστής (Δευτέρα–Παρασκευή), εκτός από εορτή, Μ. Δευτέρα–Μ. Τετάρτη και Τετάρτη/Παρασκευή
  // της Τυρινής: δεν τελείται Θεία Λειτουργία (όπως στο αρχικό κείμενο, όπου εκείνες τις ημέρες δεν υπάρχει Λειτουργία).
  const holyWeekPresanctified = ctx.offset >= -6 && ctx.offset <= -4;
  const cheesefareWedFri = ctx.offset === -53 || ctx.offset === -51;
  // Μεγάλη Παρασκευή: ημέρα αλειτούργητη (ούτε Προηγιασμένη).
  const holyFriday = ctx.offset === -2;
  const lentWeekday = (ctx.period === 'lent' && ctx.weekday >= 1 && ctx.weekday <= 5 && !f.main) || holyWeekPresanctified || cheesefareWedFri || holyFriday;
  if (lentWeekday) {
    // Προηγιασμένη όπου ο Εσπερινός που τελείται σήμερα είναι με Προηγιασμένη (της επόμενης ημέρας στα δεδομένα): όχι
    // πάντα Τετάρτη και Παρασκευή, π.χ. όχι την παραμονή του Ευαγγελισμού («σήμερον δὲν τελεῖται προηγιασμένη», Τυπικόν
    // 2021, 24/3), και την Πέμπτη του Μεγάλου Κανόνος.
    const presanctified = !!DAY_TEXTS[isoDate(addDays(ctx.date, 1))]?.presanctified;
    const text = holyFriday
      ? 'Τη Μεγάλη Παρασκευή δεν τελείται Θεία Λειτουργία.'
      : cheesefareWedFri
      ? 'Τετάρτη και Παρασκευή της Τυρινής δεν τελείται Θεία Λειτουργία. Στις Ώρες αναγινώσκονται τα αναγνώσματα της Προφητείας.'
      : presanctified
        ? 'Σήμερα δεν τελείται Θεία Λειτουργία. Τελείται η Λειτουργία των Προηγιασμένων, μαζί με τον Εσπερινό (στην καρτέλα του Εσπερινού).'
        : 'Τις καθημερινές της Τεσσαρακοστής δεν τελείται Θεία Λειτουργία.';
    return { id: 'liturgy', title: 'Θεία Λειτουργία', fixedBook: 'Ιερατικόν', sections: [{ id: 'no-liturgy', title: 'Δεν τελείται Θεία Λειτουργία', blocks: [r(text)] }], notes };
  }

  // 1. Αρχή
  const start: Block[] = [...LIT_START];
  if (paschal) {
    start.push(t(`${CHRIST_IS_RISEN} (τρίς)`, 'X'));
  }
  start.push(...greatLitany());
  sections.push({ id: 'peace-litany', title: 'Τα Ειρηνικά', blocks: start });

  // 2–4. Αντίφωνα
  const [a1, a2, a3] = bright ? paschaAntiphons() : antiphons(ctx.isSunday);
  // Οι ημέρες του αρχικού κειμένου: τα αντίφωνα της ημέρας όπως στο αρχικό κείμενο (στίχοι, εφύμνια, απολυτίκια).
  const dayAntiphons = dayTexts(ctx)?.liturgy?.antiphons;
  // Τα καθημερινά αντίφωνα (και τα Τυπικά, «Ευλόγει, η ψυχή μου», που δίνει το αρχικό κείμενο σε πολλές καθημερινές): όπως
  // λέγονται στην ενορία (9/12/2026), από τα δικά μας, με τον ενδιάμεσο στίχο και το «Πρεσβείαις των αγίων σου».
  const dailyAntiphons = !!dayAntiphons && loose(/^(Αγαθόν το εξομολογείσθαι|Ευλόγει, η ψυχή μου)/).test(dayAntiphons[0]?.find((x) => x.text)?.text ?? '');
  // (Το Γ΄ πάντα από το αρχικό κείμενο: στίχοι και απολυτίκιο της ημέρας.)
  if (dayAntiphons?.length === 3) {
    const ant3 = dailyAntiphons ? saintThirdAntiphon(dayAntiphons[2]!, dayTexts(ctx)?.matins?.full, ctx.feasts.saint?.category) : dayAntiphons[2]!;
    const [d1, d2, d3] = [dayAntiphons[0]!, dayAntiphons[1]!, ant3].map((x) => textBlocks(x, 'Θεία Λειτουργία', 'Απολυτίκιον'));
    const b1 = dailyAntiphons ? antiphonBlocks(a1, true) : d1!;
    const b2 = dailyAntiphons ? antiphonBlocks(a2, true, ONLY_BEGOTTEN) : d2!;
    sections.push({ id: 'antiphon-1', title: 'Αντίφωνον Α΄', blocks: [...b1, ...smallLitany(EKPH.dominion)] });
    sections.push({ id: 'antiphon-2', title: 'Αντίφωνον Β΄ · Ο Μονογενής', blocks: [...b2, ...smallLitany(EKPH.good)] });
    sections.push({ id: 'antiphon-3', title: 'Αντίφωνον Γ΄', blocks: d3! });
  } else if (feastAntiphons) {
    sections.push({
      id: 'antiphons',
      title: 'Αντίφωνα της εορτής',
      blocks: [
        v('Α΄, Β΄ και Γ΄ αντίφωνο της εορτής', feastRef(f.main!, ctx, 'Θεία Λειτουργία', 'Αντίφωνα'), undefined),
        ...smallLitany(EKPH.dominion),
        t(ONLY_BEGOTTEN, 'X'),
        ...smallLitany(EKPH.good),
      ],
    });
  } else {
    sections.push({
      id: 'antiphon-1',
      title: 'Αντίφωνον Α΄',
      blocks: [...antiphonBlocks(a1, true), ...smallLitany(EKPH.dominion)],
    });
    sections.push({
      id: 'antiphon-2',
      title: 'Αντίφωνον Β΄ · Ο Μονογενής',
      blocks: [...antiphonBlocks(a2, true, ONLY_BEGOTTEN), ...smallLitany(EKPH.good)],
    });
    // Γ΄ αντίφωνο: στίχοι με το (πρώτο) απολυτίκιο
    const first = apolytikiaPicks(ctx, 'liturgy')[0];
    const g: Block[] = [];
    for (const verse of a3.verses) {
      g.push(t(verse, 'St'));
      if (a3.refrain) g.push(t(a3.refrain, 'X'));
      else if (first) g.push(v(first.label, first.ref, first.hymn.text, first.hymn.tone ? { tone: toneName(asTone(first.hymn.tone)) } : {}));
    }
    sections.push({ id: 'antiphon-3', title: 'Αντίφωνον Γ΄', blocks: g });
  }

  // 5. Είσοδος
  const eis: Block[] = [r('Μικρά Είσοδος.'), t('Σοφία. Ὀρθοί.', 'D')];
  if (bright) eis.push(t(ENTRANCE_HYMN_PASCHA, 'X'));
  else if (feastAntiphons) eis.push(v('Εισοδικό της εορτής', feastRef(f.main!, ctx, 'Θεία Λειτουργία', 'Εισοδικό'), undefined));
  else eis.push(t(ctx.isSunday ? ENTRANCE_HYMN_SUNDAY : ENTRANCE_HYMN_WEEKDAY, 'X'));
  eis.push(...apolytikiaBlocks(ctx, 'liturgy'));
  eis.push(kontakionBlock(ctx));
  sections.push({ id: 'entrance', title: 'Η Είσοδος · Απολυτίκια · Κοντάκιον', blocks: eis });

  // 6. Τρισάγιο
  const tk = trisagionKind(ctx);
  sections.push({
    id: 'trisagion',
    title: tk === 'baptized' ? '«Όσοι εις Χριστόν»' : tk === 'cross' ? '«Τον Σταυρόν σου»' : 'Ο Τρισάγιος Ύμνος',
    blocks: trisagionBlocks(tk),
  });

  // 7–8. Απόστολος και Ευαγγέλιο (προκείμενο, ανάγνωσμα, αλληλουιάριο, ευαγγέλιο) όπως στο αρχικό κείμενο.
  const rd = dayTexts(ctx)?.liturgy?.readings ?? [];
  const gospelAt = (items: typeof rd) => items.findIndex((x) => x.kind === 'say' && loose(/^Σοφία\. Ορθοί\. Ακούσωμεν/).test(x.text ?? ''));
  const gi = gospelAt(rd);
  const atPatron = patronDay(isoDate(ctx.date), ctx.patron);
  // Στον Ναό του Αγίου, το δικό του Ευαγγέλιο.
  const his = atPatron?.gospelFrom ? (DAY_TEXTS[atPatron.gospelFrom]?.liturgy?.readings ?? []) : [];
  const apItems = gi < 0 ? rd : rd.slice(0, gi);
  const goItems = his.length ? his.slice(gospelAt(his)) : gi < 0 ? [] : rd.slice(gi);
  sections.push({ id: 'epistle', title: 'Προκείμενον · Απόστολος', blocks: apItems.length ? textBlocks(apItems, 'Απόστολος', 'Απόστολος') : [...BEFORE_APOSTLE, v('Απόστολος', ref('Αποστολοευαγγέλιον', ctx.lection, 'Απόστολος'))] });
  sections.push({ id: 'gospel', title: 'Ευαγγέλιον', blocks: goItems.length ? textBlocks(goItems, 'Ευαγγέλιον', 'Ευαγγέλιον') : [...BEFORE_GOSPEL, v('Ευαγγέλιον', ref('Αποστολοευαγγέλιον', ctx.lection, 'Ευαγγέλιον'))] });

  // 9. Εκτενής
  sections.push({ id: 'fervent-litany', title: 'Η Εκτενής', blocks: ferventLitany() });

  // 10. Χερουβικός
  sections.push({
    id: 'cherubic-hymn',
    title: 'Η Είσοδος των Τιμίων Δώρων',
    blocks: [...CATECHUMENS_AND_FAITHFUL, ...GREAT_ENTRANCE],
  });

  // 11. Πληρωθήτω, Σύμβολο
  sections.push({ id: 'creed', title: 'Τα Πληρωτικά · Ασπασμός και Ομολογία', blocks: [...OFFERTORY_LITANY, ...CREED] });

  // 12. Αναφορά, Άξιόν εστιν
  sections.push({ id: 'anaphora', title: 'Η Αγία Αναφορά', blocks: [...withInstitution(ANAPHORA, dayTexts(ctx)?.liturgy?.institution), ...(dayTexts(ctx)?.liturgy?.axion?.length ? textBlocks(dayTexts(ctx)!.liturgy!.axion!, 'Θεία Λειτουργία', 'Ύμνος εις την Θεοτόκον') : [megalynarionBlock(ctx)])] });

  // 13. Πάτερ ημών, Κοινωνικό
  const patron = atPatron?.communion;
  const communion = patron ? v('Κοινωνικόν του Αγίου του Ναού', ref('Ιερατικόν', 'Κοινωνικά', 'στον Ναό του Αγίου'), patron) : communionHymnBlock(ctx);
  sections.push({ id: 'communion-hymn', title: 'Η Κυριακή Προσευχή · Κοινωνικόν', blocks: [...AFTER_IT_IS_TRULY_RIGHT, communion] });

  // 14. Θεία Κοινωνία
  sections.push({ id: 'communion', title: 'Μετάληψις · Ευχαριστία', blocks: [...COMMUNION, ...afterCommunion(paschal)] });

  // 15. Απόλυση. Θεοφάνεια: ο Μέγας Αγιασμός μετά την Ευχή Οπισθάμβωνος, πριν από το «Είη το όνομα».
  const blessing = f.main?.id === '01-06-theophany' ? greatBlessing(ctx) : null;
  if (blessing) {
    const blessed = AMBO_PRAYER.findIndex((b) => b.kind === 'text' && loose(/^Είη το όνομα/).test(b.text));
    sections.push({ id: 'ambo-prayer', title: 'Ευχή Οπισθάμβωνος', blocks: AMBO_PRAYER.slice(0, blessed) });
    sections.push({ id: 'great-blessing', title: 'Ο Μέγας Αγιασμός', blocks: blessing });
    sections.push({ id: 'dismissal', title: 'Απόλυσις', blocks: [...AMBO_PRAYER.slice(blessed), ...dismissalBlocks(ctx, 'liturgy')] });
  } else {
    // Διακαινήσιμος και Απόδοση: «Καὶ ἀντὶ τοῦ Εἴη τὸ ὄνομα Κυρίου, πάλιν τό· Χριστὸς ἀνέστη», και η απόλυση ευθύς
    // μετά το «Δόξα σοι, ὁ Θεός, ἡ ἐλπὶς ἡμῶν» (φυλλάδες).
    const ambo = paschalEnding(ctx)
      ? AMBO_PRAYER.flatMap((b) =>
          b.kind === 'text' && loose(/^Είη το όνομα/).test(b.text) ? [t(`${CHRIST_IS_RISEN} (τρίς)`, 'X')] : b.kind === 'text' && /Πάτερ ἅγιε, εὐλόγησον\.$/.test(b.text) ? [] : [b],
        )
      : AMBO_PRAYER;
    sections.push({ id: 'dismissal', title: 'Ευχή Οπισθάμβωνος · Απόλυσις', blocks: [...ambo, ...dismissalBlocks(ctx, 'liturgy')] });
  }

  // Οι ημέρες του αρχικού κειμένου: τα μεταβλητά του αρχικού κειμένου.
  applyDayLiturgy(sections, ctx);
  splitEisodikon(sections);

  if (f.main && f.main.rank !== 'simple') notes.unshift(`Θεία Λειτουργία της εορτής: ${shortName(f.main)}.`);
  return { id: 'liturgy', title: 'Θεία Λειτουργία', fixedBook: 'Ιερατικόν', sections, notes };
}

/**
 * Το εισοδικό («Δεύτε προσκυνήσωμεν… Σώσον ημάς…, ψάλλοντάς σοι, Αλληλούϊα»): όπως στο βιβλίο, και μετά το «Σώσον
 * ημάς…» άλλη μία φορά (ενορία, 8/12/2026).
 */
function splitEisodikon(sections: Section[]): void {
  const ent = sections.find((x) => x.id === 'entrance');
  if (!ent) return;
  ent.blocks = ent.blocks.flatMap((b): Block[] => {
    if (b.kind !== 'text') return [b];
    const m = loose(/^(Δεύτε προσκυνήσωμεν και προσπέσωμεν Χριστώ\. )(Σώσον ημάς,? Υιέ Θεού, .+?),? (ψάλλοντάς σοι,? Αλληλούϊα\.)$/).exec(b.text);
    if (!m) return [b];
    return [b, t(`${m[2]}, ${m[3]}`, 'X')];
  });
}

/** Λειτουργία του Μ. Βασιλείου (κατά το αρχικό κείμενο): οι λόγοι της Συστάσεως στη θέση των «Λάβετε, φάγετε…», «Πίετε…». */
function withInstitution(blocks: Block[], institution?: string[]): Block[] {
  if (institution?.length !== 2) return blocks;
  return blocks.map((b) => {
    if (b.kind !== 'text') return b;
    if (looseStarts(b.text, 'Λάβετε, φάγετε')) return { ...b, text: institution[0]! };
    if (looseStarts(b.text, 'Πίετε εξ αυτού')) return { ...b, text: institution[1]! };
    return b;
  });
}
