import { DISMISSAL_SAINTS } from '../data/dcs-days';
import { isoDate } from '../lib/route';
import type { Block, Feast, Hymn, Prokeimenon, Ref, VariableBlock } from '../data/types';
import { THEOTOKIA } from '../data/imported';
import { GLORY, BOTH_NOW, t, v } from '../data/build';
import { OCTOECHOS } from '../data/octoechos';
import { CHRIST_IS_RISEN } from '../data/movable';
import { IT_IS_TRULY_RIGHT_LITURGY, PROTECTION, REJOICE_THEOTOKOS } from '../data/horologion';
import {
  DAILY_APOLYTIKIA,
  COMMUNION_HYMN_CATEGORY,
  COMMUNION_HYMN_SUNDAY,
  COMMUNION_HYMN_WEEKDAY,
  PROKEIMENON_CATEGORY,
  PROKEIMENON_WEEKDAY,
} from '../data/common';
import { asTone, isGreatFeast, rankValue, RANK_ORDER, toneName } from '../calendar';
import { feastRef, menaionRef, octoechosRef, ref, shortName, type DayContext } from './context';
import { feastTexts, fillHymn, menaionDay } from './sources';
import type { DayTexts } from '../data/imported';

/** Απολυτίκιο/κοντάκιο μιας εορτής, με το κείμενο από τη βάση όταν λείπει. */
export function apolOf(f: Feast, ctx: DayContext): Hymn {
  const vs = feastTexts(f, ctx)?.vespers;
  const h = fillHymn(f.apolytikion, vs?.apolytikion);
  // (Κείμενο από τη βάση: και ο ήχος του, από τα απολυτίκια του Μηναίου, για το ομόηχο θεοτοκίο.)
  if (!h.tone && h.text) {
    const tone = vs?.apolytikia?.find((a) => sameHymn(a.text, h.text))?.tone;
    if (tone) h.tone = tone;
  }
  return h;
}
const kontOf = (f: Feast, ctx: DayContext): Hymn => fillHymn(f.kontakion, feastTexts(f, ctx)?.matins?.kontakion);

interface HymnPick {
  label: string;
  hymn: Hymn;
  ref: Ref;
  /** Ποια πηγή επιλέχθηκε (για tests). */
  source: 'resurrection' | 'afterfeast' | 'feast' | 'movable' | 'special' | 'saint' | 'church' | 'forefeast' | 'daily' | 'theotokos' | 'prostasia' | 'pascha';
}

function hymnBlock(p: HymnPick): VariableBlock {
  const extra: Partial<VariableBlock> = {};
  if (p.hymn.tone) extra.tone = toneName(asTone(p.hymn.tone));
  return v(p.label, p.ref, p.hymn.text, extra);
}

const inBright = (ctx: DayContext) => ctx.offset >= 0 && ctx.offset <= 6;

/** Είναι η μεγάλη εορτή «μόνη της» (χωρίς αναστάσιμα και Άγιο); */
function feastAlone(ctx: DayContext): Feast | null {
  const m = ctx.feasts.main;
  if (!m) return null;
  if (m.rank === 'despotic' || m.rank === 'theometoric') return m;
  if (m.category === 'lord' && m.rank === 'great') return m; // Μεγάλη Εβδομάδα, Λαζάρου
  return null;
}

/**
 * Σειρά απολυτικίων:
 * αναστάσιμο (Κυριακή), μεθέορτο, της εορτής / του Αγίου, του Ναού.
 * Στις Δεσποτικές εορτές μόνο της εορτής (παραλείπεται το αναστάσιμο).
 */
