import { NO_AXION_MATINS, NO_MAGNIFICAT } from '../data/dcs-days';
import { isoDate } from '../lib/route';
import { dcsBlocks, dcsDay, withChurch } from './dcs';
import type { DcsItem } from '../data/imported';
import type { Block, Section, Service, VariableBlock } from '../data/types';
import { GLORY, GLORY_BOTH_NOW, BOTH_NOW, r, t, v } from '../data/build';
import {
  AFTER_PSALM50_SUNDAY,
  SAVE_O_GOD_LITANY,
  IT_IS_TRULY_RIGHT,
  IT_IS_GOOD,
  LAUDS_START,
  LAUDS_SUNDAY_VERSES,
  LAUDS_VERSES,
  ALLELUIA_GLORY,
  DAY_OF_RESURRECTION_DOXASTIKON,
  HAVING_BEHELD_THE_RESURRECTION,
  RISEN_FROM_THE_TOMB,
  APOSTICHA_VERSES_MATINS,
  GLORY_TO_THE_HOLY,
  EKPH,
  EVLOGETARIA,
  SIX_PSALMS_START,
  GREAT_DOXOLOGY,
  MAGNIFICAT,
  MATINS_FINAL_EKPH,
  MATINS_KATHISMATA,
  MATINS_TROPARIA,
  PASCHA_STICHERA,
  PASCHA_VERSES,
  PSALM_102,
  PSALM_142_SIX_PSALMS,
  PSALM_19,
  PSALM_20,
  PSALM_3,
  PSALM_37,
  PSALM_50,
  PSALM_62,
  PSALM_87,
  HAVING_SLEPT_IN_THE_FLESH,
  TODAY_SALVATION,
  GOD_IS_THE_LORD,
  MOST_BLESSED,
  ferventLitany,
  endingBeforeDismissal,
  greatLitany,
  completionLitany,
  readDoxology,
  smallFerventLitany,
  smallLitany,
  trisagionPrayers,
} from '../data/horologion';
import { CHRIST_IS_RISEN } from '../data/movable';
import { ODES, type OdeNumber } from '../data/katavasias';
import { EOTHINA, OCTOECHOS } from '../data/octoechos';
import { asTone, eothinonLetter, eothinonName, greekNumeral, RANK_ORDER, rankValue, toneName, WEEKDAYS } from '../calendar';
import { lectionRef, matinsGospel } from './lectionary';
import { LECTIONARY } from '../data/imported';
import { feastRef, menaionRef, ref, seasonRef, shortName, type DayContext } from './context';
import { apolOf, apolytikiaBlocks, apolytikiaPicks, dismissalBlocks, kontakionBlock } from './hymns';
import { expandStichera, interleave, rubricVerses } from './stichera';
import { sundayOctoechos, triodionWithOctoechos, weekdayOctoechos } from './octoechos-texts';
import { laudsTexts, apostichaTexts, feastTexts, joined, menaionDay, odeHymns, seasonDay, texts, withRepeats } from './sources';
import { importedEothinon, joinHymns, kathismaText, octoechosSunday, octoechosWeekday, KATAVASIAS_TRIODION, psalmsText, menaionTexts, OCTOECHOS_APPENDIX, seasonTexts, type DayTexts } from '../data/imported';

const odeName = (n: OdeNumber) => `Ωδή ${greekNumeral(n)}`;

// Ο κανόνας της εορτής από τον οποίο είναι οι καταβασίες (οι ειρμοί του).
const KATAVASIA_SOURCE: Record<string, () => DayTexts | null> = {
  stavros: () => menaionTexts('09-14'),
  theofaneia: () => menaionTexts('01-06'),
  metamorfosi: () => menaionTexts('08-06'),
  koimisi: () => menaionTexts('08-15'),
  christougenna: () => menaionTexts('12-25'),
  analipsi: () => seasonTexts(39),
  pentikosti: () => seasonTexts(49),
};

/** Ο ειρμός μιας ωδής: ο ύμνος σε εισαγωγικά («…») ή με την ετικέτα «Ο Ειρμός». */
function heirmos(src: DayTexts | null, n: OdeNumber): string | undefined {
  const h = odeHymns(src?.matins?.canon, n)?.find((x) => /^«/.test(x.text) || /Ειρμός/.test(x.label ?? ''));
  return h?.text.replace(/^«\s*/, '').replace(/\s*»\s*/, ' ').trim();
}

function katavasiaBlock(ctx: DayContext, n: OdeNumber): Block {
  const k = ctx.katavasia;
  // Του Τριωδίου: «Υγράν διοδεύσας» (Ειρμολόγιο). Των εορτών: οι ειρμοί του κανόνα της εορτής.
  // Οι ημέρες του DCS: οι καταβασίες της ημέρας όπως στο DCS (το όνομα από την αρχή της α΄ ωδής).
  const dk = dcsDay(ctx)?.matins?.katavasia;
  if (dk?.[n]) return v(`Καταβασία ${greekNumeral(n)} ωδής · «${(dk['1'] ?? dk[n]).split(/[,·.]/)[0]}»`, { book: k.book, path: [odeName(n)] }, dk[n]);
  const text = k.odes[n] ?? (k.id === 'triodion' ? KATAVASIAS_TRIODION.odes[String(n)] : undefined) ?? heirmos(KATAVASIA_SOURCE[k.id]?.() ?? null, n);
  return v(`Καταβασία ${greekNumeral(n)} ωδής · «${k.name}»`, { book: k.book, path: [odeName(n)] }, text);
}

function canonsBlock(ctx: DayContext, n: OdeNumber): Block {
  const f = ctx.feasts;
  const parts: string[] = [];
  if (ctx.isSunday && ctx.tone && !ctx.despotic) parts.push('Αναστάσιμος και Θεοτοκίου (Οκτώηχος)');
  const src = f.main ?? f.afterfeast?.feast ?? f.movable ?? f.saint;
  if (src) parts.push(`${shortName(src)}`);
  else parts.push('του Αγίου της ημέρας (Μηναίον)');
  if (!ctx.isSunday && ctx.period === 'ordinary' && !ctx.festal) parts.unshift('της Οκτωήχου');
  const refBase = src ? feastRef(src, ctx, 'Όρθρος', 'Κανόνες', odeName(n)) : menaionRef(ctx, 'Όρθρος', 'Κανών', odeName(n));
  // Το κείμενο της Οκτωήχου για την ωδή (Κυριακή ή απλή καθημερινή).
  const oct = sundayOctoechos(ctx)?.matins.canon ?? (!ctx.festal ? weekdayOctoechos(ctx)?.matins.canon : undefined);
  // Τα κείμενα της ωδής από κάθε βιβλίο της ημέρας: Οκτώηχος, Τριώδιο/Πεντηκοστάριο, εορτή/Μηναίο.
  const season = seasonDay(ctx);
  const own = src ? feastTexts(src, ctx) : menaionDay(ctx);
  // Ημέρα του Τριωδίου/Πεντηκοσταρίου ως «εορτή» (π.χ. Καθαρά Δευτέρα): και ο κανόνας του Μηναίου της ημέρας
  // (τα διώδια/τριώδια του Τριωδίου έχουν μόνο λίγες ωδές).
  const withMenaion = own === season && !f.main && !!src && /^m-/.test(src.id) ? menaionDay(ctx) : null;
  const parts2 = [odeHymns(oct, n), own !== season ? odeHymns(season?.matins?.canon, n) : undefined, odeHymns(withMenaion?.matins?.canon, n), odeHymns(own?.matins?.canon, n)];
  const all = parts2.flatMap((p) => p ?? []);
  const extra: Partial<Omit<VariableBlock, 'kind' | 'label' | 'ref' | 'text'>> = { note: parts.join(' · ') };
  return v(`${odeName(n)} · Κανόνες`, odeHymns(oct, n) ? seasonRef(ctx, 'Όρθρος', 'Κανόνες', odeName(n)) : refBase, all.length ? joinHymns(all) : undefined, extra);
}

