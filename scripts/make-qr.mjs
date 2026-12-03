// QR για τη σελίδα της εφαρμογής κινητού (akolouthos.gr/efarmogi/), ως SVG στο public/. Χρήση: node scripts/make-qr.mjs
import { writeFileSync } from 'node:fs';
import QRCode from 'qrcode';

const svg = await QRCode.toString('https://akolouthos.gr/efarmogi/', {
  type: 'svg',
  errorCorrectionLevel: 'M',
  margin: 1,
  color: { dark: '#163a43', light: '#ffffff' },
});
writeFileSync('public/qr-efarmogi.svg', svg);
console.log('public/qr-efarmogi.svg');
