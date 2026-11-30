// Δημιουργεί τα εικονίδια PWA (PNG) χωρίς εξωτερικές βιβλιοθήκες.
// Χρήση: npm run icons
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const TOP = [76, 134, 240];
const BOTTOM = [30, 63, 158];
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

/** Ακόλουθος: συμπαγές «Α» με σταυρό στο εσωτερικό του, σε διαβάθμιση μπλε (όπως το public/icon.svg). */
const TRI = [[0.5, 0.14], [0.83, 0.84], [0.17, 0.84]];
const ROUND = 0.03; // στρογγύλεμα γωνιών (μισό πάχος του περιγράμματος 6/100)
const inRect = (x, y, x0, y0, w, h) => x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + h;
function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function segDist(x, y, [x1, y1], [x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}
/** Λευκό το Α (με στρογγυλεμένες γωνίες), εκτός από τον σταυρό και το κενό ανάμεσα στα σκέλη. */
function glyph(x, y) {
  const near = Math.min(segDist(x, y, TRI[0], TRI[1]), segDist(x, y, TRI[1], TRI[2]), segDist(x, y, TRI[2], TRI[0])) <= ROUND;
  if (!(inPoly(x, y, TRI) || near)) return false;
  if (inRect(x, y, 0.455, 0.33, 0.09, 0.31) || inRect(x, y, 0.39, 0.42, 0.22, 0.085)) return false;
  if (inPoly(x, y, [[0.41, 0.88], [0.45, 0.75], [0.55, 0.75], [0.59, 0.88]])) return false;
  return true;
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
        // Το Α στο 86% γύρω από το κέντρο (όπως στο SVG).
        const x = 0.5 + ((uu - pad) / s - 0.5) / 0.86;
        const y = 0.51 + ((vv - pad) / s - 0.52) / 0.86;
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
