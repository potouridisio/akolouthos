// Δημιουργεί τα εικονίδια PWA (PNG) χωρίς εξωτερικές βιβλιοθήκες.
// Χρήση: npm run icons
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const INDIGO = [42, 76, 184];
const FLAME = [224, 165, 38];
const FLAME_IN = [255, 243, 207];
const WAX = [245, 240, 230];
const GOLD = [212, 170, 82];
const GLOW = [92, 124, 222];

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

/** Ακόλουθος: αναμμένο κερί σε λουλακί (όπως το public/icon.svg). `pad` = περιθώριο για maskable. */
function draw(pad, rounded) {
  const mix = (a, b, t) => a.map((x, i) => Math.round(x * (1 - t) + b[i] * t));
  /** Μισό πλάτος της φλόγας στο ύψος y (σταγόνα: μυτερή πάνω, στρογγυλή κάτω). */
  const flame = (y, top, mid, bottom, w) => {
    if (y < top || y > bottom) return -1;
    if (y < mid) return w * Math.pow((y - top) / (mid - top), 0.8);
    return w * Math.sqrt(Math.max(0, 1 - ((y - mid) / (bottom - mid)) ** 2));
  };
  return (u, v) => {
    if (rounded) {
      const r = 0.22;
      const cx = Math.min(Math.max(u, r), 1 - r);
      const cy = Math.min(Math.max(v, r), 1 - r);
      if ((u - cx) ** 2 + (v - cy) ** 2 > r * r) return [0, 0, 0, 0];
    }
    const s = 1 - 2 * pad;
    const x = (u - pad) / s;
    const y = (v - pad) / s;
    const dx = Math.abs(x - 0.5);
    if (dx <= flame(y, 0.29, 0.42, 0.485, 0.045)) return [...FLAME_IN, 255];
    if (dx <= flame(y, 0.13, 0.4, 0.52, 0.115)) return [...FLAME, 255];
    if (dx < 0.07 && y > 0.56 && y < 0.82) return [...WAX, 255];
    if (dx < 0.18 && y >= 0.82 && y < 0.88) return [...GOLD, 255];
    // Απαλή λάμψη: διαβάθμιση προς ανοιχτότερο λουλακί γύρω από τη φλόγα.
    const glow = Math.hypot(x - 0.5, (y - 0.37) * 0.9);
    if (glow < 0.34) return [...mix(INDIGO, GLOW, Math.pow(1 - glow / 0.34, 1.6)), 255];
    return [...INDIGO, 255];
  };
}

writeFileSync('public/icon-192.png', png(192, draw(0.06, true)));
writeFileSync('public/icon-512.png', png(512, draw(0.06, true)));
writeFileSync('public/icon-512-maskable.png', png(512, draw(0.16, false)));
writeFileSync('public/apple-touch-icon.png', png(180, draw(0.1, false)));
console.log('Εικονίδια: public/icon-192.png, icon-512.png, icon-512-maskable.png, apple-touch-icon.png');
