// Η μνήμη της ημέρας (κεφαλίδα της εφαρμογής) από τα Δίπτυχα, όπου δεν έχουμε δική μας εγγραφή εορτής και το DCS δε
// δίνει μνήμη: οι Άγιοι της επικεφαλίδας της ημέρας στα Δίπτυχα, χωρίς τις χρονολογίες. Κείμενα στο diptycha-memory.json
// (diptycha: η επικεφαλίδα όπως είναι· source: Δίπτυχα 2026, ή το Τυπικό του 2021, που έχει το ίδιο ημερολόγιο με το 2027).
// Χρήση: node scripts/dcs/diptycha-memory.cjs [--write]
const fs = require('fs');
const path = require('path');
const { mono } = require('./mono.cjs');

const DCS = path.join(__dirname, '../../src/data/imported/dcs.json');
const data = JSON.parse(fs.readFileSync(DCS, 'utf8'));
const MEMORY = JSON.parse(fs.readFileSync(path.join(__dirname, 'diptycha-memory.json'), 'utf8'));

for (const [date, { text }] of Object.entries(MEMORY)) {
  const day = data.days[date];
  if (!day) throw new Error(`${date}: δεν υπάρχει στο dcs.json`);
  const memory = `Μνήμη ${mono(text)}`;
  if (day.memory && day.memory !== memory) throw new Error(`${date}: το DCS έχει ήδη μνήμη`);
  day.memory = memory;
  console.log(date, day.memory);
}
if (process.argv.includes('--write')) fs.writeFileSync(DCS, JSON.stringify(data));
