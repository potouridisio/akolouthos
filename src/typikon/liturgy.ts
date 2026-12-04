import type { Block, Section, Service } from '../data/types';
import { r, t, v } from '../data/build';
import { EKPH, ekteni, greatLitany, smallLitany } from '../data/horologion';
import {
  AFTER_AXION,
  ANAFORA,
  BEFORE_APOSTLE,
  BEFORE_GOSPEL,
  CATECHUMENS_AND_FAITHFUL,
  COMMUNION,
  CREED,
  EISODIKON_PASCHA,
  EISODIKON_SUNDAY,
  EISODIKON_WEEKDAY,
  GREAT_ENTRANCE,
  LIT_START,
  MONOGENIS,
  OPISTHAMVONOS,
  PLIROTHITO_PROSKOMIDIS,
  afterCommunion,
  antiphonBlocks,
  antiphons,
  paschaAntiphons,
  trisagionBlocks,
} from '../data/liturgy';
import { CHRISTOS_ANESTI } from '../data/movable';
import { asTone, dayMonth, toneName } from '../calendar';
import { feastRef, ref, shortName, type DayContext } from './context';
import { cycleKeys, lectionRef, liturgyLections, sundayToneVerses, weekdayVerses } from './lectionary';
import { feastTexts } from './sources';
import type { VerseBlock } from '../data/imported';
import {
  apolytikiaBlocks,
  apolytikiaPicks,
  dismissalBlocks,
  kontakionBlock,
  koinonikonBlock,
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
  if (ctx.period === 'lent' && ctx.weekday >= 1 && ctx.weekday <= 5) {
    notes.push('Καθημερινή της Μ. Τεσσαρακοστής: δεν τελείται Λειτουργία του Χρυσοστόμου (Τετάρτη και Παρασκευή τελείται η Προηγιασμένη).');
  }

  // 1. Αρχή
  const start: Block[] = [...LIT_START];
  if (paschal) {
    start.push(t(`${CHRISTOS_ANESTI} (τρις)`, 'X'));
  }
  start.push(...greatLitany());
  sections.push({ id: 'eirinika', title: 'Τα Ειρηνικά', blocks: start });

  // 2–4. Αντίφωνα
  const [a1, a2, a3] = bright ? paschaAntiphons() : antiphons(ctx.isSunday);
  if (feastAntiphons) {
    sections.push({
      id: 'antifona',
      title: 'Αντίφωνα της εορτής',
      blocks: [
        v('Α΄, Β΄ και Γ΄ αντίφωνο της εορτής', feastRef(f.main!, ctx, 'Θεία Λειτουργία', 'Αντίφωνα'), feastTexts(f.main!, ctx)?.liturgy?.antiphons),
        ...smallLitany(EKPH.kratos),
        t(MONOGENIS, 'X'),
        ...smallLitany(EKPH.agathos),
      ],
    });
  } else {
    sections.push({
      id: 'antifono-a',
      title: 'Αντίφωνον Α΄',
      blocks: [...antiphonBlocks(a1, true), ...smallLitany(EKPH.kratos)],
    });
    sections.push({
      id: 'antifono-b',
      title: 'Αντίφωνον Β΄ · Ο Μονογενής',
      blocks: [...antiphonBlocks(a2, true, MONOGENIS), ...smallLitany(EKPH.agathos)],
    });
    // Γ΄ αντίφωνο: στίχοι με το (πρώτο) απολυτίκιο
    const first = apolytikiaPicks(ctx, 'liturgy')[0];
    const g: Block[] = [];
    for (const verse of a3.verses) {
      g.push(t(verse, 'St'));
      if (a3.refrain) g.push(t(a3.refrain, 'X'));
      else if (first) g.push(v(first.label, first.ref, first.hymn.text, first.hymn.tone ? { tone: toneName(asTone(first.hymn.tone)) } : {}));
    }
    sections.push({ id: 'antifono-g', title: 'Αντίφωνον Γ΄', blocks: g });
  }

  // 5. Είσοδος
  const eis: Block[] = [r('Μικρά Είσοδος.'), t('Σοφία. Ορθοί.', 'D')];
  if (bright) eis.push(t(EISODIKON_PASCHA, 'X'));
  else if (feastAntiphons) eis.push(v('Εισοδικό της εορτής', feastRef(f.main!, ctx, 'Θεία Λειτουργία', 'Εισοδικό'), feastTexts(f.main!, ctx)?.liturgy?.eisodikon));
  else eis.push(t(ctx.isSunday ? EISODIKON_SUNDAY : EISODIKON_WEEKDAY, 'X'));
  eis.push(...apolytikiaBlocks(ctx, 'liturgy'));
  eis.push(kontakionBlock(ctx));
  sections.push({ id: 'eisodos', title: 'Η Είσοδος · Απολυτίκια · Κοντάκιον', blocks: eis });

  // 6. Τρισάγιο
  const tk = trisagionKind(ctx);
  sections.push({
    id: 'trisagio',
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
    ap.push(t(`${lect.apostle.book}.`, 'An'));
    ap.push(v(`Απόστολος · ${lectionRef(lect.apostle)}`, ref('Απόστολος', sourceName, lectionRef(lect.apostle)), lect.apostle.text || undefined));
    if (lect.altApostle) ap.push(r(`${lect.source === 'day' ? 'Ή του Αγίου' : 'Ή της ημέρας'}: ${lectionRef(lect.altApostle)}.`));
  } else {
    ap.push(v('Απόστολος', ref('Απόστολος', reads.source, reads.apostle ?? 'κατά το Αποστολοευαγγέλιον')));
  }
  const alleluia = (toneFirst ? (toneVerses?.alleluia ?? lect.apostle?.alleluia) : (lect.apostle?.alleluia ?? toneVerses?.alleluia)) ?? (!ctx.isSunday ? weekdayVerses(ctx.weekday)?.alleluia : undefined);
  ap.push(
    alleluia
      ? v('Αλληλουιάριον', verseRef(alleluia, 'Αλληλουιάριον'), verseText(alleluia), { tone: `Ήχος ${alleluia.tone.toLowerCase()}` })
      : v(
          'Αλληλουιάριον',
          ctx.isSunday && ctx.tone ? ref('Οκτώηχος', toneName(ctx.tone), 'Αλληλουιάριον') : ref('Αποστολοευαγγέλιον', reads.source, 'Αλληλουιάριον'),
        ),
  );
  // Καθημερινές της Τεσσαρακοστής (Δευτέρα–Παρασκευή): δεν τελείται Θεία Λειτουργία (εκτός από εορτή).
  // Επίσης: Μ. Δευτέρα–Μ. Τετάρτη (Προηγιασμένη) και Τετάρτη/Παρασκευή της Τυρινής («αλειτούργητοι»).
  const holyWeekPresanctified = ctx.offset >= -6 && ctx.offset <= -4;
  const cheesefareWedFri = ctx.offset === -53 || ctx.offset === -51;
  const lentWeekday = (ctx.period === 'lent' && ctx.weekday >= 1 && ctx.weekday <= 5 && !f.main) || holyWeekPresanctified || cheesefareWedFri;
  if (lentWeekday) {
    sections.push({
      id: 'apostolos',
      title: 'Προκείμενον · Απόστολος',
      blocks: [
        r(
          cheesefareWedFri
            ? 'Τετάρτη και Παρασκευή της Τυρινής δεν τελείται Θεία Λειτουργία. Στις Ώρες αναγινώσκονται τα αναγνώσματα της Προφητείας.'
            : holyWeekPresanctified
              ? 'Τελείται η Λειτουργία των Προηγιασμένων. Μετά τα αναγνώσματα του Εσπερινού αναγινώσκεται το Ευαγγέλιον της ημέρας, χωρίς Απόστολο.'
              : 'Τις καθημερινές της Τεσσαρακοστής δεν τελείται Θεία Λειτουργία. Τετάρτη και Παρασκευή η Λειτουργία των Προηγιασμένων (χωρίς Απόστολο και Ευαγγέλιον, εκτός από εορτή).',
        ),
      ],
    });
  } else sections.push({ id: 'apostolos', title: 'Προκείμενον · Απόστολος', blocks: ap });

  // 8. Ευαγγέλιο
  const gb: Block[] = [...BEFORE_GOSPEL];
  if (lect.gospel) {
    gb.push(v(`Ευαγγέλιον · ${lectionRef(lect.gospel)}`, ref('Ευαγγέλιον', sourceName, lectionRef(lect.gospel)), lect.gospel.text || undefined));
    if (lect.altGospel) gb.push(r(`${lect.source === 'day' ? 'Ή του Αγίου' : 'Ή της ημέρας'}: ${lectionRef(lect.altGospel)}.`));
  } else {
    gb.push(v('Ευαγγέλιον', ref('Ευαγγέλιον', reads.source, reads.gospel ?? 'κατά το Αποστολοευαγγέλιον')));
  }
  gb.push(t('Δόξα σοι, Κύριε, δόξα σοι.', 'X'));
  if (!lentWeekday || holyWeekPresanctified) sections.push({ id: 'evangelio', title: 'Ευαγγέλιον', blocks: gb });

  // 9. Εκτενής
  sections.push({ id: 'ektenis', title: 'Η Εκτενής', blocks: ekteni() });

  // 10. Χερουβικός
  sections.push({
    id: 'cherouvikos',
    title: 'Η Είσοδος των Τιμίων Δώρων',
    blocks: [...CATECHUMENS_AND_FAITHFUL, ...GREAT_ENTRANCE],
  });

  // 11. Πληρωθήτω, Σύμβολο
  sections.push({ id: 'symvolo', title: 'Τα Πληρωτικά · Ασπασμός και Ομολογία', blocks: [...PLIROTHITO_PROSKOMIDIS, ...CREED] });

  // 12. Αναφορά, Άξιόν εστιν
  sections.push({ id: 'anafora', title: 'Η Αγία Αναφορά', blocks: [...ANAFORA, megalynarionBlock(ctx)] });

  // 13. Πάτερ ημών, Κοινωνικό
  sections.push({ id: 'koinoniko', title: 'Η Κυριακή Προσευχή · Κοινωνικόν', blocks: [...AFTER_AXION, koinonikonBlock(ctx)] });

  // 14. Θεία Κοινωνία
  sections.push({ id: 'koinonia', title: 'Μετάληψις · Ευχαριστία', blocks: [...COMMUNION, ...afterCommunion(paschal)] });

  // 15. Απόλυση
  sections.push({ id: 'apolysi', title: 'Ευχή Οπισθάμβωνος · Απόλυσις', blocks: [...OPISTHAMVONOS, ...dismissalBlocks(ctx, 'liturgy')] });

  if (f.main && f.main.rank !== 'simple') notes.unshift(`Θεία Λειτουργία της εορτής: ${shortName(f.main)}.`);
  return { id: 'liturgy', title: 'Θεία Λειτουργία', fixedBook: 'Ιερατικόν', sections, notes };
}
