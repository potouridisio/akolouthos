import type { Role, RubricBlock, TextBlock as TB } from '../data/types';
import { CodeTag } from './tags';
import { Marked } from './marked';
import { DOXA_MARK, isDoxaHeading, splitDoxaHeading } from '../typikon/tips';
import { InfoPopover, MOTION, SUBHEADING } from './kit';
import { loose } from '../lib/greek';

interface Props {
  block: TB | RubricBlock;
  code: string;
  here: boolean;
  checkMode: boolean;
  text: string;
  onTap: () => void;
  /** Ίδιος ομιλητής με το προηγούμενο κομμάτι: χωρίς σήμα (εννοείται). */
  continued?: boolean;
  /** Το πρώτο κομμάτι της ενότητας (αμέσως κάτω από τον τίτλο της). */
  first?: boolean;
}

/** Ποιος λέει τι: κυκλικό σήμα με χρώμα ανά ρόλο (σαν συνομιλία). */
const SPEAKER: Record<Role, { letter: string; name: string; hint: string; cls: string }> = {
  I: { letter: 'Ι', name: 'Ιερέας', hint: 'Το λέει ο ιερέας.', cls: 'bg-brand text-byz-ink' },
  D: { letter: 'Δ', name: 'Διάκονος', hint: 'Το λέει ο διάκονος ή, όπου δεν υπάρχει, ο ιερέας.', cls: 'bg-role-d text-card' },
  X: { letter: 'Χ', name: 'Χορός', hint: 'Το ψάλλει ο χορός (οι ψάλτες).', cls: 'bg-ink text-card' },
  An: { letter: 'Α', name: 'Αναγνώστης', hint: 'Το διαβάζει ο αναγνώστης.', cls: 'bg-ink-soft text-card' },
  L: { letter: 'Λ', name: 'Λαός', hint: 'Το λέει ο λαός (όλο το εκκλησίασμα).', cls: 'bg-role-l text-card' },
  St: { letter: 'Σ', name: 'Στίχος', hint: 'Στίχος ψαλμού. Λέγεται πριν από το τροπάριο που ακολουθεί.', cls: 'bg-gold-line text-ink' },
};