export function apolytikiaPicks(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy'): HymnPick[] {
  const picks: HymnPick[] = [];
  const f = ctx.feasts;

  if (inBright(ctx)) {
    // Ο Άγιος Γεώργιος στη Διακαινήσιμο: το Πεντηκοστάριο τυπώνει πρώτα το απολυτίκιο του Αγίου, μετά του Πάσχα.
    const george = f.saint?.id === '04-23-george' ? f.saint : null;
    return [
      ...(george ? [{ label: 'Απολυτίκιον του Αγίου', hymn: apolOf(george, ctx), ref: feastRef(george, ctx, 'Απολυτίκιον'), source: 'saint' as const }] : []),
      {
        label: 'Απολυτίκιον του Πάσχα',
        hymn: { tone: 5, text: CHRIST_IS_RISEN },
        ref: ref('Πεντηκοστάριον', 'Κυριακή του Πάσχα', 'Απολυτίκιον'),
        source: 'pascha',
      },
    ];
  }

  const alone = feastAlone(ctx);
  if (alone) {
    picks.push({
      label: 'Απολυτίκιον της εορτής',
      hymn: apolOf(alone, ctx),
      ref: feastRef(alone, ctx, 'Απολυτίκιον'),
      source: 'feast',
    });
    return picks;
  }

  if (ctx.isSunday && ctx.tone) {
    picks.push({
      label: 'Αναστάσιμον απολυτίκιον',
      hymn: { tone: ctx.tone, text: OCTOECHOS[ctx.tone]?.apolytikion },
      ref: octoechosRef(ctx.tone, 'Απολυτίκιον αναστάσιμον'),
      source: 'resurrection',
    });
  }
  if (f.afterfeast) {
    const af = f.afterfeast.feast;
    picks.push({
      label: f.afterfeast.apodosis ? 'Απολυτίκιον της εορτής (απόδοσις)' : 'Απολυτίκιον της εορτής (μεθέορτον)',
      hymn: apolOf(af, ctx),
      ref: feastRef(af, ctx, 'Απολυτίκιον'),
      source: 'afterfeast',
    });
  } else if (f.nativityForefeastApolytikion) {
    picks.push({
      label: 'Απολυτίκιον προεόρτιον των Χριστουγέννων',
      hymn: {
        tone: 4,
        text: 'Απεγράφετο ποτέ συν τω πρεσβύτη Ιωσήφ, ως εκ σπέρματος Δαυΐδ, εν Βηθλεέμ η Μαριάμ, κυοφορούσα την ασπόρον κυοφορίαν. Επέστη δε καιρός ο της γεννήσεως, και τόπος ην ουδείς τω καταλύματι· αλλ᾽ ως τερπνόν παλάτιον το Σπήλαιον τη Βασιλίδι εδείκνυτο. Χριστός γεννάται, την πριν πεσούσαν αναστήσων εικόνα.',
      },
      ref: menaionRef(ctx, 'Απολυτίκιον προεόρτιον'),
      source: 'forefeast',
    });
  }
  if (f.main) {
    picks.push({ label: 'Απολυτίκιον της εορτής', hymn: apolOf(f.main, ctx), ref: feastRef(f.main, ctx, 'Απολυτίκιον'), source: 'feast' });
  }
  if (f.movable && f.movable !== f.main && f.movable.apolytikion) {
    picks.push({ label: `Απολυτίκιον · ${shortName(f.movable)}`, hymn: apolOf(f.movable, ctx), ref: feastRef(f.movable, ctx, 'Απολυτίκιον'), source: 'movable' });
  }
  if (f.special?.apolytikion) {
    picks.push({ label: `Απολυτίκιον · ${shortName(f.special)}`, hymn: apolOf(f.special, ctx), ref: menaionRef(ctx, shortName(f.special), 'Απολυτίκιον'), source: 'special' });
  }
  const md = menaionDay(ctx);
  // Κυριακή: του Αγίου μόνο αν δοξολογείται (δοξαστικό στον Εσπερινό ή τον Όρθρο), αλλιώς μόνο το αναστάσιμο. (Όπως
  // στις ακολουθίες των ενοριών του melodos.com: 29 Νοε. και 4 Οκτ. 2026 χωρίς τον Άγιο, 1 και 8 Νοε. με τον Άγιο.)
  const sundaySkip = ctx.isSunday && !!md && !doxologized(md) && !(f.saint && rankValue(f.saint) >= RANK_ORDER.doxology);
  if (f.saint && f.saint.apolytikion && !sundaySkip) {
    picks.push({ label: 'Απολυτίκιον του Αγίου', hymn: apolOf(f.saint, ctx), ref: feastRef(f.saint, ctx, 'Απολυτίκιον'), source: 'saint' });
  }
  // Απλή ημέρα του Μηναίου (χωρίς εορτή): τα απολυτίκια όλων των Αγίων της, με τον ήχο τους (π.χ. 4 Δεκ. της Αγίας
  // Βαρβάρας ΚΑΙ του Οσίου Ιωάννου), όπως στις ενορίες.
  const plainDay = !f.main && !f.special && !f.afterfeast && !f.nativityForefeastApolytikion && ctx.period === 'ordinary';
  if (plainDay && !sundaySkip) {
    const all = md?.vespers?.apolytikia ?? (md?.vespers?.apolytikion ? [{ text: md.vespers.apolytikion.text }] : []);
    const more = f.saint ? (f.saint.moreApolytikia ?? all) : all;
    for (const a of more) {
      // (Όχι ξανά όσα υπάρχουν ήδη, ούτε της εορτής, του Σταυρού κ.λπ. που τυπώνει το Μηναίο δίπλα στους Αγίους.)
      if (a.label && FEAST_LABEL.test(a.label)) continue;
      if (picks.some((p) => sameHymn(p.hymn.text, a.text))) continue;
      picks.push({
        // («Των Μαρτύρων» → «των Μαρτύρων».)
        label: `Απολυτίκιον ${a.label ? a.label.replace(/^Τ(?=ων |ου |ης )/, 'τ') : 'του Αγίου'}`,
        hymn: { ...(a.tone ? { tone: a.tone } : {}), text: a.text },
        ref: menaionRef(ctx, 'Απολυτίκιον'),
        source: 'saint',
      });
    }
    // Ο Άγιος δεν δοξολογείται (κανένα δοξαστικό στον Εσπερινό και τον Όρθρο): πρώτα το απολυτίκιο της ημέρας της
    // εβδομάδος (μόνο το πρώτο, π.χ. την Πέμπτη των Αποστόλων), μετά του Αγίου. (Rubric του melodos.com: «Όταν δεν
    // δοξολογείται ο άγιος της ημέρας… λέω το απολυτίκιο του εβδομαδιαίου κύκλου».)
    const daily = DAILY_APOLYTIKIA[ctx.weekday]?.[0];
    if (service !== 'liturgy' && daily && !ctx.isSunday && !ctx.festal && picks.some((p) => p.source === 'saint') && !doxologized(md)) {
      picks.unshift({
        label: `Απολυτίκιον ${daily.label}`,
        hymn: { tone: daily.tone, text: daily.text },
        ref: ref('Ωρολόγιον', 'Απολυτίκια της εβδομάδος', daily.label),
        source: 'daily',
      });
    }
  }
  const cf = ctx.churchFeast;
  if (cf && cf !== f.main && cf !== f.saint && cf !== f.afterfeast?.feast && cf !== f.movable) {
    picks.push({ label: 'Απολυτίκιον του Ναού', hymn: apolOf(cf, ctx), ref: feastRef(cf, ctx, 'Απολυτίκιον'), source: 'church' });
  }
  // Ναός με δύο Αγίους: και του δεύτερου, μετά του πρώτου (όχι αν είναι ήδη Άγιος ή εορτή της ημέρας).
  const cf2 = ctx.churchFeast2;
  if (cf2 && cf2 !== cf && cf2 !== f.main && cf2 !== f.saint && cf2 !== f.afterfeast?.feast && cf2 !== f.movable) {
    picks.push({ label: 'Απολυτίκιον του Ναού (β΄ Αγίου)', hymn: apolOf(cf2, ctx), ref: feastRef(cf2, ctx, 'Απολυτίκιον'), source: 'church' });
  }

  if (picks.length === 0) {
    if (service === 'vespers') {
      picks.push({
        label: 'Απολυτίκιον',
        hymn: { tone: 4, text: REJOICE_THEOTOKOS },
        ref: ref('Ωρολόγιον', 'Εσπερινός', 'Θεοτόκε Παρθένε'),
        source: 'theotokos',
      });
    } else {
      for (const d of DAILY_APOLYTIKIA[ctx.weekday] ?? []) {
        picks.push({
          label: `Απολυτίκιον ${d.label}`,
          hymn: { tone: d.tone, text: d.text },
          ref: ref('Ωρολόγιον', 'Απολυτίκια της εβδομάδος', d.label),
          source: 'daily',
        });
      }
    }
  }
  return picks;
}

