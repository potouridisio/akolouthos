// Διορθώσεις τυπογραφικών λαθών (λάθη OCR) των πηγών στα εισαγμένα κείμενα.
// Κάθε διόρθωση έχει ελεγχθεί στο κείμενό της: ολόκληρη λέξη, μόνο στο αρχείο όπου βρέθηκε, και μόνο όσες φορές
// αναμένεται (αλλιώς σφάλμα, ώστε να μη «χαλάσει» κάτι άλλο). Οι σωστές αρχαΐζουσες μορφές δεν αγγίζονται.
// Τρέχει μετά από κάθε εισαγωγή: node scripts/import/typos.mjs
import { readFileSync, writeFileSync } from 'node:fs';

/** [αρχείο, λάθος, σωστό, πόσες φορές] */
export const TYPOS = [
  ['theotokia.json', 'Παρτένε', 'Παρθένε', 1],
  ['theotokia.json', 'Χριτού', 'Χριστού', 1],
  ['theotokia.json', 'Θεοκτόκε', 'Θεοτόκε', 1],

  // Λατινικοί χαρακτήρες (και µ, U+00B5) που μοιάζουν με ελληνικούς, από το OCR των πηγών.
  ['menaion.json', 'lσραήλ', 'Ισραήλ', 8],
  ['menaion.json', 'Δέσποιvα', 'Δέσποινα', 4],
  ['menaion.json', 'Οσiου', 'Οσίου', 3],
  ['menaion.json', 'lερουργέ', 'ιερουργέ', 2],
  ['menaion.json', 'lερέως', 'ιερέως', 2],
  ['menaion.json', 'Tον', 'Τον', 1],
  ['menaion.json', 'Tην', 'Την', 1],
  ['menaion.json', 'Tύπον', 'Τύπον', 1],
  ['menaion.json', 'τελειoύται', 'τελειούται', 1],
  ['menaion.json', 'lωνάν', 'Ιωνάν', 1],
  ['menaion.json', 'βυθoυ', 'βυθού', 1],
  ['menaion.json', 'lουδαίας', 'Ιουδαίας', 1],
  ['menaion.json', 'lσίδωρον', 'Ισίδωρον', 1],
  ['menaion.json', 'lδιόμελα', 'Ιδιόμελα', 1],
  ['menaion.json', 'nεριποιείσθαι', 'περιποιείσθαι', 1],
  ['menaion.json', 'lωακείμ', 'Ιωακείμ', 1],
  ['menaion.json', 'lούδα', 'Ιούδα', 1],
  ['menaion.json', 'τoυ', 'του', 1],
  ['menaion.json', 'Ειρμόςv', 'Ειρμός', 1],
  ['menaion.json', 'καινoυ', 'καινού', 1],
  ['menaion.json', 'lακωβ', 'Ιακώβ', 1],
  ['menaion.json', 'Ανάµνησιν', 'Ανάμνησιν', 1],
  ['menaion.json', 'επιτελούµεν', 'επιτελούμεν', 1],
  ['menaion.json', 'ηµων', 'ημών', 1],
  ['menaion.json', 'προσόµοια', 'προσόμοια', 1],
  ['menaion.json', 'lερόθεε', 'Ιερόθεε', 1],
  // (Επιβεβαιωμένο: «Ου τάφος ο πρόξενος λήθης, επικαλύψαι ίσχυσέ σου… αρετάς».)
  ['menaion.json', 'εmκαλύψαι', 'επικαλύψαι', 1],
  ['lectionary.json', 'eίδομεν', 'είδομεν', 1],
  ['octoechos.json', 'αχώρnτος', 'αχώρητος', 1],
  ['octoechos.json', 'αλnθους', 'αληθούς', 1],
  // Μεγαλυνάριο (Λουκ. 1, 46–56) στην Παράκληση: και ένα διπλό «το».
  ['paraklesis.json', 'το το οvομα', 'το όνομα', 1],
  ['paraklesis.json', 'πvεύμα', 'πνεύμα', 1],
  ['paraklesis.json', 'τηv', 'την', 1],
  ['paraklesis.json', 'ταπείvωσιν', 'ταπείνωσιν', 1],
  ['paraklesis.json', 'νυv', 'νυν', 1],
  ['paraklesis.json', 'γεvεαί', 'γενεαί', 1],
  ['paraklesis.json', 'δυvατός', 'δυνατός', 1],
  ['paraklesis.json', 'άγιοv', 'άγιον', 1],
  ['paraklesis.json', 'συv', 'συν', 1],
  ['paraklesis.json', 'μηvας', 'μήνας', 1],
  ['paraklesis.json', 'οίκοv', 'οίκον', 1],
  ['triodion.json', 'hμων', 'ημών', 2],
  ['triodion.json', 'Μωσiως', 'Μωσέως', 1],
  ['triodion.json', 'εiσωκίσθημεν', 'εισωκίσθημεν', 1],
  ['triodion.json', 'hμας', 'ημάς', 1],
  ['triodion.json', 'Αiγύπτιον', 'Αιγύπτιον', 1],
  // Τόνοι: λέξεις χωρίς τόνο, διαλυτικά που έχασαν τον τόνο (ΐ, ΰ), λέξεις σπασμένες από τον συλλαβισμό του βιβλίου,
  // και ο τόνος ως χωριστό σημάδι πριν από κεφαλαίο («΄Ιησού»). (Τα εγκλιτικά, π.χ. «άγιός εστι», μένουν άτονα.)
  ['triodion.json', 'Βαϊων', 'Βαΐων', 8],
  ['triodion.json', 'βαϊων', 'βαΐων', 13],
  ['triodion.json', 'Βαϊοις', 'Βαΐοις', 1],
  ['octoechos.json', 'νοϊ', 'νοΐ', 4],
  ['triodion.json', 'νοϊ', 'νοΐ', 5],
  ['octoechos.json', 'Αϋλων', 'Αΰλων', 2],
  ['octoechos.json', 'αϋλων', 'αΰλων', 5],
  ['triodion.json', 'αϋλων', 'αΰλων', 5],
  ['octoechos.json', 'Αϋλος', 'Αΰλος', 1],
  ['octoechos.json', 'Νινευϊτας', 'Νινευΐτας', 4],
  ['triodion.json', 'Νινευϊτας', 'Νινευΐτας', 3],
  ['octoechos.json', 'Νινευϊταις', 'Νινευΐταις', 1],
  ['octoechos.json', 'συναϊδιος', 'συναΐδιος', 4],
  ['triodion.json', 'συναϊδιος', 'συναΐδιος', 2],
  ['octoechos.json', 'πολυϋμνητον', 'πολυΰμνητον', 3],
  ['triodion.json', 'πολυϋμνητον', 'πολυΰμνητον', 1],
  ['octoechos.json', 'πολυϋμνητε', 'πολυΰμνητε', 1],
  ['octoechos.json', 'Πολυϋμνητε', 'Πολυΰμνητε', 1],
  ['octoechos.json', 'πολυϋμνητος', 'πολυΰμνητος', 1],
  ['octoechos.json', 'ευϊλατον', 'ευΐλατον', 2],
  ['triodion.json', 'ευϊλατον', 'ευΐλατον', 1],
  ['triodion.json', 'ευϊλατος', 'ευΐλατος', 1],
  ['octoechos.json', 'θεοϋφαντον', 'θεοΰφαντον', 1],
  ['triodion.json', 'θεοϋφαντον', 'θεοΰφαντον', 2],
  ['octoechos.json', 'πραϋνουσα', 'πραΰνουσα', 3],
  ['triodion.json', 'πραϋς', 'πραΰς', 3],
  ['triodion.json', 'σουπραϋς', 'σου πραΰς', 1],
  ['octoechos.json', 'καθωραϊσαι', 'καθωραΐσαι', 1],
  ['triodion.json', 'καθωραϊσαι', 'καθωραΐσαι', 1],
  ['octoechos.json', 'καταπραϋνουσα', 'καταπραΰνουσα', 1],
  ['triodion.json', 'καταπραϋνουσα', 'καταπραΰνουσα', 1],
  ['octoechos.json', 'καταπραϋνουσαν', 'καταπραΰνουσαν', 1],
  ['triodion.json', 'καταπραϋνει', 'καταπραΰνει', 1],
  ['octoechos.json', 'πραϋναι', 'πραΰναι', 1],
  ['triodion.json', 'θηβαϊς', 'Θηβαΐς', 1],
  ['triodion.json', 'ευποιϊαν', 'ευποιΐαν', 2],
  ['triodion.json', 'ευποιϊα', 'ευποιΐα', 1],
  ['triodion.json', 'Πραϋθυμος', 'Πραΰθυμος', 1],
  ['menaion.json', 'Λευϊτην', 'Λευΐτην', 1],
  ['octoechos.json', 'νηϊ', 'νηΐ', 1],
  ['octoechos.json', 'ηϋγασαν', 'ηύγασαν', 1],
  ['octoechos.json', 'δακρυρροϊας', 'δακρυρροΐας', 1],
  ['octoechos.json', 'πολυθεϊαν', 'πολυθεΐαν', 1],
  ['octoechos.json', 'χοϊ', 'χοΐ', 1],
  ['octoechos.json', 'γηϊνους', 'γηΐνους', 1],
  ['triodion.json', 'Γαϊω', 'Γαΐω', 1],
  ['triodion.json', 'Θωμαϊδι', 'Θωμαΐδι', 1],
  ['triodion.json', 'καταγλαϊζεται', 'καταγλαΐζεται', 1],
  ['triodion.json', 'αγλαϊζεται', 'αγλαΐζεται', 1],
  ['triodion.json', 'Ναϊδ', 'Ναΐδ', 1],
  ['triodion.json', 'αϋπναις', 'αΰπναις', 1],
  ['triodion.json', 'ζωοποιϊας', 'ζωοποιΐας', 1],
  ['triodion.json', 'αυτοζωϊαν', 'αυτοζωΐαν', 1],
  ['menaion.json', 'κατώ κησας', 'κατώκησας', 9],
  ['paraklesis.json', 'κατώ κησας', 'κατώκησας', 1],
  ['triodion.json', 'κατώ κησαν', 'κατώκησαν', 1],
  ['octoechos.json', 'μυστή ριον', 'μυστήριον', 1],
  ['octoechos.json', 'επη ρμένοις', 'επηρμένοις', 1],
  ['triodion.json', 'καταφιλου σα', 'καταφιλούσα', 2],
  ['lectionary.json', 'απολ λυμένου', 'απολλυμένου', 2],
  ['lectionary.json', 'χρυσοδα- κτύλιος', 'χρυσοδακτύλιος', 1],
  ['lectionary.json', 'παροι- μίας', 'παροιμίας', 1],
  ['lectionary.json', 'τεθη- σαυρισμένοι', 'τεθησαυρισμένοι', 1],
  ['lectionary.json', 'εκπέ- σητε', 'εκπέσητε', 1],
  ['lectionary.json', 'δικαιο σύνην', 'δικαιοσύνην', 1],
  ['lectionary.json', 'πιστεύ σωμεν', 'πιστεύσωμεν', 1],
  ['lectionary.json', 'δοκι μάζετε', 'δοκιμάζετε', 1],
  ['lectionary.json', 'βουλο μένους', 'βουλομένους', 1],
  ['lectionary.json', 'ενδεί κνυσθαι', 'ενδείκνυσθαι', 1],
  ['octoechos.json', 'υπεμεί νατε', 'υπεμείνατε', 1],
  ['octoechos.json', 'συμβουλ ή', 'συμβουλή', 1],
  ['octoechos.json', 'παραβαί νοντα', 'παραβαίνοντα', 1],
  ['octoechos.json', 'στυγη ρων', 'στυγηρών', 1],
  ['octoechos.json', 'εκολλ ήθητε', 'εκολλήθητε', 1],
  ['octoechos.json', 'μει νασαν', 'μείνασαν', 1],
  ['octoechos.json', 'ποι ησον', 'ποίησον', 1],
  ['octoechos.json', 'Ω κτειρε', 'Ώκτειρε', 1],
  ['octoechos.json', 'αποσυλ ήσας', 'αποσυλήσας', 1],
  ['octoechos.json', 'πεποι ηκότι', 'πεποιηκότι', 1],
  ['octoechos.json', 'παρεμβολ ή', 'παρεμβολή', 1],
  ['octoechos.json', 'εστινη Τριάς', 'εστίν η Τριάς', 1],
  ['octoechos.json', 'επω κοδόμησαν', 'επωκοδόμησαν', 1],
  ['octoechos.json', 'Η πλωσας', 'Ήπλωσας', 1],
  ['octoechos.json', 'Ματθα ιός', 'Ματθαίος', 1],
  ['octoechos.json', 'πολι τεία', 'πολιτεία', 1],
  ['octoechos.json', 'ανε τειλε', 'ανέτειλε', 1],
  ['octoechos.json', 'μελω δία', 'μελωδία', 1],
  ['octoechos.json', 'μετω κίσθησαν', 'μετωκίσθησαν', 1],
  ['octoechos.json', 'ταπει νότητος', 'ταπεινότητος', 1],
  ['octoechos.json', 'ή ρδευσαν', 'ήρδευσαν', 1],
  ['triodion.json', 'κατη ραμένον', 'κατηραμένον', 1],
  ['triodion.json', 'Αδέ καστος', 'Αδέκαστος', 1],
  ['triodion.json', 'επται σμένων', 'επταισμένων', 1],
  ['triodion.json', 'α σμασι', 'άσμασι', 1],
  ['triodion.json', 'αγνοπρε πώς', 'αγνοπρεπώς', 1],
  ['triodion.json', 'επο τίσθης', 'εποτίσθης', 1],
  ['triodion.json', 'εγευ σω', 'εγεύσω', 1],
  ['triodion.json', 'εξα νέστησας', 'εξανέστησας', 1],
  ['triodion.json', 'καταβαί νοντες', 'καταβαίνοντες', 1],
  ['triodion.json', 'εξαι τήσας', 'εξαιτήσας', 1],
  ['triodion.json', 'ή ρηται', 'ήρηται', 1],
  ['octoechos.json', 'Οεκ Παρθένου', 'Ο εκ Παρθένου', 1],
  ['menaion.json', 'Στιχηρον', 'Στιχηρόν', 4],
  ['pentecostarion.json', 'διαμενουσαν', 'διαμένουσαν', 4],
  ['menaion.json', 'Θεοτοκιον', 'Θεοτοκίον', 1],
  ['triodion.json', 'Θεοτοκιον', 'Θεοτοκίον', 2],
  ['menaion.json', 'Τριαδικον', 'Τριαδικόν', 1],
  ['octoechos.json', 'ουτοι', 'ούτοι', 1],
  ['octoechos.json', 'ουτος', 'ούτος', 1],
  ['triodion.json', 'κρυπτε', 'κρύπτε', 2],
  ['triodion.json', 'μετανοουσαν', 'μετανοούσαν', 2],
  ['lectionary.json', 'μαραν αθά', 'μαράν αθά', 1],
  ['lectionary.json', 'γλωσσαν', 'γλώσσαν', 1],
  ['menaion.json', 'ξενοκτονον', 'ξενοκτόνον', 1],
  ['menaion.json', 'αναθαλλοντα', 'αναθάλλοντα', 1],
  ['menaion.json', 'φυγαδευειν', 'φυγαδεύειν', 1],
  ['menaion.json', 'συμπρεσβευεις', 'συμπρεσβεύεις', 1],
  ['menaion.json', 'ανυμνουντας', 'ανυμνούντας', 1],
  ['menaion.json', 'επαλληλως', 'επαλλήλως', 1],
  ['menaion.json', 'δοξαζομεν', 'δοξάζομεν', 1],
  ['menaion.json', 'καθυπακουει', 'καθυπακούει', 1],
  ['menaion.json', 'ενασκουμενοις', 'ενασκουμένοις', 1],
  ['menaion.json', 'πεφωτισμενους', 'πεφωτισμένους', 1],
  ['menaion.json', 'καταλαμπρυνοντες', 'καταλαμπρύνοντες', 1],
  ['menaion.json', 'Ισαυρος', 'Ίσαυρος', 1],
  ['menaion.json', 'εξαρπασον', 'εξάρπασον', 1],
  ['menaion.json', 'αντιπαλω', 'αντιπάλω', 1],
  ['menaion.json', 'Επλάκη σοε', 'Επλάκη σοι', 1],
  ['menaion.json', 'προεχαραξεν', 'προεχάραξεν', 1],
  ['menaion.json', 'στεγαζοντος', 'στεγάζοντος', 1],
  ['menaion.json', 'βρπωσις', 'βρώσις', 1],
  ['menaion.json', 'φραττομεθα', 'φραττόμεθα', 1],
  ['menaion.json', 'ολοκαυτωσεις', 'ολοκαυτώσεις', 1],
  ['menaion.json', 'Μαοτυρες', 'Μάρτυρες', 1],
  ['menaion.json', 'Ιερευσαντες', 'Ιερεύσαντες', 1],
  ['menaion.json', 'διηνθισμενον', 'διηνθισμένον', 1],
  ['menaion.json', 'ΕΕις', 'Εις', 1],
  ['menaion.json', 'εξετισεν', 'εξέτισεν', 1],
  ['menaion.json', 'εμβιβαζεται', 'εμβιβάζεται', 1],
  ['menaion.json', 'θαυμασια', 'θαυμάσια', 1],
  ['menaion.json', 'δικαιωματα', 'δικαιώματα', 1],
  ['octoechos.json', 'ετραυματισθημεν', 'ετραυματίσθημεν', 1],
  ['octoechos.json', 'περιαντλουμενος', 'περιαντλούμενος', 1],
  ['octoechos.json', 'στηριξον', 'στήριξον', 1],
  ['octoechos.json', 'παραπικραινοντος', 'παραπικραίνοντος', 1],
  ['octoechos.json', 'εμπροσθεν', 'έμπροσθεν', 1],
  ['octoechos.json', 'επηρμενοις', 'επηρμένοις', 1],
  ['octoechos.json', 'Εγερσιν', 'Έγερσιν', 1],
  ['octoechos.json', 'συγκινησον', 'συγκίνησον', 1],
  ['octoechos.json', 'οσιοι', 'όσιοι', 1],
  ['octoechos.json', 'αληθεια', 'αλήθεια', 1],
  ['octoechos.json', 'ποσιν', 'ποσίν', 1],
  ['octoechos.json', 'ιατρευσας', 'ιατρεύσας', 1],
  ['pentecostarion.json', 'βουλαι', 'βουλαί', 1],
  ['triodion.json', 'χαρισαι', 'χάρισαι', 1],
  ['triodion.json', 'αχανες', 'αχανές', 1],
  ['triodion.json', 'μετατρεπεις', 'μετατρέπεις', 1],
  ['triodion.json', 'αυτη', 'αύτη', 1],
  ['triodion.json', 'ανομησας', 'ανομήσας', 1],
  ['triodion.json', 'θελετε', 'θέλετε', 1],
  ['triodion.json', 'αντιστηρισασθε', 'αντιστηρίσασθε', 1],
  ['triodion.json', 'Τετρωται', 'Τέτρωται', 1],
  ['octoechos.json', '΄Υψωσας', 'Ύψωσας', 1],
  ['psalter.json', '῞Αδη', 'Άδη', 1],
  ['triodion.json', '΄Αθω', 'Άθω', 1],
  ['triodion.json', '΄Ολεθρος', 'Όλεθρος', 1],
  ['lectionary.json', '΄Ιησού', 'Ιησού', 174],
  ['menaion.json', '\\nΑθληφορους', '\\nΑθληφόρους', 1],
  ['octoechos.json', 'Νοϊ', 'Νοΐ', 4],
  ['octoechos.json', 'Ουτοι', 'Ούτοι', 1],
  ['triodion.json', 'Νοϊ', 'Νοΐ', 2],
  ['triodion.json', 'Θηβαϊς', 'Θηβαΐς', 1],
  ['triodion.json', 'θυσιαστή ριον', 'θυσιαστήριον', 1],
  ['triodion.json', 'πραϋθυμος', 'πραΰθυμος', 1],
  ['triodion.json', 'επη ρώτας', 'επηρώτας', 1],
  ['triodion.json', 'βαϊοις', 'βαΐοις', 1],
  // Εφ. 2:3: «ανεστράφημέν ποτε εν ταις επιθυμίαις» (το «ποτε» είναι εγκλιτικό, χωρίς κόμματα).
  ['lectionary.json', 'ανεστράφημέν, ποτε,', 'ανεστράφημέν ποτε', 1],
  // Διπλή στίξη, λατινικό «pl» αντί για «πλ», τελεία μετά από αριθμητικό μέσα σε πρόταση.
  ['lectionary.json', 'αύτη;. 10', 'αύτη; 10', 2],
  ['menaion.json', 'Ήχος pl.', 'Ήχος πλ.', 8],
  ['menaion.json', 'α΄. στιχολογίαν', 'α΄ στιχολογίαν', 1],
  ['menaion.json', 'β΄. στιχολογίαν', 'β΄ στιχολογίαν', 2],
  ['menaion.json', 'γ΄. στιχολογίαν', 'γ΄ στιχολογίαν', 1],
];

