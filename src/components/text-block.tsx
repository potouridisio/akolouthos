import type { Role, RubricBlock, TextBlock as TB } from '../data/types';
import { CodeTag } from './tags';
import { Marked } from './marked';
import { DOXA_MARK, isDoxaHeading, splitDoxaHeading } from '../typikon/tips';
import { COARSE, FOCUS, MOTION, placeTip, SUBHEADING, TIP_CLASS, TIP_SIDE, useTapTip } from './kit';
import { useRef, useState } from 'react';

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
  /** Κείμενο που λέγεται μυστικώς, στην αρχή της σειράς ή με άλλον ομιλητή: με την ένδειξη «Μυστικώς». */
  secretStart?: boolean;
}

/** Ποιος λέει τι: κυκλικό σήμα με χρώμα ανά ρόλο (σαν συνομιλία). */
const SPEAKER: Record<Role, { letter: string; name: string; hint: string; cls: string }> = {
  I: { letter: 'Ι', name: 'Ιερεύς', hint: 'Το λέει ο ιερέας.', cls: 'bg-brand text-byz-ink' },
  D: { letter: 'Δ', name: 'Διάκονος', hint: 'Το λέει ο διάκονος ή, όπου δεν υπάρχει, ο ιερέας.', cls: 'bg-role-d text-card' },
  X: { letter: 'Χ', name: 'Χορός', hint: 'Το ψάλλουν οι ψάλτες (ο χορός).', cls: 'bg-ink text-card' },
  An: { letter: 'Α', name: 'Αναγνώστης', hint: 'Το διαβάζει ο αναγνώστης.', cls: 'bg-ink-soft text-card' },
  L: { letter: 'Λ', name: 'Λαός', hint: 'Το λέει όλο το εκκλησίασμα.', cls: 'bg-role-l text-card' },
  St: { letter: 'Σ', name: 'Στίχος', hint: 'Στίχος ψαλμού. Λέγεται πριν από το τροπάριο που ακολουθεί.', cls: 'bg-gold-line text-ink' },
};

/** Σήμα ρόλου με εξήγηση: με hover στον υπολογιστή, με πάτημα στο κινητό (όπου το tooltip δεν ανοίγει μόνο του). */
export function RoleBadge({ role, faded = false }: { role: Role; faded?: boolean }) {
  const sp = SPEAKER[role];
  // Ελαφρύ tooltip (όχι Radix): μια ακολουθία έχει εκατοντάδες σήματα. Hover στον υπολογιστή, πάτημα στο κινητό.
  // (Ανοίγει με πάτημα μόνο στην αφή, ένα τη φορά. Στον υπολογιστή με hover, και το κλικ επιλέγει τη γραμμή.)
  const { open, setOpen, toggle } = useTapTip();
  // Θέση όπως όλα τα tooltip: από πάνω, στο κέντρο του σήματος (μετριέται στο hover/εστίαση).
  const tip = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<ReturnType<typeof placeTip> | null>(null);
  const place = (e: React.SyntheticEvent<HTMLElement>) => setPos(placeTip(e.currentTarget, tip.current));
  return (
    // (faded: σε συνέχεια του ίδιου ομιλητή αόρατο, και εμφανίζεται ομαλά όταν τονίζεται η γραμμή.)
    <span
      onMouseEnter={place}
      onFocus={place}
      aria-hidden={faded || undefined}
      className={`group/role relative flex h-7 flex-none items-center transition-opacity duration-200 ${faded ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      <button
        type="button"
        aria-label={sp.name}
        tabIndex={faded ? -1 : undefined}
        aria-expanded={open}
        onClick={(e) => {
          if (!COARSE) return;
          e.stopPropagation();
          toggle();
        }}
        onBlur={() => setOpen(false)}
        className={`flex size-6 items-center justify-center rounded-md font-normal leading-none text-base ${sp.cls} ${FOCUS}`}
      >
        {sp.letter}
      </button>
      <span
        ref={tip}
        role="tooltip"
        data-slot="tooltip-content"
        style={pos ? { left: pos.left, maxWidth: pos.max } : undefined}
        className={`${TIP_CLASS} ${TIP_SIDE[pos?.side ?? 'top'].at} group-hover/role:visible group-hover/role:translate-y-0 group-hover/role:scale-100 group-hover/role:opacity-100 ${open ? 'visible translate-y-0 scale-100 opacity-100' : `invisible ${TIP_SIDE[pos?.side ?? 'top'].from} scale-95 opacity-0`}`}
      >
        <span className="text-xs font-semibold">{sp.name}</span>
        <span className="opacity-80">{sp.hint}</span>
      </span>
    </span>
  );
}

const HERE = 'bg-here';

/** Η ένδειξη των κειμένων που λέγονται μυστικώς (ο όρος του Ιερατικού· το DCS γράφει «χαμηλοφώνως»). */
export const SECRET = 'Μυστικώς';
const SECRET_LABEL = 'text-xs font-medium italic text-rubric';

/** Σταθερό κείμενο (με σήμα ρόλου, σαν γραμμή διαλόγου) ή τυπική διάταξη. */
export function TextBlock({ block, code, here, checkMode, text, onTap, continued = false, first = false, secretStart = false }: Props) {
  if (block.kind === 'rubric') {
    // Σύντομη επικεφαλίδα χωρίς τελεία («Ψαλμός 39», «Ωδή α΄»): υπότιτλος, όχι οδηγία.
    const heading = text.length <= 40 && !/[.·;!…]$/.test(text.trim());
    if (heading) {
      return (
        // Τίτλος (όχι κείμενο που λέγεται): δεν παίρνει το «είμαι εδώ».
        <>
        {/* Υπότιτλος: 32px από το προηγούμενο κείμενο (8 του κομματιού + 24), 16 από τον τίτλο της ενότητας. 16 ώς το κείμενο. */}
        <p data-part="rubric" data-code={code} className={`mb-2 ${first ? 'mt-2' : 'mt-6'} leading-6 ${SUBHEADING}`}>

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
        <div data-part="rubric" data-code={code} className={`mb-2 ${first ? 'mt-2' : 'mt-6'}`}>
          {checkMode && <CodeTag code={code} />}
          {split ? (
            <>
              <span className="block">
                <Marked text={split.said} mark={DOXA_MARK} />
              </span>
              {split.title && <span className={`mt-4 block leading-6 ${SUBHEADING}`}>{split.title}</span>}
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
    <div data-part="piece" data-code={code} onClick={onTap} className={`-mx-2 flex gap-4 rounded-lg px-2 py-2 ${MOTION} ${here ? HERE : ''}`}>
      {/* Σε συνέχεια του ίδιου ομιλητή το σήμα εννοείται. Φαίνεται όταν η γραμμή είναι τονισμένη («είμαι εδώ»). */}
      {block.role && sp ? <RoleBadge role={block.role} faded={continued && !here} /> : <span className="w-6 flex-none" aria-hidden="true" />}
      {/* text-wrap: pretty: χωρίς μοναχικές λέξεις στην τελευταία γραμμή. */}
      {/* Μυστικώς (χαμηλοφώνως, όπως στο DCS): η ένδειξη στην αρχή της σειράς, το κείμενο απαλότερο. */}
      <p className={`m-0 min-w-0 flex-1 text-pretty ${block.secret ? 'text-ink-soft' : ''}`} data-secret={block.secret || undefined}>
        {checkMode && <CodeTag code={code} />}
        {block.secret && secretStart && <span className={`mb-1 block ${SECRET_LABEL}`}>{SECRET}</span>}
        <Marked text={text} mark={block.tip?.mark} />
      </p>
    </div>
  );
}
