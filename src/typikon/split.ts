import type { Block, Section, Service } from '../data/types';
import { plainLabel } from '../lib/format';
import { loose } from '../lib/greek';

/**
 * Μία ενότητα ανά μέρος της ακολουθίας (ένα chip και ένας τίτλος το καθένα), όχι «Τρισάγιον · Απολυτίκια · Απόλυσις» σε
 * ένα. Μόνο για την εμφάνιση (εφαρμογή, PDF, στατικές σελίδες): η ακολουθία χτίζεται με τις ενότητες ενωμένες.
 *
 * Κάθε μέρος αρχίζει από το πρώτο του κείμενο (ετικέτα κάρτας, υπότιτλος ή η αρχή του κειμένου). Όταν δεν βρίσκεται με
 * βεβαιότητα, το μέρος μένει μαζί με το προηγούμενο (ο τίτλος τους ενωμένος, όπως πριν), για να μη χαθεί κείμενο.
 */
const STARTS: Record<string, RegExp> = {
  'Η Εκτενής': /^(Είπωμεν πάντες|Ελέησον ημάς,? ο Θεός)/,
  Καταξίωσον: /^Καταξίωσον/,
  'Τα Πληρωτικά': /^Πληρώσωμεν/,
  'Νυν απολύεις': /^Νυν απολύεις/,
  'Φως Ιλαρόν': /^Φως ιλαρόν/,
  Προκείμενον: /^Προκείμενον/,
  Αναγνώσματα: /το ανάγνωσμα\.?$/,
  'Τα Αναγνώσματα': /το ανάγνωσμα\.?$/,
  Απόστολος: /(^Απόστολος|(Επιστολής|Πράξεων).* το ανάγνωσμα\.?$)/,
  Ευαγγέλιον: /(Ευαγγελίου το ανάγνωσμα|^Και υπέρ του καταξιωθήναι ημάς)/,
  'Ψαλμός 50': /^(Ψαλμός 50$|Ελέησόν με,? ο Θεός,? κατά το μέγα)/,
  Τρισάγιον: /^(Τρισάγιον|Άγιος ο Θεός,? άγιος ισχυρός)/,
  'Ο Τρισάγιος Ύμνος': /^(Τρισάγιον|Άγιος ο Θεός,? άγιος ισχυρός)/,
  Απολυτίκια: /^Απολυτίκι/,
  Κοντάκιον: /^(Κοντάκιον|Προστασία των Χριστιανών)/,
  Οίκος: /^(Ο )?Οίκος/,
  Καθίσματα: /^Κάθισμα/,
  Υπακοή: /^Υπακοή/,
  Αναβαθμοί: /^(Αναβαθμοί|Αντίφωνον)/,
  Αλληλούϊα: /^Αλληλούϊα/,
  'Θεός Κύριος': /^Θεός Κύριος/,
  Δοξολογία: /^(Δοξολογία|Δόξα σοι τω δείξαντι το φως|Δόξα εν υψίστοις Θεώ)/,
  Απόστιχα: /^Απόστιχα/,
  Εξαποστειλάρια: /^(Εξαποστειλάρι|Φωταγωγικ)/,
  'Άγιος Κύριος ο Θεός ημών': /^Άγιος Κύριος ο Θεός ημών/,
  Συναξάριον: /^Τη .* (του αυτού μηνός|ημέρα)/,
  'Ο Μονογενής': /^Ο μονογενής Υιός/,
  'Ασπασμός και Ομολογία': /^Αγαπήσωμεν αλλήλους/,
  Κοινωνικόν: /^Κοινωνικ/,
  Ευχαριστία: /^Ορθοί\S? μεταλαβόντες/,
  Τροπάρια: /^(Τροπάρια|Ελέησον ημάς,? Κύριε,? ελέησον ημάς)/,
  Κανών: /^(Κανών|Ωδή α)/,
  'Σύμβολο της Πίστεως': /^(Σύμβολο|Πιστεύω εις ένα Θεόν)/,
  Απόλυσις: /^(Απόλυσις|Σοφία\.?$|Δόξα σοι,? Χριστέ,? ο Θεός|Δόξα σοι,? ο Θεός,? η ελπίς ημών|Ο ων ευλογητός|Είη το όνομα Κυρίου)/,
};

/** Τα κείμενα ενός κομματιού που δείχνουν πού αρχίζει ένα μέρος. */
function heads(b: Block): string[] {
  if (b.kind === 'var') return [b.label, b.text ?? ''];
  if (b.kind === 'choice') return [];
  return [b.text];
}

/** Καρτέλες επιλογής απολυτικίου: ανήκουν στα απολυτίκια που ακολουθούν. */
const isApolytikionChoice = (b: Block | undefined) => b?.kind === 'choice' && b.name === 'apolytikion';

