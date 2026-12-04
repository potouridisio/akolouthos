import type { Block, Section, Service } from '../data/types';
import { GLORY, GLORY_BOTH_NOW, BOTH_NOW, r, t, v } from '../data/build';
import {
  DAY_OF_RESURRECTION_DOXASTIKON,
  APOSTICHA_VERSES_SUNDAY,
  APOSTICHA_VERSES_WEEKDAY,
  COME_LET_US_WORSHIP,
  EKPH,
  JOYFUL_LIGHT,
  LENTEN_VESPERS_CLOSE,
  LENTEN_VESPERS_ENDING,
  LENTEN_VESPERS_TROPARIA,
  LENTEN_WEEKDAY_ADDITION,
  LORD_I_HAVE_CRIED_VERSES,
  BLESSED_IS_THE_MAN,
  SONG_OF_SIMEON,
  PASCHA_STICHERA,
  PASCHA_VERSES,
  PSALM_103,
  PSALM_140_141,
  VESPERS_ENTRANCE,
  VESPERS_FINAL_EKPH,
  VESPERS_KATHISMA,
  VESPERS_PROKEIMENA,
  ferventLitany,
  endingBeforeDismissal,
  greatLitany,
  vouchsafe,
  completionLitany,
  smallLitany,
  trisagionPrayers,
} from '../data/horologion';
import { OCTOECHOS } from '../data/octoechos';
import { CHRIST_IS_RISEN } from '../data/movable';
import { lectionRef } from './lectionary';
import { asTone, RANK_ORDER, rankValue, toneName } from '../calendar';
import { eveName, feastRef, menaionRef, ref, seasonRef, shortName, type DayContext } from './context';
import { apolytikiaBlocks, dismissalBlocks } from './hymns';
import { buildPresanctified } from './presanctified';
import { dcsBlocks, dcsDay } from './dcs';
import { expandStichera, interleave, repeatToFill, rubricVerses, versesRubric, type StichiraGroup } from './stichera';
import { sundayOctoechos, triodionWithOctoechos, weekdayOctoechos } from './octoechos-texts';
import { apostichaTexts, feastTexts, joined, menaionDay, seasonDay, texts, withRepeats } from './sources';
import { kathismaText, LECTIONARY, octoechosSunday, octoechosWeekday, seasonTexts as seasonTextsOf, type ImportedHymn } from '../data/imported';

/** Στιχηρά του βιβλίου σε n θέσεις: με τα «(δις)/(τρις)» του, αλλιώς επανάληψη ώστε να γεμίσουν. */
function fillSlots(hs: ImportedHymn[] | undefined, n: number): string[] | undefined {
  const rep = withRepeats(hs);
  return repeatToFill(texts(rep && rep.length <= n ? rep : hs, n), n);
}

/** Χωρίς αριθμό στίχων στη διάταξη: όσα στιχηρά δίνει το βιβλίο (με τα «δις»), αν είναι 6, 8 ή 10. */
function bookCount(hs: ImportedHymn[] | undefined): number | undefined {
  const k = withRepeats(hs)?.length ?? 0;
  return k === 6 || k === 8 || k === 10 ? k : undefined;
}

/** Εσπέρα της Διακαινησίμου (Κυριακή του Πάσχα εσπέρας έως Παρασκευή εσπέρας). */
function isBrightEve(ctx: DayContext): boolean {
  return ctx.offset >= 1 && ctx.offset <= 6;
}

/** Ήχος της ημέρας της Διακαινησίμου: Δευτέρα β΄, Τρίτη γ΄, … Σάββατο βαρύς. */
function brightTone(ctx: DayContext) {
  return asTone(ctx.offset + 1);
}

/** Τίτλος ενότητας και παραπομπών για το «Κύριε εκέκραξα». */
const LORD_I_HAVE_CRIED_TITLE = 'Κύριε εκέκραξα';
/** Στίχοι του Ψαλμού 140 μέσα στο PSALM_140_141 (οι υπόλοιποι είναι του 141). */
const PSALM_140_LENGTH = 11;

/** Κόκκινη επικεφαλίδα πριν από τους στίχους του 129 (η΄) και του 116 (β΄). */
function withPsalmHeadings(blocks: Block[]): Block[] {
  const starts: [string, string][] = [
    [LORD_I_HAVE_CRIED_VERSES[2]!, 'Ψαλμός 129'],
    [LORD_I_HAVE_CRIED_VERSES[8]!, 'Ψαλμός 116'],
  ];
  const out: Block[] = [];
  for (const b of blocks) {
    const hit = b.kind === 'text' ? starts.find(([v]) => b.text.endsWith(v)) : undefined;
    if (hit) out.push(r(hit[1]));
    out.push(b);
  }
  return out;
}

/** Πόσα στιχηρά στον Ψαλμό 140: 10 Σάββατο εσπέρας, 8 εορτές, 6 καθημερινές. */
/**
 * Η εορτή της οποίας τα μεθέορτα ψάλλονται. Όχι το Πάσχα: στο Πεντηκοστάριο τα κείμενα είναι της ημέρας του
 * Πεντηκοσταρίου (και του Μηναίου), όχι της Κυριακής του Πάσχα.
 */
function afterfeastOf(ctx: DayContext) {
  const af = ctx.feasts.afterfeast?.feast;
  return af && af.id !== 'm-pascha' ? af : null;
}

export function lordIHaveCriedPlan(ctx: DayContext): StichiraGroup[] {
  return trimToBook(lordIHaveCriedPlanRaw(ctx));
}

/**
 * Τριώδιο/Πεντηκοστάριο: όταν το βιβλίο τυπώνει λιγότερα στιχηρά από τις θέσεις (μαζί με τα «δις») και δεν
 * ορίζει ποιο επαναλαμβάνεται, ψάλλονται όσα τυπώνει. Όχι κενές θέσεις.
 */
function trimToBook(plan: StichiraGroup[]): StichiraGroup[] {
  return plan.map((g) => {
    if (!/Τριώδιον|Πεντηκοστάριον/.test(g.ref.book) || !g.texts) return g;
    const have = g.texts.filter(Boolean).length;
    return have > 0 && have < g.count && g.texts.slice(0, have).every(Boolean) ? { ...g, count: have, texts: g.texts.slice(0, have) } : g;
  });
}

