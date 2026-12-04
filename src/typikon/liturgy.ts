import type { Block, Section, Service } from '../data/types';
import { r, t, v } from '../data/build';
import { EKPH, ferventLitany, greatLitany, smallLitany } from '../data/horologion';
import {
  AFTER_IT_IS_TRULY_RIGHT,
  PRE_COMMUNION_PRAYERS,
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
import { asTone, dayMonth, toneName } from '../calendar';
import { feastRef, ref, shortName, type DayContext } from './context';
import { cycleKeys, lectionRef, liturgyLections, sundayToneVerses, weekdayVerses } from './lectionary';
import { feastTexts } from './sources';
import { applyDcsLiturgy, dcsBlocks, dcsDay } from './dcs';
import type { VerseBlock } from '../data/imported';
import {
  apolytikiaBlocks,
  apolytikiaPicks,
  dismissalBlocks,
  kontakionBlock,
  communionHymnBlock,
  liturgyReadings,
  megalynarionBlock,
  prokeimenonPick,
  prokeimenonText,
  trisagionKind,
} from './hymns';

export function buildLiturgy(ctx: DayContext): Service {
  const f = ctx.feasts;
  const paschal = ctx.offset >= 0 && ctx.offset <= 38;
  const bright = ctx.offset >= 0 && ctx.offset <= 6;
  const feastAntiphons = ctx.despotic && f.main && f.main.id !== 'm-pascha';
  const sections: Section[] = [];
  const notes: string[] = [];
  for (const x of [f.main, f.movable, ...f.fixed]) if (x?.note && !notes.includes(x.note)) notes.push(x.note);

  // Καθημερινές της Τεσσαρακοστής (Δευτέρα–Παρασκευή), εκτός από εορτή, Μ. Δευτέρα–Μ. Τετάρτη και Τετάρτη/Παρασκευή
  // της Τυρινής: δεν τελείται Θεία Λειτουργία (όπως στο DCS, όπου εκείνες τις ημέρες δεν υπάρχει Λειτουργία).
  const holyWeekPresanctified = ctx.offset >= -6 && ctx.offset <= -4;
  const cheesefareWedFri = ctx.offset === -53 || ctx.offset === -51;
  const lentWeekday = (ctx.period === 'lent' && ctx.weekday >= 1 && ctx.weekday <= 5 && !f.main) || holyWeekPresanctified || cheesefareWedFri;
  if (lentWeekday) {
    const presanctified = holyWeekPresanctified || ctx.weekday === 3 || ctx.weekday === 5;
    const text = cheesefareWedFri
      ? 'Τετάρτη και Παρασκευή της Τυρινής δεν τελείται Θεία Λειτουργία. Στις Ώρες αναγινώσκονται τα αναγνώσματα της Προφητείας.'
      : presanctified
        ? 'Σήμερα δεν τελείται Θεία Λειτουργία. Τελείται η Λειτουργία των Προηγιασμένων, μαζί με τον Εσπερινό (στην καρτέλα του Εσπερινού).'
        : 'Τις καθημερινές της Τεσσαρακοστής δεν τελείται Θεία Λειτουργία.';
    return { id: 'liturgy', title: 'Θεία Λειτουργία', fixedBook: 'Ιερατικόν', sections: [{ id: 'no-liturgy', title: 'Δεν τελείται Θεία Λειτουργία', blocks: [r(text)] }], notes };
  }

  // 1. Αρχή
  const start: Block[] = [...LIT_START];
  if (paschal) {
    start.push(t(`${CHRIST_IS_RISEN} (τρις)`, 'X'));
  }
  start.push(...greatLitany());
  sections.push({ id: 'peace-litany', title: 'Τα Ειρηνικά', blocks: start });

  // 2–4. Αντίφωνα
  const [a1, a2, a3] = bright ? paschaAntiphons() : antiphons(ctx.isSunday);
  // Οι ημέρες του DCS: τα αντίφωνα της ημέρας όπως στο DCS (στίχοι, εφύμνια, απολυτίκια).
  const dcsAnt = dcsDay(ctx)?.liturgy?.antiphons;
  if (dcsAnt?.length === 3) {
    const [d1, d2, d3] = dcsAnt.map((x) => dcsBlocks(x, 'Θεία Λειτουργία', 'Απολυτίκιον'));
    sections.push({ id: 'antiphon-1', title: 'Αντίφωνον Α΄', blocks: [...d1!, ...smallLitany(EKPH.dominion)] });
    sections.push({ id: 'antiphon-2', title: 'Αντίφωνον Β΄ · Ο Μονογενής', blocks: [...d2!, ...smallLitany(EKPH.good)] });
    sections.push({ id: 'antiphon-3', title: 'Αντίφωνον Γ΄', blocks: d3! });
  } else if (feastAntiphons) {
    sections.push({
      id: 'antiphons',
      title: 'Αντίφωνα της εορτής',
      blocks: [
        v('Α΄, Β΄ και Γ΄ αντίφωνο της εορτής', feastRef(f.main!, ctx, 'Θεία Λειτουργία', 'Αντίφωνα'), feastTexts(f.main!, ctx)?.liturgy?.antiphons),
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
  const eis: Block[] = [r('Μικρά Είσοδος.'), t('Σοφία. Ορθοί.', 'D')];
  if (bright) eis.push(t(ENTRANCE_HYMN_PASCHA, 'X'));
  else if (feastAntiphons) eis.push(v('Εισοδικό της εορτής', feastRef(f.main!, ctx, 'Θεία Λειτουργία', 'Εισοδικό'), feastTexts(f.main!, ctx)?.liturgy?.entranceHymn));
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

  // 7. Απόστολος: από τον Απόστολο της βάσης (προκείμενο, ανάγνωσμα, αλληλουιάριο).
  const reads = liturgyReadings(ctx);
  const lect = liturgyLections(ctx);
  // Από πού είναι το ανάγνωσμα: της ημέρας (κινητός κύκλος) ή του Αγίου/της εορτής (Μηνολόγιο). (Όταν ο Άγιος δεν έχει
  // δικά του στο Μηναίο, το liturgyReadings επιστρέφει την ημέρα: τότε το όνομα του Αγίου, ή η ημερομηνία του Μηνολογίου.)
  const sourceName =
    lect.source === 'day'
      ? ctx.lection
      : reads.source !== ctx.lection
        ? reads.source
        : f.saint
          ? shortName(f.saint)
          : `Μηνολόγιο, ${dayMonth(ctx.date)}`;
  const { pk, ref: pkRef } = prokeimenonPick(ctx);
  // Χωρίς δικά τους: των Κυριακών κατά τον ήχο, ή της καθημερινής (Ασωμάτων, Προδρόμου κ.λπ.).
  const toneVerses = lect.source === 'day' ? (ctx.isSunday ? sundayToneVerses(ctx.tone) : weekdayVerses(ctx.weekday)) : undefined;
  // Απλή Κυριακή της κοινής περιόδου: του ήχου της εβδομάδας (το βιβλίο τυπώνει για έναν «υποθετικό» ήχο).
  // (Οι Κυριακές προ/μετά της Υψώσεως ακολουθούν κι αυτές τον ήχο, δικά τους έχουν Χριστούγεννα, Φώτα, Προπάτορες, Πατέρες.)
  const sk = cycleKeys(ctx.date).apostle[0]!;
  const toneFirst = ctx.isSunday && lect.source === 'day' && ctx.period === 'ordinary' && (!sk.startsWith('S:') || /cross/.test(sk));
  const bookPk = toneFirst ? (toneVerses?.prokeimenon ?? lect.apostle?.prokeimenon) : (lect.apostle?.prokeimenon ?? toneVerses?.prokeimenon);
  const verseText = (b: VerseBlock) => [b.text, ...b.verses.map((s) => `Στίχ. ${s}`)].join('\n');
  // Η πηγή ενός προκειμένου/αλληλουιαρίου: του ίδιου του αναγνώσματος, του ήχου της Κυριακής, ή της καθημερινής
  // (Απόστολος, «Των Καθημερινών»: π.χ. Πέμπτη, των Αγίων Αποστόλων) όταν το ανάγνωσμα δεν έχει δικά του.
  const weekdayV = !ctx.isSunday ? weekdayVerses(ctx.weekday) : undefined;
  const verseRef = (b: VerseBlock, label: string) =>
    b === lect.apostle?.prokeimenon || b === lect.apostle?.alleluia
      ? ref('Απόστολος', sourceName, label)
      : weekdayV && (b === weekdayV.prokeimenon || b === weekdayV.alleluia)
        ? ref('Απόστολος', ...weekdayV.name.split(', '), label)
        : ctx.tone
          ? ref('Απόστολος', toneName(ctx.tone), label)
          : ref('Απόστολος', sourceName, label);
  const ap: Block[] = [...BEFORE_APOSTLE];
  ap.push(
    bookPk
      ? v('Προκείμενον', verseRef(bookPk, 'Προκείμενον'), verseText(bookPk), { tone: `Ήχος ${bookPk.tone.toLowerCase()}` })
      : v('Προκείμενον', pkRef, pk ? prokeimenonText(pk) : undefined, pk?.tone ? { tone: toneName(asTone(pk.tone)) } : {}),
  );
  ap.push(t('Σοφία.', 'D'));
  if (lect.apostle) {
    ap.push(t(`${lect.apostle.book.replace(/ το Ανάγνωσμα$/, ' το ανάγνωσμα')}.`, 'An'), t('Πρόσχωμεν.', 'D'));
    ap.push(v(`Απόστολος · ${lectionRef(lect.apostle)}`, ref('Απόστολος', sourceName, lectionRef(lect.apostle)), lect.apostle.text || undefined));
    if (lect.altApostle) ap.push(r(`${lect.source === 'day' ? 'Ή του Αγίου' : 'Ή της ημέρας'}: ${lectionRef(lect.altApostle)}.`));
  } else {
    ap.push(v('Απόστολος', ref('Απόστολος', reads.source, reads.apostle ?? 'κατά το Αποστολοευαγγέλιον')));
  }
  // Όπως στο DCS: μετά τον Απόστολο ο ιερέας «Ειρήνη σοι τω αναγνόντι» και μετά το Αλληλουιάριον.
  ap.push(t('Ειρήνη σοι τω αναγνόντι.', 'I'));
  const alleluia = (toneFirst ? (toneVerses?.alleluia ?? lect.apostle?.alleluia) : (lect.apostle?.alleluia ?? toneVerses?.alleluia)) ?? (!ctx.isSunday ? weekdayVerses(ctx.weekday)?.alleluia : undefined);
  ap.push(
    alleluia
      ? v('Αλληλουιάριον', verseRef(alleluia, 'Αλληλουιάριον'), verseText(alleluia), { tone: `Ήχος ${alleluia.tone.toLowerCase()}` })
      : v(
          'Αλληλουιάριον',
          ctx.isSunday && ctx.tone ? ref('Οκτώηχος', toneName(ctx.tone), 'Αλληλουιάριον') : ref('Αποστολοευαγγέλιον', reads.source, 'Αλληλουιάριον'),
        ),
  );
  sections.push({ id: 'epistle', title: 'Προκείμενον · Απόστολος', blocks: ap });

  // 8. Ευαγγέλιο
  const gb: Block[] = [...BEFORE_GOSPEL];
  if (lect.gospel) {
    // Όπως στο DCS: ο διάκονος αναγγέλλει το Ευαγγέλιο, ο ιερέας «Πρόσχωμεν», ο χορός «Δόξα σοι, Κύριε, δόξα σοι».
    gb.push(t(`${lect.gospel.book} αγίου Ευαγγελίου το ανάγνωσμα.`, 'D'), t('Πρόσχωμεν.', 'I'), t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'));
    gb.push(v(`Ευαγγέλιον · ${lectionRef(lect.gospel)}`, ref('Ευαγγέλιον', sourceName, lectionRef(lect.gospel)), lect.gospel.text || undefined));
    if (lect.altGospel) gb.push(r(`${lect.source === 'day' ? 'Ή του Αγίου' : 'Ή της ημέρας'}: ${lectionRef(lect.altGospel)}.`));
  } else {
    gb.push(v('Ευαγγέλιον', ref('Ευαγγέλιον', reads.source, reads.gospel ?? 'κατά το Αποστολοευαγγέλιον')));
  }
  gb.push(t('Ειρήνη σοι τω ευαγγελιζομένω.', 'I'), t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'));
  sections.push({ id: 'gospel', title: 'Ευαγγέλιον', blocks: gb });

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
  sections.push({ id: 'anaphora', title: 'Η Αγία Αναφορά', blocks: [...ANAPHORA, megalynarionBlock(ctx)] });

  // 13. Πάτερ ημών, Κοινωνικό
  sections.push({ id: 'communion-hymn', title: 'Η Κυριακή Προσευχή · Κοινωνικόν', blocks: [...AFTER_IT_IS_TRULY_RIGHT, r('Ευχαί προ της Θείας Κοινωνίας.'), ...PRE_COMMUNION_PRAYERS, communionHymnBlock(ctx)] });

  // 14. Θεία Κοινωνία
  sections.push({ id: 'communion', title: 'Μετάληψις · Ευχαριστία', blocks: [...COMMUNION, ...afterCommunion(paschal)] });

  // 15. Απόλυση
  sections.push({ id: 'dismissal', title: 'Ευχή Οπισθάμβωνος · Απόλυσις', blocks: [...AMBO_PRAYER, ...dismissalBlocks(ctx, 'liturgy')] });

  // Οι ημέρες του DCS: τα μεταβλητά του DCS.
  applyDcsLiturgy(sections, ctx);

  if (f.main && f.main.rank !== 'simple') notes.unshift(`Θεία Λειτουργία της εορτής: ${shortName(f.main)}.`);
  return { id: 'liturgy', title: 'Θεία Λειτουργία', fixedBook: 'Ιερατικόν', sections, notes };
}