function sixPsalms(): Block[] {
  return [
    ...SIX_PSALMS_START.map((s) => t(s, 'An')),
    r('Ψαλμός 3'),
    ...PSALM_3.map((s) => t(s, 'An')),
    r('Ψαλμός 37'),
    ...PSALM_37.map((s) => t(s, 'An')),
    r('Ψαλμός 62'),
    ...PSALM_62.map((s) => t(s, 'An')),
    t(ALLELUIA_GLORY, 'An'),
    t('Κύριε, ελέησον. (τρις)', 'An'),
    t(GLORY_BOTH_NOW, 'An'),
    r('Ψαλμός 87'),
    ...PSALM_87.map((s) => t(s, 'An')),
    r('Ψαλμός 102'),
    ...PSALM_102.map((s) => t(s, 'An')),
    r('Ψαλμός 142'),
    ...PSALM_142_SIX_PSALMS.map((s) => t(s, 'An')),
    t(ALLELUIA_GLORY, 'An'),
  ];
}

function paschalMatins(ctx: DayContext): Service {
  const sections: Section[] = [];
  const verses: Block[] = [
    t('Δόξα τη αγία και ομοουσίω και ζωοποιώ και αδιαιρέτω Τριάδι πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
    t('Αμήν.', 'X'),
    t(`${CHRIST_IS_RISEN} (τρις)`, 'X'),
  ];
  for (const s of PASCHA_VERSES) verses.push(t(s, 'St'), t(CHRIST_IS_RISEN, 'X'));
  verses.push(t(GLORY, 'St'), t(CHRIST_IS_RISEN, 'X'), t(BOTH_NOW, 'St'), t(CHRIST_IS_RISEN, 'X'));
  sections.push({ id: 'start', title: 'Χριστός ανέστη', blocks: verses });
  sections.push({ id: 'peace-litany', title: 'Τα Ειρηνικά', blocks: greatLitany() });
  const canon: Block[] = [];
  for (const n of ODES) {
    canon.push(v(`${odeName(n)} · Κανών του Πάσχα`, ref('Πεντηκοστάριον', 'Κυριακή του Πάσχα', 'Κανών', odeName(n)), joined(odeHymns(seasonTexts(0)?.matins?.canon, n)), { note: 'Τροπάρια της ωδής' }));
    canon.push(katavasiaBlock(ctx, n));
    canon.push(t(`${CHRIST_IS_RISEN} (τρις)`, 'X'));
    if (n === 3) {
      canon.push(
        v('Υπακοή', ref('Πεντηκοστάριον', 'Κυριακή του Πάσχα', 'Υπακοή'),
          'Προλαβούσαι τον όρθρον αι περί Μαριάμ, και ευρούσαι τον λίθον αποκυλισθέντα του μνήματος, ήκουον εκ του Αγγέλου· Τον εν φωτί αϊδίω υπάρχοντα, μετά νεκρών τι ζητείτε ως άνθρωπον; βλέπετε τα εντάφια σπάργανα· δράμετε, και τω κόσμω κηρύξατε, ως ηγέρθη ο Κύριος, θανατώσας τον θάνατον· ότι υπάρχει Θεού Υιός, του σώζοντος το γένος των ανθρώπων.',
          { tone: 'Ήχος δ΄' }),
      );
    }
    if (n === 6) {
      canon.push(...smallLitany(EKPH.kingOfPeace));
      canon.push(kontakionBlock(ctx));
      canon.push(t(`${HAVING_BEHELD_THE_RESURRECTION} (τρις)`, 'X'));
    }
    if (n === 9) canon.push(...smallLitany(EKPH.praiseYou));
  }
  sections.push({ id: 'canon', title: 'Κανών του Πάσχα', blocks: canon });
  sections.push({
    id: 'exaposteilaria',
    title: 'Εξαποστειλάριον',
    blocks: [v('Εξαποστειλάριον του Πάσχα', ref('Πεντηκοστάριον', 'Κυριακή του Πάσχα', 'Εξαποστειλάριον'), HAVING_SLEPT_IN_THE_FLESH, { note: '(τρις)' })],
  });
  const lauds: Block[] = [r('Αίνοι (Ψαλμοί 148–150)'), ...LAUDS_START.map((s) => t(s, 'X'))];
  lauds.push(v('Στιχηρά των Αίνων', ref('Πεντηκοστάριον', 'Κυριακή του Πάσχα', 'Αίνοι'), octoechosSunday(1)?.matins.lauds.slice(0, 4).join('\n') || undefined, { note: 'Στιχηρά αναστάσιμα του α΄ ήχου.' }));
  PASCHA_VERSES.forEach((s, i) => {
    lauds.push(t(s, 'St'), t(PASCHA_STICHERA[i] ?? '', 'X'));
  });
  lauds.push(t(GLORY_BOTH_NOW, 'X'), t(DAY_OF_RESURRECTION_DOXASTIKON, 'X'), t(`${CHRIST_IS_RISEN} (τρις)`, 'X'));
  sections.push({ id: 'lauds', title: 'Αίνοι · Στιχηρά του Πάσχα', blocks: lauds });
  sections.push({
    id: 'catechetical-homily',
    title: 'Κατηχητικός λόγος',
    blocks: [v('Κατηχητικός λόγος του Ιωάννου του Χρυσοστόμου', ref('Πεντηκοστάριον', 'Κυριακή του Πάσχα', 'Κατηχητικός λόγος'), seasonTexts(0)?.matins?.catechetical)],
  });
  sections.push({
    id: 'dismissal',
    title: 'Η Εκτενής · Απόλυσις',
    blocks: [...ferventLitany(), ...completionLitany('εωθινήν', EKPH.godOfMercy, MATINS_FINAL_EKPH), ...dismissalBlocks(ctx, 'matins')],
  });
  return {
    id: 'matins',
    title: 'Όρθρος του Πάσχα',
    fixedBook: 'Πεντηκοστάριον',
    sections,
    notes: [
      ctx.offset === 0
        ? 'Ο Όρθρος του Πάσχα. Ψάλλεται όμοια όλη τη Διακαινήσιμο εβδομάδα.'
        : 'Διακαινήσιμος: ο Όρθρος ψάλλεται όπως την Κυριακή του Πάσχα.',
    ],
  };
}

export function buildMatins(ctx: DayContext): Service {
  if (ctx.offset >= 0 && ctx.offset <= 6) return paschalMatins(ctx);

  const f = ctx.feasts;
  const sunday = ctx.isSunday && !!ctx.tone && !ctx.despotic;
  const greatDoxology = ctx.isSunday || ctx.festal;
  const sections: Section[] = [];
  const notes: string[] = [];
  if (ctx.period === 'holyweek') notes.push('Μεγάλη Εβδομάδα: ο Όρθρος τελείται κατά το Τριώδιο. Φαίνεται το γενικό σχήμα.');
  if (ctx.offset === -53 || ctx.offset === -51) notes.push('Τετάρτη και Παρασκευή της Τυρινής: αντί του «Θεός Κύριος» ψάλλεται το «Αλληλούϊα» (όπως στη Σαρακοστή).');
  if (ctx.period === 'lent' && !ctx.isSunday) notes.push('Μεγάλη Τεσσαρακοστή: αντί του «Θεός Κύριος» ψάλλεται το «Αλληλούϊα» και τα τριαδικά (Τριώδιο).');

  // 1. Αρχή
  sections.push({
    id: 'start',
    title: 'Αρχή του Όρθρου',
    blocks: [
      t('Ευλογητός ο Θεός ημών πάντοτε, νυν και αεί και εις τους αιώνας των αιώνων.', 'I'),
      t('Αμήν.', 'An'),
      ...trisagionPrayers(),
    ],
  });
  // Βασιλικοί ψαλμοί (19, 20): όπως τους τυπώνει το Ωρολόγιο στην αρχή του Όρθρου.
  sections.push({
    id: 'royal-psalms',
    title: 'Βασιλικοί ψαλμοί (19, 20)',
    blocks: [
      r('Ψαλμός 19'),
      ...PSALM_19.map((s) => t(s, 'An')),
      r('Ψαλμός 20'),
      ...PSALM_20.map((s) => t(s, 'An')),
      t(GLORY_BOTH_NOW, 'An'),
      ...trisagionPrayers(),
    ],
  });
  sections.push({
    id: 'troparia',
    title: 'Τροπάρια · Η Εκτενής',
    blocks: [...MATINS_TROPARIA, ...smallFerventLitany(), t(GLORY_TO_THE_HOLY, 'I'), t('Αμήν.', 'An')],
  });

  // 2. Εξάψαλμος
  sections.push({ id: 'six-psalms', title: 'Εξάψαλμος', blocks: sixPsalms() });

  // 3. Ειρηνικά
  sections.push({ id: 'peace-litany', title: 'Τα Ειρηνικά', blocks: greatLitany() });

  // 4. Θεός Κύριος
  const tk: Block[] = [];
  // Το κείμενο (εφύμνιο και στίχοι) είναι του Ωρολογίου. Ψάλλεται στον ήχο του πρώτου απολυτικίου που ακολουθεί
  // (την Κυριακή του αναστάσιμου, δηλαδή στον ήχο της εβδομάδας).
  const tone = ctx.tone;
  const firstApol = apolytikiaPicks(ctx, 'matins')[0]?.hymn.tone;
  tk.push(
    v('Θεός Κύριος', ref('Ωρολόγιον', 'Θεός Κύριος'), GOD_IS_THE_LORD.refrain, {
      tone: firstApol ? toneName(asTone(firstApol)) : undefined,
    }),
  );
  GOD_IS_THE_LORD.verses.forEach((s) => tk.push(t(s, 'St'), t(GOD_IS_THE_LORD.refrain, 'X')));
  // Οι ημέρες του DCS: τα απολυτίκια όπως στο DCS (με το απολυτίκιο του ναού).
  const dcs = dcsDay(ctx)?.matins;
  tk.push(...(dcs?.godIsTheLord?.length ? withChurch(dcsBlocks(dcs.godIsTheLord, 'Όρθρος', 'Απολυτίκιον'), ctx, 'matins') : apolytikiaBlocks(ctx, 'matins')));
  sections.push({ id: 'god-is-the-lord', title: 'Θεός Κύριος · Απολυτίκια', blocks: tk });

  // 5. Στιχολογία
  const kath = MATINS_KATHISMATA[ctx.weekday] ?? [];
  const st: Block[] = [];
  kath.forEach((k, i) => {
    st.push(v(`Στιχολογία · ${k}`, ref('Ψαλτήριον', k), kathismaText(k)));
    // Όπως στο DCS: μικρή συναπτή μόνο μετά την πρώτη στιχολογία.
    if (i === 0) st.push(...smallLitany(EKPH.dominion));
    const kSrc = sunday ? seasonRef(ctx, 'Όρθρος', `Καθίσματα μετά την ${greekNumeral(i + 1)} στιχολογία`) : seasonRef(ctx, WEEKDAYS[ctx.weekday] ?? '', 'Όρθρος', `Καθίσματα ${greekNumeral(i + 1)}`);
    // Οκτώηχος (Κυριακή ή απλή καθημερινή). Στις εορτές του Μηναίου/της εορτής. Αλλιώς της περιόδου.
    const kSrcFeast = f.main ?? f.afterfeast?.feast ?? f.saint;
    const kOwn = ctx.festal ? (kSrcFeast ? feastTexts(kSrcFeast, ctx) : menaionDay(ctx))?.matins?.kathismata?.[i] : undefined;
    const kOct =
      (sunday ? (sundayOctoechos(ctx) ?? (tone ? octoechosSunday(tone) : null))?.matins.kathismata[i] : !ctx.festal ? weekdayOctoechos(ctx)?.matins.kathismata[i] : undefined) ??
      kOwn ??
      seasonDay(ctx)?.matins?.kathismata?.[i] ??
      // Όταν ούτε το Μηναίο ούτε η περίοδος δίνουν: της Οκτωήχου του ήχου της εβδομάδας.
      (!sunday && tone ? octoechosWeekday(tone, ctx.weekday)?.matins.kathismata[i] : undefined);
    // Μ. Εβδομάδα: μόνο όσα καθίσματα τυπώνει το Τριώδιο (π.χ. η Μ. Πέμπτη δεν έχει).
    const noneInBook = holyWeekWeekday(ctx) && !kOct && Array.isArray(seasonDay(ctx)?.matins?.kathismata) && !seasonDay(ctx)?.matins?.kathismata?.length;
    // (Μετά την τελευταία στιχολογία και όσα καθίσματα του DCS περισσεύουν, π.χ. το Γ΄ της Οκτωήχου.)
    if (dcs?.kathismata) for (const k of i === kath.length - 1 ? dcs.kathismata.slice(i) : [dcs.kathismata[i] ?? []]) st.push(...dcsBlocks(k, 'Όρθρος', `Καθίσματα μετά την ${greekNumeral(i + 1)} στιχολογία`));
    else if (!noneInBook) st.push(v(`Καθίσματα μετά την ${greekNumeral(i + 1)} στιχολογία`, kSrc, kOct ? joinHymns(kOct) : undefined));
  });
  if (rankValue(f.main ?? f.saint) >= RANK_ORDER.polyeleos) {
    st.push(v('Πολυέλεος', ref('Ψαλτήριον', 'Ψαλμοί 134–135 («Δούλοι, Κύριον»)'), psalmsText([134, 135]), { note: 'Στις εορτές με πολυέλεο.' }));
  }
  sections.push({ id: 'psalter-reading', title: 'Στιχολογία · Καθίσματα', blocks: st });

  // 6. Κυριακή: Ευλογητάρια, Υπακοή, Αναβαθμοί, Ευαγγέλιο
  if (sunday && tone) {
    const ev: Block[] = [r('Ευλογητάρια (ήχος πλ. α΄)'), ...EVLOGETARIA, ...smallLitany(EKPH.blessedBe)];
    const so = sundayOctoechos(ctx);
    ev.push(v('Υπακοή', ref('Οκτώηχος', toneName(tone), 'Υπακοή'), so?.matins.hypakoe ?? OCTOECHOS[tone]?.hypakoe ?? octoechosSunday(tone)?.matins.hypakoe, { tone: toneName(tone) }));
    ev.push(v('Αναβαθμοί', ref('Οκτώηχος', toneName(tone), 'Αναβαθμοί'), (so ?? octoechosSunday(tone))?.matins.anavathmoi ? joinHymns((so ?? octoechosSunday(tone))!.matins.anavathmoi) : undefined, { tone: toneName(tone) }));
    const pk = OCTOECHOS[tone]!.prokeimenonMatins;
    ev.push(t('Πρόσχωμεν. Σοφία. Πρόσχωμεν.', 'D'));
    ev.push(v('Προκείμενον', ref('Οκτώηχος', toneName(tone), 'Προκείμενον Όρθρου'), pk.text, { tone: toneName(tone) }));
    if (pk.verse) ev.push(t(pk.verse, 'St'), t(pk.text, 'X'));
    ev.push(t('Του Κυρίου δεηθώμεν.', 'D'), t('Κύριε, ελέησον.', 'X'), t(EKPH.holy, 'I'), t('Αμήν.', 'X'));
    ev.push(t('Πάσα πνοή αινεσάτω τον Κύριον. (δις) Αινεσάτω πνοή πάσα τον Κύριον.', 'X'));
    ev.push(
      t('Και υπέρ του καταξιωθήναι ημάς της ακροάσεως του αγίου Ευαγγελίου, Κύριον τον Θεόν ημών ικετεύσωμεν.', 'D'),
      t('Κύριε, ελέησον. (τρις)', 'X'),
      t('Σοφία. Ορθοί. Ακούσωμεν του αγίου Ευαγγελίου.', 'D'),
      t('Ειρήνη πάσι.', 'I'),
      t('Και τω πνεύματί σου.', 'X'),
    );
    if (ctx.eothinon) {
      const e = EOTHINA[ctx.eothinon]!;
      ev.push(t(`Εκ του κατά ${e.evangelist} αγίου Ευαγγελίου το ανάγνωσμα.`, 'I'), t('Πρόσχωμεν.', 'D'), t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'));
      ev.push(v(`Εωθινόν Ευαγγέλιον ${eothinonLetter(ctx.eothinon)}`, ref('Ευαγγέλιον', eothinonName(ctx.eothinon), e.perikope), e.text ?? importedEothinon(ctx.eothinon)?.gospel));
    } else {
      const og = matinsGospel(ctx);
      ev.push(v(og ? `Ευαγγέλιον Όρθρου · ${lectionRef(og)}` : 'Εωθινόν Ευαγγέλιον', ref('Πεντηκοστάριον', ctx.lection, 'Ευαγγέλιον Όρθρου', ...(og ? [lectionRef(og)] : [])), og?.text || undefined));
    }
    ev.push(t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'));
    ev.push(t(HAVING_BEHELD_THE_RESURRECTION, 'An'));
    sections.push({ id: 'gospel', title: 'Ευλογητάρια · Εωθινόν Ευαγγέλιον', blocks: ev });
  } else {
    const feast = f.main ?? (rankValue(f.saint) >= RANK_ORDER.polyeleos ? f.saint : null);
    // Κινητή εορτή: το Τριώδιο/Πεντηκοστάριο τυπώνει ολόκληρη την ακολουθία. Χωρίς προκείμενο και ευαγγέλιο
    // στο βιβλίο, η ημέρα δεν έχει (π.χ. Σάββατο του Λαζάρου, Μεσοπεντηκοστή). (Η Μ. Παρασκευή έχει τα δικά της.)
    const movableNoGospel =
      !!feast && /^m-/.test(feast.id) && ctx.offset !== -2 && !feastTexts(feast, ctx)?.matins?.prokeimenon && !matinsGospel(ctx);
    const passion = ctx.offset === -2 ? LECTIONARY.passion : undefined;
    if (passion?.length) {
      // Μ. Παρασκευή: τα δώδεκα Ευαγγέλια των Παθών (διαβάζονται ανάμεσα στα αντίφωνα και στον κανόνα).
      const ORD = ['Α΄', 'Β΄', 'Γ΄', 'Δ΄', 'Ε΄', 'ΣΤ΄', 'Ζ΄', 'Η΄', 'Θ΄', 'Ι΄', 'ΙΑ΄', 'ΙΒ΄'];
      const g: Block[] = [];
      passion.forEach((p, i) => {
        g.push(t('Σοφία. Ορθοί. Ακούσωμεν του αγίου Ευαγγελίου.', 'D'), t('Ειρήνη πάσι.', 'I'), t('Και τω πνεύματί σου.', 'X'));
        g.push(v(`Ευαγγέλιον ${ORD[i] ?? p.n} των Παθών · ${p.book.replace(/^Εκ του κατά /, '')} ${p.ref}`, ref('Ευαγγέλιον', 'Ευαγγέλια των Παθών', ORD[i] ?? String(p.n)), p.text));
        g.push(t('Δόξα τη μακροθυμία σου, Κύριε, δόξα σοι.', 'X'));
      });
      sections.push({ id: 'gospel', title: 'Τα δώδεκα Ευαγγέλια των Παθών', blocks: g });
    } else if (feast && !movableNoGospel) {
      const pk = feastTexts(feast, ctx)?.matins?.prokeimenon;
      // Μ. Εβδομάδα: προκείμενο μόνο όπου το τυπώνει το Τριώδιο (Δευτέρα–Τετάρτη ευθύς το Ευαγγέλιο).
      const skipPk = holyWeekWeekday(ctx) && !pk;
      const g: Block[] = [
        ...(skipPk
          ? []
          : [
              (() => {
                const text = pk ? [pk.text, ...pk.verses.map((x) => `Στίχ. ${x}`)].join('\n') : undefined;
                return v('Προκείμενον Όρθρου της εορτής', feastRef(feast, ctx, 'Όρθρος', 'Προκείμενον'), text, pk?.tone ? { tone: pk.tone } : {});
              })(),
              t('Πάσα πνοή αινεσάτω τον Κύριον.', 'X'),
            ]),
        t('Σοφία. Ορθοί. Ακούσωμεν του αγίου Ευαγγελίου.', 'D'),
        t('Ειρήνη πάσι.', 'I'),
        t('Και τω πνεύματί σου.', 'X'),
        (() => {
          // Από το Ευαγγέλιο της βάσης (Μηνολόγιο), αλλιώς μόνο η παραπομπή.
          const og = matinsGospel(ctx);
          return og
            ? v(`Ευαγγέλιον Όρθρου · ${lectionRef(og)}`, feastRef(feast, ctx, 'Όρθρος', 'Ευαγγέλιον', lectionRef(og)), og.text || undefined)
            : v('Ευαγγέλιον Όρθρου', feastRef(feast, ctx, 'Όρθρος', 'Ευαγγέλιον', feast.readings?.matinsGospel ?? 'κατά το Μηναίον'));
        })(),
        t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'),
      ];
      if (ctx.isSunday && ctx.tone) g.push(t(HAVING_BEHELD_THE_RESURRECTION, 'An'));
      sections.push({ id: 'gospel', title: 'Ευαγγέλιον του Όρθρου', blocks: g });
    }
  }

  // 7. Ψαλμός 50
  const p50: Block[] = [r('Ψαλμός 50'), ...PSALM_50.map((s) => t(s, 'An'))];
  if (sunday) p50.push(...AFTER_PSALM50_SUNDAY, ...SAVE_O_GOD_LITANY);
  else {
    // Εορτή ή Άγιος με πολυέλεο: ιδιόμελο μετά τον Ψαλμό 50 (από τη βάση).
    const idSrc = f.main ?? (rankValue(f.saint) >= RANK_ORDER.polyeleos ? f.saint : null);
    const idi = idSrc ? feastTexts(idSrc, ctx)?.matins?.idiomelon50 : menaionDay(ctx)?.matins?.idiomelon50;
    // (Μ. Εβδομάδα: μόνο αν το τυπώνει το Τριώδιο.)
    // (Κινητή εορτή: μόνο αν το τυπώνει το βιβλίο της περιόδου.)
    const movableIdSrc = !!idSrc && /^m-/.test(idSrc.id);
    if (idi || (idSrc && !holyWeekWeekday(ctx) && !movableIdSrc)) p50.push(v('Ιδιόμελον μετά τον Ψαλμό 50', idSrc ? feastRef(idSrc, ctx, 'Όρθρος', 'μετά τον Ψαλμό 50') : menaionRef(ctx, 'Όρθρος', 'μετά τον Ψαλμό 50'), idi?.text));
    if (idSrc && !holyWeekWeekday(ctx)) p50.push(...SAVE_O_GOD_LITANY);
  }
  sections.push({ id: 'psalm-50', title: 'Ψαλμός 50', blocks: p50 });

  // 8. Κανόνες
  const canon: Block[] = [];
  for (const n of ODES) {
    if (n === 9) {
      if (NO_MAGNIFICAT.has(isoDate(ctx.date))) {
        // Όπως το Μηναίο: «Η Τιμιωτέρα ου στιχολογείται». Ψάλλεται η θ΄ ωδή της εορτής (τα τροπάριά της ακολουθούν).
        canon.push(r('Η Τιμιωτέρα ου στιχολογείται. Ψάλλεται η θ΄ ωδή της εορτής.'));
      } else {
        canon.push(t('Την Θεοτόκον και μητέρα του φωτός εν ύμνοις τιμώντες μεγαλύνωμεν.', 'D'));
        for (const verse of MAGNIFICAT.verses) canon.push(t(verse, 'St'), t(MAGNIFICAT.refrain, 'X'));
      }
    }
    // Μεγάλη Εβδομάδα: ψάλλονται μόνο οι ωδές του Τριωδίου (τριώδια/τετραώδια). Οι άλλες χωρίς κανόνα.
    const cb = canonsBlock(ctx, n);
    if (!(ctx.period === 'holyweek' && cb.kind === 'var' && !cb.text)) canon.push(cb);
    if (n === 8) canon.push(t('Αινούμεν, ευλογούμεν και προσκυνούμεν τον Κύριον.', 'X'));
    canon.push(katavasiaBlock(ctx, n));
    // Καθημερινή: «Άξιόν εστιν» μετά την καταβασία της θ΄ ωδής, εκτός από τις ημέρες που δεν το έχει το DCS.
    if (n === 9 && !sunday && !NO_AXION_MATINS.has(isoDate(ctx.date))) canon.push(t(IT_IS_TRULY_RIGHT, 'X'));
    if (n === 3) {
      const ks = f.main ?? f.afterfeast?.feast ?? f.saint;
      // Από τη βάση: της εορτής/του Αγίου, αλλιώς του Μηναίου της ημέρας ή της περιόδου.
      // Στα μεθέορτα: της ημέρας (Μηναίο ή Πεντηκοστάριο) πριν από της εορτής.
      const k3 = (ks && ks === f.main ? feastTexts(ks, ctx) : null)?.matins?.kathisma3 ?? (f.saint ? feastTexts(f.saint, ctx) : null)?.matins?.kathisma3 ?? menaionDay(ctx)?.matins?.kathisma3 ?? seasonDay(ctx)?.matins?.kathisma3 ?? (ks ? feastTexts(ks, ctx) : null)?.matins?.kathisma3;
      // Στις μεγάλες εορτές και στο Πεντηκοστάριο το βιβλίο έχει «Υπακοή» στη θέση του καθίσματος.
      const hypakoe = /Υπακοή/.test(k3?.[0]?.label ?? '');
      canon.push(
        v(
          hypakoe ? 'Υπακοή μετά την γ΄ ωδή' : 'Κάθισμα μετά την γ΄ ωδή',
          ks ? feastRef(ks, ctx, 'Όρθρος', 'Κάθισμα μετά την γ΄ ωδή') : menaionRef(ctx, 'Όρθρος', 'Κάθισμα μετά την γ΄ ωδή'),
          joined(k3),
        ),
      );
    }
    if (n === 6) {
      canon.push(...smallLitany(EKPH.kingOfPeace));
      if (sunday && !f.main && !f.afterfeast && !f.nativityForefeast && tone) {
        canon.push(
          v('Κοντάκιον αναστάσιμον', ref('Οκτώηχος', toneName(tone), 'Κοντάκιον'), OCTOECHOS[tone]?.kontakion, { tone: toneName(tone) }),
        );
        canon.push(v('Οίκος', ref('Οκτώηχος', toneName(tone), 'Οίκος'), sundayOctoechos(ctx)?.matins.oikos));
      } else {
        canon.push(kontakionBlock(ctx));
        const oikosSrc = f.main ?? f.afterfeast?.feast ?? f.movable ?? f.saint;
        const oikos = (oikosSrc ? feastTexts(oikosSrc, ctx) : menaionDay(ctx))?.matins?.oikos ?? seasonDay(ctx)?.matins?.oikos;
        // Όταν το βιβλίο της ημέρας υπάρχει αλλά δεν έχει οίκο, δεν διαβάζεται οίκος (μόνο το κοντάκιο).
        const bookHasDay = !!((oikosSrc ? feastTexts(oikosSrc, ctx) : menaionDay(ctx))?.matins?.canon?.length);
        if (oikos?.text || !bookHasDay) canon.push(v('Οίκος', menaionRef(ctx, 'Όρθρος', 'Οίκος'), oikos?.text));
      }
      // Συναξάριο του Μηναίου και, στο Τριώδιο/Πεντηκοστάριο, και της περιόδου.
      const syn = menaionDay(ctx)?.matins?.synaxarion;
      canon.push(v('Συναξάριον', menaionRef(ctx, 'Συναξάριον'), syn));
      const seasonSyn = seasonDay(ctx)?.matins?.synaxarion;
      if (seasonSyn) canon.push(v('Συναξάριον της περιόδου', ref(ctx.period === 'pentecostarion' ? 'Πεντηκοστάριον' : 'Τριώδιον', ctx.lection, 'Συναξάριον'), seasonSyn));
    }
    if (n === 9) {
      canon.push(...smallLitany(EKPH.praiseYou));
      if (ctx.isSunday)
        canon.push(
          t('Άγιος Κύριος ο Θεός ημών. (δις)', 'X'),
          t('Υψούτε Κύριον τον Θεόν ημών και προσκυνείτε τω υποποδίω των ποδών αυτού.', 'St'),
          t('Ότι άγιός εστι.', 'X'),
        );
    }
  }
  sections.push({ id: 'canons', title: 'Κανόνες · Καταβασίαι', blocks: canon });

  // 9. Εξαποστειλάρια
  const ex: Block[] = [];
  if (sunday && ctx.eothinon) {
    ex.push(
      v(`Εξαποστειλάριον εωθινόν ${eothinonLetter(ctx.eothinon)}`, ref('Οκτώηχος', 'Εξαποστειλάρια εωθινά', eothinonName(ctx.eothinon)), importedEothinon(ctx.eothinon)?.exaposteilarion),
    );
  }
  const exSrc = f.main ?? f.afterfeast?.feast ?? f.saint;
  // Τα εξαποστειλάρια της βάσης. Το θεοτοκίο (με την ετικέτα του) χωριστά.
  const exAll = (exSrc ? feastTexts(exSrc, ctx) : (seasonDay(ctx) ?? menaionDay(ctx)))?.matins?.exaposteilaria ?? [];
  const isTheotokion = (h: { label?: string }) => /[Θθ]εοτοκ/.test(h.label ?? '');
  const exMarked = exAll.find(isTheotokion) ?? (exSrc ? seasonDay(ctx)?.matins?.exaposteilaria?.find(isTheotokion) : undefined);
  const exRest = exAll.filter((h) => !isTheotokion(h));
  // Χωρίς σημειωμένο θεοτοκίο αλλά με δύο ή περισσότερα στο βιβλίο: το τελευταίο είναι το «Και νυν»
  // (θεοτοκίο, ή της εορτής, π.χ. 20/12 «Πιστοί τα προεόρτια», 1/8 «Σταυρός ο φύλαξ»).
  const lastAsKaiNyn = !exMarked && exRest.length >= 2;
  const exTheotokion = exMarked ?? (lastAsKaiNyn ? exRest[exRest.length - 1] : undefined);
  const exOwn = lastAsKaiNyn ? exRest.slice(0, -1) : exRest;
  // Ένα μόνο εξαποστειλάριο αγίου χωρίς θεοτοκίο: το θεοτοκίο της ημέρας από την Οκτώηχο.
  const dayExTheotokion = !exTheotokion && exOwn.length === 1 && !sunday && !f.main && !f.afterfeast && ctx.weekday >= 1
    ? OCTOECHOS_APPENDIX.exaposteilaria[String(ctx.weekday)]?.theotokion
    : undefined;
  // Καθημερινή: το εξαποστειλάριο «της όλης εβδομάδος» (Οκτώηχος). Στη Σαρακοστή το Φωταγωγικό του ήχου (εκ γ΄).
  // Εβδομάδα της Τυρινής: Τετάρτη και Παρασκευή όπως στη Σαρακοστή (Αλληλούϊα, φωταγωγικό). Τις άλλες ημέρες της Οκτωήχου.
  const cheesefare = ctx.period === 'triodion' && !sunday && ctx.offset >= -55 && ctx.offset <= -50;
  const cheesefareFast = ctx.offset === -53 || ctx.offset === -51;
  const weekdayEx =
    !sunday && !ctx.festal && (ctx.period === 'ordinary' || triodionWithOctoechos(ctx) || (cheesefare && !cheesefareFast))
      ? OCTOECHOS_APPENDIX.exaposteilaria[String(ctx.weekday)]
      : undefined;
  const lentPhotagogikon = !sunday && (ctx.period === 'lent' || cheesefareFast) && ctx.tone ? OCTOECHOS_APPENDIX.photagogika[String(ctx.tone)] : undefined;
  if (weekdayEx?.text) {
    ex.push(v('Εξαποστειλάριον της ημέρας', ref('Οκτώηχος', 'Εξαποστειλάρια της εβδομάδος', WEEKDAYS[ctx.weekday] ?? ''), [weekdayEx.text, weekdayEx.text2].filter(Boolean).join('\n')));
  }
  if (lentPhotagogikon) {
    ex.push(v('Φωταγωγικόν του ήχου (εκ γ΄)', ref('Οκτώηχος', toneName(ctx.tone!), 'Φωταγωγικόν'), lentPhotagogikon));
  }
  // Κυριακή με εωθινό: το εξαποστειλάριο του Μηναίου μόνο αν το βιβλίο έχει.
  if (exOwn.length || !(weekdayEx?.text || lentPhotagogikon || (sunday && ctx.eothinon))) {
    ex.push(
      v(
        sunday ? 'Εξαποστειλάριον του Μηναίου' : weekdayEx?.text ? 'Εξαποστειλάριον του Αγίου' : 'Εξαποστειλάριον (Φωταγωγικόν)',
        exSrc ? feastRef(exSrc, ctx, 'Όρθρος', 'Εξαποστειλάριον') : seasonRef(ctx, WEEKDAYS[ctx.weekday] ?? '', 'Εξαποστειλάριον'),
        joined(exOwn),
      ),
    );
  }
  const eoTheotokion = sunday && ctx.eothinon && !f.saint && !f.afterfeast ? importedEothinon(ctx.eothinon)?.exaposteilarionTheotokion : undefined;
  // Σαρακοστή: το Φωταγωγικό ψάλλεται εκ γ΄ (και ως «Δόξα… Και νυν…»). Χωριστό θεοτοκίο μόνο αν το δίνει το βιβλίο.
  const feastExNoTheotokion = !exTheotokion && !eoTheotokion && !weekdayEx?.theotokion && !dayExTheotokion && !!(f.main || f.afterfeast) && exOwn.length > 0;
  if ((lentPhotagogikon && !exTheotokion) || feastExNoTheotokion) {
    sections.push({ id: 'exaposteilaria', title: 'Εξαποστειλάρια', blocks: ex });
  } else ex.push(
    eoTheotokion && ctx.eothinon
      ? v('Θεοτοκίον', ref('Οκτώηχος', 'Εξαποστειλάρια εωθινά', eothinonName(ctx.eothinon), 'Θεοτοκίον'), eoTheotokion)
      : !exTheotokion && (weekdayEx?.theotokion || dayExTheotokion)
        ? v('Θεοτοκίον', ref('Οκτώηχος', 'Εξαποστειλάρια της εβδομάδος', WEEKDAYS[ctx.weekday] ?? '', 'Θεοτοκίον'), weekdayEx?.theotokion ?? dayExTheotokion)
        : v(lastAsKaiNyn && /εορτ|Σταυρ/i.test(exTheotokion?.label ?? '') ? 'Της εορτής' : 'Θεοτοκίον', menaionRef(ctx, 'Όρθρος', 'Εξαποστειλάριον', 'Και νυν'), exTheotokion?.text),
  );
  if (!((lentPhotagogikon && !exTheotokion) || feastExNoTheotokion)) sections.push({ id: 'exaposteilaria', title: 'Εξαποστειλάρια', blocks: ex });

  // 10. Αίνοι
  const lauds: Block[] = [r('Αίνοι (Ψαλμοί 148–150)'), ...LAUDS_START.map((s) => t(s, 'X'))];
  // Κυριακή του Πεντηκοσταρίου χωρίς Οκτώηχο (Κυριακή του Θωμά): τα στιχηρά του βιβλίου και «Δόξα… Και νυν…».
  const seasonOnlyLauds = sunday && ctx.period === 'pentecostarion' && !sundayOctoechos(ctx) ? seasonDay(ctx)?.matins : undefined;
  if (seasonOnlyLauds?.lauds?.length && seasonOnlyLauds.lauds.length <= 4) {
    const st4 = expandStichera([{ label: 'του Πεντηκοσταρίου', count: 4, ref: seasonRef(ctx, 'Όρθρος', 'Αίνοι'), texts: laudsTexts(seasonOnlyLauds.lauds) }]);
    lauds.push(r('Εις στίχους δ΄.'), ...interleave(LAUDS_VERSES, st4));
    const dk = seasonOnlyLauds.laudsDoxastikon ?? seasonOnlyLauds.laudsTheotokion;
    lauds.push(t(GLORY_BOTH_NOW, 'X'), v('Δόξα… Και νυν…', seasonRef(ctx, 'Αίνοι', 'Δόξα… Και νυν…'), dk?.text));
  } else if (sunday && tone) {
    const st8 = expandStichera([
      { label: 'Αναστάσιμα', count: 4, ref: ref('Οκτώηχος', toneName(tone), 'Όρθρος', 'Αίνοι'), texts: sundayOctoechos(ctx)?.matins.lauds.slice(0, 4) ?? texts(seasonDay(ctx)?.matins?.lauds, 4) },
      f.saint || f.afterfeast
        ? { label: 'του Μηναίου', count: 4, ref: menaionRef(ctx, 'Όρθρος', 'Αίνοι'), texts: laudsTexts(feastTexts(f.afterfeast?.feast ?? f.saint, ctx)?.matins?.lauds) ?? texts(seasonDay(ctx)?.matins?.lauds?.slice(4, 8)) }
        : { label: 'Αναστάσιμα', count: 4, ref: ref('Οκτώηχος', toneName(tone), 'Όρθρος', 'Αίνοι'), texts: sundayOctoechos(ctx)?.matins.lauds.slice(4, 8) ?? texts(seasonDay(ctx)?.matins?.lauds?.slice(4, 8)) },
    ]);
    lauds.push(r('Εις στίχους η΄.'), ...interleave([...LAUDS_VERSES, ...LAUDS_SUNDAY_VERSES], st8));
    lauds.push(t(GLORY, 'X'));
    const eo = ctx.eothinon ? importedEothinon(ctx.eothinon) : null;
    lauds.push(
      v(
        ctx.eothinon ? `Δοξαστικόν εωθινόν ${eothinonLetter(ctx.eothinon)}` : 'Δοξαστικόν',
        ctx.eothinon ? ref('Οκτώηχος', 'Δοξαστικά εωθινά', eothinonName(ctx.eothinon)) : seasonRef(ctx, 'Αίνοι', 'Δόξα'),
        eo?.doxastikon ?? seasonDay(ctx)?.matins?.laudsDoxastikon?.text,
        eo ? { tone: eo.doxastikonTone } : {},
      ),
    );
    lauds.push(t(BOTH_NOW, 'X'), t(MOST_BLESSED, 'X'));
  } else if (ctx.festal && (f.main || f.saint || f.afterfeast)) {
    const src = (f.main ?? f.afterfeast?.feast ?? f.saint)!;
    const movableAfterfeast = !f.main && !!f.afterfeast && /^m-/.test(f.afterfeast.feast.id);
    const ft = (movableAfterfeast ? seasonDay(ctx) : feastTexts(src, ctx))?.matins;
    // 3 στιχηρά στο βιβλίο → «δευτερούντες» το πρώτο (4 στίχοι).
    // Το βιβλίο ορίζει στίχους η΄ (π.χ. Σάββατο του Λαζάρου): οκτώ στιχηρά, με τους στίχους της Κυριακής.
    const eight = rubricVerses(ft?.lauds?.[0]?.label) === 8 && (withRepeats(ft?.lauds)?.length ?? 0) >= 8;
    const st4 = eight
      ? expandStichera([{ label: shortName(src), count: 8, ref: feastRef(src, ctx, 'Όρθρος', 'Αίνοι'), texts: texts(withRepeats(ft?.lauds), 8) }])
      : /^m-/.test(src.id) && (withRepeats(ft?.lauds)?.length ?? 0) > 0 && (withRepeats(ft?.lauds)?.length ?? 0) < 4
        ? // Ημέρα του Τριωδίου με λιγότερα στιχηρά (μαζί με τα «δις») από 4: όσα τυπώνει το βιβλίο (π.χ. Μ. Τρίτη).
          expandStichera([{ label: shortName(src), count: withRepeats(ft?.lauds)!.length, ref: feastRef(src, ctx, 'Όρθρος', 'Αίνοι'), texts: texts(withRepeats(ft?.lauds)) }])
        : expandStichera([{ label: shortName(src), count: 4, ref: feastRef(src, ctx, 'Όρθρος', 'Αίνοι'), texts: laudsTexts(ft?.lauds) }]);
    lauds.push(r(eight ? 'Εις στίχους η΄.' : 'Εις στίχους δ΄.'), ...interleave(eight ? [...LAUDS_VERSES, ...LAUDS_SUNDAY_VERSES] : LAUDS_VERSES, st4));
    const single = !ft?.laudsDoxastikon !== !ft?.laudsTheotokion ? (ft?.laudsTheotokion ?? ft?.laudsDoxastikon) : undefined;
    if (single) {
      // Ένας μόνο ύμνος μετά τα στιχηρά: ψάλλεται ενωμένο «Δόξα… Και νυν…».
      lauds.push(t(GLORY_BOTH_NOW, 'X'), v('Δόξα… Και νυν…', feastRef(src, ctx, 'Όρθρος', 'Αίνοι', 'Δόξα… Και νυν…'), single.text));
    } else {
      lauds.push(
        t(GLORY, 'X'),
        v('Δοξαστικόν', feastRef(src, ctx, 'Όρθρος', 'Αίνοι', 'Δόξα'), ft?.laudsDoxastikon?.text),
        t(BOTH_NOW, 'X'),
        v('Θεοτοκίον', feastRef(src, ctx, 'Όρθρος', 'Αίνοι', 'Και νυν'), ft?.laudsTheotokion?.text),
      );
    }
  } else {
    lauds.push(...LAUDS_VERSES.map((s) => t(s, 'X')), t(GLORY_BOTH_NOW, 'X'));
  }
  // Οι ημέρες του DCS: οι Αίνοι όπως στο DCS (διαβαστοί ή ψαλλόμενοι, με τα στιχηρά).
  sections.push({ id: 'lauds', title: 'Αίνοι', blocks: dcs?.lauds?.length ? dcsBlocks(dcs.lauds, 'Όρθρος · Αίνοι', 'Στιχηρόν') : lauds });

  // 11. Δοξολογία
  if (greatDoxology) {
    const dx: Block[] = [r('Μεγάλη Δοξολογία'), ...GREAT_DOXOLOGY.map((s) => t(s, 'X'))];
    if (sunday && tone) {
      const odd = tone % 2 === 1;
      dx.push(
        v(odd ? 'Σήμερον σωτηρία (μονός ήχος)' : 'Αναστάς εκ του μνήματος (ζυγός ήχος)', ref('Ωρολόγιον', 'Τροπάρια μετά τη Δοξολογία'), odd ? TODAY_SALVATION : RISEN_FROM_THE_TOMB),
      );
    } else {
      const src = f.main ?? f.afterfeast?.feast ?? f.saint;
      const apol = src ? apolOf(src, ctx).text : menaionDay(ctx)?.vespers?.apolytikion?.text;
      dx.push(v('Απολυτίκιον μετά τη Δοξολογία', src ? feastRef(src, ctx, 'Απολυτίκιον') : menaionRef(ctx, 'Απολυτίκιον'), apol));
    }
    dx.push(...ferventLitany(), ...completionLitany('εωθινήν', EKPH.godOfMercy, MATINS_FINAL_EKPH));
    sections.push({ id: 'doxology', title: 'Μεγάλη Δοξολογία', blocks: dx });
  } else {
    const dx: Block[] = [
      t('Σοι δόξα πρέπει, Κύριε, ο Θεός ημών, και σοι την δόξαν αναπέμπομεν, τω Πατρί, και τω Υιώ, και τω Αγίω Πνεύματι, νυν, και αεί, και εις τους αιώνας των αιώνων. ΑΝΑΓΝΩΣΤΗΣ: Αμήν.', 'I'),
      t('Δόξα σοι τω δείξαντι το φως.', 'I'),
      r('Δοξολογία (αναγνωστική)'),
      ...readDoxology('ημέρα').map((s) => t(s, 'An')),
      ...completionLitany('εωθινήν', EKPH.godOfMercy, MATINS_FINAL_EKPH),
    ];
    // Μεθέορτα (σταθερής εορτής): τα Απόστιχα του Όρθρου όπως τα τυπώνει το Μηναίο της ημέρας (όχι Οκτώηχος).
    const afterOr = dcs?.aposticha?.length ? undefined : !f.main && f.afterfeast && !/^m-/.test(f.afterfeast.feast.id) ? menaionDay(ctx)?.matins : undefined;
    if (dcs?.aposticha?.length) {
      dx.push(r('Απόστιχα του Όρθρου'), ...dcsBlocks(dcs.aposticha, 'Όρθρος · Απόστιχα', 'Απόστιχον'));
    } else if (afterOr?.aposticha?.length) {
      dx.push(r('Απόστιχα του Όρθρου'));
      afterOr.aposticha.forEach((h, i) => {
        if (h.verse) dx.push(t(h.verse, 'St'));
        dx.push(v(`Απόστιχον ${i + 1}/${afterOr.aposticha!.length} · της εορτής`, menaionRef(ctx, 'Όρθρος', 'Απόστιχα', `${i + 1}ο`), h.text));
      });
      if (afterOr.apostichaDoxastikon) {
        dx.push(t(GLORY, 'X'), v('Δοξαστικόν', menaionRef(ctx, 'Όρθρος', 'Απόστιχα', 'Δόξα'), afterOr.apostichaDoxastikon.text));
        dx.push(t(BOTH_NOW, 'X'), v('Θεοτοκίον', menaionRef(ctx, 'Όρθρος', 'Απόστιχα', 'Θεοτοκίον'), afterOr.apostichaTheotokion?.text));
      } else {
        dx.push(t(GLORY_BOTH_NOW, 'X'), v('Θεοτοκίον', menaionRef(ctx, 'Όρθρος', 'Απόστιχα', 'Θεοτοκίον'), afterOr.apostichaTheotokion?.text));
      }
    } else {
    const wo = weekdayOctoechos(ctx);
    const st3 = expandStichera([
      {
        label: ctx.period === 'ordinary' || triodionWithOctoechos(ctx) ? 'της Οκτωήχου' : 'της περιόδου',
        count: 3,
        ref: seasonRef(ctx, WEEKDAYS[ctx.weekday] ?? '', 'Όρθρος', 'Απόστιχα'),
        // Οκτώηχος. Αλλιώς της περιόδου. Αλλιώς «τα κατά τον τυχόντα ήχον» (Οκτώηχος του ήχου της εβδομάδας).
        texts:
          wo?.matins.aposticha.slice(0, 3).map((h) => h.text) ??
          apostichaTexts(seasonDay(ctx)?.matins?.aposticha) ??
          (ctx.tone && !ctx.isSunday ? octoechosWeekday(ctx.tone, ctx.weekday)?.matins.aposticha.slice(0, 3).map((h) => h.text) : undefined),
      },
    ]);
    dx.push(r('Απόστιχα του Όρθρου'), ...interleave(APOSTICHA_VERSES_MATINS.slice(0, 2), st3, false));
    const woTh = !ctx.festal ? wo?.matins.apostichaTheotokion : undefined;
    const apSrc = f.main ?? f.afterfeast?.feast ?? f.saint;
    const menTh = (apSrc ? feastTexts(apSrc, ctx) : (seasonDay(ctx) ?? menaionDay(ctx)))?.matins?.apostichaTheotokion?.text ?? seasonDay(ctx)?.matins?.apostichaTheotokion?.text;
    // Το βιβλίο της ημέρας δεν δίνει θεοτοκίο: της Οκτωήχου (της ημέρας ή «του τυχόντος ήχου»).
    const octoTh = !woTh && !menTh
      ? wo?.matins.apostichaTheotokion ?? (ctx.tone && !ctx.isSunday ? octoechosWeekday(ctx.tone, ctx.weekday)?.matins.apostichaTheotokion : undefined)
      : undefined;
    dx.push(
      t(GLORY_BOTH_NOW, 'X'),
      woTh || octoTh
        ? v('Θεοτοκίον', seasonRef(ctx, WEEKDAYS[ctx.weekday] ?? '', 'Όρθρος', 'Απόστιχα', 'Θεοτοκίον'), woTh ?? octoTh)
        : v('Θεοτοκίον', menaionRef(ctx, 'Όρθρος', 'Απόστιχα', 'Θεοτοκίον'), menTh),
    );
    }
    dx.push(t(IT_IS_GOOD, 'An'), ...trisagionPrayers(), ...(dcs?.apolytikia?.length ? withChurch(dcsBlocks(dcs.apolytikia, 'Όρθρος', 'Απολυτίκιον'), ctx, 'matins') : apolytikiaBlocks(ctx, 'matins', true)), ...ferventLitany());
    sections.push({ id: 'doxology', title: 'Δοξολογία · Απόστιχα', blocks: dx });
  }

  // Κυριακή (Τυπικό της Μεγάλης Εκκλησίας, όπως στο DCS): το Εωθινό Ευαγγέλιο, ο Ν΄ ψαλμός και το «Σώσον ο Θεός…»
  // μετά την καταβασία της η΄ ωδής, πριν από το «Την Θεοτόκον και μητέρα του φωτός».
  if (sunday) {
    const gs = sections.find((x) => x.id === 'gospel');
    const p50 = sections.findIndex((x) => x.id === 'psalm-50');
    const cs = sections.find((x) => x.id === 'canons');
    const from = gs ? gs.blocks.findIndex((b, i) => i > 0 && b.kind === 'text' && b.text === 'Του Κυρίου δεηθώμεν.' && gs.blocks[i - 1]?.kind !== 'rubric' && gs.blocks.slice(0, i).some((x) => x.kind === 'var' && x.label === 'Προκείμενον')) : -1;
    const at = cs ? cs.blocks.findIndex((b) => b.kind === 'text' && /^Την Θεοτόκον και μητέρα του φωτός/.test(b.text)) : -1;
    if (gs && cs && from > 0 && p50 >= 0 && at > 0) {
      const moved = [...gs.blocks.slice(from), ...sections[p50]!.blocks];
      gs.blocks = gs.blocks.slice(0, from);
      gs.title = 'Ευλογητάρια · Υπακοή · Αναβαθμοί';
      sections.splice(p50, 1);
      cs.blocks = [...cs.blocks.slice(0, at), ...moved, ...cs.blocks.slice(at)];
    }
  }

  // Εορτή καθημερινής με Ευαγγέλιο Όρθρου στο DCS: Αναβαθμοί, προκείμενο, Ευαγγέλιο και Ν΄ ψαλμός όπως στο DCS.
  if (!sunday && dcs?.feastGospel?.length) {
    const gb = dcsBlocks(dcs.feastGospel, 'Όρθρος', 'Αντίφωνον');
    const gi = sections.findIndex((x) => x.id === 'gospel');
    const pi = sections.findIndex((x) => x.id === 'psalm-50');
    if (gi >= 0) sections[gi] = { ...sections[gi]!, title: 'Αναβαθμοί · Ευαγγέλιον του Όρθρου', blocks: gb };
    else if (pi >= 0) sections.splice(pi, 0, { id: 'gospel', title: 'Αναβαθμοί · Ευαγγέλιον του Όρθρου', blocks: gb });
    const p = sections.find((x) => x.id === 'psalm-50');
    if (p && dcs.psalm50?.length) p.blocks = dcsBlocks(dcs.psalm50, 'Όρθρος', 'Ιδιόμελον');
  }

  // Οι ημέρες του DCS: προκείμενο, Ευαγγέλιο, κοντάκια και οίκοι όπως στο DCS.
  if (dcs) {
    for (const sec of sections) {
      const b = sec.blocks;
      const pi = b.findIndex((x) => x.kind === 'var' && x.label === 'Προκείμενον');
      if (pi >= 0 && dcs.prokeimenon) {
        const old = b[pi]!;
        const oldText = old.kind === 'var' ? old.text : undefined;
        b[pi] = v('Προκείμενον', old.kind === 'var' ? old.ref : ref('Όρθρος', 'Προκείμενον'), dcs.prokeimenon.text, old.kind === 'var' && old.tone ? { tone: old.tone } : {});
        const nx = b[pi + 1];
        if (nx?.kind === 'text' && nx.role === 'St' && dcs.prokeimenon.verse) b[pi + 1] = t(dcs.prokeimenon.verse, 'St');
        const rp = b[pi + 2];
        if (rp?.kind === 'text' && rp.text === oldText) b[pi + 2] = t(dcs.prokeimenon.text, 'X');
      }
      if (dcs.gospel) {
        const gi = b.findIndex((x) => x.kind === 'var' && /^(Εωθινόν )?Ευαγγέλιον/.test(x.label));
        if (gi >= 0) {
          const g = b[gi]!;
          if (g.kind === 'var') b[gi] = v(g.label, g.ref, dcs.gospel.text, g.role ? { role: g.role } : {});
          const ai = b.findIndex((x, i) => i < gi && x.kind === 'text' && /Ευαγγελίου το ανάγνωσμα\.$/.test(x.text));
          const ab = ai >= 0 ? b[ai] : undefined;
          if (ab?.kind === 'text') b[ai] = t(dcs.gospel.announce, ab.role);
        }
      }
      const ki = b.findIndex((x) => x.kind === 'var' && /^Κοντάκιον/.test(x.label));
      if (ki >= 0 && dcs.kontakia?.length && sec.id === 'canons') {
        let ke = ki;
        while (ke < b.length && b[ke]!.kind === 'var' && /^(Κοντάκιον|Οίκος)/.test((b[ke] as { label: string }).label)) ke++;
        b.splice(ki, ke - ki, ...dcsBlocks(dcs.kontakia, 'Όρθρος', 'Κοντάκιον'));
      }
    }
  }

  // Οι ημέρες του DCS: από το τέλος των καθισμάτων ώς πριν από τα εξαποστειλάρια (Ευλογητάρια, Αναβαθμοί, Ευαγγέλιο,
  // Ψαλμός 50, κοντάκιο, Συναξάριο, καταβασίες ή ειρμοί, θ΄ ωδή) όπως στο DCS, σε ενότητες ανά σελιδοδείκτη του DCS.
  if (dcs?.middle?.length) {
    const drop = new Set(['gospel', 'psalm-50', 'canons']);
    const at = sections.findIndex((x) => drop.has(x.id));
    const kept = sections.filter((x) => !drop.has(x.id));
    const mid = dcs.middle.map((p, i) => ({ id: `dcs-${p.bk}-${i}`, title: middleTitle(p.items), blocks: dcsBlocks(p.items, 'Όρθρος', 'Τροπάριον') }));
    const pos = at < 0 ? kept.findIndex((x) => x.id === 'exaposteilaria' || x.id === 'lauds') : at;
    sections.length = 0;
    sections.push(...kept.slice(0, pos), ...mid, ...kept.slice(pos));
  }

  // Οι ημέρες του DCS: τα εξαποστειλάρια όπως στο DCS.
  if (dcs?.exaposteilaria?.length) {
    const ex = dcsBlocks(dcs.exaposteilaria, 'Όρθρος · Εξαποστειλάρια', 'Εξαποστειλάριον');
    const sec = sections.find((x) => x.id === 'exaposteilaria');
    if (sec) sec.blocks = ex;
    else {
      const li = sections.findIndex((x) => x.id === 'lauds');
      sections.splice(li < 0 ? sections.length : li, 0, { id: 'exaposteilaria', title: 'Εξαποστειλάρια', blocks: ex });
    }
  }

  // 12. Απόλυση
  sections.push({ id: 'dismissal', title: 'Απόλυσις', blocks: [...endingBeforeDismissal(), ...dismissalBlocks(ctx, 'matins')] });

  return { id: 'matins', title: 'Όρθρος', fixedBook: 'Ωρολόγιον', sections, notes };
}

/** Μ. Δευτέρα έως Μ. Σάββατο: ο Όρθρος ακολουθεί κατά γράμμα το Τριώδιο. */
function holyWeekWeekday(ctx: DayContext): boolean {
  return ctx.offset >= -6 && ctx.offset <= -1;
}

/** Ο τίτλος μιας ενότητας του DCS από το περιεχόμενό της. */
function middleTitle(items: DcsItem[]): string {
  const has = (re: RegExp) => items.some((x) => re.test(`${x.label ?? ''} ${x.kind === 'heading' || x.kind === 'say' ? (x.text ?? '') : ''}`));
  const parts: string[] = [];
  if (has(/Ευλογητάρια/)) parts.push('Ευλογητάρια');
  if (has(/Υπακοή/)) parts.push('Υπακοή');
  if (has(/Αντίφωνον/)) parts.push('Αναβαθμοί');
  if (has(/Προκείμενον/)) parts.push('Προκείμενον');
  if (has(/Ευαγγελίου το ανάγνωσμα/)) parts.push('Ευαγγέλιον');
  if (has(/^\s*Ψαλμός 50|Ψαλμός 50/)) parts.push('Ψαλμός 50');
  if (has(/Κοντάκιον/)) parts.push('Κοντάκιον');
  if (has(/Οίκος/)) parts.push('Οίκος');
  if (items.some((x) => x.kind === 'read' && /^Τη .* (του αυτού μηνός|ημέρα)/.test(x.text ?? ''))) parts.push('Συναξάριον');
  if (has(/Καταβασία/)) parts.push('Καταβασίαι');
  else if (has(/Ωδή|Ειρμός/)) parts.push('Κανών');
  if (has(/Μεγαλυνάριον|Την Θεοτόκον και μητέρα του φωτός/)) parts.push('Ωδή θ΄');
  if (items.some((x) => /^Άγιος Κύριος ο Θεός ημών/.test(x.text ?? ''))) parts.push('Άγιος Κύριος ο Θεός ημών');
  return parts.length ? [...new Set(parts)].join(' · ') : 'Όρθρος';
}