function lordIHaveCriedPlanRaw(ctx: DayContext): StichiraGroup[] {
  const f = ctx.feasts;
  const eve = eveName(ctx);
  const place = ['Εσπερινός', LORD_I_HAVE_CRIED_TITLE];
  const seasonPlace = seasonRef(ctx, eve, ...place);
  const menaionSource = f.main ?? afterfeastOf(ctx) ?? f.movable ?? f.special ?? f.saint;
  const menaion = menaionSource ? feastRef(menaionSource, ctx, ...place) : menaionRef(ctx, ...place);
  const menLabel = menaionSource ? (menaionSource === f.saint ? 'του Αγίου' : `· ${shortName(menaionSource)}`) : 'του Μηναίου';
  // Κείμενα από τη βάση: της εορτής/του Αγίου, αλλιώς του Μηναίου της ημέρας.
  const src = menaionSource ? feastTexts(menaionSource, ctx) : menaionDay(ctx);
  const st = src?.vespers?.stichera;
  const season = seasonDay(ctx);

  // Διακαινήσιμος: δεν ψάλλεται Μηναίο. Τα στιχηρά όπως τα τυπώνει το Πεντηκοστάριο.
  if (isBrightEve(ctx) && season?.vespers?.stichera?.length) {
    const n = Math.min(withRepeats(season.vespers.stichera)!.length, 10);
    return [{ label: 'του Πεντηκοσταρίου', count: n, ref: seasonPlace, texts: fillSlots(season.vespers.stichera, n) }];
  }

  if (ctx.despotic && f.main) {
    const fst = feastTexts(f.main, ctx)?.vespers?.stichera;
    const want = rubricVerses(fst?.[0]?.label) ?? bookCount(fst) ?? (fst?.length === 3 ? 6 : 8);
    // Κινητή εορτή με λιγότερα στιχηρά απ' όσους στίχους, χωρίς ένδειξη επανάληψης: όσα τυπώνει το βιβλίο.
    const have = withRepeats(fst)?.length ?? 0;
    const n = /^m-/.test(f.main.id) && have > 0 && have < want && !fillSlots(fst, want)?.every(Boolean) ? have : want;
    return [{ label: 'της εορτής', count: n, ref: feastRef(f.main, ctx, ...place), texts: fillSlots(fst, n) }];
  }
  if (ctx.isSunday) {
    const tone = ctx.tone;
    const label = tone ? 'Αναστάσιμα' : 'του Πεντηκοσταρίου';
    return [
      {
        label,
        count: 7,
        ref: seasonPlace,
        texts: sundayOctoechos(ctx)?.vespers.lordIHaveCried ?? texts(season?.vespers?.stichera, 7) ?? (tone ? OCTOECHOS[tone]?.vespersStichera : undefined),
      },
      // Αν η πηγή είναι το ίδιο το Πεντηκοστάριο/Τριώδιο, τα επόμενα 3 στιχηρά του.
      { label: menLabel.replace(/^· /, ''), count: 3, ref: menaion, texts: src === season && !sundayOctoechos(ctx) ? texts(st?.slice(7, 10)) : texts(withRepeats(st), 3) },
    ];
  }
  // Απόδοση κινητής εορτής με δική της ημέρα στο Πεντηκοστάριο/Τριώδιο: τα στιχηρά όπως τα τυπώνει το βιβλίο.
  const apodosis = !f.main && f.afterfeast?.apodosis && /^m-/.test(f.afterfeast.feast.id) ? season?.vespers?.stichera : undefined;
  if (apodosis?.length) {
    const n = rubricVerses(apodosis[0]?.label) ?? Math.min(apodosis.length, 10);
    return [{ label: `της εορτής (απόδοσις)`, count: n, ref: seasonPlace, texts: fillSlots(apodosis, n) }];
  }
  const top = Math.max(rankValue(f.main), rankValue(f.saint));
  // Ο αριθμός των στίχων από το ίδιο το βιβλίο, αν τον ορίζει. Αλλιώς κατά την τάξη της εορτής.
  const fromBook = rubricVerses(st?.[0]?.label);
  if (top >= RANK_ORDER.polyeleos || f.main) {
    // Τρία προσόμοια χωρίς αριθμό στίχων στο βιβλίο: «δευτερούντες» σε στίχους ς΄ (οι η΄ δεν γεμίζουν).
    const n = fromBook ?? bookCount(st) ?? (st?.length === 3 && withRepeats(st)!.length === 3 ? 6 : 8);
    return [{ label: menLabel.replace(/^· /, ''), count: n, ref: menaion, texts: fillSlots(st, n) }];
  }
  // (Και η «εορτάσιμη» κατά το Μηναίο, με Αίνους και δοξαστικό: όλα του Μηναίου, όπως στο βιβλίο του melodos.com, 27 Ιαν.)
  if (top >= RANK_ORDER.doxology || ctx.festal) {
    const n = fromBook ?? 6;
    return [{ label: menLabel.replace(/^· /, ''), count: n, ref: menaion, texts: fillSlots(st, n) }];
  }
  // Εβδομάδα της Τυρινής: όπου το Τριώδιο δεν δίνει στιχηρά, ψάλλονται της Οκτωήχου (η Οκτώηχος σταματά μετά την Παρασκευή).
  const cheesefareOcto =
    ctx.period === 'triodion' && !ctx.isSunday && ctx.offset >= -55 && ctx.offset <= -50 && !season?.vespers?.stichera?.length && !!ctx.tone;
  const seasonLabel =
    ctx.period === 'ordinary' || triodionWithOctoechos(ctx) || cheesefareOcto ? 'της Οκτωήχου' : ctx.period === 'pentecostarion' ? 'του Πεντηκοσταρίου' : 'του Τριωδίου';
  // Η «εορτή» είναι η ίδια η ημέρα του Τριωδίου/Πεντηκοσταρίου (Ψυχοσάββατα, Καθαρά Δευτέρα, Ακάθιστος):
  // τα δικά της στιχηρά στη δεύτερη τριάδα. Στην πρώτη, τα προηγούμενα του βιβλίου (π.χ. «Μαρτυρικά της
  // Οκτωήχου γ΄… και των κεκοιμημένων γ΄») ή, αν το βιβλίο δίνει μόνο τρία, της Οκτωήχου του ήχου.
  if (src === season && season?.vespers?.stichera?.length) {
    const all = withRepeats(season.vespers.stichera)!;
    const own = all.length >= 6 ? all.slice(-3) : all.slice(0, 3);
    const before =
      all.length >= 6
        ? all.slice(0, 3).map((h) => h.text)
        : ctx.tone && !ctx.isSunday
          ? octoechosWeekday(ctx.tone, ctx.weekday)?.vespers.lordIHaveCried.slice(0, 3).map((h) => h.text)
          : undefined;
    return [
      {
        label: all.length >= 6 ? seasonLabel : 'της Οκτωήχου',
        count: 3,
        ref: all.length >= 6 || !ctx.tone ? seasonPlace : ref('Οκτώηχος', toneName(ctx.tone), eveName(ctx), LORD_I_HAVE_CRIED_TITLE),
        texts: before,
      },
      { label: menLabel.replace(/^· /, ''), count: 3, ref: menaion, texts: own.map((h) => h.text) },
    ];
  }
  return [
    {
      label: seasonLabel,
      count: 3,
      ref: cheesefareOcto ? ref('Οκτώηχος', toneName(ctx.tone!), eveName(ctx), LORD_I_HAVE_CRIED_TITLE) : seasonPlace,
      texts:
        weekdayOctoechos(ctx)?.vespers.lordIHaveCried.slice(0, 3).map((h) => h.text) ??
        (cheesefareOcto ? octoechosWeekday(ctx.tone!, ctx.weekday)?.vespers.lordIHaveCried.slice(0, 3).map((h) => h.text) : undefined) ??
        texts(withRepeats(season?.vespers?.stichera), 3),
    },
    { label: menLabel.replace(/^· /, ''), count: 3, ref: menaion, texts: texts(withRepeats(st), 3) },
  ];
}

