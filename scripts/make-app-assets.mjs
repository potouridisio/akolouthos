// Πηγές για τα εικονίδια και το splash της εφαρμογής κινητού (@capacitor/assets), από το λογότυπο (το «α» του
// public/icon.svg), με αποτύπωση σε headless Chrome. Χρήση: node scripts/make-app-assets.mjs && npx @capacitor/assets generate
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ALPHA = 'M17.5 7.2C16.3 13.6 13.6 18.6 9.9 18.6a4.9 5.7 0 0 1 0-11.4c3.7 0 5.6 4.6 6.9 8.2.8 2.2 1.6 3.2 2.9 3.2';
const GLYPH = (scale) =>
  `<path d="${ALPHA}" fill="none" stroke="#fff8ea" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" transform="translate(12 12.4) scale(${scale}) translate(-12.5 -12.9)"/>`;
const GRADIENT = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d6b78"/><stop offset="1" stop-color="#163a43"/></linearGradient></defs>`;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="100%" height="100%">${GRADIENT}${body}</svg>`;

// (όνομα, μέγεθος, φόντο σελίδας, περιεχόμενο)
const FILES = [
  // iOS: πλήρες τετράγωνο (τις γωνίες τις στρογγυλεύει το σύστημα).
  ['icon-only.png', 1024, 'transparent', svg(`<rect width="24" height="24" fill="url(#bg)"/>${GLYPH(0.78)}`)],
  // Android (adaptive): φόντο και πρόσοψη χωριστά. Η πρόσοψη μέσα στη «ζώνη ασφαλείας» (66%).
  ['icon-background.png', 1024, 'transparent', svg(`<rect width="24" height="24" fill="url(#bg)"/>`)],
  ['icon-foreground.png', 1024, 'transparent', svg(GLYPH(0.55))],
  // Splash: το εικονίδιο στο κέντρο, στο χρώμα της σελίδας (φωτεινό/σκοτεινό θέμα).
  ['splash.png', 2732, '#f7f7f4', svg(`<g transform="translate(9.6 9.6) scale(.2)"><rect width="24" height="24" rx="5.5" fill="url(#bg)"/>${GLYPH(0.78)}</g>`)],
  ['splash-dark.png', 2732, '#151b1c', svg(`<g transform="translate(9.6 9.6) scale(.2)"><rect width="24" height="24" rx="5.5" fill="url(#bg)"/>${GLYPH(0.78)}</g>`)],
];

// Google Play «Feature graphic» (1024×500): το λογότυπο, το όνομα και ο υπότιτλος, στα χρώματα της εφαρμογής.
const FEATURE = `<html><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@700&family=Inter:wght@400&display=block"></head>
<body style="margin:0;width:1024px;height:500px;display:flex;align-items:center;gap:56px;padding:0 96px;box-sizing:border-box;background:linear-gradient(135deg,#2d6b78,#163a43);color:#fff8ea">
<div style="width:176px;height:176px;flex:none;border-radius:40px;background:rgba(255,248,234,.08);box-shadow:inset 0 0 0 2px rgba(255,248,234,.18)">${svg(GLYPH(0.78))}</div>
<div><div style="font:700 88px/1 Manrope,sans-serif;letter-spacing:-1px">Ακόλουθος</div>
<div style="margin-top:24px;font:400 30px/1.35 Inter,sans-serif;opacity:.85;white-space:nowrap">Οι ορθόδοξες ακολουθίες της ημέρας,<br>όπως ψάλλονται στον ναό.</div></div></body></html>`;

const PORT = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cdp-'))}`, 'about:blank']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 80 && !ws; i++) {
  try {
    const p = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
    if (p) ws = new WebSocket(p.webSocketDebuggerUrl);
  } catch {}
  await sleep(250);
}
if (ws.readyState !== 1) await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pend = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) pend.get(m.id)(m);
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
for (const [name, size, bg, body] of FILES) {
  await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
  const html = `<html><head><meta charset="utf-8"></head><body style="margin:0;background:${bg}">${body}</body></html>`;
  await send('Page.navigate', { url: `data:text/html;base64,${Buffer.from(html).toString('base64')}` });
  await sleep(600);
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: size, height: size, scale: 1 } });
  writeFileSync(join('assets', name), Buffer.from(shot.result.data, 'base64'));
  console.log('assets/' + name);
}
// (Η Feature graphic: στο docs/store, με τις γραμματοσειρές από το Google Fonts.)
await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 500, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `data:text/html;base64,${Buffer.from(FEATURE).toString('base64')}` });
await sleep(3000);
const feature = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1024, height: 500, scale: 1 } });
writeFileSync(join('docs', 'store', 'feature-graphic.png'), Buffer.from(feature.result.data, 'base64'));
console.log('docs/store/feature-graphic.png');
ws.close();
proc.kill();
