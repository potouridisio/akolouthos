// Κομμάτια του DCS από το plugin scripts/data-chunks.mjs.
declare module 'virtual:dcs/index' {
  /** Η πρώτη και η τελευταία ημέρα με κείμενα (YYYY-MM-DD). */
  export const from: string;
  export const to: string;
  /** Ένα import ανά μήνα (YYYY-MM). */
  export const months: Record<string, () => Promise<{ default: import('../lib/pack-strings').Packed }>>;
}
declare module 'virtual:dcs/*' {
  const days: import('../lib/pack-strings').Packed;
  export default days;
}
