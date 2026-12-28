// Για τις διορθώσεις αυτού του φακέλου, που δουλεύουν σε ένα αρχείο με όλες τις ημέρες ολόκληρες:
//   node scripts/text-fixes/texts.mjs export   βιβλία και ημέρες → .cache/texts.json
//   (διόρθωση)
//   node scripts/text-fixes/texts.mjs import   .cache/texts.json → βιβλία και ημέρες
// Για μία διόρθωση σε ένα κείμενο δε χρειάζεται: αρκεί το αρχείο του βιβλίου (src/data/books).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { joinDays, listMonths, loadBooks, loadMonth, saveAll, splitDays } from '../books.mjs';

const FILE = '.cache/texts.json';

if (process.argv[2] === 'export') {
  const days = joinDays(loadBooks(), Object.assign({}, ...listMonths().map(loadMonth)));
  mkdirSync('.cache', { recursive: true });
  writeFileSync(FILE, JSON.stringify({ days }));
} else if (process.argv[2] === 'import') saveAll(splitDays(JSON.parse(readFileSync(FILE, 'utf8')).days, loadBooks()));
else throw new Error('export ή import');
