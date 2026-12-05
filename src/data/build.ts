import type { Ref, RubricBlock, Role, TextBlock, VariableBlock } from './types';

/** Σταθερό κείμενο με προαιρετικό ρόλο. */
export function t(text: string, role?: Role): TextBlock {
  return role ? { kind: 'text', text, role } : { kind: 'text', text };
}

/** Κείμενο που λέγεται μυστικώς (χαμηλοφώνως), όπως σημειώνει το DCS. */
export function secret(text: string, role?: Role): TextBlock {
  return { ...t(text, role), secret: true };
}

/** Τυπική διάταξη. */
export function r(text: string): RubricBlock {
  return { kind: 'rubric', text };
}

/** Μεταβλητό μέρος. */
export function v(
  label: string,
  ref: Ref,
  text?: string,
  extra: Partial<Omit<VariableBlock, 'kind' | 'label' | 'ref' | 'text'>> = {},
): VariableBlock {
  const block: VariableBlock = { kind: 'var', label, ref, ...extra };
  if (text) block.text = text;
  return block;
}

/**
 * Πριν από την απόλυση: «Δόξα σοι, Χριστέ ο Θεός, η ελπίς ημών, δόξα σοι», όπως στα ελληνικά κείμενα (Ιερατικόν,
 * glt.goarch.org, myriobiblos.gr) αντί του «Δόξα σοι ο Θεός ημών, δόξα σοι» του DCS.
 */
export const GLORY_TO_CHRIST = 'Δόξα σοι, Χριστέ ο Θεός, η ελπίς ημών, δόξα σοι.';
export const GLORY = 'Δόξα Πατρί και Υιώ και αγίω Πνεύματι.';
export const BOTH_NOW = 'Και νυν και αεί και εις τους αιώνας των αιώνων. Αμήν.';
export const GLORY_BOTH_NOW = `${GLORY} ${BOTH_NOW}`;
