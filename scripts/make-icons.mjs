// Δημιουργεί τα εικονίδια PWA (PNG) χωρίς εξωτερικές βιβλιοθήκες.
// Χρήση: npm run icons
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const TOP = [139, 108, 255];
const BOTTOM = [75, 47, 217];
const WHITE = [255, 255, 255];

function crc32(buf) {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x / size, y / size);
      const i = y * (size * 4 + 1) + 1 + x * 4;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Ακόλουθος: μονόγραμμα «Α» που η κορυφή του γίνεται σταυρός, σε διαβάθμιση βιολετί (όπως το public/icon.svg). */
const STROKES = [
  [0.23, 0.84, 0.5, 0.4],
  [0.5, 0.4, 0.77, 0.84],
  [0.34, 0.69, 0.66, 0.69],
  [0.5, 0.28, 0.5, 0.09],
  [0.42, 0.165, 0.58, 0.165],
];
/** Απόσταση σημείου από ευθύγραμμο τμήμα. */
function segDist(x, y, [x1, y1, x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}
/** `pad` = περιθώριο για maskable. */
function draw(pad, rounded) {
  const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
  return (u, v) => {
    if (rounded) {
      const r = 0.24;
      const cx = Math.min(Math.max(u, r), 1 - r);
      const cy = Math.min(Math.max(v, r), 1 - r);
      if ((u - cx) ** 2 + (v - cy) ** 2 > r * r) return [0, 0, 0, 0];
    }
    const s = 1 - 2 * pad;
    const x = (u - pad) / s;
    const y = (v - pad) / s;
    const d = Math.min(...STROKES.map((seg) => segDist(x, y, seg)));
    const bg = mix(TOP, BOTTOM, (u + v) / 2);
    // Ομαλές άκρες (antialiasing) στο πάχος της γραμμής (0.0375).
    const t = Math.max(0, Math.min(1, (0.0375 - d) / 0.004 + 0.5));
    return [...mix(bg, WHITE, t), 255];
  };
}

writeFileSync('public/icon-192.png', png(192, draw(0.06, true)));
writeFileSync('public/icon-512.png', png(512, draw(0.06, true)));
writeFileSync('public/icon-512-maskable.png', png(512, draw(0.16, false)));
writeFileSync('public/apple-touch-icon.png', png(180, draw(0.1, false)));
console.log('Εικονίδια: public/icon-192.png, icon-512.png, icon-512-maskable.png, apple-touch-icon.png');
