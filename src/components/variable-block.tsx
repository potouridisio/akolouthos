import type React from "react";
import type { Role, VariableBlock as VB } from "../data/types";
import { plainLabel, refText } from "../lib/format";
import { CodeTag } from "./tags";
import { BOOK_CHIP, Button, IconBook, IconChurch, MOTION, NOTE, InfoPopover, SUBHEADING, TapTip, VAR_BADGE } from "./kit";
import { WithAbbreviations } from "./abbrev";
import { TipLine } from "./tip-line";
import { RoleBadge } from "./text-block";
import { Marked } from "./marked";
import { Card } from "@/components/ui/card";
import { DOXA_MARK, DOXA_TIP, isDoxaHeading, lineTip, splitDoxaHeading } from "../typikon/tips";

interface Props {
  block: VB;
  id: string;
  code: string;
  checkMode: boolean;
  text: string | undefined;
  /** Η τονισμένη στροφή («είμαι εδώ»), αν είναι μία από τις στροφές του κειμένου. */
  hereLine?: number | null;
  /** Πάτημα σε στροφή: τονίζεται μόνο αυτή (όπως τα σταθερά κείμενα). */
  onTapLine?: (i: number, text: string) => void;
  /** Ανοίγει την επιλογή ναού (για τη θέση του απολυτικίου του Ναού χωρίς επιλεγμένο ναό). */
  onChurch?: () => void;
}

