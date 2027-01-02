import { otherSaintLabel } from './church';
import { DISMISSAL_MEMORY, DISMISSAL_SAINTS } from '../data/dismissal-saints';
import { patronDay } from '../data/patron';
import { DAY_TEXTS } from '../data/days';
import { isoDate } from '../lib/route';
import type { Block, Feast, Hymn, Ref, VariableBlock } from '../data/types';
import { GLORY, BOTH_NOW, t, v } from '../data/build';
import { OCTOECHOS } from '../data/octoechos';
import { CHRIST_IS_RISEN } from '../data/movable';
import { IT_IS_TRULY_RIGHT_LITURGY, PROTECTION, REJOICE_THEOTOKOS } from '../data/horologion';
import {
  DAILY_APOLYTIKIA,
  COMMUNION_HYMN_CATEGORY,
  COMMUNION_HYMN_SUNDAY,
  COMMUNION_HYMN_WEEKDAY,
} from '../data/common';
import { asTone, isGreatFeast, rankValue, RANK_ORDER, toneName } from '../calendar';
import { feastRef, menaionRef, octoechosRef, ref, shortName, type DayContext } from './context';
import { loose, looseEquals, looseStarts, unaccented } from '../lib/greek';

/** Απολυτίκιο/κοντάκιο μιας εορτής (από τις δικές μας εγγραφές). */
/**
 * Το απολυτίκιο ή το κοντάκιο μιας εορτής χωρίς κείμενο στο Μηναίο μας (π.χ. ο δεύτερος Άγιος του ναού, άλλη ημέρα): από
 * την ημέρα της εορτής στο αρχικό κείμενο (Όρθρος: «Θεός Κύριος» και κοντάκιο μετά την γ΄ ωδή).
 */
function fromFeastDay(f: Feast, kind: 'apolytikion' | 'kontakion', ctx: DayContext): Hymn {
  const mmdd = /^\d\d-\d\d/.exec(f.id)?.[0];
  if (!mmdd) return {};
  // (Ζητείται η ίδια η ημέρα, όχι αναζήτηση στα φορτωμένα: τα κείμενα φορτώνονται ανά μήνα, και μόλις έρθει ο μήνας η
  // εφαρμογή ξαναχτίζει. Το έτος της ημέρας και τα διπλανά, όποιο καλύπτει το αρχικό κείμενο.)
  const y = ctx.date.getFullYear();
  const day = [y, y + 1, y - 1].map((yy) => DAY_TEXTS[`${yy}-${mmdd}`]).find(Boolean);
  const parts = day?.matins?.full ?? [];
  const pick =
    kind === 'apolytikion'
      ? parts.find((p) => p.section === 'god-is-the-lord')?.items.find((x) => x.kind === 'hymn' && /^Απολυτίκιον/.test(x.label ?? '') && !/Προεόρτ|Θεοτοκίον/.test(x.label ?? ''))
      : parts.flatMap((p) => p.items).find((x) => x.kind === 'hymn' && /^Κοντάκιον/.test(x.label ?? '') && !/Προεόρτ/.test(x.label ?? ''));
  return pick?.text ? { text: pick.text } : {};
}

function apolOf(f: Feast, ctx: DayContext): Hymn {
  return f.apolytikion?.text ? { ...f.apolytikion } : fromFeastDay(f, 'apolytikion', ctx);
}
const kontOf = (f: Feast, ctx: DayContext): Hymn => (f.kontakion?.text ? { ...f.kontakion } : fromFeastDay(f, 'kontakion', ctx));

interface HymnPick {
  label: string;
  hymn: Hymn;
  ref: Ref;
  /** Ποια πηγή επιλέχθηκε (για tests). */
  source: 'resurrection' | 'afterfeast' | 'feast' | 'movable' | 'special' | 'saint' | 'church' | 'forefeast' | 'daily' | 'theotokos' | 'prostasia' | 'pascha';
}

