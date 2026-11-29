import type { Church } from './types';

/**
 * Ενδεικτική λίστα γνωστών ναών. Οι συντεταγμένες είναι κατά προσέγγιση.
 * Η εορτή ορίζεται ρητά με `feastId`· αλλιώς βγαίνει από το όνομα.
 */
export const CHURCHES: Church[] = [
  { id: 'mitropoli-athinon', name: 'Ιερός Μητροπολιτικός Ναός Ευαγγελισμού της Θεοτόκου (Μητρόπολη Αθηνών)', city: 'Αθήνα', lat: 37.9755, lon: 23.7301, feastId: '03-25-evangelismos' },
  { id: 'agios-eleftherios-athina', name: 'Άγιος Ελευθέριος (Μικρή Μητρόπολη)', city: 'Αθήνα', lat: 37.9753, lon: 23.7304, feastId: '12-15-eleftherios' },
  { id: 'kapnikarea', name: 'Παναγία Καπνικαρέα (Εισόδια της Θεοτόκου)', city: 'Αθήνα', lat: 37.9767, lon: 23.7283, feastId: '11-21-eisodia' },
  { id: 'agia-eirini-aiolou', name: 'Αγία Ειρήνη (οδός Αιόλου)', city: 'Αθήνα', lat: 37.9773, lon: 23.7275, feastId: '05-05-eirini' },
  { id: 'agios-dionysios-kolonaki', name: 'Άγιος Διονύσιος ο Αρεοπαγίτης', city: 'Αθήνα', lat: 37.9781, lon: 23.7398, feastId: '10-03-dionysios' },
  { id: 'agios-georgios-lykavittou', name: 'Άγιος Γεώργιος Λυκαβηττού', city: 'Αθήνα', lat: 37.9819, lon: 23.7432, feastId: '04-23-georgios' },
  { id: 'agia-marina-thiseiou', name: 'Αγία Μαρίνα Θησείου', city: 'Αθήνα', lat: 37.9757, lon: 23.7193, feastId: '07-17-marina' },
  { id: 'agios-panteleimon-acharnon', name: 'Άγιος Παντελεήμων Αχαρνών', city: 'Αθήνα', lat: 38.0000, lon: 23.7270, feastId: '07-27-panteleimon' },
  { id: 'agios-nikolaos-peiraia', name: 'Άγιος Νικόλαος Πειραιώς', city: 'Πειραιάς', lat: 37.9423, lon: 23.6449, feastId: '12-06-nikolaos' },
  { id: 'agia-triada-peiraia', name: 'Μητροπολιτικός Ναός Αγίας Τριάδος Πειραιώς', city: 'Πειραιάς', lat: 37.9443, lon: 23.6460, feastId: 'm-agiou-pnevmatos' },
  { id: 'agios-dimitrios-thessalonikis', name: 'Άγιος Δημήτριος (Ιερός Ναός Πολιούχου)', city: 'Θεσσαλονίκη', lat: 40.6390, lon: 22.9479, feastId: '10-26-dimitrios' },
  { id: 'acheiropoiitos', name: 'Παναγία Αχειροποίητος', city: 'Θεσσαλονίκη', lat: 40.6353, lon: 22.9457, feastId: '08-15-koimisi' },
  { id: 'agios-grigorios-palamas', name: 'Μητροπολιτικός Ναός Αγίου Γρηγορίου του Παλαμά', city: 'Θεσσαλονίκη', lat: 40.6329, lon: 22.9418, feastId: '11-14-palamas' },
  { id: 'agios-andreas-patras', name: 'Άγιος Ανδρέας Πατρών', city: 'Πάτρα', lat: 38.2429, lon: 21.7272, feastId: '11-30-andreas' },
  { id: 'agios-spyridon-kerkyras', name: 'Άγιος Σπυρίδων Κερκύρας', city: 'Κέρκυρα', lat: 39.6243, lon: 19.9229, feastId: '12-12-spyridon' },
  { id: 'agios-nektarios-aiginas', name: 'Ιερά Μονή Αγίου Νεκταρίου', city: 'Αίγινα', lat: 37.7461, lon: 23.4998, feastId: '11-09-nektarios' },
  { id: 'evangelistria-tinou', name: 'Παναγία Ευαγγελίστρια Τήνου', city: 'Τήνος', lat: 37.5424, lon: 25.1631, feastId: '03-25-evangelismos' },
  { id: 'agios-minas-irakleiou', name: 'Μητροπολιτικός Ναός Αγίου Μηνά', city: 'Ηράκλειο', lat: 35.3381, lon: 25.1320, feastId: '11-11-minas' },
  { id: 'agios-titos-irakleiou', name: 'Άγιος Τίτος', city: 'Ηράκλειο', lat: 35.3399, lon: 25.1351, feastId: '08-25-titos' },
  { id: 'agios-ioannis-theologos-patmou', name: 'Ιερά Μονή Αγίου Ιωάννου του Θεολόγου', city: 'Πάτμος', lat: 37.3089, lon: 26.5483, feastId: '09-26-ioannis-theologos' },
  { id: 'panagia-soumela', name: 'Παναγία Σουμελά (Βέρμιο)', city: 'Καστανιά Ημαθίας', lat: 40.5650, lon: 22.0050, feastId: '08-15-koimisi' },
  { id: 'agios-gerasimos-kefalonias', name: 'Ιερά Μονή Αγίου Γερασίμου', city: 'Κεφαλονιά', lat: 38.1742, lon: 20.5640, feastId: '10-20-gerasimos' },
  { id: 'agios-dionysios-zakynthou', name: 'Άγιος Διονύσιος Ζακύνθου', city: 'Ζάκυνθος', lat: 37.7778, lon: 20.8986, feastId: '12-17-dionysios-zakynthou' },
  { id: 'metamorfosi-sotiros-plaka', name: 'Μεταμόρφωση του Σωτήρος (Σωτηράκης)', city: 'Αθήνα', lat: 37.9713, lon: 23.7287, feastId: '08-06-metamorfosi' },
];