const LETTER = 'Α-Ωα-ωΆ-ώϊϋΐΰA-Za-zµ';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const byFile = new Map();
for (const t of TYPOS) byFile.set(t[0], [...(byFile.get(t[0]) ?? []), t]);
let total = 0;
for (const [file, list] of byFile) {
  const path = `src/data/imported/${file}`;
  let s = readFileSync(path, 'utf8');
  for (const [, wrong, right, n] of list) {
    const re = new RegExp(`(?<![${LETTER}])${esc(wrong)}(?![${LETTER}])`, 'g');
    const found = s.match(re)?.length ?? 0;
    if (found === 0) continue; // ήδη διορθωμένο
    if (found !== n) throw new Error(`${file}: «${wrong}» ${found} φορές (αναμένονταν ${n})`);
    s = s.replace(re, right);
    total += found;
  }
  writeFileSync(path, s);
}
// Διπλή τελεία μετά από γράμμα («αυτής..» → «αυτής.»), σε όλα τα αρχεία. Όχι τα αποσιωπητικά («…» ή «...»).
let dots = 0;
for (const file of ['lectionary.json', 'menaion.json', 'pentecostarion.json', 'psalter.json', 'triodion.json', 'octoechos.json', 'paraklesis.json', 'theotokia.json']) {
  const path = `src/data/imported/${file}`;
  const s = readFileSync(path, 'utf8');
  const t = s.replace(new RegExp(`(?<=[${LETTER}])\\.\\.(?!\\.)`, 'g'), () => {
    dots++;
    return '.';
  });
  if (t !== s) writeFileSync(path, t);
}
// Αριθμοί στίχων κολλημένοι στο κείμενο («17και απέστειλε» → «17 και απέστειλε»): ένα κενό μετά τον αριθμό.
// Όχι τα τακτικά αριθμητικά των ημερομηνιών («13ης Νοεμβρίου»).
let verses = 0;
for (const file of ['lectionary.json', 'menaion.json', 'pentecostarion.json', 'psalter.json', 'triodion.json', 'octoechos.json', 'paraklesis.json', 'theotokia.json']) {
  const path = `src/data/imported/${file}`;
  const s = readFileSync(path, 'utf8');
  const t = s.replace(new RegExp(`(?<=[\\s"·.,;:!»)])(\\d{1,3})(?=[${LETTER}])(?!(?:ης|ος|η)\\s+[Α-ΩΆ-Ώ])`, 'g'), (n) => {
    verses++;
    return `${n} `;
  });
  if (t !== s) writeFileSync(path, t);
}
// Σημάδι κολλημένο ανάμεσα σε δύο λέξεις: έκθλιψη («δι΄ου», «καθ᾿υπόστασιν» → «δι᾽ ου», με την απόστροφο και το κενό των
// υπόλοιπων κειμένων), αριθμός («Α΄Επιστολής» → «Α΄ Επιστολής»), ή άρθρο κολλημένο στο όνομα («ο΄Ιωσήφ» → «ο Ιωσήφ»).
let glued = 0;
for (const file of ['lectionary.json', 'menaion.json', 'pentecostarion.json', 'psalter.json', 'triodion.json', 'octoechos.json', 'paraklesis.json', 'theotokia.json']) {
  const path = `src/data/imported/${file}`;
  const s = readFileSync(path, 'utf8');
  const count = (r) => (...a) => (glued++, typeof r === 'function' ? r(...a) : r);
  const t = s
    .replace(new RegExp(`(?<=^|[^${LETTER}]|\\\\n)(δι|δ|επ|απ|υπ|εφ|αφ|υφ|καθ|μεθ|κατ|μετ|παρ|αλλ|ουδ|μηδ|ανθ|αντ)[΄᾿᾽](?=[${LETTER}])`, 'gi'), count((_, w) => `${w}᾽ `))
    .replace(new RegExp(`(?<=^|[^${LETTER}]|\\\\n)([Α-Ω]{1,3})΄(?=[${LETTER}])`, 'g'), count((_, n) => `${n}΄ `))
    .replace(new RegExp(`(?<=^|[^${LETTER}]|\\\\n)([α-ωά-ώ]+)[΄᾿](?=[Α-Ω])`, 'g'), count((_, w) => `${w} `));
  if (t !== s) writeFileSync(path, t);
}