/** Σύντομη προτροπή του διακόνου πριν από το μέρος («Σοφία.», «Πρόσχωμεν.»): ανήκει στο μέρος που ακολουθεί. */
const isCue = (b: Block | undefined) => b?.kind === 'text' && b.role === 'D' && b.text.length <= 20 && loose(/^(Σοφία|Πρόσχωμεν)/).test(b.text);

/** Πού αρχίζει το μέρος (μετά από το προηγούμενο), ή -1. */
function start(blocks: Block[], name: string, from: number, first: boolean): number {
  const re = /^Ωδ/.test(name) ? /^Ωδ/ : STARTS[name];
  const after = (i: number) => (first ? i >= from : i > from);
  let at = -1;
  // Απολυτίκια: η πρώτη κάρτα (η ετικέτα δε λέει πάντα «Απολυτίκιον», π.χ. «Των Αποστόλων»), όχι το «Θεός Κύριος»·
  // μετά το «Πάτερ ημών» («Ότι σου εστιν η βασιλεία»), αν υπάρχει, για να μην πιαστεί στιχηρό των Αποστίχων.
  if (name === 'Απολυτίκια') {
    const lord = blocks.findIndex((b, i) => after(i) && b.kind === 'text' && loose(/^Ότι σου εστιν η βασιλεία/).test(b.text));
    const base = lord >= 0 ? lord : from;
    at = blocks.findIndex((b, i) => (lord >= 0 ? i > base : after(i)) && b.kind === 'var' && !loose(/^Θεός Κύριος/).test(b.label));
  }
  else if (re) at = blocks.findIndex((b, i) => after(i) && heads(b).some((h) => loose(re).test(h.trim())));
  if (at < 0) return -1;
  // Μαζί με το μέρος: η προτροπή πριν από αυτό («Σοφία.», «Πρόσχωμεν.») και ο ήχος του («Ήχος πλ. β΄.»).
  const lead = (b: Block | undefined) => (name !== 'Απόλυσις' && isCue(b)) || isApolytikionChoice(b) || (b?.kind === 'rubric' && loose(/^Ήχος /).test(b.text));
  while (at - 1 > from && lead(blocks[at - 1])) at--;
  return at;
}

function splitSection(s: Section): Section[] {
  const names = s.title.split(' · ');
  if (names.length < 2) return [s];
  // «Κανών · Ωδαί α΄–γ΄»: ένα μέρος.
  const parts: string[] = [];
  for (const n of names) {
    if (/^Ωδ/.test(n) && parts.at(-1) === 'Κανών') parts[parts.length - 1] = `Κανών · ${n}`;
    else parts.push(n);
  }
  const cuts: { at: number; title: string }[] = [{ at: 0, title: parts[0]! }];
  let from = 0;
  for (const name of parts.slice(1)) {
    const at = start(s.blocks, name, from, cuts.length === 1);
    if (at < 0) cuts[cuts.length - 1]!.title += ` · ${name}`;
    // Το προηγούμενο μέρος δεν έχει κείμενο (π.χ. «Η Είσοδος» χωρίς Είσοδο): χωρίς δικό του τίτλο.
    else if (at === cuts.at(-1)!.at) cuts[cuts.length - 1]!.title = name;
    else {
      cuts.push({ at, title: name });
      from = at;
    }
  }
  return cuts.map((c, k) => ({
    id: k === 0 ? s.id : `${s.id}-${k + 1}`,
    title: c.title,
    blocks: s.blocks.slice(c.at, cuts[k + 1]?.at ?? s.blocks.length),
  }));
}

/** Χωρίς υπότιτλο ίδιο με τον τίτλο της ενότητας στην αρχή της («Ψαλμός 50» δύο φορές). */
function withoutRepeatedTitle(s: Section): Section {
  const first = s.blocks[0];
  return first?.kind === 'rubric' && first.text.trim() === s.title ?{ ...s, blocks: s.blocks.slice(1) } : s;
}

/** Η ακολουθία όπως φαίνεται (εφαρμογή, PDF, στατικές σελίδες): μία ενότητα ανά μέρος, τίτλοι και ετικέτες χωρίς « · ». */
export function forDisplay(service: Service): Service {
  const split = splitParts(service);
  return {
    ...split,
    sections: split.sections.map((s) => ({
      ...s,
      title: plainLabel(s.title),
      blocks: s.blocks.map((b) => {
        if (b.kind !== 'var' && b.kind !== 'text') return b;
        const tone = b.tone ? { tone: plainLabel(b.tone) } : {};
        return b.kind === 'var' ? { ...b, ...tone, label: plainLabel(b.label) } : { ...b, ...tone };
      }),
    })),
  };
}

/** Η ακολουθία με μία ενότητα ανά μέρος. */
export function splitParts(service: Service): Service {
  return { ...service, sections: service.sections.flatMap(splitSection).map(withoutRepeatedTitle) };
}
