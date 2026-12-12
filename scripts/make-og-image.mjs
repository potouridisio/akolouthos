// Εικόνα κοινοποίησης (Open Graph) 1200×630: scripts/og-image.html → public/og-image.png, και με το όρισμα «feature»
// το feature graphic του Google Play 1024×500: scripts/feature-graphic.html → docs/store/feature-graphic.png,
// με headless Chrome/Edge (όποιος υπάρχει) μέσω του DevTools Protocol. Χρήση: npm run og-image / npm run feature-graphic
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const CANDIDATES = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

const browser = CANDIDATES.find((p) => existsSync(p));
if (!browser) throw new Error('Δεν βρέθηκε Chrome/Edge (ορίστε CHROME=<διαδρομή>).');

const IMAGES = {
  og: { html: 'scripts/og-image.html', out: 'public/og-image.png', width: 1200, height: 630 },
  feature: { html: 'scripts/feature-graphic.html', out: 'docs/store/feature-graphic.png', width: 1024, height: 500 },
};
const image = IMAGES[process.argv[2] ?? 'og'];
if (!image) throw new Error(`Άγνωστη εικόνα: ${process.argv[2]} (${Object.keys(IMAGES).join(', ')})`);

// Οι γραμματοσειρές ενσωματώνονται (data URI): ο browser δεν φορτώνει fonts από άλλο φάκελο σε file://.
const html = readFileSync(image.html, 'utf8').replace(/url\('\.\.\/([^']+\.woff2)'\)/g, (_, p) =>
  `url('data:font/woff2;base64,${readFileSync(p).toString('base64')}')`,
);
const dir = mkdtempSync(join(tmpdir(), 'og-'));
const page = join(dir, 'og.html');
writeFileSync(page, html);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9334;
const proc = spawn(browser, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${join(dir, 'profile')}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

try {
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    target = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => undefined);
  }
  if (!target) throw new Error('Ο browser δεν ξεκίνησε.');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) (pending.get(m.id))(m), pending.delete(m.id);
  });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: image.width, height: image.height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(page).href });
  await sleep(500);
  // Η εικόνα μόνο αφού φορτώσουν οι γραμματοσειρές (αλλιώς βγαίνει με του συστήματος).
  await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true });
  await sleep(300);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(resolve(image.out), Buffer.from(shot.result.data, 'base64'));
  ws.close();
} finally {
  proc.kill();
  await sleep(500);
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* ο browser κρατά ακόμα αρχεία */ }
}
console.log(image.out);
