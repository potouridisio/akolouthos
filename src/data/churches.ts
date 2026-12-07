import type { Church } from './types';

/**
 * Ενδεικτική λίστα γνωστών ναών. Οι συντεταγμένες είναι κατά προσέγγιση.
 * Η εορτή ορίζεται ρητά με `feastId`. Αλλιώς βγαίνει από το όνομα.
 */
export const CHURCHES: Church[] = [
  { id: 'athens-cathedral', name: 'Ιερός Μητροπολιτικός Ναός Ευαγγελισμού της Θεοτόκου (Μητρόπολη Αθηνών)', city: 'Αθήνα', lat: 37.9755, lon: 23.7301, feastId: '03-25-annunciation' },
  { id: 'saint-eleutherius-athens', name: 'Άγιος Ελευθέριος (Μικρή Μητρόπολη)', city: 'Αθήνα', lat: 37.9753, lon: 23.7304, feastId: '12-15-eleutherius' },
  { id: 'kapnikarea', name: 'Παναγία Καπνικαρέα (Εισόδια της Θεοτόκου)', city: 'Αθήνα', lat: 37.9767, lon: 23.7283, feastId: '11-21-entrance-of-theotokos' },
  { id: 'saint-irene-aiolou', name: 'Αγία Ειρήνη (οδός Αιόλου)', city: 'Αθήνα', lat: 37.9773, lon: 23.7275, feastId: '05-05-irene' },
  { id: 'saint-dionysius-kolonaki', name: 'Άγιος Διονύσιος ο Αρεοπαγίτης', city: 'Αθήνα', lat: 37.9781, lon: 23.7398, feastId: '10-03-dionysius' },
  { id: 'saint-george-lycabettus', name: 'Άγιος Γεώργιος Λυκαβηττού', city: 'Αθήνα', lat: 37.9819, lon: 23.7432, feastId: '04-23-george' },
  { id: 'saint-marina-thiseio', name: 'Αγία Μαρίνα Θησείου', city: 'Αθήνα', lat: 37.9757, lon: 23.7193, feastId: '07-17-marina' },
  { id: 'saint-panteleimon-acharnon', name: 'Άγιος Παντελεήμων Αχαρνών', city: 'Αθήνα', lat: 38.0000, lon: 23.7270, feastId: '07-27-panteleimon' },
  { id: 'saint-nicholas-piraeus', name: 'Άγιος Νικόλαος Πειραιώς', city: 'Πειραιάς', lat: 37.9423, lon: 23.6449, feastId: '12-06-nicholas' },
  { id: 'holy-trinity-piraeus', name: 'Μητροπολιτικός Ναός Αγίας Τριάδος Πειραιώς', city: 'Πειραιάς', lat: 37.9443, lon: 23.6460, feastId: 'm-holy-spirit' },
  { id: 'saint-demetrius-thessaloniki', name: 'Άγιος Δημήτριος (Ιερός Ναός Πολιούχου)', city: 'Θεσσαλονίκη', lat: 40.6390, lon: 22.9479, feastId: '10-26-demetrius' },
  { id: 'acheiropoietos', name: 'Παναγία Αχειροποίητος', city: 'Θεσσαλονίκη', lat: 40.6353, lon: 22.9457, feastId: '08-15-dormition' },
  { id: 'saint-gregory-palamas-thessaloniki', name: 'Μητροπολιτικός Ναός Αγίου Γρηγορίου του Παλαμά', city: 'Θεσσαλονίκη', lat: 40.6329, lon: 22.9418, feastId: '11-14-palamas' },
  { id: 'saint-andrew-patras', name: 'Άγιος Ανδρέας Πατρών', city: 'Πάτρα', lat: 38.2429, lon: 21.7272, feastId: '11-30-andrew' },
  { id: 'saint-spyridon-corfu', name: 'Άγιος Σπυρίδων Κερκύρας', city: 'Κέρκυρα', lat: 39.6243, lon: 19.9229, feastId: '12-12-spyridon' },
  { id: 'saint-nectarius-aegina', name: 'Ιερά Μονή Αγίου Νεκταρίου', city: 'Αίγινα', lat: 37.7461, lon: 23.4998, feastId: '11-09-nectarius' },
  { id: 'evangelistria-tinos', name: 'Παναγία Ευαγγελίστρια Τήνου', city: 'Τήνος', lat: 37.5424, lon: 25.1631, feastId: '03-25-annunciation' },
  { id: 'saint-menas-heraklion', name: 'Μητροπολιτικός Ναός Αγίου Μηνά', city: 'Ηράκλειο', lat: 35.3381, lon: 25.1320, feastId: '11-11-menas' },
  { id: 'saint-titus-heraklion', name: 'Άγιος Τίτος', city: 'Ηράκλειο', lat: 35.3399, lon: 25.1351, feastId: '08-25-titus' },
  { id: 'saint-john-theologian-patmos', name: 'Ιερά Μονή Αγίου Ιωάννου του Θεολόγου', city: 'Πάτμος', lat: 37.3089, lon: 26.5483, feastId: '09-26-john-theologian' },
  { id: 'panagia-soumela', name: 'Παναγία Σουμελά (Βέρμιο)', city: 'Καστανιά Ημαθίας', lat: 40.5650, lon: 22.0050, feastId: '08-15-dormition' },
  { id: 'saint-gerasimus-kefalonia', name: 'Ιερά Μονή Αγίου Γερασίμου', city: 'Κεφαλονιά', lat: 38.1742, lon: 20.5640, feastId: '10-20-gerasimus' },
  { id: 'saint-dionysius-zakynthos', name: 'Άγιος Διονύσιος Ζακύνθου', city: 'Ζάκυνθος', lat: 37.7778, lon: 20.8986, feastId: '12-17-dionysius-zakynthos' },
  { id: 'transfiguration-plaka', name: 'Μεταμόρφωση του Σωτήρος (Σωτηράκης)', city: 'Αθήνα', lat: 37.9713, lon: 23.7287, feastId: '08-06-transfiguration' },
];