/**
 * Η αναγγελία ενός αναγνώσματος, όπως στο DCS: ο αναγνώστης «Γενέσεως το ανάγνωσμα.», ο διάκονος «Σοφία. Πρόσχωμεν.».
 * (Από την ετικέτα του αναγνώσματος, χωρίς αρίθμηση και παραπομπή.)
 */
export function readingAnnouncement(label: string): Block[] {
  const book = label
    .replace(/^[Α-ΩΣΤ]{1,3}[΄′]\.?\s+/, '')
    .replace(/\s*το Ανάγνωσμα.*$/i, '')
    .replace(/^Προφητείαις /, 'Προφητείας ')
    .replace(/^Προφητείας, /, 'Προφητείας ')
    .replace(/Καθολικής α΄/, 'Καθολικής Α΄')
    .replace(/Βασιλειών τρίτης/, 'Βασιλειών Γ΄')
    .replace(/Βασιλειών τετάρτης/, 'Βασιλειών Δ΄')
    .trim();
  return [...(book ? [t(`${book} το ανάγνωσμα.`, 'An')] : []), t('Σοφία. Πρόσχωμεν.', 'D')];
}

/** Το απολυτίκιο του ναού (το DCS δεν το γνωρίζει): πριν από το «Δόξα» των απολυτικίων. */
function withChurch(blocks: Block[], ctx: DayContext): Block[] {
  const church = apolytikiaBlocks(ctx, 'vespers').filter((b) => b.kind === 'var' && /του Ναού/.test(b.label));
  if (!church.length) return blocks;
  const i = blocks.findIndex((b) => b.kind === 'text' && /^Δόξα Πατρί/.test(b.text));
  return i < 0 ? [...blocks, ...church] : [...blocks.slice(0, i), ...church, ...blocks.slice(i)];
}

