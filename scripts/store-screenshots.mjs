// Στιγμιότυπα για το Google Play (1080×2400, δηλαδή 360×800 σε κλίμακα 3×) από το build (vite preview), με headless
// Chrome/Edge μέσω του DevTools Protocol. Χρήση: npm run build && npx vite preview --port 4173 και μετά
// node scripts/store-screenshots.mjs → docs/store/android/*.png
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const BASE = process.env.BASE ?? 'http://localhost:4173';
const OUT = 'docs/store/android'; // (εκτός git)
mkdirSync(OUT, { recursive: true });
const browser = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => p && existsSync(p));
if (!browser) throw new Error('Δεν βρέθηκε Chrome/Edge (ορίστε CHROME=<διαδρομή>).');

const church = { id: 'saint-nicholas-piraeus', name: 'Άγιος Νικόλαος Πειραιώς', city: 'Πειραιάς', lat: 37.9423, lon: 23.6449, feastId: '12-06-nicholas' };
const settings = (theme) => ({ theme, church, churchAuto: false });
const SHOTS = [
  { file: '01-arxiki.png', path: '/', theme: 'light' },
  { file: '02-esperinos.png', path: '/esperinos/', theme: 'light', section: 'lord-i-have-cried' },
  { file: '03-nisteia.png', path: '/nisteia/', theme: 'light' },
  { file: '04-rythmiseis.png', path: '/rythmiseis/', theme: 'light' },
  { file: '05-skoteino.png', path: '/orthros/', theme: 'dark', section: 'god-is-the-lord' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = mkdtempSync(join(tmpdir(), 'shots-'));
const port = 9333;
const proc = spawn(browser, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

try {
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    target = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => undefined);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) (pending.get(m.id))(m), pending.delete(m.id);
  });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const evaluate = (expression) => send('Runtime.evaluate', { expression, awaitPromise: true });

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 3, mobile: true });
  for (const s of SHOTS) {
    await send('Page.navigate', { url: `${BASE}/` });
    await sleep(800);
    await evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('analogion.settings.v1', ${JSON.stringify(JSON.stringify(settings(s.theme)))})`);
    await send('Page.navigate', { url: `${BASE}${s.path}` });
    await sleep(3000);
    // Όπως στην εφαρμογή Android: χωρίς γραμμή κύλισης (ούτε του browser ούτε της ScrollArea).
    await evaluate(`{ const st = document.createElement('style'); st.textContent = 'html, * { scrollbar-width: none !important } ::-webkit-scrollbar { display: none !important } [data-slot=scroll-area-scrollbar] { display: none !important }'; document.head.append(st); }`);
    if (s.section) {
      // Στην ενότητα (κάτω από τη μπάρα της ακολουθίας).
      await evaluate(`{ const el = document.querySelector('[data-section="${s.section}"]'); let box = el.parentElement; while (box.scrollHeight <= box.clientHeight || !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement; box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - 88, behavior: 'instant' }); }`);
      await sleep(1200);
    }
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, s.file), Buffer.from(shot.result.data, 'base64'));
    console.log(s.file);
  }
  ws.close();
} finally {
  proc.kill();
  await sleep(500);
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* ο browser κρατά ακόμα αρχεία */ }
}
