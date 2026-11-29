import { ROLE_LABELS, type VariableBlock as VB } from '../data/types';
import { refText } from '../lib/format';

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
    <div id={id} className={`var${here ? ' here' : ''}`} data-code={code} data-book={refText(block.ref)} onClick={onTap}>
      <div className="var-head">
        {checkMode && <span className="code">{code}</span>}
        <span className="var-label">{block.label}</span>
        {block.tone && <span className="var-tone">{block.tone}</span>}
      </div>
      <div className="var-ref">📖 {refText(block.ref)}</div>
      {lines.length > 0 ? (
        lines.map((l, i) => (
          <p key={i} className="var-text">
            {i === 0 && block.role && <span className="role">{ROLE_LABELS[block.role]}</span>}
            {l.startsWith('Στίχ. ') ? (
              <>
                <span className="role">Στίχ.</span>
                {l.slice(6)}
              </>
            ) : (
              l
            )}
          </p>
        ))
      ) : (
        <p className="var-missing">Το κείμενο δεν υπάρχει ακόμη στην εφαρμογή· δείτε το στο βιβλίο, στο σημείο που δείχνει η παραπομπή.</p>
      )}
      {block.note && <p className="var-note">{block.note}</p>}
    </div>
  );
}