/** Ετικέτες απολυτικίων του Μηναίου που δεν είναι Αγίου (τα λέμε από αλλού, ή δεν λέγονται στις ενορίες). */
const FEAST_LABEL = /Εορτ|Προεόρτ|Σταυρ|Θεοτόκου|Εγκαινίων|ινδίκτου|σεισμού|Εικόνος/i;

/** Ίδιος ύμνος (κατά τις πρώτες λέξεις, χωρίς τόνους και στίξη): για να μη λέγεται δύο φορές. */
function sameHymn(a: string | undefined, b: string | undefined): boolean {
  const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}]/gu, '').slice(0, 24);
  return !!a && !!b && plain(a) === plain(b);
}

/** Ο Άγιος της ημέρας δοξολογείται: έχει δοξαστικό στον Εσπερινό ή στον Όρθρο (Μηναίο). */
function doxologized(md: DayTexts | null | undefined): boolean {
  const vs = md?.vespers;
  const o = md?.matins;
  return !!(vs?.sticheraDoxastikon || vs?.apostichaDoxastikon || vs?.lityDoxastikon || o?.laudsDoxastikon || o?.apostichaDoxastikon);
}

/** Θεοτοκίο μετά το «Δόξα… Και νυν…» (Εσπερινός, Όρθρος). */
function theotokionPick(ctx: DayContext, picks: HymnPick[], end = false): HymnPick | null {
  if (picks.length === 0) return null;
  const only = picks[0];
  if (picks.length === 1 && only && (only.source === 'theotokos' || only.source === 'feast' || only.source === 'pascha')) return null;
  // Με το «Χριστός ανέστη» δεν λέγεται θεοτοκίο.
  if (picks.some((p) => p.source === 'pascha')) return null;
  const hasSaint = picks.some((p) => p.source !== 'resurrection');
  const last = picks[picks.length - 1];
  const tone = ctx.isSunday && ctx.tone && !hasSaint ? ctx.tone : asTone(last?.hymn.tone ?? ctx.tone ?? 1);
  const label = ctx.isSunday && !hasSaint ? 'Θεοτοκίον αναστάσιμον' : 'Θεοτοκίον';
  // Καθημερινή: το θεοτοκίο της ημέρας από την Οκτώηχο («Θεοτοκία εις έκαστον ήχον»). Στο τέλος του
  // Όρθρου το δικό του. Κυριακή: το αναστάσιμο.
  // Εορταζόμενη ημέρα (με Είσοδο): το θεοτοκίο των απολυτικίων του ήχου («Ο δι᾽ ημάς γεννηθείς»), όχι της ημέρας
  // (rubric του melodos.com: «Επειδή μη εορτάσιμη, λέγε το ομόηχο Θεοτοκίο του εβδομαδιαίου κύκλου»).
  const daily = !ctx.isSunday && (!ctx.festal || end) ? THEOTOKIA.tones[String(tone)]?.[String(ctx.weekday)] : undefined;
  const dailyText = daily ? (end ? daily.endMatins : daily.godIsTheLord) ?? daily.godIsTheLord : undefined;
  // Εορτάσιμη καθημερινή: τα θεοτοκία των απολυτικίων του Ωρολογίου, που είναι του Σαββάτου στην Οκτώηχο (στον β΄ ήχο
  // «Πάντα υπέρ έννοιαν», όχι το αναστάσιμο «Υπερευλογημένη»· melodos.com, 26 Σεπτ. 2026).
  const festalText = !ctx.isSunday && ctx.festal && !end ? THEOTOKIA.tones[String(tone)]?.['6']?.godIsTheLord : undefined;
  return {
    label,
    hymn: { tone, text: dailyText ?? festalText ?? OCTOECHOS[tone]?.theotokion },
    ref: dailyText
      ? ref('Οκτώηχος', toneName(tone), 'Θεοτοκία', end ? 'Εις το τέλος του Όρθρου' : 'Εις το «Θεός Κύριος»')
      : ref('Ωρολόγιον', 'Θεοτοκία των απολυτικίων', toneName(tone)),
    source: 'theotokos',
  };
}

