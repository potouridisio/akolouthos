import type { Block, Ref, RubricBlock, Role, TextBlock, VariableBlock } from './types';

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

export function ref(book: string, ...path: string[]): Ref {
  return { book, path };
}

/** Ψαλμός: κάθε στίχος ως ξεχωριστό κομμάτι (για επισήμανση «είμαι εδώ»). */
export function psalm(title: string, verses: string[], role: Role = 'An'): Block[] {
  return [r(title), ...verses.map((s) => t(s, role))];
}

export const DOXA = 'Δόξα Πατρί και Υιώ και Αγίω Πνεύματι.';
export const KAI_NYN = 'Και νυν και αεί και εις τους αιώνας των αιώνων. Αμήν.';
export const DOXA_KAI_NYN = `${DOXA} ${KAI_NYN}`;
