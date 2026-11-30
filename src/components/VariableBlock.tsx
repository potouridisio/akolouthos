import { ROLE_LABELS, type VariableBlock as VB } from '../data/types';
import { refText } from '../lib/format';
import { CodeTag, RoleTag } from './Tags';
import { IconBook, MOTION } from './ui';

interface Props {
  block: VB;
  id: string;
  code: string;
  here: boolean;
  checkMode: boolean;
  text: string | undefined;
  onTap: () => void;
}

/** Μεταβλητό μέρος σε χρυσό πλαίσιο, πάντα με την παραπομπή. */
export function VariableBlock({ block, id, code, here, checkMode, text, onTap }: Props) {
  const lines = text ? text.split('\n') : [];
  return (
    <div
      id={id}
      data-part="var"
      data-code={code}
      data-book={refText(block.ref)}
      onClick={onTap}
      className={`my-3 rounded-r-2xl rounded-l-md border-l-4 border-gold-line px-4 py-3 outline-2 outline-transparent ${MOTION} ${
        here ? 'bg-here outline-gold-line' : 'bg-gold-bg'
      }`}
    >
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1.5 font-sans">
        {checkMode && <CodeTag code={code} />}
        <span className="text-xs font-bold uppercase tracking-wider text-gold">{block.label}</span>
        {block.tone && <span className="text-xs font-semibold text-rubric">{block.tone}</span>}
      </div>
      <div data-part="var-ref" className="mb-2 mt-1 flex items-start gap-1.5 font-sans text-xs text-ink-soft">
        <IconBook className="mt-px size-3.5 flex-none" />
        <span>{refText(block.ref)}</span>
      </div>
      {lines.length > 0 ? (
        <div className="space-y-2">
          {lines.map((l, i) => {
            // «[[ετικέτα]] κείμενο»: κόκκινη επικεφαλίδα του βιβλίου (π.χ. «Ο Ειρμός», «Θεοτοκίον»).
            const labelled = /^\[\[(.+?)\]\]\s*([\s\S]*)$/.exec(l);
            return (
              <p key={i} data-part="var-text" className="m-0">
                {i === 0 && block.role && <RoleTag label={ROLE_LABELS[block.role]} />}
                {labelled ? (
                  <>
                    <span className="mb-0.5 block font-sans text-xs italic text-rubric">{labelled[1]}</span>
                    {labelled[2]}
                  </>
                ) : l.startsWith('Στίχ. ') ? (
                  <>
                    <RoleTag label="Στίχ." />
                    {l.slice(6)}
                  </>
                ) : (
                  l
                )}
              </p>
            );
          })}
        </div>
      ) : (
        <p data-part="var-missing" className="m-0 font-sans text-sm italic text-ink-soft">
          Το κείμενο δεν υπάρχει ακόμη στην εφαρμογή· δείτε το στο βιβλίο, στο σημείο που δείχνει η παραπομπή.
        </p>
      )}
      {block.note && <p className="mb-0 mt-1.5 font-sans text-xs italic text-rubric">{block.note}</p>}
    </div>
  );
}