/** Τα απολυτίκια ως blocks, με «Δόξα… Και νυν…» και θεοτοκίο. */
export function apolytikiaBlocks(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy', end = false): Block[] {
  const picks = apolytikiaPicks(ctx, service);
  const out: Block[] = [];
  const alone = picks.length === 1 && (picks[0]?.source === 'feast' || picks[0]?.source === 'pascha');
  const hymns = picks.map(hymnBlock);
  // Χωρίς επιλεγμένο ναό: η θέση του απολυτικίου του Ναού, με επιλογή ναού (εκεί λέγεται τελευταίο).
  if (!ctx.church && !alone) hymns.push(v('Απολυτίκιον του Ναού', ref('Μηναίον', 'Εορτή του Ναού', 'Απολυτίκιον'), undefined, { needsChurch: true }));
  if (alone) {
    out.push(...hymns, t('(τρις)', 'X'));
    return out;
  }
  if (service === 'liturgy') return [...out, ...hymns];
  // Προεόρτια/μεθέορτα με άλλα απολυτίκια: στο «Και νυν» το της εορτής, αντί θεοτοκίου. Την Κυριακή μόνο εκεί
  // (αναστάσιμο, Δόξα του Αγίου, Και νυν της εορτής), τις καθημερινές και πρώτο (της εορτής, Δόξα του Αγίου, Και νυν
  // της εορτής). Όπως melodos.com: 22 και 25 Νοε., 1 Φεβρ., 10 Μαΐου 2026· και το Μηναίο, 20 Δεκ.: «Το Προεόρτιον πάλιν».
  const fp = !end ? picks.find((p) => p.source === 'afterfeast' || p.source === 'forefeast') : undefined;
  if (fp && picks.filter((p) => p.source !== 'church').length >= 2) {
    const body = ctx.isSunday ? hymns.filter((_, i) => picks[i] !== fp) : hymns;
    const bodyPicks = ctx.isSunday ? picks.filter((p) => p !== fp) : picks;
    const n = bodyPicks.filter((p) => p.source !== 'church').length;
    if (n >= 2) out.push(...body.slice(0, n - 1), t(GLORY, 'X'), ...body.slice(n - 1), t(BOTH_NOW, 'X'));
    else out.push(...body, t(`${GLORY} ${BOTH_NOW}`, 'X'));
    out.push(hymnBlock(fp));
    return out;
  }
  const th = theotokionPick(ctx, picks, end);
  if (!th) return [...out, ...hymns];
  // Με δύο ή περισσότερα της ημέρας: «Δόξα» πριν από το τελευταίο, «Και νυν» πριν από το θεοτοκίο (όπως melodos.com).
  // Με ένα: μαζί. (Του Ναού, που το melodos δεν δείχνει, μένει στη θέση του: τελευταίο, πριν από το «Και νυν».)
  const day = picks.filter((p) => p.source !== 'church').length;
  if (day >= 2) {
    out.push(...hymns.slice(0, day - 1), t(GLORY, 'X'), ...hymns.slice(day - 1), t(BOTH_NOW, 'X'));
  } else {
    out.push(...hymns, t(`${GLORY} ${BOTH_NOW}`, 'X'));
  }
  out.push(hymnBlock(th));
  return out;
}

