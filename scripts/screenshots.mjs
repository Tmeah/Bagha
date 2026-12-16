import { mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'screenshots');
mkdirSync(outDir, { recursive: true });

const errors = [];
const pageErrors = [];

function attachConsole(page) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));
}

async function shot(page, name) {
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(outDir, name + '.png'), fullPage: true });
}

async function gotoView(page, view) {
  await page.evaluate((v) => window.__bagha.go(v), view);
  await page.waitForTimeout(200);
}

// BAGHA_BROWSER_CHANNEL=msedge (or chrome) uses an installed browser instead of
// Playwright's downloaded Chromium.
const channel = process.env.BAGHA_BROWSER_CHANNEL;
const browser = await chromium.launch(channel ? { channel } : {});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
});
const page = await context.newPage();
attachConsole(page);

const url = process.env.BAGHA_URL || 'http://127.0.0.1:4173/?e2e=1';
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForSelector('[data-act="ob"], h1');

await shot(page, '01-meet');
await page.click('[data-act="ob"]');
await shot(page, '02-who');
await page.click('[data-act="obtrack"][data-v="kids"]');
await shot(page, '03-age');
await page.click('[data-act="obage"][data-v="7–8"]');
await page.waitForTimeout(400);
await shot(page, '04-name');
await page.fill('#nm', 'Yusuf');
await page.click('#nmgo');
await shot(page, '05-hello');
await page.click('[data-act="go"][data-v="notify"]');
await shot(page, '06-notify');
await page.click('[data-act="skipnotify"]');
await shot(page, '07-home');

await gotoView(page, 'intro');
await shot(page, '08-intro');
await page.evaluate(() => window.__bagha.startLesson());
await shot(page, '09-lesson-listen');
await page.click('[data-act="next"]');
await shot(page, '10-lesson-say');
await page.click('[data-act="said"]');
await page.click('[data-act="next"]');
await page.click('[data-act="next"]');
await page.click('[data-act="said"]');
await page.click('[data-act="next"]');
await page.click('[data-act="next"]');
await page.click('[data-act="said"]');
await page.click('[data-act="next"]');
await page.click('[data-act="next"]');
await page.click('[data-act="said"]');
await page.click('[data-act="next"]');
await shot(page, '11-lesson-quiz');
await page.click('[data-act="next"]');
await shot(page, '12-lesson-match');
await page.click('.opt');
await shot(page, '13-lesson-match-feedback');

await gotoView(page, 'path');
await shot(page, '14-path');
await gotoView(page, 'phrases');
await shot(page, '15-phrases-empty');
await gotoView(page, 'league');
await shot(page, '16-league-one');
await gotoView(page, 'learners');
await shot(page, '17-learners');
await gotoView(page, 'streak');
await shot(page, '18-streak');

await page.evaluate(() => window.__bagha.seedFamily());
await shot(page, '19-home-family');
await gotoView(page, 'league');
await shot(page, '20-league-family');
await gotoView(page, 'path');
await shot(page, '21-path-progress');
await gotoView(page, 'phrases');
await shot(page, '22-phrases-learned');
await gotoView(page, 'gate');
await shot(page, '23-parent-gate');
await page.evaluate(() => {
  const s = window.__bagha.getState();
  s.ALL.dev = true;
  window.__bagha.setState({ ALL: s.ALL, view: 'settings' });
});
await shot(page, '24-settings');
await page.click('[data-act="editlearner"]');
await shot(page, '25-edit-learner');
await gotoView(page, 'privacy');
await shot(page, '26-privacy');
await gotoView(page, 'support');
await shot(page, '27-support');
await gotoView(page, 'about');
await shot(page, '28-about');
await gotoView(page, 'studio');
await shot(page, '29-studio');
await gotoView(page, 'feedback');
await shot(page, '30-feedback');
await gotoView(page, 'test');
await shot(page, '31-demo');
await gotoView(page, 'lock');
await shot(page, '32-lock-preview');
await gotoView(page, 'test');
await page.click('[data-act="finishpath"]');
await shot(page, '33-course-complete');
await gotoView(page, 'home');
await shot(page, '34-home-review');
await gotoView(page, 'path');
await shot(page, '35-path-complete');
await gotoView(page, 'intro');
await shot(page, '36-review-intro');
await gotoView(page, 'done');
await shot(page, '37-done-placeholder');

await page.evaluate(() => {
  const st = window.__bagha.getState();
  const S = st.S;
  S.lastDone = null;
  S.lessons.kids = 8;
  S.pathCelebrate = true;
  window.__bagha.setState({ S, ALL: st.ALL, view: 'home' });
});
await gotoView(page, 'confirm');
await shot(page, '38-confirm');

await browser.close();

const allErrors = [...errors, ...pageErrors].filter((t) => !/favicon|Download the React DevTools/i.test(t));
if (allErrors.length) {
  console.error('Console errors:\n' + allErrors.join('\n'));
  process.exit(1);
}

const artifactDir = '/opt/cursor/artifacts';
if (existsSync('/opt/cursor')) {
  mkdirSync(artifactDir, { recursive: true });
  const files = (await import('node:fs')).readdirSync(outDir).filter((f) => f.endsWith('.png'));
  for (const f of files) copyFileSync(join(outDir, f), join(artifactDir, f));
}

console.log('Screenshots written to', outDir);