function hymnBlock(p: HymnPick): VariableBlock {
  // Απολυτίκιο: ψάλλεται (χορός), όπως οι ύμνοι του αρχικού κειμένου.
  const extra: Partial<VariableBlock> = { role: 'X' };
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
        text: 'Ἀπεγράφετό ποτε σὺν τῷ πρεσβύτῃ Ἰωσήφ, ὡς ἐκ σπέρματος Δαυΐδ, ἐν Βηθλεὲμ ἡ Μαριάμ, κυοφοροῦσα τὴν ἄσπορον κυοφορίαν. Ἐπέστη δὲ καιρὸς ὁ τῆς γεννήσεως, καὶ τόπος ἦν οὐδεὶς τῷ καταλύματι· ἀλλ᾽ ὡς τερπνὸν παλάτιον τὸ Σπήλαιον τῇ Βασιλίδι ἐδείκνυτο. Χριστὸς γεννᾶται, τὴν πρὶν πεσοῦσαν ἀναστήσων εἰκόνα.',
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
  const sundaySkip = false;
  if (f.saint && f.saint.apolytikion && !sundaySkip) {
    picks.push({ label: 'Απολυτίκιον του Αγίου', hymn: apolOf(f.saint, ctx), ref: feastRef(f.saint, ctx, 'Απολυτίκιον'), source: 'saint' });
  }
  // Απλή ημέρα του Μηναίου (χωρίς εορτή): τα απολυτίκια όλων των Αγίων της, με τον ήχο τους (π.χ. 4 Δεκ. της Αγίας
  // Βαρβάρας ΚΑΙ του Οσίου Ιωάννου), όπως στις ενορίες.
  const plainDay = !f.main && !f.special && !f.afterfeast && !f.nativityForefeastApolytikion && ctx.period === 'ordinary';
  if (plainDay && !sundaySkip) {
    const all: { label?: string; tone?: number; text: string }[] = [];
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
    // εβδομάδος (μόνο το πρώτο, π.χ. την Πέμπτη των Αποστόλων), μετά του Αγίου. (Οδηγία φυλλάδας: «Όταν δεν
    // δοξολογείται ο άγιος της ημέρας… λέω το απολυτίκιο του εβδομαδιαίου κύκλου».)
    const daily = DAILY_APOLYTIKIA[ctx.weekday]?.[0];
    if (service !== 'liturgy' && daily && !ctx.isSunday && !ctx.festal && picks.some((p) => p.source === 'saint')) {
      picks.unshift({
        label: `Απολυτίκιον ${daily.label}`,
        hymn: { tone: daily.tone, text: daily.text },
        ref: ref('Ωρολόγιον', 'Απολυτίκια της εβδομάδος', daily.label),
        source: 'daily',
      });
    }
  }
  // Το απολυτίκιο του Ναού μόνο στη Λειτουργία, όπου το γράφει το αρχικό κείμενο («Ψάλλεται το Απολυτίκιον του Ναού»). Στον
  // Εσπερινό και τον Όρθρο το αρχικό κείμενο δεν το έχει ποτέ.
  const cf = service === 'liturgy' ? ctx.churchFeast : undefined;
  if (cf && cf !== f.main && cf !== f.saint && cf !== f.afterfeast?.feast && cf !== f.movable) {
    picks.push({ label: 'Απολυτίκιον του Ναού', hymn: apolOf(cf, ctx), ref: feastRef(cf, ctx, 'Απολυτίκιον'), source: 'church' });
  }
  // Ναός με περισσότερους Αγίους: και των άλλων, μετά του πρώτου (όχι αν είναι ήδη Άγιος ή εορτή της ημέρας). (Ενορία, 8/12/2026:
  // μετά του Αγίου Παντελεήμονος του Ναού, του Αγίου Νεκταρίου.)
  for (const [i, x] of (service === 'liturgy' ? ctx.otherChurchFeasts : []).entries()) {
    if (x === f.main || x === f.saint || x === f.afterfeast?.feast || x === f.movable) continue;
    picks.push({ label: `Απολυτίκιον του Ναού ${otherSaintLabel(i)}`, hymn: apolOf(x, ctx), ref: feastRef(x, ctx, 'Απολυτίκιον'), source: 'church' });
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
  // (οδηγία φυλλάδας: «Επειδή μη εορτάσιμη, λέγε το ομόηχο Θεοτοκίο του εβδομαδιαίου κύκλου»).
  const dailyText: string | undefined = undefined;
  // Εορτάσιμη καθημερινή: τα θεοτοκία των απολυτικίων του Ωρολογίου, που είναι του Σαββάτου στην Οκτώηχο (στον β΄ ήχο
  // «Πάντα υπέρ έννοιαν», όχι το αναστάσιμο «Υπερευλογημένη»· φυλλάδα 26 Σεπτ. 2026).
  const festalText: string | undefined = undefined;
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
  if (service === 'liturgy' && !ctx.church && !alone) hymns.push(v('Απολυτίκιον του Ναού', ref('Μηναίον', 'Εορτή του Ναού', 'Απολυτίκιον'), undefined, { needsChurch: true }));
  if (alone) {
    out.push(...hymns, t('(τρίς)', 'X'));
    return out;
  }
  if (service === 'liturgy') return [...out, ...hymns];
  // Προεόρτια/μεθέορτα με άλλα απολυτίκια: στο «Και νυν» το της εορτής, αντί θεοτοκίου. Την Κυριακή μόνο εκεί
  // (αναστάσιμο, Δόξα του Αγίου, Και νυν της εορτής), τις καθημερινές και πρώτο (της εορτής, Δόξα του Αγίου, Και νυν
  // της εορτής). Όπως στις φυλλάδες: 22 και 25 Νοε., 1 Φεβρ., 10 Μαΐου 2026· και το Μηναίο, 20 Δεκ.: «Το Προεόρτιον πάλιν».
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
  // Με δύο ή περισσότερα της ημέρας: «Δόξα» πριν από το τελευταίο, «Και νυν» πριν από το θεοτοκίο (όπως στις φυλλάδες).
  // Με ένα: μαζί. (Του Ναού, που οι φυλλάδες δε δείχνουν, μένει στη θέση του: τελευταίο, πριν από το «Και νυν».)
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
        text: 'Ἡ Παρθένος σήμερον, τὸν προαιώνιον Λόγον, ἐν Σπηλαίῳ ἔρχεται, ἀποτεκεῖν ἀποῤῥήτως. Χόρευε, ἡ οἰκουμένη ἀκουτισθεῖσα, δόξασον, μετὰ Ἀγγέλων καὶ τῶν Ποιμένων, βουληθέντα ἐποφθῆναι, Παιδίον νέον, τὸν πρὸ αἰώνων Θεόν.',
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
  if (looseStarts(genitive, 'των ') || loose(/ και (του|της|των) /).test(genitive)) return 'ὧν';
  if (looseStarts(genitive, 'της ')) return 'ἧς';
  return 'οὗ';
}

/** Τίτλοι (όχι ονόματα) στη γενική των Αγίων. */
const TITLES = new Set(['Αγιου', 'Αγιων', 'Αγιας', 'Οσιου', 'Οσιων', 'Οσιας', 'Πατρος', 'Μαρτυρος', 'Μαρτυρων', 'Μεγαλομαρτυρος', 'Ιερομαρτυρος', 'Οσιομαρτυρος', 'Προφητου', 'Αποστολου', 'Αρχιεπισκοπου', 'Επισκοπου', 'Πατριαρχου', 'Θεοτοκου', 'Υπεραγιας']);

const RISEN = 'Ὁ ἀναστὰς ἐκ νεκρῶν, Χριστὸς ὁ ἀληθινὸς Θεὸς ἡμῶν';
const CHRIST = 'Χριστὸς ὁ ἀληθινὸς Θεὸς ἡμῶν';
/** Κυριακή μετά την Ανάληψη (των Αγίων Πατέρων): το «Ο αναστάς» προηγείται, όπως στις φυλλάδες. */
const RISEN_ASCENDED =
  'Ὁ ἀναστὰς ἐκ νεκρῶν καὶ ἐν δόξῃ ἀναληφθεὶς ἀφ᾽ ἡμῶν εἰς τοὺς οὐρανούς, καὶ ἐν δεξιᾷ καθίσας τοῦ Θεοῦ καὶ Πατρός, Χριστὸς ὁ ἀληθινὸς Θεὸς ἡμῶν';
/** Εορτές που, όταν πέσουν Κυριακή, αφήνουν έξω τα αναστάσιμα: η απόλυση μένει μόνο της εορτής. */
const DESPOTIC = new Set(['12-25', '01-06', '08-06']);

/**
 * Η αρχή της απόλυσης της εορτής· την Κυριακή (στα μεθέορτα, και στην Περιτομή, την Υπαπαντή και τον Ευαγγελισμό που πέφτουν
 * Κυριακή) με το «καὶ ἀναστὰς ἐκ νεκρῶν» (Δίπτυχα 2026, 27/12· φυλλάδες 2010–2023).
 */
function festalStartOf(ctx: DayContext): string | undefined {
  const own = ctx.feasts.main?.dismissalStart;
  const start = own ?? ctx.feasts.afterfeast?.feast.dismissalStart;
  if (!start || !ctx.isSunday) return start;
  if (ctx.offset === 42) return RISEN_ASCENDED;
  // (Βαΐων, Πάσχα, Πεντηκοστή: έχουν τη δική τους.)
  if (own && (ctx.feasts.main === ctx.feasts.movable || DESPOTIC.has(isoDate(ctx.date).slice(5)))) return start;
  return start.replace(`, ${CHRIST}`, `, καὶ ἀναστὰς ἐκ νεκρῶν, ${CHRIST}`);
}
const CHRYSOSTOM = 'τοῦ ἐν ἁγίοις πατρὸς ἡμῶν Ἰωάννου, Ἀρχιεπισκόπου Κωνσταντινουπόλεως, τοῦ Χρυσοστόμου';

// Μεγάλη Εβδομάδα: η αρχή της απόλυσης κατά ακολουθία, όπως στις φυλλάδες της Εκκλησίας της Ελλάδος
// (2024, 28/4–3/5· Μ. Σάββατο: 2026).
const COMING = 'Ἐρχόμενος ὁ Κύριος ἐπὶ τὸ ἑκούσιον πάθος, διὰ τὴν ἡμῶν σωτηρίαν, Χριστὸς ὁ ἀληθινὸς Θεὸς ἡμῶν';
const WASHING =
  'Ὁ δι᾽ ὑπερβάλλουσαν ἀγαθότητα ὁδὸν ἀρίστην τὴν ταπείνωσιν ὑποδείξας, ἐν τῷ νίψαι τοὺς πόδας τῶν μαθητῶν, καὶ μέχρι σταυροῦ καὶ ταφῆς συγκαταβὰς ἡμῖν, Χριστὸς ὁ ἀληθινὸς Θεὸς ἡμῶν';
const SPITTING =
  'Ὁ ἐμπτυσμοὺς καὶ μάστιγας καὶ κολαφισμοὺς καὶ σταυρὸν καὶ θάνατον ὑπομείνας, διὰ τὴν τοῦ κόσμου σωτηρίαν, Χριστὸς ὁ ἀληθινὸς Θεὸς ἡμῶν';
const BURIAL =
  'Ὁ δι᾽ ἡμᾶς τοὺς ἀνθρώπους καὶ διὰ τὴν ἡμετέραν σωτηρίαν, τὰ φρικτὰ πάθη καὶ τὸν ζωοποιὸν σταυρὸν καὶ τὴν ἑκούσιον ταφὴν σαρκὶ καταδεξάμενος, Χριστὸς ὁ ἀληθινὸς Θεὸς ἡμῶν';

/**
 * Η ημέρα είναι η λειτουργική (ο Εσπερινός και το Απόδειπνο ψάλλονται την προηγούμενη εσπέρα): «Ερχόμενος ο Κύριος» από
 * την Κυριακή των Βαΐων εσπέρας ώς το Απόδειπνο της Μ. Τετάρτης (και στην Προηγιασμένη της Μ. Τετάρτης), οι Όρθροι της
 * Μ. Πέμπτης και της Μ. Παρασκευής με τη δική τους, ο Εσπερινός της Μ. Παρασκευής και ο Όρθρος του Μ. Σαββάτου «Ο δι᾽ ημάς».
 */
function holyWeekStart(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy' | 'compline'): string | null {
  const o = ctx.offset;
  if (service === 'matins') return o >= -6 && o <= -4 ? COMING : o === -3 ? WASHING : o === -2 ? SPITTING : o === -1 ? BURIAL : null;
  if (service === 'vespers') return o >= -6 && o <= -3 ? COMING : o === -1 ? BURIAL : null;
  if (service === 'compline') return o >= -6 && o <= -3 ? COMING : null;
  return null;
}

/** Δυναμική απόλυση· `festalStart`: η αρχή της εορτής, όπου τη δίνει η πηγή (π.χ. «Ο εν σπηλαίω γεννηθείς…»). */
export function dismissalText(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy' | 'compline', festalStart?: string): string {
  const f = ctx.feasts;
  const easterPeriod = ctx.offset >= 0 && ctx.offset <= 38;
  let start =
    festalStart ??
    holyWeekStart(ctx, service) ??
    festalStartOf(ctx) ??
    (ctx.isSunday || easterPeriod ? RISEN : CHRIST);
  // Απόδειπνο: χωρίς τα ειδικά των εορτών· «Ο αναστάς» μόνο το Σάββατο εσπέρας και την παραμονή του Σαββάτου του
  // Λαζάρου (όπως στο αρχικό κείμενο).
  if (service === 'compline') {
    start = holyWeekStart(ctx, service) ?? (ctx.isSunday || ctx.offset === -8 ? RISEN : CHRIST);
  }

  // Κείμενο και στίξη όπως στο αρχικό κείμενο.
  const head =
    `${start}, ταῖς πρεσβείαις τῆς παναχράντου καὶ παναμώμου ἁγίας αὐτοῦ Μητρός, δυνάμει τοῦ τιμίου καὶ ζωοποιοῦ Σταυροῦ, ` +
    'προστασίαις τῶν τιμίων ἐπουρανίων δυνάμεων ἀσωμάτων, ἱκεσίαις τοῦ τιμίου, ἐνδόξου, προφήτου, προδρόμου καὶ βαπτιστοῦ Ἰωάννου, ' +
    'τῶν ἁγίων ἐνδόξων καὶ πανευφήμων ἀποστόλων, τῶν ἁγίων ἐνδόξων καὶ καλλινίκων μαρτύρων';
  const parts = [head, 'τῶν ὁσίων καὶ θεοφόρων πατέρων ἡμῶν'];
  const day = [f.saint, f.movable, f.special].find((x) => x && x.genitive) ?? null;
  const cf = ctx.churchFeast;
  // Ο Άγιος του Ναού (από τις ρυθμίσεις)· χωρίς Ναό, ή με Ναό που δεν αναγνωρίζεται, όπως στα βιβλία: «του αγίου (του ναού)».
  if (cf?.genitive) {
    if (cf.genitive !== day?.genitive) parts.push(cf.genitive);
  } else parts.push('τοῦ ἁγίου (τοῦ ναοῦ)');
  for (const x of ctx.otherChurchFeasts) if (x.genitive && x.genitive !== day?.genitive && !parts.includes(x.genitive)) parts.push(x.genitive);
  if (service === 'liturgy' && !looseEquals(day?.genitive, CHRYSOSTOM)) parts.push(CHRYSOSTOM);
  let text = `${parts.join('· ')}· τῶν ἁγίων καὶ δικαίων θεοπατόρων Ἰωακεὶμ καὶ Ἄννης, `;
  // Οι Άγιοι της ημέρας όπως στην απόλυση του αρχικού κειμένου (για τις ημέρες που καλύπτει)· αλλιώς από τη δική μας βάση.
  // Όπου το αρχικό κείμενο δεν ονομάζει Άγιο, «του αγίου (της ημέρας), ου και την μνήμην επιτελούμεν» (φυλλάδες):
  // από τη δική μας βάση ή από τη μνήμη της ημέρας στο αρχικό κείμενο («Μνήμη του Οσίου…», ήδη σε γενική).
  // (Όπου ψάλλεται μόνο η ακολουθία του Αγίου του Ναού: εκείνος. src/data/patron.ts)
  const patron = service === 'matins' || service === 'liturgy' ? patronDay(isoDate(ctx.date), ctx.patron)?.genitive : undefined;
  const daySaints = DISMISSAL_SAINTS[isoDate(ctx.date)];
  const memory = DISMISSAL_MEMORY[isoDate(ctx.date)];
  // (Και οι δύο, όταν είναι άλλοι Άγιοι: π.χ. 17/12 ο Προφήτης Δανιήλ και οι τρεις Παίδες του αρχικού κειμένου και ο Άγιος Διονύσιος.)
  const names = (s: string) => (unaccented(s).match(/\p{Lu}\p{L}{3,}/gu) ?? []).filter((w) => !TITLES.has(w));
  const other = !!memory && !!day?.genitive && !names(day.genitive).some((w) => unaccented(memory).includes(w));
  const saints = patron ?? (other ? `${memory}, καὶ ${day!.genitive}` : (day?.genitive ?? memory));
  if (daySaints && !patron) text += daySaints;
  else if (saints) text += `${saints}, ${relativePronoun(saints)} καὶ τὴν μνήμην ἐπιτελοῦμεν· `;
  return `${text}καὶ πάντων τῶν ἁγίων, ἐλεήσαι καὶ σώσαι ἡμᾶς, ὡς ἀγαθὸς καὶ φιλάνθρωπος καὶ ἐλεήμων Θεός.`;
}

/** Διακαινήσιμος και Απόδοση του Πάσχα: το πασχαλινό τέλος των ακολουθιών (φυλλάδες, όλα τα έτη). */
export const paschalEnding = (ctx: DayContext) => inBright(ctx) || ctx.offset === 38;

export function dismissalBlocks(ctx: DayContext, service: 'vespers' | 'matins' | 'liturgy' | 'compline'): Block[] {
  // Μετά την απόλυση το «Χριστὸς ἀνέστη» τρις, «Δόξα τῇ αὐτοῦ τριημέρῳ ἐγέρσει» και, αντί του «Δι᾽ εὐχῶν», το «Χριστὸς
  // ἀνέστη» (φυλλάδες: «Καὶ ὁ ἱερεὺς ἀντὶ τοῦ Δι᾿ εὐχῶν κατακλείει διὰ τοῦ· Χριστὸς ἀνέστη»).
  if (paschalEnding(ctx) && service !== 'compline') {
    return [
      v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(ctx, service), { role: 'I' }),
      // (Όπως στο τέλος του Εσπερινού και του Όρθρου της Διακαινησίμου: τρεις φορές.)
      ...[1, 2, 3].flatMap(() => [t('Χριστὸς ἀνέστη.', 'I'), t('Ἀληθῶς ἀνέστη.', 'L')]),
      t('Δόξα τῇ αὐτοῦ τριημέρῳ ἐγέρσει.', 'I'),
      t('Προσκυνοῦμεν αὐτοῦ τὴν τριήμερον ἔγερσιν.', 'L'),
      t(CHRIST_IS_RISEN, 'I'),
      t('Ἀληθῶς ἀνέστη ὁ Κύριος.', 'L'),
    ];
  }
  const out: Block[] = [
    v('Απόλυσις', ref('Ιερατικόν', 'Απόλυσις', 'συντίθεται κατά την ημέρα'), dismissalText(ctx, service), { role: 'I' }),
    // Όπως στο αρχικό κείμενο: στη Λειτουργία ο χορός «Τον ευλογούντα και αγιάζοντα ημάς…».
    ...(service === 'liturgy' ? [t('Τὸν εὐλογοῦντα καὶ ἁγιάζοντα ἡμᾶς, Κύριε, φύλαττε εἰς πολλὰ ἔτη.', 'X')] : []),
    t('Δι᾽ εὐχῶν τῶν ἁγίων πατέρων ἡμῶν, Κύριε Ἰησοῦ Χριστέ, ὁ Θεὸς ἡμῶν, ἐλέησον καὶ σῶσον ἡμᾶς.', 'I'),
    t('Ἀμήν.', 'X'),
  ];
  if (ctx.offset >= 0 && ctx.offset <= 38) {
    out.push(t('Χριστὸς ἀνέστη!', 'I'), t('Ἀληθῶς ἀνέστη! (τρίς)', 'L'));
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
  return t(IT_IS_TRULY_RIGHT_LITURGY, 'X');
}

export function trisagionKind(ctx: DayContext): 'normal' | 'baptized' | 'cross' {
  if (inBright(ctx)) return 'baptized';
  return ctx.feasts.main?.trisagion ?? ctx.feasts.movable?.trisagion ?? ctx.feasts.saint?.trisagion ?? 'normal';
}
