// Draft App Store screenshots at 6.9" size (1320 x 2868) from the web build.
// Usage: npm run build && npm run screenshots:store
// Optional: BAGHA_BROWSER_CHANNEL=msedge|chrome to use an installed browser.
// Output: screenshots/appstore/ (gitignored). Final uploads should come from the
// iOS Simulator; see docs/ios/SCREENSHOTS_PLAN.md.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out = join(root, 'screenshots', 'appstore');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('Run npm run build first (not build:store: this script needs the e2e hook).');
  process.exit(1);
}
mkdirSync(out, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = join(dist, p);
  if (!f.startsWith(dist) || !existsSync(f) || statSync(f).isDirectory()) f = join(dist, 'index.html');
  res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/?e2e=1`;

const channel = process.env.BAGHA_BROWSER_CHANNEL;
const browser = await chromium.launch(channel ? { channel } : {});
const page = await (await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })).newPage();
const shot = async (name) => {
  await page.waitForTimeout(450);
  await page.screenshot({ path: join(out, name + '.png') });
  console.log('wrote', name);
};
const state = () => page.evaluate(() => {
  const s = window.__bagha.getState();
  const st = s.L && s.L.steps[s.L.i];
  return { view: s.view, k: st && st.k, who: st && st.who, id: st && st.id };
});
// Answer the current step correctly and move on.
async function step() {
  const s = await state();
  if (s.k === 'say') await page.click('[data-act="said"]');
  if (s.k === 'match' || s.k === 'pickrom' || (s.k === 'chat' && s.who === 'you')) await page.click(`.opt[data-v="${s.id}"]`);
  if (s.k === 'build') {
    // Not photographed (the seeded 7–8 year old gets no build steps); any answer will do.
    await page.click('.bank .tile');
    await page.click('[data-act="check"]');
  }
  await page.click('[data-act="next"]');
}

await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => window.__bagha.seedFamily());
await shot('01-home');

// Practice lesson 1: listen card, then a correctly answered quiz question.
await page.evaluate(() => window.__bagha.startLesson(0));
await shot('02-listen');
for (let i = 0; i < 30; i++) {
  const s = await state();
  if (s.k === 'match') {
    await page.click(`.opt[data-v="${s.id}"]`);
    await shot('04-quiz');
    break;
  }
  await step();
}
await page.click('[data-act="quit"]');

// Today's lesson for the seeded child is the "Say hello to Nani" conversation.
await page.evaluate(() => window.__bagha.go('intro'));
await page.click('[data-act="start"]');
for (let i = 0; i < 30; i++) {
  const s = await state();
  if (s.view !== 'lesson') break;
  if (s.k === 'chat' && s.who === 'you' && i === 3) {
    // Fourth line: Nani has asked a question; photograph the reply choices.
    await shot('03-conversation');
  }
  await step();
}
await shot('05-done');
await page.evaluate(() => window.__bagha.go('path'));
await shot('06-path');
await page.evaluate(() => window.__bagha.go('league'));
await shot('07-league');

await browser.close();
server.close();
console.log('Screenshots in', out);
