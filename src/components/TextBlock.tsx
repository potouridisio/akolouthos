import { ROLE_LABELS, type RubricBlock, type TextBlock as TB } from '../data/types';

interface Props {
  block: TB | RubricBlock;
  code: string;
  here: boolean;
  checkMode: boolean;
  text: string;
  onTap: () => void;
}

/** Σταθερό κείμενο ή τυπική διάταξη. */
export function TextBlock({ block, code, here, checkMode, text, onTap }: Props) {
  if (block.kind === 'rubric') {
    return (
      <p className={`rubric${here ? ' here' : ''}`} data-code={code} onClick={onTap}>
        {checkMode && <span className="code">{code}</span>}
        {text}
      </p>
    );
  }
  return (
    <p className={`piece${here ? ' here' : ''}`} data-code={code} onClick={onTap}>
      {checkMode && <span className="code">{code}</span>}
      {block.role && <span className="role">{ROLE_LABELS[block.role]}</span>}
      {text}
    </p>
  );
}
