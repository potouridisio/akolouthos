// Οι ακολουθίες από τα κείμενα της ημέρας (scripts/uoa), όπως είναι: κάθε ενότητα με τις οδηγίες και τα κείμενά της.
// - Ύμνοι και αναγνώσματα: κάρτες με την ετικέτα του βιβλίου («Του Αγίου», ήχος, προσόμοιο) και το βιβλίο τους.
// - Ρόλοι: από το πρόσωπο στην αρχή του κειμένου («Ὁ διάκονος· …»), από την οδηγία που προηγείται («Ὁ χορός…»), από το
//   «Στίχ.», ή από το είδος (οι ύμνοι ο χορός, τα αναγνώσματα ο αναγνώστης, το Ευαγγέλιο ο κληρικός).
// Οι ετικέτες, οι ήχοι και οι τίτλοι σε μονοτονικό (γραμματοσειρά του UI)· τα κείμενα πολυτονικά.
import type { Block, Ref, Role, Section, Service, ServiceId } from '../data/types';
import { UOA_DAYS, type UoaSection } from '../data/imported';
import { isoDate } from '../lib/route';
import { mono } from '../lib/mono';
import type { DayContext } from './context';

const TITLES: Partial<Record<ServiceId, string>> = { vespers: 'Εσπερινός', matins: 'Όρθρος', liturgy: 'Θεία Λειτουργία' };
const BOOKS: Partial<Record<ServiceId, string>> = { vespers: 'Ωρολόγιον', matins: 'Ωρολόγιον', liturgy: 'Ιερατικόν' };

/** Χωρίς τόνους και πνεύματα, για τις συγκρίσεις. */
const bare = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');

/** Πρόσωπο στην αρχή κειμένου ή οδηγίας. */
const PERSON = /^(?:ο|οι)\s+(?:α΄?´?\s+|β΄?´?\s+)?(διακονος|ιερευς|χορος|χοροι|αναγνωστης|λαος|προεστως)(?:\s+η\s+ο\s+αναγνωστης)?/i;

function personRole(word: string, readerToo: boolean): Role {
  if (readerToo) return 'An';
  if (word === 'διακονος') return 'D';
  if (word === 'ιερευς' || word === 'προεστως') return 'I';
  if (word === 'αναγνωστης') return 'An';
  if (word === 'λαος') return 'L';
  return 'X';
}

/** «Ὁ διάκονος· Τοῦ Κυρίου δεηθῶμεν.» → ρόλος και κείμενο. */
function inlinePerson(text: string): { role: Role; text: string } | null {
  const m = /^([^··:]{2,40})[··:]\s*(.+)$/su.exec(text);
  if (!m) return null;
  const p = PERSON.exec(bare(m[1]!).toLowerCase());
  if (!p || p[0].length < bare(m[1]!).trim().length - 1) return null;
  return { role: personRole(p[1]!, /αναγνωστης$/.test(p[0]) && p[1] !== 'αναγνωστης'), text: m[2]!.trim() };
}

/** Οι απαντήσεις του χορού (του λαού) στις δεήσεις και τις εκφωνήσεις. */
const RESPONSES = /^(Ἀμήν|Κύριε, ἐλέησον|Καὶ τῷ πνεύματί σου|Σοί, Κύριε|Σοὶ Κύριε|Παράσχου, Κύριε|Δόξα σοι, Κύριε)/;

/** Ο τίτλος του αναγνώσματος («Πρὸς Ἐφεσίους Ἐπιστολῆς Παύλου τὸ Ἀνάγνωσμα. (ε´ 8-19)»): νέα κάρτα για το κείμενο. */
const READING_TITLE = /αναγνωσμα\.?\s*(\([^)]*\)\.?)?$/i;

/** Στίχοι που οι φυλλάδες γράφουν κεντραρισμένους (εφύμνια): στίχοι, όχι οδηγίες. */
const CENTERED_VERSE = /^Εὐλογητὸς εἶ, Κύριε[··] δίδαξόν με/;

/** Ενότητες που ψάλλονται ολόκληρες από τον χορό. */
const SUNG_SECTION = /δοξολογ|Τρισάγιος ύμνος/i;

