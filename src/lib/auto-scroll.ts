/**
 * Συνεχής αυτόματη κύλιση, χωρίς τρεμόπαιγμα και χωρίς θόλωμα. Ο browser κυλά μόνο κατά ολόκληρα pixel της οθόνης. Αν η θέση βγαίνει
 * από τον χρόνο, το επόμενο pixel έρχεται άλλοτε μετά από 2 καρέ και άλλοτε μετά από 3, και το μάτι το βλέπει ως κόλλημα· αν το
 * κλάσμα το δίνει ένα transform, θολώνουν τα γράμματα. Εδώ μετρούν τα καρέ: ένα pixel κάθε N καρέ, πάντα το ίδιο N.
 */

/** Ταχύτητες σε pixel ανά δευτερόλεπτο (στο 100% των γραμμάτων), από την πιο αργή στην πιο γρήγορη. */
export const SPEEDS = [10, 12, 15, 20, 30, 60];

/** Ώς τόσο μικρό βήμα (οθόνες κινητών) το άνισο διάστημα δε φαίνεται: ακριβής ταχύτητα, χωρίς στρογγύλεμα του ρυθμού. */
const FINE_STEP = 0.5;

/**
 * Πόσα βήματα (ένα pixel της οθόνης το καθένα) προχωρά η κύλιση σε κάθε καρέ, για κάθε ταχύτητα. Στις αδρές οθόνες 1/N ή ακέραιος,
 * και πάντα διαφορετικό για κάθε ταχύτητα, ώστε κάθε πάτημα στο + και στο − να φαίνεται.
 */
export function stepsPerFrame(unit: number, hz: number, scale: number): number[] {
  const exact = SPEEDS.map((s) => (s * scale) / (unit * hz));
  if (unit <= FINE_STEP) return exact;
  const out: number[] = [];
  let frames = 0;
  // (Από την πιο γρήγορη προς την πιο αργή: κάθε επόμενη τουλάχιστον ένα καρέ πιο αραιά.)
  for (const want of [...exact].reverse()) {
    if (frames === 0 && want >= 1.5) {
      const steps = Math.round(want);
      const faster = out.at(-1);
      const next = faster === undefined ? steps : Math.min(steps, faster - 1);
      out.push(next);
      if (next === 1) frames = 1;
      continue;
    }
    frames = Math.max(Math.round(1 / want), frames + 1);
    out.push(1 / frames);
  }
  return out.reverse();
}

/** Κυλά το el ώσπου να κληθεί η συνάρτηση που επιστρέφει, ή ώσπου atEnd (τότε καλεί onEnd). level: διαβάζεται σε κάθε καρέ. */
export function startAutoScroll(el: HTMLElement, { level, scale, atEnd, onEnd }: {
  level: () => number;
  scale: number;
  atEnd: () => boolean;
  onEnd: () => void;
}): () => void {
  let dpr = window.devicePixelRatio || 1;
  let unit = 1 / dpr;
  // Η θέση σε βήματα (ακέραιος), και πόσο από το επόμενο έχει συμπληρωθεί.
  let at = Math.round(el.scrollTop / unit);
  let part = 0;
  let hz = 60;
  let rates = stepsPerFrame(unit, hz, scale);
  const gaps: number[] = [];
  let last = 0;
  let id = 0;
  const use = (nextUnit: number, nextHz: number) => {
    unit = nextUnit;
    hz = nextHz;
    at = Math.round(el.scrollTop / unit);
    rates = stepsPerFrame(unit, hz, scale);
  };
  const frame = (now: number) => {
    id = requestAnimationFrame(frame);
    // Η συχνότητα της οθόνης (60, 90, 120 Hz), από τη διάμεσο των καρέ: ένα χαμένο καρέ δεν τη χαλά.
    if (last) gaps.push(now - last);
    last = now;
    if (gaps.length >= 30) {
      const measured = 1000 / gaps.sort((a, b) => a - b)[15]!;
      gaps.length = 0;
      if (Number.isFinite(measured) && Math.abs(measured - hz) > hz * 0.1) use(unit, measured);
    }
    // Άλλη οθόνη ή ζουμ.
    if ((window.devicePixelRatio || 1) !== dpr) {
      dpr = window.devicePixelRatio || 1;
      use(1 / dpr, hz);
    }
    // (Το 1e-6: το άθροισμα 1/3 + 1/3 + 1/3 βγαίνει λίγο κάτω από το 1.)
    part += rates[level()]!;
    const steps = Math.floor(part + 1e-6);
    if (steps === 0) return;
    part = Math.max(0, part - steps);
    if (atEnd()) {
      cancelAnimationFrame(id);
      return onEnd();
    }
    // Αν η σελίδα μετακινήθηκε αλλιώς (π.χ. άνοιξε κομμάτι πιο πάνω), συνεχίζει από εκεί.
    if (Math.abs(el.scrollTop - at * unit) > 2) at = Math.round(el.scrollTop / unit);
    at += steps;
    const target = at * unit;
    el.scrollTop = target;
    // Browser που κυλά μόνο κατά ακέραια px (Safari): βήμα 1px.
    if (unit < 1 && Math.abs(el.scrollTop - target) > 0.1 && Number.isInteger(el.scrollTop)) use(1, hz);
  };
  id = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(id);
}