/** Μεταβλητό μέρος σε χρυσό πλαίσιο, πάντα με την παραπομπή. */
export function VariableBlock({
  block,
  id,
  code,
  checkMode,
  text,
  hereLine = null,
  onTapLine,
  onChurch,
}: Props) {
  const lines = text ? text.split("\n") : [];
  // Ο ρόλος κάθε στροφής (ο στίχος: Σ) και αν συνεχίζει τον ίδιο ομιλητή: τότε το σήμα κρύβεται και φαίνεται μόνο
  // όταν τονίζεται η στροφή, όπως στα σταθερά κείμενα. Η πρώτη στροφή της κάρτας έχει πάντα σήμα (ακόμη κι αν το
  // προηγούμενο κομμάτι το λέει ο ίδιος), και ένας υπότιτλος (π.χ. «Δόξα…») ξεκινά από την αρχή.
  const speakers: { role?: Role; continued: boolean }[] = [];
  let prev: Role | undefined;
  for (const l of lines) {
    if (l.startsWith("[[")) prev = undefined;
    const role: Role | undefined = l.startsWith("Στίχ. ") ? "St" : block.role;
    speakers.push({ role, continued: !!role && role === prev });
    prev = role;
  }
  return (
    <Card
      id={id}
      data-part="var"
      // (Χωρίς βιβλίο στις πηγές: «-», η μπάρα δε δείχνει βιβλίο.)
      data-book={block.ref.book ? refText(block.ref) : '-'}
      className="my-2 gap-0 rounded-2xl px-4 py-4 shadow-none"
    >
      {/* Μία σειρά: η ετικέτα (και ο ήχος) αριστερά, το βιβλίο δεξιά. Μόνο το όνομα του βιβλίου· με πάτημα, το σημείο του βιβλίου (popover). */}
      {/* (Οι στροφές έχουν δικό τους padding 8px: το κενό γύρω τους μένει 16px, όπως πάνω από την ετικέτα.) */}
      <div className={`${lines.length > 0 ? "mb-2" : "mb-4"} flex items-start gap-2 font-sans`}>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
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
        {block.ref.book && (
          block.ref.path.some(Boolean) ? (
            <InfoPopover
              data-part="var-ref"
              title={plainLabel(block.ref.book)}
              text={plainLabel(block.ref.path.filter(Boolean).join(', '))}
              className={`${BOOK_CHIP} max-w-3/5 flex-none hover:text-ink ${MOTION}`}
            >
              <IconBook className="size-3.5 flex-none" />
              <span className="min-w-0 truncate">{plainLabel(block.ref.book)}</span>
            </InfoPopover>
          ) : (
            <TapTip text={plainLabel(block.ref.book)} className="max-w-3/5 flex-none">
              <span data-part="var-ref" className={BOOK_CHIP}>
                <IconBook className="size-3.5 flex-none" />
                <span className="min-w-0 truncate">{plainLabel(block.ref.book)}</span>
              </span>
            </TapTip>
          )
        )}
      </div>
      {lines.length > 0 ? (
        <ol className="-mb-2 mt-0 list-none p-0">
          {lines.map((l, i) => {
            // «[[ετικέτα]] κείμενο»: κόκκινη επικεφαλίδα του βιβλίου (π.χ. «Ο Ειρμός», «Θεοτοκίον»).
            const labelled = /^\[\[(.+?)\]\]\s*([\s\S]*)$/.exec(l);
            // Η στροφή: το μόνο μέρος που πατιέται και τονίζεται («είμαι εδώ»), με το σήμα ρόλου αριστερά (όπως τα σταθερά κείμενα).
            const sp = speakers[i]!;
            const stanza = (content: React.ReactNode) => (
              <div
                data-part="var-stanza"
                data-code={`${code}#${i}`}
                data-role={sp.role}
                onClick={
                  onTapLine
                    ? (e) => {
                        e.stopPropagation();
                        onTapLine(i, l);
                      }
                    : undefined
                }
                className={`-mx-2 flex gap-4 rounded-lg px-2 py-2 ${MOTION} ${hereLine === i ? "bg-here" : ""}`}
              >
                {sp.role ? <RoleBadge key={String(sp.continued)} role={sp.role} faded={sp.continued && hereLine !== i} /> : <span className="w-6 flex-none" aria-hidden="true" />}
                <div className="min-w-0 flex-1 text-pretty">{content}</div>
              </div>
            );
            return (
              <li key={i} data-part="var-text">
                {labelled ? (
                  <>
                    {/* Η γραμμή, μετά (σε «Δόξα…») η οδηγία του σταυρού, μετά ο υπότιτλος. Στο «Δόξα… Και νυν… Σταυροθεοτοκίο»
                        το «Δόξα… Και νυν…» λέγεται (κείμενο, με το «Δόξα…» χρωματισμένο) και μόνο το «Σταυροθεοτοκίο» είναι τίτλος. */}
                    {(() => {
                      const head = labelled[1] ?? '';
                      const split = splitDoxaHeading(head);
                      return (
                        <div className={`mb-2 ${i > 0 ? "mt-10" : "mt-4"}`}>
                          {isDoxaHeading(head) && <TipLine tip={DOXA_TIP} className="mb-4 mt-0" />}
                          {split ? (
                            <>
                              <span className="block">
                                <Marked text={split.said} mark={DOXA_MARK} />
                              </span>
                              {split.title && (
                                <span className={`mt-4 block leading-normal ${SUBHEADING}`}>
                                  <WithAbbreviations text={split.title} />
                                </span>
                              )}
                            </>
                          ) : (
                            <span className={`block leading-normal ${SUBHEADING}`}>
                              <WithAbbreviations text={head} />
                            </span>
                          )}
                        </div>
                      );
                    })()}
                    {labelled[2] && stanza(<Marked text={labelled[2]} mark={DOXA_MARK} />)}
                  </>
                ) : l.startsWith("Στίχ. ") ? (
                  stanza(<WithAbbreviations text={l.slice(6)} />)
                ) : (
                  (() => {
                    // Οδηγία μέσα στην κάρτα (π.χ. ο σταυρός στο «Δόξα Πατρί…» της Δοξολογίας), πριν από την παράγραφο.
                    const tip = i > 0 ? lineTip(l) : null;
                    return (
                      <>
                        {tip && <TipLine tip={tip} className="mb-2 mt-4" />}
                        {stanza(<Marked text={l} mark={tip?.mark ?? DOXA_MARK} />)}
                      </>
                    );
                  })()
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        block.needsChurch ? (
          // Χωρίς επιλεγμένο ναό: εξήγηση και μικρό κουμπί για επιλογή (δεν «πατά» το ίδιο το κομμάτι).
          <div data-part="var-missing" className="flex items-center justify-between gap-4">
            <p className="m-0 text-sm italic text-ink-soft">Δεν έχει επιλεγεί ναός. Εδώ λέγεται το απολυτίκιο του Ναού.</p>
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
            Το κείμενο δεν υπάρχει ακόμη στην εφαρμογή. Δείτε το στο βιβλίο, στο
            σημείο που δείχνει η παραπομπή.
          </p>
        )
      )}
      {block.note && (
        <p className="mb-0 mt-4 text-xs italic text-rubric">{block.note}</p>
      )}
    </Card>
  );
}
