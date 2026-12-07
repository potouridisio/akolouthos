// Κομμάτια των ημερών (φυλλάδες του uoa) από το plugin scripts/data-chunks.mjs.
declare module 'virtual:uoa/index' {
  /** Η πρώτη και η τελευταία ημέρα με κείμενα (YYYY-MM-DD). */
  export const from: string;
  export const to: string;
  /** Ένα import ανά μήνα (YYYY-MM). */
  export const months: Record<string, () => Promise<{ default: unknown }>>;
}
declare module 'virtual:uoa/*' {
  const days: Record<string, unknown>;
  export default days;
}
