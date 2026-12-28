// Οι στίχοι των αντιφώνων των Δεσποτικών εορτών και των Εισοδίων (και των μεθεόρτων τους) στο texts.json κατά το
// Ιερατικόν της Εκκλησίας της Ελλάδος: το αρχικό κείμενο έχει άλλη διαίρεση (μισούς στίχους, άλλους στίχους, π.χ.
// Ανάληψη Ψαλμοί 46, 47, 48 αντί 44, 45, 46). Οι στίχοι (antiphons-fixes.json) από τις φυλλάδες
// users.uoa.gr/~nektar/fyllades/mousika/2026/ (πεδίο pdf)· τα εφυμνία μένουν όπως στο αρχικό κείμενο.
// Η εορτή αναγνωρίζεται από το εφύμνιο του β΄ αντιφώνου (Εισόδια: από τον α΄ στίχο του α΄ αντιφώνου).
// Χρήση: node scripts/text-fixes/antiphons-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');
const { mono } = require('./mono.cjs');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));
const SETS = JSON.parse(fs.readFileSync(path.join(__dirname, 'antiphons-fixes.json'), 'utf8'));

/** Η εορτή των αντιφώνων της ημέρας. */
function feastOf(ants) {
  const refrain = ants[1]?.find((x) => x.kind === 'refrain')?.text ?? '';
  const first = ants[0]?.find((x) => x.kind === 'verse')?.text ?? '';
  if (refrain.includes('ο εκ Παρθένου τεχθείς')) return 'christmas';
  if (refrain.includes('ο σαρκί περιτμηθείς')) return 'circumcision';
  if (refrain.includes('ο εν Ιορδάνη')) return 'theophany';
  if (refrain.includes('ο εν αγκάλαις')) return 'hypapante';
  if (refrain.includes('ο δι᾽ ημάς σαρκωθείς')) return 'annunciation';
  if (refrain.includes('ο επί πώλου')) return 'palms';
  if (refrain.includes('ο εν δόξη αναληφθείς')) return 'ascension';
  if (refrain.includes('Παράκλητε αγαθέ')) return 'pentecost';
  if (refrain.includes('ο εν αγίοις θαυμαστός') && first.startsWith('Μέγας Κύριος και αινετός')) return 'entrance';
  return null;
}

/** Το αντίφωνο με τους νέους στίχους: κάθε στίχος με το εφύμνιό του (αν έχει), και ό,τι ακολουθεί. */
function rebuild(items, verses) {
  const vi = items.map((x, i) => (x.kind === 'verse' ? i : -1)).filter((i) => i >= 0);
  const head = items.slice(0, vi[0]);
  const after = items[vi[0] + 1];
  const refrain = after?.kind === 'refrain' ? after : null;
  const last = vi[vi.length - 1] + (refrain && items[vi[vi.length - 1] + 1]?.kind === 'refrain' ? 2 : 1);
  const body = verses.flatMap((v) => [{ kind: 'verse', text: mono(v.text).replace(/᾿/g, '᾽') }, ...(refrain ? [{ ...refrain }] : [])]);
  return [...head, ...body, ...items.slice(last)];
}

const done = {};
for (const [date, day] of Object.entries(data.days)) {
  const ants = day.liturgy?.antiphons;
  if (!ants || ants.length !== 3) continue;
  const feast = feastOf(ants);
  if (!feast) continue;
  const next = ants.map((a, i) => rebuild(a, SETS[feast].antiphons[i]));
  if (JSON.stringify(next) === JSON.stringify(ants)) continue;
  day.liturgy.antiphons = next;
  (done[feast] ??= []).push(date);
}
for (const [f, ds] of Object.entries(done)) console.log(`${f}: ${ds.join(', ')}`);
if (!Object.keys(done).length) console.log('Αντίφωνα: —');
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