// Πνεύμα/τόνος του πολυτονικού που έμεινε ως χωριστό σημάδι πριν από τη λέξη («΄Ιησούς», «᾿ων»): αν η λέξη έχει ήδη τόνο
// ή είναι μονοσύλλαβη, φεύγει. Αλλιώς γίνεται τόνος στο αρχικό φωνήεν (στο δεύτερο γράμμα αν αρχίζει με δίψηφο: «΄Ευρον» →
// «Εύρον»). Όχι μετά από γράμμα («Α΄Κορ»: εκεί είναι σημάδι αριθμού). (Το «\n» του JSON μετρά ως αρχή γραμμής.)
const ACUTE = { Α: 'Ά', Ε: 'Έ', Η: 'Ή', Ι: 'Ί', Ο: 'Ό', Υ: 'Ύ', Ω: 'Ώ', α: 'ά', ε: 'έ', η: 'ή', ι: 'ί', ο: 'ό', υ: 'ύ', ω: 'ώ' };
const syllables = (w) => (w.toLowerCase().replace(/αι|ει|οι|υι|ου|αυ|ευ|ηυ/g, 'V').match(/[αεηιουωϊϋV]/g) ?? []).length;
let marks = 0;
for (const file of ['lectionary.json', 'menaion.json', 'pentecostarion.json', 'psalter.json', 'triodion.json', 'octoechos.json', 'paraklesis.json', 'theotokia.json']) {
  const path = `src/data/imported/${file}`;
  const s = readFileSync(path, 'utf8');
  const t = s.replace(new RegExp(`(?<=^|[^${LETTER}]|\\\\n)[΄῞῎῾᾿]([Α-Ωα-ω][${LETTER}]*)`, 'g'), (_, w) => {
    marks++;
    if (/[άέήίόύώΐΰΆΈΉΊΌΎΏ]/.test(w) || syllables(w) < 2) return w;
    const i = /^(αι|ει|οι|ου|αυ|ευ|ηυ)/i.test(w) ? 1 : 0;
    return w.slice(0, i) + (ACUTE[w[i]] ?? w[i]) + w.slice(i + 1);
  });
  if (t !== s) writeFileSync(path, t);
}
// Κεφαλαίο μετά από τελεία και ερωτηματικό («;» κλείνει πρόταση): η πρώτη λέξη της επόμενης πρότασης, και μετά από αριθμό
// στίχου ή αλλαγή γραμμής. Όχι μετά από συντομογραφία (άτονη, ως 5 γράμματα, σε σύμφωνο εκτός από ν/ς: «πλ.», «κεφ.», «κ.λπ.»)
// ή αριθμητικό («β΄.»), ούτε μετά από αποσιωπητικά. Μετά από «;» όχι όταν η πρόταση συνεχίζεται: ρήμα λόγου («Πού εστιν; λέγει…») ή διαζευκτικό «ή».
const SPEECH = new Set(
  'λέγει λέγουσι λέγουσιν λέγων λέγοντες λέγοντα απεκρίθη απεκρίθησαν αποκριθείς αποκριθέντες είπε είπεν είπον έλεγον έλεγε έλεγεν φησί φησίν φησι έφη ηρώτα ηρώτησαν εβόα εβόων κράζει έκραζον ελάλησε ελάλησεν ή'.split(' '),
);
let caps = 0;
for (const file of ['lectionary.json', 'menaion.json', 'pentecostarion.json', 'psalter.json', 'triodion.json', 'octoechos.json', 'paraklesis.json', 'theotokia.json']) {
  const path = `src/data/imported/${file}`;
  const s = readFileSync(path, 'utf8');
  const t = s.replace(
    new RegExp(`([${LETTER}΄]*)([.;])((?:\\s|\\\\n)+(?:\\d+\\s+)?)([α-ωά-ώϊϋΐΰ][${LETTER}]*)`, 'g'),
    (m, prev, p, gap, word, at) => {
      if (p === '.' && (s[at - 1] === '.' || prev === '' || prev.endsWith('΄'))) return m;
      if (p === '.' && prev.length <= 5 && !/[άέήίόύώΐΰ]/.test(prev) && /[^αεηιουωνςϊϋ΄]$/.test(prev)) return m;
      if (p === ';' && SPEECH.has(word)) return m;
      caps++;
      return prev + p + gap + word[0].toUpperCase() + word.slice(1);
    },
  );
  if (t !== s) writeFileSync(path, t);
}
console.log(`typos: ${total} διορθώσεις, ${dots} διπλές τελείες, ${verses} αριθμοί στίχων, ${glued} κολλημένα σημάδια, ${marks} σημάδια πολυτονικού, ${caps} κεφαλαία μετά από τελεία/ερωτηματικό`);
