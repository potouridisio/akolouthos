// Κατεβάζει animated εικονίδια από το lucide-animated (https://lucide-animated.com, MIT) στο
// src/components/ui/animated/, με πάχος γραμμής 1.75 και μέγεθος 20 (όπως τα υπόλοιπα εικονίδια).
// Χρήση: node scripts/fetch-animated-icons.mjs
import { writeFileSync, mkdirSync } from 'node:fs';

const NAMES = ['settings', 'x', 'chevron-right', 'chevron-left', 'map-pin', 'calendar-days', 'sunset', 'moon', 'book-text'];
mkdirSync('src/components/ui/animated', { recursive: true });
for (const name of NAMES) {
  const res = await fetch(`https://lucide-animated.com/r/${name}.json`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const json = await res.json();
  const src = json.files[0].content
    .replace('"use client";\n\n', `// Από το lucide-animated (https://lucide-animated.com/icons/${name}), MIT.\n`)
    .replace(/strokeWidth="2"/g, 'strokeWidth="1.75"')
    .replace(/size = 28/, 'size = 20');
  writeFileSync(`src/components/ui/animated/${name}.tsx`, src);
  console.log(name);
}