/**
 * Κοντάκιο κατά προτεραιότητα: μεγάλης εορτής, μεθέορτο, προεόρτιο Χριστουγέννων,
 * του Αγίου, του Ναού, «Προστασία των Χριστιανών».
 */
export function kontakionPick(ctx: DayContext): HymnPick {
  const f = ctx.feasts;
  if (isGreatFeast(f.main) && f.main.kontakion) {
    return { label: 'Κοντάκιον της εορτής', hymn: kontOf(f.main, ctx), ref: feastRef(f.main, ctx, 'Κοντάκιον'), source: 'feast' };
  }
  if (f.afterfeast?.feast.kontakion) {
    return {
      label: 'Κοντάκιον της εορτής (μεθέορτον)',
      hymn: kontOf(f.afterfeast.feast, ctx),
      ref: feastRef(f.afterfeast.feast, ctx, 'Κοντάκιον'),
      source: 'afterfeast',
    };
  }
  if (f.nativityForefeast) {
    return {
      label: 'Κοντάκιον προεόρτιον των Χριστουγέννων',
      hymn: {
        tone: 3,
        text: 'Η Παρθένος σήμερον, τον προαιώνιον Λόγον, εν Σπηλαίω έρχεται, αποτεκείν απορρήτως. Χόρευε, η οικουμένη ακουτισθείσα, δόξασον, μετά Αγγέλων και των Ποιμένων, βουληθέντα εποφθήναι, Παιδίον νέον, τον προ αιώνων Θεόν.',
      },
      ref: menaionRef(ctx, 'Κοντάκιον προεόρτιον'),
      source: 'forefeast',
    };
  }
  if (f.movable && f.movable.kontakion) {
    return { label: `Κοντάκιον · ${shortName(f.movable)}`, hymn: kontOf(f.movable, ctx), ref: feastRef(f.movable, ctx, 'Κοντάκιον'), source: 'movable' };
  }
  if (f.saint && f.saint.kontakion) {
    return { label: 'Κοντάκιον του Αγίου', hymn: kontOf(f.saint, ctx), ref: feastRef(f.saint, ctx, 'Κοντάκιον'), source: 'saint' };
  }
  const mk = !f.saint && ctx.period === 'ordinary' ? menaionDay(ctx)?.matins?.kontakion : undefined;
  if (mk) {
    return { label: 'Κοντάκιον του Αγίου', hymn: { text: mk.text }, ref: menaionRef(ctx, 'Κοντάκιον'), source: 'saint' };
  }
  if (ctx.churchFeast?.kontakion) {
    return { label: 'Κοντάκιον του Ναού', hymn: kontOf(ctx.churchFeast, ctx), ref: feastRef(ctx.churchFeast, ctx, 'Κοντάκιον'), source: 'church' };
  }
  return {
    label: 'Κοντάκιον',
    hymn: { tone: 6, text: PROTECTION },
    ref: ref('Ωρολόγιον', 'Κοντάκιον «Προστασία των Χριστιανών»'),
    source: 'prostasia',
  };
}

