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
 * Ακόλουθος: Α σαν λόφος (καμπύλη καμπάνας), με σχισμή στη βάση και σταυρό στο ίδιο πάχος (0.07)
 * — ίδια γεωμετρία με το public/icon.svg.
 */
const A = [];
for (let i = 0; i <= 80; i++) {
  const x = 0.16 + (0.68 * i) / 80;
  const u = (x - 0.5) / 0.34;
  A.push([x, 0.8 - 0.58 * Math.pow((1 + Math.cos(Math.PI * u)) / 2, 1 / 1.8)]);
}
function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** Ορθογώνιο με στρογγυλεμένες γωνίες (x0, y0, πλάτος, ύψος, ακτίνα)· με ακτίνα = μισό πλάτος, κάψουλα. */
function inRound(x, y, x0, y0, w, h, r) {
  const cx = Math.min(Math.max(x, x0 + r), x0 + w - r);
  const cy = Math.min(Math.max(y, y0 + r), y0 + h - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}
const W = 0.07;
/** Σταυρός: κάθετη 0.35–0.54, οριζόντια 0.405–0.595 στο 0.41–0.48. */
const inCross = (x, y) => inRound(x, y, 0.5 - W / 2, 0.35, W, 0.19, W / 2) || inRound(x, y, 0.405, 0.41, 0.19, W, W / 2);
/** Σχισμή: από τη βάση ως το 0.60, με στρογγυλή κορυφή. */
const inSlit = (x, y) => inRound(x, y, 0.5 - W / 2, 0.6, W, 0.3, W / 2);
/** Ανοιχτόχρωμο το Α, εκτός από τη σχισμή και τον σταυρό. */
function glyph(x, y) {
  return inPoly(x, y, A) && !inCross(x, y) && !inSlit(x, y);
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
