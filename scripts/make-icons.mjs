// Δημιουργεί τα εικονίδια PWA (PNG) χωρίς εξωτερικές βιβλιοθήκες.
// Χρήση: npm run icons
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const RED = [122, 20, 20];
const GOLD = [217, 177, 90];
const PAPER = [251, 248, 241];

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

/** Σταυρός και ανοιχτό βιβλίο (αναλόγιο) σε βυζαντινό κόκκινο. `pad` = περιθώριο για maskable. */
function draw(pad, rounded) {
  return (u, v) => {
    // στρογγυλεμένο τετράγωνο
    if (rounded) {
      const r = 0.2;
      const cx = Math.min(Math.max(u, r), 1 - r);
      const cy = Math.min(Math.max(v, r), 1 - r);
      if ((u - cx) ** 2 + (v - cy) ** 2 > r * r) return [0, 0, 0, 0];
    }
    const s = 1 - 2 * pad;
    const x = (u - pad) / s;
    const y = (v - pad) / s;
    // σταυρός
    const vert = Math.abs(x - 0.5) < 0.055 && y > 0.12 && y < 0.6;
    const horiz = Math.abs(y - 0.27) < 0.05 && Math.abs(x - 0.5) < 0.2;
    if (vert || horiz) return [...GOLD, 255];
    // βιβλίο: δύο σελίδες σε σχήμα V
    const dy = y - 0.62;
    const left = x < 0.5 && x > 0.16 && dy > -(0.5 - x) * 0.25 && dy < 0.16 - (0.5 - x) * 0.25;
    const right = x >= 0.5 && x < 0.84 && dy > -(x - 0.5) * 0.25 && dy < 0.16 - (x - 0.5) * 0.25;
    if (left || right) {
      const edge = Math.abs(x - 0.5) < 0.012;
      return edge ? [...GOLD, 255] : [...PAPER, 255];
    }
    // βάση αναλογίου
    if (Math.abs(x - 0.5) < 0.03 && y > 0.78 && y < 0.9) return [...GOLD, 255];
    if (Math.abs(x - 0.5) < 0.14 && y >= 0.9 && y < 0.93) return [...GOLD, 255];
    return [...RED, 255];
  };
}

writeFileSync('public/icon-192.png', png(192, draw(0.06, true)));
writeFileSync('public/icon-512.png', png(512, draw(0.06, true)));
writeFileSync('public/icon-512-maskable.png', png(512, draw(0.16, false)));
writeFileSync('public/apple-touch-icon.png', png(180, draw(0.1, false)));
console.log('Εικονίδια: public/icon-192.png, icon-512.png, icon-512-maskable.png, apple-touch-icon.png');