export function kontakionBlock(ctx: DayContext): VariableBlock {
  return hymnBlock(kontakionPick(ctx));
}

// ───────────── Απόλυση ─────────────

function relativePronoun(genitive: string): string {
  if (genitive.startsWith('της ')) return 'ης';
  if (genitive.startsWith('των ')) return 'ων';
  return 'ου';
}

const CHRYSOSTOM = 'του εν αγίοις πατρός ημών Ιωάννου, Αρχιεπισκόπου Κωνσταντινουπόλεως, του Χρυσοστόμου';

/** Δυναμική απόλυση. */
export function dismissalText(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy' | 'compline'): string {
  const f = ctx.feasts;
  const easterPeriod = ctx.offset >= 0 && ctx.offset <= 38;
  let start =
    f.main?.dismissalStart ??
    f.afterfeast?.feast.dismissalStart ??
    (ctx.isSunday || easterPeriod ? 'Ο αναστάς εκ νεκρών, Χριστός ο αληθινός Θεός ημών' : 'Χριστός ο αληθινός Θεός ημών');
  if (service === 'compline') start = 'Χριστός ο αληθινός Θεός ημών';

  // Κείμενο και στίξη όπως στο GOA Digital Chant Stand (dcs.goarch.org).
  const head =
    `${start}, ταις πρεσβείαις της παναχράντου και παναμώμου αγίας αυτού Μητρός, δυνάμει του τιμίου και ζωοποιού Σταυρού, ` +
    'προστασίαις των τιμίων επουρανίων δυνάμεων ασωμάτων, ικεσίαις του τιμίου, ενδόξου, προφήτου, προδρόμου και βαπτιστού Ιωάννου, ' +
    'των αγίων ενδόξων και πανευφήμων αποστόλων, των αγίων ενδόξων και καλλινίκων μαρτύρων';
  const parts = [head, 'των οσίων και θεοφόρων πατέρων ημών'];
  const day = [f.saint, f.movable, f.special].find((x) => x && x.genitive) ?? null;
  const cf = ctx.churchFeast;
  if (cf && cf.genitive && cf.genitive !== day?.genitive) parts.push(cf.genitive);
  const cf2 = ctx.churchFeast2;
  if (cf2 && cf2.genitive && cf2.genitive !== day?.genitive && cf2.genitive !== cf?.genitive) parts.push(cf2.genitive);
  // Οι Άγιοι των κοντινών μονών που επέλεξε ο χρήστης για τον ναό του, μετά τον Άγιο του ναού (τοπική πρακτική). Όχι ξανά
  // αν είναι ήδη ο Άγιος του ναού ή της ημέρας.
  for (const g of ctx.localSaints) if (g !== cf?.genitive && g !== day?.genitive) parts.push(g);
  if (service === 'liturgy' && day?.genitive !== CHRYSOSTOM) parts.push(CHRYSOSTOM);
  let text = `${parts.join('· ')}· των αγίων και δικαίων θεοπατόρων Ιωακείμ και Άννης, `;
  // Οι Άγιοι της ημέρας όπως στην απόλυση του DCS (για τις ημέρες που καλύπτει)· αλλιώς από τη δική μας βάση.
  const dcsSaints = DISMISSAL_SAINTS[isoDate(ctx.date)];
  if (dcsSaints !== undefined) text += dcsSaints;
  else if (day?.genitive) text += `${day.genitive}, ${relativePronoun(day.genitive)} και την μνήμην επιτελούμεν· `;
  return `${text}και πάντων των αγίων, ελεήσαι και σώσαι ημάς, ως αγαθός και φιλάνθρωπος και ελεήμων Θεός.`;
}

