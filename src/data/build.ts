import type { Ref, RubricBlock, Role, TextBlock, VariableBlock } from './types';

/** Σταθερό κείμενο με προαιρετικό ρόλο. */
export function t(text: string, role?: Role): TextBlock {
  return role ? { kind: 'text', text, role } : { kind: 'text', text };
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
 * Πριν από την απόλυση: «Δόξα σοι, ο Θεός, η ελπίς ημών, δόξα σοι», όπως στα φυλλάδια των ενοριών
 * (users.uoa.gr/~nektar/fyllades, Ι.Ν. Αγίου Γεωργίου Κουλούρας Βέροιας), αντί του «Δόξα σοι ο Θεός ημών, δόξα σοι» του DCS.
 */
export const GLORY_OUR_HOPE = 'Δόξα σοι, ο Θεός, η ελπίς ημών, δόξα σοι.';
export const GLORY = 'Δόξα Πατρί και Υιώ και αγίω Πνεύματι.';
export const BOTH_NOW = 'Και νυν και αεί και εις τους αιώνας των αιώνων. Αμήν.';
export const GLORY_BOTH_NOW = `${GLORY} ${BOTH_NOW}`;
