import { ROLE_LABELS, type RubricBlock, type TextBlock as TB } from '../data/types';
import { CodeTag, RoleTag } from './Tags';
import { MOTION } from './ui';

interface Props {
  block: TB | RubricBlock;
  code: string;
  here: boolean;
  checkMode: boolean;
  text: string;
  onTap: () => void;
}

// Το περίγραμμα υπάρχει πάντα (διάφανο), ώστε να αλλάζει ομαλά μόνο το χρώμα του.
const HERE = 'bg-here outline-gold-line';

/** Σταθερό κείμενο ή τυπική διάταξη. */
export function TextBlock({ block, code, here, checkMode, text, onTap }: Props) {
  const base = `m-0 rounded-md px-1.5 py-1 outline-2 outline-transparent ${MOTION}`;
  if (block.kind === 'rubric') {
    return (
      <p
        data-part="rubric"
        data-code={code}
        onClick={onTap}
        className={`${base} mt-1.5 text-base italic text-rubric ${here ? HERE : ''}`}
      >
        {checkMode && <CodeTag code={code} />}
        {text}
      </p>
    );
  }
  return (
    <p data-part="piece" data-code={code} onClick={onTap} className={`${base} mt-0.5 ${here ? HERE : ''}`}>
      {checkMode && <CodeTag code={code} />}
      {block.role && <RoleTag label={ROLE_LABELS[block.role]} />}
      {text}
    </p>
  );
}