export function dismissalBlocks(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy' | 'compline'): Block[] {
  const out: Block[] = [
    v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(ctx, service), { role: 'I' }),
    // Όπως στο DCS: στη Λειτουργία ο χορός «Τον ευλογούντα και αγιάζοντα ημάς…».
    ...(service === 'liturgy' ? [t('Τον ευλογούντα και αγιάζοντα ημάς, Κύριε, φύλαττε εις πολλά έτη.', 'X')] : []),
    t('Δι᾽ ευχών των αγίων πατέρων ημών, Κύριε Ιησού Χριστέ ο Θεός, ελέησον ημάς.', 'I'),
    t('Αμήν.', 'X'),
  ];
  if (ctx.offset >= 0 && ctx.offset <= 38) {
    out.push(t('Χριστός ανέστη!', 'I'), t('Αληθώς ανέστη! (τρις)', 'L'));
  }
  return out;
}

// ───────────── Θεία Λειτουργία: μεταβλητά ─────────────

export function communionHymnBlock(ctx: DayContext): VariableBlock {
  const f = ctx.feasts;
  const own = f.main?.communionHymn ?? f.afterfeast?.feast.communionHymn;
  if (own) {
    const src = f.main?.communionHymn ? f.main : f.afterfeast!.feast;
    return v('Κοινωνικόν της εορτής', feastRef(src, ctx, 'Κοινωνικόν'), own);
  }
  if (ctx.isSunday) return v('Κοινωνικόν της Κυριακής', ref('Ιερατικόν', 'Κοινωνικά', 'Κυριακής'), COMMUNION_HYMN_SUNDAY);
  const saint = f.saint;
  if (saint && rankValue(saint) >= RANK_ORDER.doxology) {
    const text = saint.communionHymn ?? COMMUNION_HYMN_CATEGORY[saint.category];
    if (text) return v('Κοινωνικόν του Αγίου', ref('Ιερατικόν', 'Κοινωνικά', 'κατά την κατηγορία του Αγίου'), text);
  }
  return v(
    'Κοινωνικόν της ημέρας',
    ref('Ιερατικόν', 'Κοινωνικά', 'της εβδομάδος'),
    COMMUNION_HYMN_WEEKDAY[ctx.weekday] ?? COMMUNION_HYMN_SUNDAY,
  );
}

