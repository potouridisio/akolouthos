import { ROLE_LABELS, type VariableBlock as VB } from "../data/types";
import { refText } from "../lib/format";
import { CodeTag, RoleTag } from "./Tags";
import { Button, IconBook, IconChurch, MOTION, NOTE, SUBHEADING, VAR_BADGE } from "./kit";
import { WithAbbreviations } from "./Abbrev";
import { TipLine } from "./TipLine";
import { Marked } from "./Marked";
import { DOXA_MARK, DOXA_TIP, isDoxaHeading, splitDoxaHeading } from "../typikon/tips";

interface Props {
  block: VB;
  id: string;
  code: string;
  here: boolean;
  checkMode: boolean;
  text: string | undefined;
  onTap: () => void;
  /** Ανοίγει την επιλογή ναού (για τη θέση του απολυτικίου του Ναού χωρίς επιλεγμένο ναό). */
  onChurch?: () => void;
}

/** Μεταβλητό μέρος σε χρυσό πλαίσιο, πάντα με την παραπομπή. */
export function VariableBlock({
  block,
  id,
  code,
  here,
  checkMode,
  text,
  onTap,
  onChurch,
}: Props) {
  const lines = text ? text.split("\n") : [];
  return (
    <div
      id={id}
      data-part="var"
      data-code={code}
      data-book={refText(block.ref)}
      onClick={onTap}
      className={`my-4 rounded-2xl px-4 py-4 ring-1 ${MOTION} ${here ? "bg-here ring-brand" : "bg-card ring-gold-line"}`}
    >
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-2 font-sans">
        {checkMode && <CodeTag code={code} />}
        <span className={VAR_BADGE}>
          {block.label}
        </span>
        {block.tone && (
          <span className={NOTE}>
            {block.tone}
          </span>
        )}
      </div>
      <div
        data-part="var-ref"
        className="mb-2 mt-2 flex items-start gap-2 text-xs leading-4 text-ink-soft"
      >
        {/* Εικονίδιο ίσο με το ύψος γραμμής (16px): στοιχίζεται με την πρώτη γραμμή και όταν η παραπομπή αναδιπλώνεται. */}
        <IconBook className="size-4 flex-none" />
        <span className="min-w-0">{refText(block.ref)}</span>
      </div>
      {lines.length > 0 ? (
        <div className="space-y-2">
          {lines.map((l, i) => {
            // «[[ετικέτα]] κείμενο»: κόκκινη επικεφαλίδα του βιβλίου (π.χ. «Ο Ειρμός», «Θεοτοκίον»).
            const labelled = /^\[\[(.+?)\]\]\s*([\s\S]*)$/.exec(l);
            return (
              <p key={i} data-part="var-text" className="m-0">
                {i === 0 && block.role && (
                  <RoleTag label={ROLE_LABELS[block.role]} />
                )}
                {labelled ? (
                  <>
                    {/* Η γραμμή, μετά (σε «Δόξα…») η οδηγία του σταυρού, μετά ο υπότιτλος. Στο «Δόξα… Και νυν… Σταυροθεοτοκίο»
                        το «Δόξα… Και νυν…» λέγεται (κείμενο, με το «Δόξα…» χρωματισμένο) και μόνο το «Σταυροθεοτοκίο» είναι τίτλος. */}
                    {(() => {
                      const head = labelled[1] ?? '';
                      const split = splitDoxaHeading(head);
                      return (
                        <span className={`mb-2 block ${i > 0 ? "fade-divider-inset mt-6 pt-4" : "mt-1"}`}>
                          {isDoxaHeading(head) && <TipLine tip={DOXA_TIP} className="mb-4 mt-2" />}
                          {split ? (
                            <>
                              <span className="block">
                                <Marked text={split.said} mark={DOXA_MARK} />
                              </span>
                              {split.title && (
                                <span className={`mt-4 block ${SUBHEADING} text-brand`}>
                                  <WithAbbreviations text={split.title} />
                                </span>
                              )}
                            </>
                          ) : (
                            <span className={`block ${SUBHEADING} text-brand`}>
                              <WithAbbreviations text={head} />
                            </span>
                          )}
                        </span>
                      );
                    })()}
                    <Marked text={labelled[2] ?? ''} mark={DOXA_MARK} />
                  </>
                ) : l.startsWith("Στίχ. ") ? (
                  <>
                    <RoleTag label="Στίχ." />
                    <WithAbbreviations text={l.slice(6)} />
                  </>
                ) : (
                  <Marked text={l} mark={DOXA_MARK} />
                )}
              </p>
            );
          })}
        </div>
      ) : (
        block.needsChurch ? (
          // Χωρίς επιλεγμένο ναό: εξήγηση και μικρό κουμπί για επιλογή (δεν «πατά» το ίδιο το κομμάτι).
          <div data-part="var-missing" className="flex items-center justify-between gap-4">
            <p className="m-0 text-sm italic text-ink-soft">Δεν έχει επιλεγεί ναός· εδώ λέγεται το απολυτίκιο του Ναού.</p>
            {onChurch && (
              <Button
                className="flex-none"
                onClick={(e) => {
                  e.stopPropagation();
                  onChurch();
                }}
              >
                <IconChurch />
                Επιλογή ναού
              </Button>
            )}
          </div>
        ) : (
          <p data-part="var-missing" className="m-0 text-sm italic text-ink-soft">
            Το κείμενο δεν υπάρχει ακόμη στην εφαρμογή· δείτε το στο βιβλίο, στο
            σημείο που δείχνει η παραπομπή.
          </p>
        )
      )}
      {block.note && (
        <p className="mb-0 mt-2 text-xs italic text-rubric">{block.note}</p>
      )}
    </div>
  );
}
