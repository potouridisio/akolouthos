// Δημιουργεί τα εικονίδια PWA (PNG) χωρίς εξωτερικές βιβλιοθήκες.
// Χρήση: npm run icons
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const TOP = [185, 131, 38];
const BOTTOM = [107, 66, 18];
const WHITE = [255, 248, 234];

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

/**
 * Ακόλουθος: μικρό ελληνικό «α», καλλιγραφικό, ως γραμμή (ίδια καμπύλη με το public/icon.svg και το Logo):
 * τόξα Bézier και μισή έλλειψη στο πλέγμα 24×24, με μετασχηματισμό translate(12 12.4) scale(.78) translate(-12.5 -12.9).
 */
const cubic = (p0, p1, p2, p3, n = 48) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
  });
const PATH = [
  ...cubic([17.5, 7.2], [16.3, 13.6], [13.6, 18.6], [9.9, 18.6]),
  ...Array.from({ length: 49 }, (_, i) => {
    const th = Math.PI / 2 + (Math.PI * i) / 48; // από κάτω, αριστερά, ως πάνω
    return [9.9 + 4.9 * Math.cos(th), 12.9 + 5.7 * Math.sin(th)];
  }),
  ...cubic([9.9, 7.2], [13.6, 7.2], [15.5, 11.8], [16.8, 15.4]),
  ...cubic([16.8, 15.4], [17.6, 17.6], [18.4, 18.6], [19.7, 18.6]),
].map(([x, y]) => [(12 + 0.78 * (x - 12.5)) / 24, (12.4 + 0.78 * (y - 12.9)) / 24]);
const HALF = (1.75 * 0.78) / 2 / 24;
function segDist(x, y, [x1, y1], [x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l = dx * dx + dy * dy || 1e-12;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}
/** Ανοιχτόχρωμη η γραμμή του «α» (απόσταση από την καμπύλη ≤ μισό πάχος· στρογγυλά άκρα). */
function glyph(x, y) {
  for (let i = 1; i < PATH.length; i++) if (segDist(x, y, PATH[i - 1], PATH[i]) <= HALF) return true;
  return false;
}
/** `pad` = περιθώριο για maskable· `n` = δείγματα ανά άξονα (εξομάλυνση). */
function draw(pad, rounded, size) {
  const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
  const n = 4;
  return (u, v) => {
    if (rounded) {
      const r = 0.24;
      const cx = Math.min(Math.max(u, r), 1 - r);
      const cy = Math.min(Math.max(v, r), 1 - r);
      if ((u - cx) ** 2 + (v - cy) ** 2 > r * r) return [0, 0, 0, 0];
    }
    const bg = mix(TOP, BOTTOM, (u + v) / 2);
    let hits = 0;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const uu = u + (i + 0.5) / n / size;
        const vv = v + (j + 0.5) / n / size;
        const s = 1 - 2 * pad;
        const x = (uu - pad) / s;
        const y = (vv - pad) / s;
        if (glyph(x, y)) hits++;
      }
    return [...mix(bg, WHITE, hits / (n * n)), 255];
  };
}

writeFileSync('public/icon-192.png', png(192, draw(0.06, true, 192)));
writeFileSync('public/icon-512.png', png(512, draw(0.06, true, 512)));
writeFileSync('public/icon-512-maskable.png', png(512, draw(0.16, false, 512)));
writeFileSync('public/apple-touch-icon.png', png(180, draw(0.1, false, 180)));
console.log('Εικονίδια: public/icon-192.png, icon-512.png, icon-512-maskable.png, apple-touch-icon.png');
