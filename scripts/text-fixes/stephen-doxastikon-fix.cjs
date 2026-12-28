// Το δοξαστικό των αποστίχων του Αγίου Στεφάνου (27/12, «Πρώτος εν Μάρτυσιν») όπως στο Μηναίο και στη φυλλάδα της 27/12/2020.
// Χρήση: node scripts/text-fixes/stephen-doxastikon-fix.cjs [--write]
const fs = require('fs');
const path = require('path');

const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const TEXT =
  'Πρῶτος ἐν Μάρτυσιν ἐδείχθης, καὶ ἐν Διακόνοις, Στέφανε μακάριε, τῶν Ἀθλητῶν τὸ ἐγκαλλώπισμα, τῶν πιστῶν τὸ καύχημα, ἡ δόξα τῶν δικαίων. Τοὺς τὴν σεπτήν σου ἑορτάζοντας μνήμην αἴτησαι, ὡς παριστάμενος τῷ θρόνῳ, Χριστοῦ τοῦ παντάνακτος, τῶν πταισμάτων ἱλασμὸν λαβεῖν, καὶ βασιλείας οὐρανῶν ἀξιωθῆναι.';

const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));
const hits = data.days['2026-12-27'].vespers.full.flatMap((p) => p.items).filter((x) => x.text?.normalize('NFC').startsWith('Πρῶτος ἐν Μάρτυσιν ἐδείχθης'));
if (hits.length !== 1) throw new Error(`${hits.length} κείμενα αντί για 1`);
console.log('πριν:', hits[0].text, '\nμετά:', TEXT);
hits[0].text = TEXT;
if (process.argv.includes('--write')) fs.writeFileSync(TEXTS, JSON.stringify(data));
