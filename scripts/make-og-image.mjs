// Εικόνα κοινοποίησης (Open Graph) 1200×630: scripts/og-image.html → public/og-image.png,
// με headless Chrome/Edge (όποιος υπάρχει). Χρήση: npm run og-image
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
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

// Οι γραμματοσειρές ενσωματώνονται (data URI): ο browser δεν φορτώνει fonts από άλλο φάκελο σε file://.
const html = readFileSync('scripts/og-image.html', 'utf8').replace(/url\('\.\.\/([^']+\.woff2)'\)/g, (_, p) =>
  `url('data:font/woff2;base64,${readFileSync(p).toString('base64')}')`,
);
const dir = mkdtempSync(join(tmpdir(), 'og-'));
const page = join(dir, 'og.html');
writeFileSync(page, html);

try {
  execFileSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--virtual-time-budget=5000',
    '--force-device-scale-factor=1',
    '--window-size=1200,630',
    `--screenshot=${resolve('public/og-image.png')}`,
    pathToFileURL(page).href,
  ]);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log('public/og-image.png');
