// Συμπίεση των κειμένων στο build: κάθε κείμενο γράφεται μία φορά (strings) και στη θέση του μένει ο αριθμός του. Οι ίδιοι
// ύμνοι και στίχοι επαναλαμβάνονται πολλές ημέρες του μήνα. Τα πακέτα τα φτιάχνει το scripts/data-chunks.mjs.
// Οι πραγματικοί αριθμοί (ακέραιοι ≥ 0) γράφονται αρνητικοί (-1 - n), για να ξεχωρίζουν.

/** [δεδομένα με αριθμούς στη θέση των κειμένων, τα κείμενα] */
export type Packed = [data: unknown, strings: string[]];

/** Τα δεδομένα όπως ήταν πριν από τη συμπίεση (στη θέση τους, χωρίς αντίγραφο). */
export function unpackStrings([data, strings]: Packed): unknown {
  const value = (v: unknown): unknown => {
    if (typeof v === 'number') return v < 0 ? -1 - v : strings[v];
    if (v === null || typeof v !== 'object') return v;
    const o = v as Record<string, unknown>;
    for (const k in o) o[k] = value(o[k]);
    return v;
  };
  return value(data);
}