/** Σήμα ρόλου: με πάτημα, ποιος είναι και τι κάνει (popover). */
export function RoleBadge({ role, faded = false }: { role: Role; faded?: boolean }) {
  const sp = SPEAKER[role];
  return (
    // (faded: σε συνέχεια του ίδιου ομιλητή αόρατο, και εμφανίζεται ομαλά όταν τονίζεται η γραμμή.)
    // Ύψος όσο η πρώτη γραμμή του κειμένου (1lh), που μεγαλώνει με το μέγεθος γραμμάτων. Το ίδιο το σήμα μένει 24px.
    <span
      aria-hidden={faded || undefined}
      className={`flex h-[1lh] flex-none items-center transition-opacity duration-200 ${faded ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      <InfoPopover
        title={sp.name}
        text={sp.hint}
        aria-label={sp.name}
        tabIndex={faded ? -1 : undefined}
        className={`flex size-6 items-center justify-center rounded-md text-[1rem] font-normal leading-none ${sp.cls}`}
      >
        {sp.letter}
      </InfoPopover>
    </span>
  );
}

const HERE = 'bg-here';

/** Ένδειξη δίπλα στο κείμενο (π.χ. ο ήχος του «Δόξα» πριν από Δοξαστικό). */
const LABEL = 'text-xs font-medium italic text-rubric';

/** Σταθερό κείμενο (με σήμα ρόλου, σαν γραμμή διαλόγου) ή τυπική διάταξη. */
export function TextBlock({ block, code, here, checkMode, text, onTap, continued = false, first = false }: Props) {
  if (block.kind === 'rubric') {
    // Σύντομη επικεφαλίδα χωρίς τελεία («Ψαλμός 39», «Ωδή α΄»): υπότιτλος, όχι οδηγία.
    const heading = text.length <= 40 && !loose(/[.·;!…]$/).test(text.trim());
    if (heading) {
      return (
        // Τίτλος (όχι κείμενο που λέγεται): δεν παίρνει το «είμαι εδώ».
        <>
        {/* Υπότιτλος: 48px από το προηγούμενο κείμενο (8 του κομματιού + 40), για να ξεχωρίζουν τα μέρη· 16 από τον τίτλο της ενότητας. 16 ώς το κείμενο. */}
        <p data-part="rubric" data-code={code} className={`mb-2 ${first ? 'mt-2' : 'mt-10'} block leading-normal ${SUBHEADING}`}>
          {checkMode && <CodeTag code={code} />}
          {text}
        </p>
        </>
      );
    }
    // «Δόξα… Και νυν…» (και «Δόξα… Και νυν… Θεοτοκίο»): όπως στα μεταβλητά, το «Δόξα…» ως κείμενο που λέγεται (με τη
    // φράση της οδηγίας χρωματισμένη) και ο τίτλος από κάτω, όχι κουτί οδηγίας.
    if (isDoxaHeading(text)) {
      const split = splitDoxaHeading(text);
      return (
        <div data-part="rubric" data-code={code} className={`mb-2 ${first ? 'mt-2' : 'mt-10'}`}>
          {checkMode && <CodeTag code={code} />}
          {split ? (
            <>
              <span className="block">
                <Marked text={split.said} mark={DOXA_MARK} />
              </span>
              {split.title && <span className={`mt-4 block leading-normal ${SUBHEADING}`}>{split.title}</span>}
            </>
          ) : (
            <span className="block">
              <Marked text={text} mark={DOXA_MARK} />
            </span>
          )}
        </div>
      );
    }
    return (
      // Οδηγία (δε λέγεται): δεν παίρνει το «είμαι εδώ», όπως και οι επικεφαλίδες. (Πάτημα μόνο στη Λειτουργία ελέγχου,
      // για την αντιγραφή του κωδικού.)
      <p
        data-part="rubric"
        data-code={code}
        onClick={checkMode ? onTap : undefined}
        className="my-2 rounded-lg bg-paper-2 px-4 py-2 text-sm font-medium italic text-rubric"
      >
        {checkMode && <CodeTag code={code} />}
        <Marked text={text} mark={block.tip?.mark} />
      </p>
    );
  }
  const sp = block.role ? SPEAKER[block.role] : null;
  return (
    <div data-part="piece" data-code={code} data-role={block.role} onClick={onTap} className={`-mx-2 flex gap-4 rounded-lg px-2 py-2 ${MOTION} ${here ? HERE : ''}`}>
      {/* Σε συνέχεια του ίδιου ομιλητή το σήμα εννοείται. Φαίνεται όταν η γραμμή είναι τονισμένη («είμαι εδώ»).
          (key: όταν αλλάζει το κείμενο, π.χ. με καρτέλα, το σήμα αλλάζει αμέσως μαζί του, χωρίς το δικό του σβήσιμο.) */}
      {block.role && sp ? <RoleBadge key={String(continued)} role={block.role} faded={continued && !here} /> : <span className="w-6 flex-none" aria-hidden="true" />}
      {/* text-wrap: pretty: χωρίς μοναχικές λέξεις στην τελευταία γραμμή. */}
      <p className="m-0 min-w-0 flex-1 text-pretty">
        {checkMode && <CodeTag code={code} />}
        <Marked text={text} mark={block.tip?.mark} />
        {/* Ο ήχος (π.χ. το «Δόξα» πριν από Δοξαστικό): στο πλάι του κειμένου, για να μη μεγαλώνει η γραμμή. */}
        {block.tone && <span className={`ml-2 ${block.tone.length > 24 ? '' : 'whitespace-nowrap'} ${LABEL}`}>{block.tone}</span>}
      </p>
    </div>
  );
}
