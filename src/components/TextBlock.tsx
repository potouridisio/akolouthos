import type { Role, RubricBlock, TextBlock as TB } from '../data/types';
import { CodeTag } from './Tags';
import { MOTION } from './kit';

interface Props {
  block: TB | RubricBlock;
  code: string;
  here: boolean;
  checkMode: boolean;
  text: string;
  onTap: () => void;
}

/** Ποιος λέει τι: κυκλικό σήμα με χρώμα ανά ρόλο (σαν συνομιλία). */
const SPEAKER: Record<Role, { letter: string; name: string; cls: string }> = {
  I: { letter: 'Ι', name: 'Ιερεύς', cls: 'bg-brand text-byz-ink' },
  D: { letter: 'Δ', name: 'Διάκονος', cls: 'bg-role-d text-card' },
  X: { letter: 'Χ', name: 'Χορός', cls: 'bg-ink text-card' },
  An: { letter: 'Α', name: 'Αναγνώστης', cls: 'bg-ink-soft text-card' },
  L: { letter: 'Λ', name: 'Λαός', cls: 'bg-role-l text-card' },
  St: { letter: 'Σ', name: 'Στίχος', cls: 'bg-paper-2 text-ink-soft ring-1 ring-line' },
};

const HERE = 'bg-here';

/** Σταθερό κείμενο (με σήμα ρόλου, σαν γραμμή διαλόγου) ή τυπική διάταξη. */
export function TextBlock({ block, code, here, checkMode, text, onTap }: Props) {
  if (block.kind === 'rubric') {
    // Σύντομη επικεφαλίδα χωρίς τελεία («Ψαλμός 39», «Ωδή α΄»): υπότιτλος, όχι οδηγία.
    const heading = text.length <= 40 && !/[.·;!…]$/.test(text.trim());
    if (heading) {
      return (
        <p
          data-part="rubric"
          data-code={code}
          onClick={onTap}
          className={`mb-2 mt-6 border-t border-line pt-4 text-sm font-bold uppercase tracking-wider text-brand ${MOTION} ${here ? HERE : ''}`}
        >
          {checkMode && <CodeTag code={code} />}
          {text}
        </p>
      );
    }
    return (
      <p
        data-part="rubric"
        data-code={code}
        onClick={onTap}
        className={`my-4 rounded-lg px-4 py-2 text-sm font-medium italic text-rubric ${MOTION} ${here ? HERE : 'bg-paper-2'}`}
      >
        {checkMode && <CodeTag code={code} />}
        {text}
      </p>
    );
  }
  const sp = block.role ? SPEAKER[block.role] : null;
  return (
    <div data-part="piece" data-code={code} onClick={onTap} className={`-mx-2 flex gap-4 rounded-lg px-2 py-2 ${MOTION} ${here ? HERE : ''}`}>
      <span
        title={sp?.name}
        aria-label={sp?.name}
        className={`mt-px flex size-6 flex-none items-center justify-center rounded-md font-normal leading-none text-base ${sp ? sp.cls : 'invisible'}`}
      >
        {sp?.letter}
      </span>
      <p className="m-0 min-w-0 flex-1">
        {checkMode && <CodeTag code={code} />}
        {text}
      </p>
    </div>
  );
}