/** «Άξιόν εστιν» ή μεγαλυνάριο/ειρμός της εορτής. */
export function megalynarionBlock(ctx: DayContext): Block {
  const f = ctx.feasts;
  const feast = f.main && (f.main.rank === 'despotic' || f.main.rank === 'theometoric') ? f.main : (f.afterfeast?.feast ?? null);
  if (inBright(ctx) || (ctx.offset > 6 && ctx.offset <= 38)) {
    const pascha = f.main?.id === 'm-pascha' ? f.main : f.afterfeast?.feast;
    if (pascha?.megalynarion && pascha.id === 'm-pascha') {
      return v('Αντί του «Άξιόν εστιν»', ref('Πεντηκοστάριον', 'Κυριακή του Πάσχα', 'Ο Άγγελος εβόα'), pascha.megalynarion);
    }
  }
  if (feast?.megalynarion) return v('Αντί του «Άξιόν εστιν»', feastRef(feast, ctx, 'Ειρμός θ΄ ωδής'), feast.megalynarion);
  // «Εις το, Εξαιρέτως» όπως το τυπώνει το βιβλίο της εορτής (μεγαλυνάριο και ειρμός).
  const bookItIsTrulyRight = feast ? feastTexts(feast, ctx)?.liturgy?.itIsTrulyRight : undefined;
  if (feast && bookItIsTrulyRight) return v('Αντί του «Άξιόν εστιν»', feastRef(feast, ctx, 'Θεία Λειτουργία', 'Εις το, Εξαιρέτως'), bookItIsTrulyRight);
  if (feast && (feast.rank === 'despotic' || feast.rank === 'theometoric')) {
    // Ο ειρμός της θ΄ ωδής του κανόνα της εορτής (σε εισαγωγικά «…» ή με την ετικέτα «Ο Ειρμός»).
    const h = feastTexts(feast, ctx)
      ?.matins?.canon?.find((o) => o.ode === 9)
      ?.hymns.find((x) => /^«/.test(x.text) || /Ειρμός/.test(x.label ?? ''));
    const heirmos = h?.text.replace(/^«\s*/, '').replace(/\s*»\s*/, ' ').trim();
    return v('Αντί του «Άξιόν εστιν»', feastRef(feast, ctx, 'Ειρμός θ΄ ωδής της εορτής'), heirmos);
  }
  return t(IT_IS_TRULY_RIGHT_LITURGY, 'X');
}

export function trisagionKind(ctx: DayContext): 'normal' | 'baptized' | 'cross' {
  if (inBright(ctx)) return 'baptized';
  return ctx.feasts.main?.trisagion ?? ctx.feasts.movable?.trisagion ?? ctx.feasts.saint?.trisagion ?? 'normal';
}

export function prokeimenonPick(ctx: DayContext): { pk: Prokeimenon | null; ref: Ref } {
  const f = ctx.feasts;
  if (f.main?.prokeimenon) return { pk: f.main.prokeimenon, ref: feastRef(f.main, ctx, 'Προκείμενον Αποστόλου') };
  if (inBright(ctx)) return { pk: null, ref: ref('Πεντηκοστάριον', ctx.lection, 'Προκείμενον') };
  if (ctx.isSunday && ctx.tone) {
    return { pk: { ...OCTOECHOS[ctx.tone]!.prokeimenonLiturgy, tone: ctx.tone }, ref: octoechosRef(ctx.tone, 'Προκείμενον Αποστόλου') };
  }
  const s = f.saint;
  if (s && rankValue(s) >= RANK_ORDER.doxology) {
    const pk = s.prokeimenon ?? PROKEIMENON_CATEGORY[s.category] ?? null;
    if (pk) return { pk, ref: feastRef(s, ctx, 'Προκείμενον Αποστόλου') };
  }
  const daily = PROKEIMENON_WEEKDAY[ctx.weekday];
  if (daily && daily.text) return { pk: daily, ref: ref('Αποστολοευαγγέλιον', 'Προκείμενα της εβδομάδος') };
  return { pk: null, ref: ref('Αποστολοευαγγέλιον', ctx.lection, 'Προκείμενον') };
}

export function prokeimenonText(pk: Prokeimenon): string {
  return pk.verse ? `${pk.text}\nΣτίχ. ${pk.verse}` : pk.text;
}

/** Αναγνώσματα Λειτουργίας: η πηγή με τις περισσότερες πληροφορίες. */
export function liturgyReadings(ctx: DayContext): { apostle?: string; gospel?: string; source: string } {
  const f = ctx.feasts;
  const candidates: (Feast | null)[] = [f.main, f.special, f.movable];
  if (!ctx.isSunday && f.saint && rankValue(f.saint) >= RANK_ORDER.doxology) candidates.push(f.saint);
  for (const c of candidates) {
    if (c?.readings?.apostle || c?.readings?.gospel) {
      return { apostle: c.readings.apostle, gospel: c.readings.gospel, source: shortName(c) };
    }
  }
  return { source: ctx.lection };
}