export function buildVespers(ctx: DayContext): Service {
  const f = ctx.feasts;
  const isSatEve = ctx.isSunday;
  const evening = (ctx.weekday + 6) % 7; // 6 = Σάββατο εσπέρας
  const great = isSatEve || ctx.festal;
  const sections: Section[] = [];
  const notes: string[] = [];
  if (ctx.offset >= 0 && ctx.offset <= 6) {
    notes.push('Διακαινήσιμος: ο Εσπερινός ψάλλεται πασχαλίως (Πεντηκοστάριο)· φαίνεται το γενικό σχήμα.');
  }

  // 1. Αρχή
  sections.push({
    id: 'start',
    title: 'Ο Προοιμιακός Ψαλμός',
    blocks: [
      t('Ευλογητός ο Θεός ημών πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
      t('Αμήν.', 'X'),
      ...COME_LET_US_WORSHIP.map((s) => t(s, 'An')),
      r('Ψαλμός 103 (Προοιμιακός)'),
      ...PSALM_103.map((s) => t(s, 'An')),
    ],
  });

  // 2. Ειρηνικά
  sections.push({ id: 'peace-litany', title: 'Τα Ειρηνικά', blocks: greatLitany() });

  // 3. Κάθισμα Ψαλτηρίου
  const kathisma = VESPERS_KATHISMA[evening] ?? null;
  const kathBlocks: Block[] = [];
  if (evening === 6) {
    kathBlocks.push(r('Στιχολογείται η α΄ στάσις του α΄ καθίσματος «Μακάριος ανήρ».'), ...BLESSED_IS_THE_MAN.map((s) => t(s, 'X')));
    kathBlocks.push(...smallLitany(EKPH.dominion));
  } else if (kathisma) {
    kathBlocks.push(
      v('Κάθισμα του Ψαλτηρίου', ref('Ψαλτήριον', kathisma), kathismaText(kathisma)),
      ...smallLitany(EKPH.dominion),
    );
  } else {
    kathBlocks.push(r('Κυριακή εσπέρας: δε στιχολογείται κάθισμα Ψαλτηρίου.'));
  }
  sections.push({ id: 'kathisma', title: 'Κάθισμα του Ψαλτηρίου', blocks: kathBlocks });

  // 4. Ψαλμοί 140 και 141, με τους στίχους (141, 129, 116) και τα στιχηρά
  const plan = lordIHaveCriedPlan(ctx);
  const stichera = expandStichera(plan);
  const kekr: Block[] = [
    r(versesRubric(stichera.length)),
    r('Ψαλμός 140'),
    ...PSALM_140_141.slice(0, PSALM_140_LENGTH).map((s) => t(s, 'X')),
    r('Ψαλμός 141'),
    ...PSALM_140_141.slice(PSALM_140_LENGTH).map((s) => t(s, 'X')),
    ...withPsalmHeadings(interleave(LORD_I_HAVE_CRIED_VERSES, stichera)),
    t(GLORY, 'X'),
  ];
  const doxSource = f.main ?? afterfeastOf(ctx) ?? f.saint ?? f.movable;
  // Κείμενα της ημέρας από τη βάση: της εορτής/του Αγίου, αλλιώς του Μηναίου. Στο Τριώδιο/Πεντηκοστάριο και της περιόδου.
  const dayTexts = doxSource ? feastTexts(doxSource, ctx) : menaionDay(ctx);
  const seasonTexts = seasonDay(ctx);
  const bright = isBrightEve(ctx) && !!seasonTexts?.vespers?.stichera?.length;
  const doxa = bright
    ? seasonTexts?.vespers?.sticheraDoxastikon
    : (dayTexts?.vespers?.sticheraDoxastikon ?? (!doxSource ? seasonTexts?.vespers?.sticheraDoxastikon : undefined));
  // Το βιβλίο της ημέρας υπάρχει στη βάση αλλά δεν έχει δοξαστικό: ενωμένο «Δόξα… Και νυν…» και το θεοτοκίο.
  const noDoxa = !bright && !doxa && !!dayTexts?.vespers?.stichera?.length;
  // Δεσποτική εορτή με ένα μόνο δοξαστικό στο βιβλίο: ψάλλεται ενωμένο «Δόξα… Και νυν…».
  const despoticSingle = !!(ctx.despotic && f.main && doxa && !dayTexts?.vespers?.sticheraTheotokion);
  if (despoticSingle) {
    kekr.pop();
    kekr.push(t(GLORY_BOTH_NOW, 'X'), v('Δόξα… Και νυν…', feastRef(f.main!, ctx, 'Εσπερινός', LORD_I_HAVE_CRIED_TITLE, 'Δόξα… Και νυν…'), doxa!.text));
  } else if (noDoxa) {
    kekr.pop();
    kekr.push(t(GLORY_BOTH_NOW, 'X'));
  } else {
    kekr.push(
      v(
        'Δοξαστικόν',
        bright
          ? seasonRef(ctx, eve(ctx), LORD_I_HAVE_CRIED_TITLE, 'Δόξα')
          : doxSource
            ? feastRef(doxSource, ctx, 'Εσπερινός', LORD_I_HAVE_CRIED_TITLE, 'Δόξα')
            : menaionRef(ctx, 'Εσπερινός', LORD_I_HAVE_CRIED_TITLE, 'Δόξα'),
        doxa?.text,
        doxa ? {} : { note: 'Αν δεν υπάρχει δοξαστικό, λέγεται ενωμένο «Δόξα… Και νυν…».' },
      ),
    );
    kekr.push(t(BOTH_NOW, 'X'));
  }
  if (bright) {
    kekr.push(v('Θεοτοκίον', seasonRef(ctx, eve(ctx), LORD_I_HAVE_CRIED_TITLE, 'Θεοτοκίον'), seasonTexts?.vespers?.sticheraTheotokion?.text));
  } else if (isSatEve && ctx.tone && !ctx.despotic) {
    kekr.push(
      v('Θεοτοκίον (Δογματικόν)', seasonRef(ctx, eve(ctx), LORD_I_HAVE_CRIED_TITLE, 'Δογματικόν'), sundayOctoechos(ctx)?.vespers.dogmatikon ?? OCTOECHOS[ctx.tone]?.dogmatikon ?? octoechosSunday(ctx.tone)?.vespers.dogmatikon, {
        tone: toneName(ctx.tone),
      }),
    );
  } else if (despoticSingle) {
    // ήδη ως «Δόξα… Και νυν…»
  } else if (ctx.despotic && f.main) {
    kekr.push(v('Και νυν · της εορτής', feastRef(f.main, ctx, 'Εσπερινός', LORD_I_HAVE_CRIED_TITLE, 'Και νυν'), dayTexts?.vespers?.sticheraTheotokion?.text));
  } else if (evening === 5 && ctx.tone && ctx.period === 'ordinary' && !ctx.despotic && !afterfeastOf(ctx)) {
    // Παρασκευή εσπέρας: «Και νυν» το α΄ θεοτοκίο (δογματικό) του ήχου της εβδομάδας (όπως στο DCS).
    kekr.push(
      v('Θεοτοκίον (Δογματικόν)', ref('Οκτώηχος', toneName(ctx.tone), 'Το α΄ Θεοτοκίον του ήχου'), OCTOECHOS[ctx.tone]?.dogmatikon ?? octoechosSunday(ctx.tone)?.vespers.dogmatikon, {
        tone: toneName(ctx.tone),
      }),
    );
  } else if (weekdayOctoechos(ctx)?.vespers.lordIHaveCriedTheotokion && !ctx.festal) {
    kekr.push(v('Θεοτοκίον', seasonRef(ctx, eve(ctx), LORD_I_HAVE_CRIED_TITLE, 'Θεοτοκίον'), weekdayOctoechos(ctx)!.vespers.lordIHaveCriedTheotokion));
  } else {
    const th = dayTexts?.vespers?.sticheraTheotokion ?? seasonTexts?.vespers?.sticheraTheotokion;
    const byTone = !th && !noDoxa ? octoTheotokionOfTone(doxa?.tone, ctx, 'lord-i-have-cried') : undefined;
    kekr.push(
      byTone
        ? v('Θεοτοκίον του ήχου', byTone.ref, byTone.text, { note: 'Το Μηναίον δεν δίνει θεοτοκίο: της Οκτωήχου, στον ήχο του δοξαστικού.' })
        : v('Θεοτοκίον', menaionRef(ctx, 'Εσπερινός', LORD_I_HAVE_CRIED_TITLE, 'Θεοτοκίον'), th?.text),
    );
  }
  // Οι ημέρες του DCS: στιχηρά, δοξαστικό και θεοτοκίο με τη σειρά του DCS (μετά τους Ψαλμούς 140 και 141).
  const dcs = dcsDay(ctx)?.vespers;
  if (dcs?.lordIHaveCried?.length) {
    const head = kekr.slice(1, 3 + PSALM_140_141.length);
    kekr.length = 0;
    kekr.push(...head, ...dcsBlocks(dcs.lordIHaveCried, LORD_I_HAVE_CRIED_TITLE, 'Στιχηρόν'));
  }
  sections.push({ id: 'lord-i-have-cried', title: LORD_I_HAVE_CRIED_TITLE, blocks: kekr });

  // 5. Είσοδος, Φως ιλαρόν, Προκείμενο
  const pk = VESPERS_PROKEIMENA[evening]!;
  const entr: Block[] = [];
  if (great) entr.push(r('Είσοδος μετά θυμιατού.'), ...VESPERS_ENTRANCE, t('Σοφία. Ορθοί.', 'D'));
  entr.push(t(JOYFUL_LIGHT, 'X'));
  entr.push(t('Εσπέρας προκείμενον.', 'D'));
  // Διακαινήσιμος: μέγα προκείμενο της ημέρας από το Πεντηκοστάριο (και Ευαγγέλιο την Κυριακή του Πάσχα εσπέρας).
  // (Η εναλλακτική του Αγίου Γεωργίου έχει δικό της προκείμενο και δεν τυπώνει Ευαγγέλιο.)
  const georgeAlt = isBrightEve(ctx) && seasonTexts !== seasonTextsOf(ctx.offset);
  const greatPk = isBrightEve(ctx) ? (seasonTexts?.vespers?.prokeimenon ?? seasonTextsOf(ctx.offset)?.vespers?.prokeimenon) : undefined;
  if (greatPk) {
    entr.push(
      r('Μέγα προκείμενον.'),
      v('Μέγα προκείμενον', seasonRef(ctx, eve(ctx), 'Προκείμενον'), greatPk.text, { tone: greatPk.tone.replace(/^Ήχος\s*/, '') }),
    );
    for (const verse of greatPk.verses) entr.push(t(verse, 'St'), t(greatPk.text, 'X'));
    const gospel = ctx.offset === 1 && !georgeAlt ? LECTIONARY.gospel['P:0']?.find((e) => e.service === 'vespers') : undefined;
    if (gospel) {
      entr.push(
        t('Και υπέρ του καταξιωθήναι ημάς της ακροάσεως του αγίου Ευαγγελίου, Κύριον τον Θεόν ημών ικετεύσωμεν.', 'D'),
        t('Σοφία. Ορθοί. Ακούσωμεν του αγίου Ευαγγελίου.', 'D'),
        v(`Ευαγγέλιον · ${lectionRef(gospel)}`, ref('Ευαγγέλιον', lectionRef(gospel)), gospel.text),
        t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'),
      );
    }
  } else {
    // Όπως στο DCS: με έναν στίχο ο χορός ψάλλει το προκείμενο δύο φορές, ο στίχος και πάλι το προκείμενο· με δύο
    // στίχους (Σάββατο εσπέρας) μία φορά πριν από κάθε στίχο και στο τέλος.
    entr.push(r(`Προκείμενον. ${toneName(asTone(pk.tone))}.`), t(pk.text, 'X'));
    if (pk.verses.length === 1) entr.push(t(pk.text, 'X'));
    for (const verse of pk.verses) entr.push(t(verse, 'St'), t(pk.text, 'X'));
  }
  sections.push({ id: 'entrance', title: 'Η Είσοδος · Φως Ιλαρόν · Προκείμενον', blocks: entr });

  // Παραπομπή σε θέση του Εσπερινού της ημέρας (εορτή/Άγιος ή Μηναίο).
  const dayRef = (...path: string[]) => (doxSource ? feastRef(doxSource, ctx, 'Εσπερινός', ...path) : menaionRef(ctx, 'Εσπερινός', ...path));

  // 6. Αναγνώσματα: με το κείμενο από τη βάση, αλλιώς μόνο οι παραπομπές των δικών μας εγγραφών.
  // Τα αναγνώσματα της ίδιας της ημέρας (όχι της εορτής στα μεθέορτα): Μηναίο της ημέρας, εορτή, ή περίοδος.
  const ownDay = f.main || f.saint ? dayTexts : menaionDay(ctx);
  // Διακαινήσιμος: μόνο ό,τι τυπώνει το Πεντηκοστάριο (όχι Μηναίο).
  const impReadings = (isBrightEve(ctx) ? seasonTexts : ownDay?.vespers?.readings?.length ? ownDay : seasonTexts)?.vespers?.readings?.filter((rd) => rd.label);
  // Στην απόδοση ψάλλονται «τα πάντα της εορτής, πλην των αναγνωσμάτων».
  const readSrc = isBrightEve(ctx) ? undefined : [f.main, f.saint].find((x) => x?.readings?.vespers?.length);
  if (impReadings?.length) {
    const rb: Block[] = [];
    impReadings.forEach((rd, i) => {
      rb.push(...readingAnnouncement(rd.label!), v(rd.label!, dayRef('Αναγνώσματα', `${i + 1}ο`), rd.text || undefined));
    });
    sections.push({ id: 'readings', title: 'Τα Αναγνώσματα', blocks: rb });
  } else if (readSrc?.readings?.vespers) {
    const rb: Block[] = [];
    readSrc.readings.vespers.forEach((rd, i) => {
      rb.push(t('Σοφία. Πρόσχωμεν.', 'D'), v(`Ανάγνωσμα ${i + 1}`, feastRef(readSrc, ctx, 'Εσπερινός', 'Αναγνώσματα', rd)));
    });
    sections.push({ id: 'readings', title: 'Τα Αναγνώσματα', blocks: rb });
  }

  // Εσπερινός της Προηγιασμένης: το Τριώδιο δίνει αναγνώσματα χωρίς Απόστιχα (Τετάρτη, Παρασκευή,
  // Πέμπτη του Μεγάλου Κανόνος). Μετά τα αναγνώσματα συνεχίζει η Λειτουργία των Προηγιασμένων.
  // Μ. Πέμπτη και Μ. Σάββατο (Κυριακή του Πάσχα): Εσπερινός με τη Λειτουργία του Μεγάλου Βασιλείου.
  const basil = ctx.offset === -2 || ctx.offset === 0;
  const bookWithLiturgy = !!seasonTexts?.vespers?.readings?.length && !seasonTexts?.vespers?.aposticha?.length && (!isSatEve || basil);
  // (Και η Παρασκευή πριν από τον Λάζαρο: κινητή «εορτή» του Τριωδίου, με Προηγιασμένη.)
  const presanctified = bookWithLiturgy && !basil && ((ctx.period === 'lent' && (!f.main || /^m-/.test(f.main.id))) || ctx.period === 'holyweek');
  if (presanctified) return buildPresanctified(ctx, sections, impReadings ?? [], dayRef, notes);
  if (basil && bookWithLiturgy) {
    sections.push({
      id: 'presanctified',
      title: basil ? 'Λειτουργία του Μεγάλου Βασιλείου' : 'Λειτουργία των Προηγιασμένων',
      blocks: [
        r(
          basil
            ? 'Ο Εσπερινός αυτός τελείται το πρωί, ενωμένος με τη Θεία Λειτουργία του Μεγάλου Βασιλείου. Μετά τα αναγνώσματα συνεχίζει η Λειτουργία (Απόστολος, Ευαγγέλιον)· δεν ψάλλονται Απόστιχα.'
            : 'Ο Εσπερινός αυτός τελείται με τη Λειτουργία των Προηγιασμένων Δώρων. Μετά τα αναγνώσματα ψάλλεται το «Κατευθυνθήτω η προσευχή μου» και συνεχίζει η Λειτουργία. Δεν ψάλλονται Απόστιχα.',
        ),
      ],
    });
    return { id: 'vespers', title: basil ? 'Εσπερινός (με Λειτουργία του Μ. Βασιλείου)' : 'Εσπερινός (Προηγιασμένη)', fixedBook: 'Ωρολόγιον', sections, notes };
  }

  // 7. Εκτενής, Καταξίωσον, Πληρωθήτω
  const ek: Block[] = [];
  if (great) ek.push(...ferventLitany());
  ek.push(t(vouchsafe('εσπέρα'), 'An'));
  ek.push(...completionLitany('εσπερινήν', EKPH.good, VESPERS_FINAL_EKPH));
  sections.push({
    id: 'fervent-litany',
    title: great ? 'Η Εκτενής · Καταξίωσον · Τα Πληρωτικά' : 'Καταξίωσον · Τα Πληρωτικά',
    blocks: ek,
  });

  // 7α. Λιτή (όπου τελείται): ιδιόμελα, δοξαστικό, θεοτοκίο.
  const litySrc = isBrightEve(ctx) ? undefined : dayTexts?.vespers?.lity?.length ? dayTexts : !doxSource ? seasonTexts : undefined;
  const lity = litySrc?.vespers?.lity;
  if (lity?.length) {
    const lb: Block[] = [r('Όπου τελείται Λιτή, ψάλλονται τα ιδιόμελα.')];
    lity.forEach((h, i) => lb.push(v(`Ιδιόμελον ${i + 1}/${lity.length}`, dayRef('Λιτή', `${i + 1}ο`), h.text)));
    const ld = litySrc?.vespers?.lityDoxastikon;
    const lt = litySrc?.vespers?.lityTheotokion;
    if (ld) lb.push(t(GLORY, 'X'), v('Δοξαστικόν της Λιτής', dayRef('Λιτή', 'Δόξα'), ld.text));
    if (lt) lb.push(t(BOTH_NOW, 'X'), v('Θεοτοκίον', dayRef('Λιτή', 'Θεοτοκίον'), lt.text));
    sections.push({ id: 'lity', title: 'Λιτή', blocks: lb });
  }

  // 8. Απόστιχα
  const ap: Block[] = [];
  // Μεθέορτα/απόδοση (σταθερής εορτής): τα Απόστιχα (προσόμοια της εορτής), το δοξαστικό και το θεοτοκίο
  // τα τυπώνει το Μηναίο της ημέρας. Η Οκτώηχος δεν ψάλλεται.
  const afterDay = !f.main && doxSource && doxSource === afterfeastOf(ctx) && !/^m-/.test(doxSource.id) ? menaionDay(ctx)?.vespers : undefined;
  if (isBrightEve(ctx)) {
    // Διακαινήσιμος: το αναστάσιμο απόστιχο της Οκτωήχου, τα στιχηρά του Πάσχα με τους στίχους τους,
    // «Δόξα… Και νυν…» «Αναστάσεως ημέρα» και «Χριστός ανέστη».
    const tone = brightTone(ctx);
    const own = georgeAlt ? seasonTexts?.vespers : undefined;
    if (own?.aposticha?.length) {
      // Η εναλλακτική του Αγίου Γεωργίου: τα απόστιχα όπως τα τυπώνει το Πεντηκοστάριο, με τους στίχους τους.
      own.aposticha.forEach((h, i) => {
        if (h.verse) ap.push(t(h.verse, 'St'));
        ap.push(v(`Απόστιχον ${i + 1}/${own.aposticha!.length}`, seasonRef(ctx, eve(ctx), 'Απόστιχα', `${i + 1}ο`), h.text));
      });
      ap.push(t(GLORY, 'X'), v('Δοξαστικόν', seasonRef(ctx, eve(ctx), 'Απόστιχα', 'Δόξα'), own.apostichaDoxastikon?.text));
      ap.push(t(BOTH_NOW, 'X'), v('Και νυν', seasonRef(ctx, eve(ctx), 'Απόστιχα', 'Και νυν'), own.apostichaTheotokion?.text));
    } else {
      ap.push(
        v('Στιχηρόν αναστάσιμον των Αποστίχων', ref('Οκτώηχος', toneName(tone), 'Εσπερινός', 'Απόστιχα', '1ο'), octoechosSunday(tone)?.vespers.aposticha[0], {
          tone: toneName(tone),
        }),
      );
      PASCHA_VERSES.forEach((s, i) => ap.push(t(s, 'St'), t(PASCHA_STICHERA[i] ?? '', 'X')));
      ap.push(t(GLORY_BOTH_NOW, 'X'), t(DAY_OF_RESURRECTION_DOXASTIKON, 'X'), t(`${CHRIST_IS_RISEN} (τρις)`, 'X'));
    }
    sections.push({ id: 'aposticha', title: own?.aposticha?.length ? 'Απόστιχα' : 'Απόστιχα · Στιχηρά του Πάσχα', blocks: ap });
    sections.push({
      id: 'apolytikia',
      title: 'Νυν απολύεις · Απολυτίκια',
      blocks: [t(SONG_OF_SIMEON, 'An'), ...trisagionPrayers(), ...apolytikiaBlocks(ctx, 'vespers')],
    });
    sections.push({ id: 'dismissal', title: 'Απόλυσις', blocks: [...endingBeforeDismissal(), ...dismissalBlocks(ctx, 'vespers')] });
    return { id: 'vespers', title: 'Μέγας Εσπερινός', fixedBook: 'Ωρολόγιον', sections, notes };
  }
  /** Απόστιχα της Οκτωήχου (ή της περιόδου), με τους στίχους της καθημερινής. */
  const octoechosAposticha = (): Block[] => {
    const st = expandStichera([
      {
        label: ctx.period === 'ordinary' || triodionWithOctoechos(ctx) ? 'της Οκτωήχου' : 'της περιόδου',
        count: 3,
        ref: seasonRef(ctx, eve(ctx), 'Απόστιχα'),
        texts:
          weekdayOctoechos(ctx)?.vespers.aposticha.slice(0, 3).map((h) => h.text) ??
          apostichaTexts(seasonTexts?.vespers?.aposticha) ??
          // «τα κατά τον τυχόντα ήχον»: της Οκτωήχου του ήχου της εβδομάδας.
          (ctx.tone && !ctx.isSunday ? octoechosWeekday(ctx.tone, ctx.weekday)?.vespers.aposticha.slice(0, 3).map((h) => h.text) : undefined),
      },
    ]);
    return interleave(APOSTICHA_VERSES_WEEKDAY, st, false);
  };
  if (ctx.despotic && f.main) {
    ap.push(
      v('Απόστιχα της εορτής', feastRef(f.main, ctx, 'Εσπερινός', 'Απόστιχα'), joined(dayTexts?.vespers?.aposticha), { note: 'Με τους στίχους της εορτής.' }),
    );
  } else if (isSatEve) {
    const st = expandStichera([
      // (Χωρίς Οκτώηχο, π.χ. Κυριακή του Θωμά: όσα δίνει το Πεντηκοστάριο.)
      sundayOctoechos(ctx) || !seasonTexts?.vespers?.aposticha?.length
        ? { label: ctx.tone ? 'Αναστάσιμα' : 'του Πεντηκοσταρίου', count: 4, ref: seasonRef(ctx, eve(ctx), 'Απόστιχα'), texts: sundayOctoechos(ctx)?.vespers.aposticha ?? texts(seasonTexts?.vespers?.aposticha, 4) }
        : { label: 'του Πεντηκοσταρίου', count: Math.min(4, seasonTexts.vespers.aposticha.length), ref: seasonRef(ctx, eve(ctx), 'Απόστιχα'), texts: texts(seasonTexts.vespers.aposticha, 4) },
    ]);
    ap.push(...interleave(APOSTICHA_VERSES_SUNDAY, st, false));
  } else if (afterDay?.aposticha?.length) {
    afterDay.aposticha.forEach((h, i) => {
      if (h.verse) ap.push(t(h.verse, 'St'));
      ap.push(v(`Απόστιχον ${i + 1}/${afterDay.aposticha!.length} · της εορτής`, menaionRef(ctx, 'Εσπερινός', 'Απόστιχα', `${i + 1}ο`), h.text));
    });
  } else if (ctx.festal && (f.main || f.saint || (ctx.period === 'ordinary' && menaionDay(ctx)?.vespers?.aposticha?.length))) {
    // (Χωρίς δική μας εγγραφή, «εορτάσιμη» κατά το Μηναίο: τα απόστιχα του Μηναίου, όπως στο βιβλίο του melodos.com.)
    const src = f.main ?? f.saint;
    const aps = src ? feastTexts(src, ctx)?.vespers?.aposticha : menaionDay(ctx)?.vespers?.aposticha;
    if (aps?.length) {
      // Κάθε απόστιχο με τον στίχο του Μηναίου (το πρώτο ψάλλεται χωρίς στίχο).
      aps.forEach((h, i) => {
        if (h.verse) ap.push(t(h.verse, 'St'));
        const at = `${i + 1}ο`;
        ap.push(v(`Απόστιχον ${i + 1}/${aps.length}`, src ? feastRef(src, ctx, 'Εσπερινός', 'Απόστιχα', at) : menaionRef(ctx, 'Εσπερινός', 'Απόστιχα', at), h.text));
      });
    } else {
      // Το Μηναίο δεν δίνει στιχηρά (μόνο δοξαστικό): της Οκτωήχου, όπως ορίζει το βιβλίο.
      ap.push(...octoechosAposticha());
    }
  } else {
    ap.push(...octoechosAposticha());
  }
  const apDoxa = (afterDay?.aposticha?.length ? afterDay.apostichaDoxastikon : afterDay?.apostichaDoxastikon) ?? (afterDay?.aposticha?.length ? undefined : dayTexts?.vespers?.apostichaDoxastikon ?? (!doxSource ? seasonTexts?.vespers?.apostichaDoxastikon : undefined));
  const apTheoInBook = afterDay?.apostichaTheotokion ?? dayTexts?.vespers?.apostichaTheotokion;
  const combinedDoxa = !!apDoxa && !apTheoInBook && !isSatEve && ctx.festal && !!(f.main || afterfeastOf(ctx));
  if (combinedDoxa) {
    // Εορτή: μόνο δοξαστικό στο βιβλίο → ενωμένο «Δόξα… Και νυν…» με αυτό, χωρίς θεοτοκίο.
    ap.push(t(GLORY_BOTH_NOW, 'X'), v('Δόξα… Και νυν…', doxSource ? feastRef(doxSource, ctx, 'Εσπερινός', 'Απόστιχα', 'Δόξα… Και νυν…') : menaionRef(ctx, 'Εσπερινός', 'Απόστιχα', 'Δόξα… Και νυν…'), apDoxa!.text));
  } else if (!apDoxa && !!dayTexts?.vespers?.stichera?.length) {
    // Χωρίς δοξαστικό στο βιβλίο της ημέρας: ενωμένο «Δόξα… Και νυν…».
    ap.push(t(GLORY_BOTH_NOW, 'X'));
  } else {
    ap.push(t(GLORY, 'X'));
    ap.push(
      v(
        'Δοξαστικόν των Αποστίχων',
        doxSource ? feastRef(doxSource, ctx, 'Εσπερινός', 'Απόστιχα', 'Δόξα') : menaionRef(ctx, 'Εσπερινός', 'Απόστιχα', 'Δόξα'),
        apDoxa?.text,
        apDoxa ? {} : { note: 'Αν υπάρχει.' },
      ),
    );
    ap.push(t(BOTH_NOW, 'X'));
  }
  const octoTheotokion =
    !apDoxa && !weekdayOctoechos(ctx) && ctx.tone && !ctx.isSunday && !seasonTexts?.vespers?.aposticha?.length
      ? octoechosWeekday(ctx.tone, ctx.weekday)?.vespers.apostichaTheotokion
      : undefined;
  const apTheotokion = isSatEve
    ? sundayOctoechos(ctx)?.vespers.apostichaTheotokion ?? seasonTexts?.vespers?.apostichaTheotokion?.text
    : !ctx.festal
      ? (afterDay?.aposticha?.length ? afterDay.apostichaTheotokion?.text : undefined) ??
        weekdayOctoechos(ctx)?.vespers.apostichaTheotokion ??
        dayTexts?.vespers?.apostichaTheotokion?.text ??
        seasonTexts?.vespers?.apostichaTheotokion?.text ??
        // Απόστιχα «κατά τον τυχόντα ήχον»: και το θεοτοκίο τους από την Οκτώηχο.
        // (Μόνο χωρίς δοξαστικό στο βιβλίο: αλλιώς το θεοτοκίο ακολουθεί τον ήχο του δοξαστικού.)
        (octoTheotokion ?? undefined)
      : (apTheoInBook?.text ?? undefined);
  // Το βιβλίο δίνει δοξαστικό χωρίς θεοτοκίο: της Οκτωήχου, στον ήχο του δοξαστικού.
  const apByTone = !combinedDoxa && !apTheotokion && !isSatEve ? octoTheotokionOfTone(apDoxa?.tone, ctx, 'aposticha') : undefined;
  // Ούτε θεοτοκίο ούτε ήχος δοξαστικού στο βιβλίο: το θεοτοκίο των Αποστίχων της Οκτωήχου (ήχος της εβδομάδας).
  const apWeekTone =
    !apByTone && !combinedDoxa && !apTheotokion && !isSatEve && ctx.tone && !ctx.isSunday
      ? octoechosWeekday(ctx.tone, ctx.weekday)?.vespers.apostichaTheotokion
      : undefined;
  if (apByTone) {
    ap.push(v('Θεοτοκίον του ήχου', apByTone.ref, apByTone.text, { note: 'Το Μηναίον δεν δίνει θεοτοκίο: της Οκτωήχου, στον ήχο του δοξαστικού.' }));
  } else if (apWeekTone) {
    ap.push(
      v('Θεοτοκίον της Οκτωήχου', ref('Οκτώηχος', toneName(ctx.tone!), WEEKDAY_EVE[ctx.weekday] ?? '', 'Απόστιχα', 'Θεοτοκίον'), apWeekTone, {
        note: 'Το Μηναίον δεν δίνει θεοτοκίο: της Οκτωήχου, του ήχου της εβδομάδας.',
      }),
    );
  } else if (!combinedDoxa) ap.push(
    v(
      'Θεοτοκίον',
      // Η παραπομπή ακολουθεί το βιβλίο από το οποίο ήρθε το κείμενο.
      afterDay?.aposticha?.length && afterDay.apostichaTheotokion
        ? menaionRef(ctx, 'Εσπερινός', 'Απόστιχα', 'Θεοτοκίον')
        : isSatEve || (!ctx.festal && (weekdayOctoechos(ctx)?.vespers.apostichaTheotokion || (!dayTexts?.vespers?.apostichaTheotokion && octoTheotokion)))
        ? seasonRef(ctx, eve(ctx), 'Απόστιχα', 'Θεοτοκίον')
        : dayRef('Απόστιχα', 'Θεοτοκίον'),
      apTheotokion,
    ),
  );
  sections.push({ id: 'aposticha', title: 'Απόστιχα', blocks: dcs?.aposticha?.length ? dcsBlocks(dcs.aposticha, 'Απόστιχα', 'Απόστιχον') : ap });

  // Στη Σαρακοστή, Κυριακή έως Πέμπτη εσπέρας (όχι εορτή ή μεθέορτα): τα τροπάρια της Σαρακοστής και το τέλος με την Ευχή
  // του Οσίου Εφραίμ· Δευτέρα έως Πέμπτη και ο Ψαλμός 33 (DCS).
  const lentenEnding = (ctx.period === 'lent' && evening <= 4 && !f.main && !afterfeastOf(ctx)) || ctx.offset === -53 || ctx.offset === -51;

  // 9. Νυν απολύεις, Τρισάγιο, απολυτίκια
  sections.push({
    id: 'apolytikia',
    title: 'Νυν απολύεις · Απολυτίκια',
    blocks: [t(SONG_OF_SIMEON, 'An'), ...trisagionPrayers(), ...(lentenEnding ? [r('Απολυτίκια. Ήχος πλ. α΄.'), ...LENTEN_VESPERS_TROPARIA] : dcs?.apolytikia?.length ? withChurch(dcsBlocks(dcs.apolytikia, 'Απολυτίκια', 'Απολυτίκιον'), ctx) : apolytikiaBlocks(ctx, 'vespers'))],
  });

  // 10. Απόλυση
  sections.push({
    id: 'dismissal',
    title: 'Απόλυσις',
    blocks: lentenEnding
      ? [...LENTEN_VESPERS_ENDING, ...(evening >= 1 && ctx.period === 'lent' ? LENTEN_WEEKDAY_ADDITION : []), ...LENTEN_VESPERS_CLOSE, ...dismissalBlocks(ctx, 'vespers')]
      : [...endingBeforeDismissal(), ...dismissalBlocks(ctx, 'vespers')],
  });

  return { id: 'vespers', title: great ? 'Μέγας Εσπερινός' : 'Εσπερινός', fixedBook: 'Ωρολόγιον', sections, notes };
}

function eve(ctx: DayContext): string {
  return eveName(ctx);
}

/** «πλ. β΄» → 6. */
function toneNumberOf(s: string | undefined): number | null {
  if (!s) return null;
  const t = s.replace(/\s+/g, ' ').trim().toLowerCase();
  if (/^βαρ/.test(t)) return 7;
  const m = /^(πλ\.? ?)?([αβγδ])΄?/.exec(t);
  if (!m) return null;
  const n = 'αβγδ'.indexOf(m[2]!) + 1;
  return m[1] ? n + 4 : n;
}

/**
 * Θεοτοκίο όταν το Μηναίο δεν δίνει: της Οκτωήχου, της ίδιας ημέρας, στον ήχο του δοξαστικού.
 */
function octoTheotokionOfTone(tone: string | undefined, ctx: DayContext, place: 'lord-i-have-cried' | 'aposticha') {
  const n = toneNumberOf(tone);
  if (!n || ctx.isSunday) return undefined;
  const w = octoechosWeekday(n, ctx.weekday)?.vespers;
  const text = place === 'lord-i-have-cried' ? w?.lordIHaveCriedTheotokion : w?.apostichaTheotokion;
  return text ? { text, ref: ref('Οκτώηχος', toneName(asTone(n)), WEEKDAY_EVE[ctx.weekday] ?? '', place === 'lord-i-have-cried' ? LORD_I_HAVE_CRIED_TITLE : 'Απόστιχα', 'Θεοτοκίον') } : undefined;
}

const WEEKDAY_EVE = ['', 'Κυριακή εσπέρας', 'Δευτέρα εσπέρας', 'Τρίτη εσπέρας', 'Τετάρτη εσπέρας', 'Πέμπτη εσπέρας', 'Παρασκευή εσπέρας'];