/** Η αρίθμηση του στίχου («Στίχ. α´.»). */
const VERSE_PREFIX = /^Στίχ\.\s*([^\s.]{1,4}[´΄ʹ´’']\.\s*)?/;

/** Παράγραφος που είναι οδηγία (όχι κείμενο που λέγεται): «Πληρωθέντος…», «Εἶτα…», «Καὶ ψάλλεται…». */
const INSTRUCTION =
  /^(Εἶτα|Εἶτ᾿|Πληρωθέντος|Ψαλλομένου|Μετὰ τὴν|Μετὰ τὸν|Μετὰ τὸ|Ἱστῶμεν|Λέγεται|Καὶ ψάλλ|Καὶ ἀναγινώσκ|Καὶ εὐθὺς|Καὶ ὁ |Καὶ γίνεται|Καὶ τὰ |Ὁ δὲ |Οἱ δὲ |Ἐὰν |Ἐάν |Σημείωσις|Εἰ δὲ|Ψάλλεται|Ψάλλονται|Ἀναγινώσκεται|Ἀναγινώσκονται)/;

/** Μόνο το πρόσωπο («Ὁ ἱερεὺς ἐκφώνως·», «Ὁ προεστὼς (ἢ ὁ ἀναγνώστης)·»): ο ρόλος της επόμενης παραγράφου. */
const PERSON_ONLY = /^(?:Εἶτα |Καὶ )?(?:ὁ|Ὁ|οἱ|Οἱ) [^··]{2,50}[··:]$/;

/** Οδηγία που εισάγει ύμνο ή ανάγνωσμα (ετικέτα κάρτας). */
const LABEL =
  /Ηχος|^(Δοξα|Και νυν|Θεοτοκιον|Τροπαρια|Ο ειρμος|Ειρμος|Κοντακιον|Ο Οικος|Οικος|Καθισμα|Απολυτικιον|Το αναστασιμον|Αναστασιμον|Του Αγιου|Της Αγιας|Των Αγιων|Εξαποστειλαριον|Φωταγωγικον|Προκειμενον|Εισοδικον|Κοινωνικον|Αντιφωνον|Ωδη|Καταβασια|Στιχηρα|Ιδιομελον|Δοξαστικον|Συναξαριον|Μεγαλυναριον|Υπακοη|Οι Αναβαθμοι|Το Πεντηκοσταριον|Αλληλουια|Εκ του κατα|Ευαγγελιον|.*ανα[γ]νωσμα)/i;

/** Το βιβλίο ενός ύμνου από την ετικέτα του (όπου φαίνεται). */
function bookOf(label: string): string {
  const b = bare(label);
  if (/Αναστασιμ|Εωθιν|του ηχου/i.test(b)) return 'Παρακλητική';
  if (/Τριωδ/i.test(b)) return 'Τριώδιον';
  if (/Πεντηκοσταρ/i.test(b)) return 'Πεντηκοστάριον';
  if (/Του Αγιου|Της Αγιας|Των Αγιων|Μηναιου|του Αγιου/i.test(b)) return 'Μηναίον';
  if (/Εκ του κατα|Ευαγγελ/i.test(b)) return 'Ευαγγέλιον';
  if (/Επιστολ|Πραξεων|αναγνωσμα/i.test(b)) return 'Απόστολος';
  return '';
}

interface Card {
  label: string;
  tone?: string;
  note?: string;
  ref: Ref;
  role?: Role;
}

/** «Τοῦ Ἁγίου. Ἦχος δ´. Οὐκ ἐν σοφίᾳ.» → ετικέτα «Του Αγίου», ήχος «Ήχος δ΄», προσόμοιο «Ουκ εν σοφία». */
function card(rubric: string, section: string, service: ServiceId): Card {
  const m = mono(rubric).replace(/\.$/, '');
  const tone = /Ήχος (?:πλ. )?[^.,;]+/.exec(m)?.[0];
  let label = m;
  let note: string | undefined;
  if (tone) {
    const [before, after] = [m.slice(0, m.indexOf(tone)).replace(/[.,\s]+$/, ''), m.slice(m.indexOf(tone) + tone.length).replace(/^[.,\s]+/, '')];
    label = before || (/Ευαγγέλιον|Απόστολος/.test(section) ? 'Ύμνος' : section);
    note = after || undefined;
  }
  const b = bare(rubric);
  const reading = /Εκ του κατα|Ευαγγελ/i.test(b) ? (service === 'matins' ? 'I' : 'D') : /Επιστολ|Πραξεων|αναγνωσμα|Συναξαριον/i.test(b) ? 'An' : undefined;
  const role: Role | undefined = reading ?? (/Ο Οικος|^Οικος/i.test(b) ? undefined : 'X');
  return { label, tone, note, ref: { book: bookOf(rubric), path: [] }, role };
}

function blocks(items: UoaSection[1], section: string, service: ServiceId): Block[] {
  const out: Block[] = [];
  let role: Role | undefined;
  let current: Card | null = null;
  let afterPerson = false;
  let next: Role | undefined;
  for (const [kind, text] of items) {
    if (kind === 'p' && PERSON_ONLY.test(text)) {
      const p = PERSON.exec(bare(text).replace(/^(Ειτα|Και) /, '').toLowerCase());
      if (p) {
        next = personRole(p[1]!, /αναγνωστης/.test(bare(text).toLowerCase()) && p[1] !== 'αναγνωστης');
        continue;
      }
    }
    if (kind === 'p' && !current && INSTRUCTION.test(text) && text.length < 500) {
      out.push({ kind: 'rubric', text });
      continue;
    }
    if (kind === 'p' && next) {
      out.push({ kind: 'text', text, role: next });
      next = undefined;
      afterPerson = true;
      continue;
    }
    if (kind === 'r' && CENTERED_VERSE.test(text)) {
      out.push({ kind: 'text', text, role: 'St' });
      continue;
    }
    if (kind === 'p' && READING_TITLE.test(bare(text)) && text.length < 160) {
      // Ο τίτλος του αναγνώσματος τον λέει ο αναγνώστης· το κείμενο σε κάρτα του Αποστόλου.
      out.push({ kind: 'text', text, role: 'An' });
      const ref = /\(([^)]*)\)/.exec(text)?.[1];
      current = { label: 'Απόστολος', ...(ref ? { note: mono(ref) } : {}), ref: { book: 'Απόστολος', path: [] }, role: 'An' };
      continue;
    }
    if (kind === 'r') {
      const b = bare(text);
      if (LABEL.test(b) && !PERSON.test(b.toLowerCase())) {
        current = card(text, section, service);
        role = undefined;
        continue;
      }
      out.push({ kind: 'rubric', text });
      current = null;
      const p = PERSON.exec(b.toLowerCase());
      // «Εἰς τό· Ἐξαιρέτως…»: ό,τι ψάλλεται στην εκφώνηση, ο χορός.
      role = p ? personRole(p[1]!, /αναγνωστης$/.test(p[0]) && p[1] !== 'αναγνωστης') : /^Εις το[··:]/.test(b) ? 'X' : undefined;
      afterPerson = false;
      continue;
    }
    if (VERSE_PREFIX.test(text)) {
      out.push({ kind: 'text', text: text.replace(VERSE_PREFIX, ''), role: 'St' });
      continue;
    }
    if (current && RESPONSES.test(text) && text.length < 60) {
      // Η απόκριση μετά το ανάγνωσμα («Δόξα σοι, Κύριε, δόξα σοι»): ο χορός, έξω από την κάρτα.
      out.push({ kind: 'text', text, role: 'X' });
      continue;
    }
    // Η απόλυση και το «Δι᾿ εὐχῶν»: ο ιερέας.
    const dismissal = /^Ἀπόλυσις[··:]\s*(.+)$/su.exec(text);
    if (dismissal || /^Δι᾿ εὐχῶν/.test(text)) {
      out.push({ kind: 'text', text: dismissal ? dismissal[1]! : text, role: 'I' });
      current = null;
      continue;
    }
    const person = inlinePerson(text);
    if (person) {
      out.push({ kind: 'text', text: person.text, role: person.role });
      afterPerson = true;
      continue;
    }
    if (current) {
      out.push({ kind: 'var', label: current.label, ref: current.ref, text, ...(current.tone ? { tone: current.tone } : {}), ...(current.note ? { note: current.note } : {}), ...(current.role ? { role: current.role } : {}) });
      continue;
    }
    const r = role ?? (afterPerson && RESPONSES.test(text) ? 'X' : SUNG_SECTION.test(section) ? 'X' : undefined);
    out.push(r ? { kind: 'text', text, role: r } : { kind: 'text', text });
  }
  return out;
}

export function buildUoaService(id: ServiceId, ctx: DayContext): Service {
  const day = UOA_DAYS[isoDate(ctx.date)];
  const title = TITLES[id] ?? id;
  const parts = day?.[id as 'vespers' | 'matins' | 'liturgy'];
  if (!parts?.length) {
    const text = 'Δεν υπάρχει ακόμη κείμενο για αυτή την ακολουθία.';
    return { id, title, fixedBook: BOOKS[id] ?? '', sections: [{ id: 'missing', title, blocks: [{ kind: 'rubric', text }] }], notes: [] };
  }
  const sections: Section[] = parts
    .map(([t, items], i) => ({ id: `s${i}`, title: t || title, blocks: blocks(items, t || title, id) }))
    .filter((s) => s.blocks.length);
  return { id, title, fixedBook: BOOKS[id] ?? '', sections, notes: [] };
}
