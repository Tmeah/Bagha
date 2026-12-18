// App Store iPhone screenshots from the web build, at Apple's exact sizes.
// Usage: npm run build && npm run screenshots:store
// Optional: BAGHA_BROWSER_CHANNEL=msedge|chrome to use an installed browser.
//
// Output: docs/app-store/screenshots/<size>/NN-name.png (committed), e.g.
//   6.9in  1320 x 2868  (iPhone 16/17 Pro Max: 440 x 956 pt @3x)  required
//   6.5in  1284 x 2778  (iPhone 11 Pro Max:   428 x 926 pt @3x)  optional
// Chromium can't emulate iOS safe areas, so the server rewrites every
// env(safe-area-inset-*) to the device's real inset, and a clean iOS status bar
// (9:41, full signal and battery) is drawn where iOS would draw it. The demo
// "test" build is only used for its e2e hook to seed a sample family; the Demo
// tab stays hidden, exactly as in the App Store build.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const outRoot = join(root, 'docs', 'app-store', 'screenshots');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('Run npm run build first (not build:store: this script needs the e2e hook).');
  process.exit(1);
}

export const SIZES = [
  { dir: '6.9in', width: 440, height: 956, scale: 3, top: 62, bottom: 34, px: [1320, 2868] },
  { dir: '6.5in', width: 428, height: 926, scale: 3, top: 47, bottom: 34, px: [1284, 2778] },
];

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff' };
let insets = { top: 0, bottom: 0 };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = join(dist, p);
  if (!f.startsWith(dist) || !existsSync(f) || statSync(f).isDirectory()) f = join(dist, 'index.html');
  const ext = extname(f);
  let body = readFileSync(f);
  if (ext === '.css' || ext === '.js') {
    body = body
      .toString('utf8')
      .replace(/env\(\s*safe-area-inset-(top|bottom|left|right)\s*(?:,\s*0(?:px)?\s*)?\)/g, (_, side) => `${insets[side] || 0}px`);
  }
  res.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/?e2e=1`;

// A clean iOS status bar (dark content, as Bagha sets it), drawn over the safe area.
function statusBar(top) {
  const bar = document.createElement('div');
  bar.setAttribute('aria-hidden', 'true');
  bar.style.cssText = `position:fixed;left:0;right:0;top:0;height:${top}px;z-index:99;pointer-events:none;display:flex;align-items:center;justify-content:space-between;padding:${top > 50 ? '10px 34px 0 52px' : '2px 22px 0 36px'};font:600 17px/1 -apple-system,'SF Pro Text','Segoe UI',system-ui,sans-serif;color:#000;letter-spacing:-.2px`;
  bar.innerHTML =
    '<span>9:41</span><span style="display:flex;gap:6px;align-items:center">' +
    '<svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>' +
    '<svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.3 10.3 0 0 0 8 .4 10.3 10.3 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.7 6.7 0 0 0 8 4a6.7 6.7 0 0 0-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3zm0 3.6c.4 0 .8.2 1.1.4L8 11.2 6.9 9.8c.3-.2.7-.4 1.1-.4z"/></svg>' +
    '<svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="#000" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2"/><path d="M25 4.5v4a2 2 0 0 0 0-4z" opacity=".45"/></svg></span>';
  document.body.appendChild(bar);
}

// Every PNG must exist, be non-empty and have Apple's exact pixel size.
function pngSize(file) {
  const b = readFileSync(file);
  if (b.length < 1000 || b.toString('latin1', 1, 4) !== 'PNG') throw new Error('not a valid PNG: ' + file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

const channel = process.env.BAGHA_BROWSER_CHANNEL;
const browser = await chromium.launch(channel ? { channel } : {});
const problems = [];

async function capture(size) {
  insets = { top: size.top, bottom: size.bottom, left: 0, right: 0 };
  const out = join(outRoot, size.dir);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const ctx = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.scale,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`${size.dir}: ${e}`));
  const shot = async (name) => {
    await page.evaluate(() => Promise.all([document.fonts.load('800 20px "Baloo 2"'), document.fonts.load('700 16px Nunito')]).then(() => document.fonts.ready));
    await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => (i.onload = i.onerror = r))))));
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(out, name + '.png') });
  };
  const state = () =>
    page.evaluate(() => {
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
      await page.click('.bank .tile');
      await page.click('[data-act="check"]');
    }
    await page.click('[data-act="next"]');
  }

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(statusBar, size.top);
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
    // Fourth line: Nani has asked a question; photograph the reply choices.
    if (s.k === 'chat' && s.who === 'you' && i === 3) await shot('03-conversation');
    await step();
  }
  await shot('05-done');
  await page.evaluate(() => window.__bagha.go('path'));
  await shot('06-path');
  await page.evaluate(() => window.__bagha.go('phrases'));
  await shot('07-phrasebook');
  await page.evaluate(() => window.__bagha.go('league'));
  await shot('08-league');
  await ctx.close();

  for (const f of readdirSync(out).sort()) {
    const [w, h] = pngSize(join(out, f));
    const ok = w === size.px[0] && h === size.px[1];
    if (!ok) problems.push(`${size.dir}/${f}: ${w}x${h}, expected ${size.px.join('x')}`);
    console.log(`${ok ? 'ok ' : 'BAD'} ${size.dir}/${f}  ${w}x${h}  ${statSync(join(out, f)).size} bytes`);
  }
}

for (const size of SIZES) await capture(size);
await browser.close();
server.close();
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Screenshots in', outRoot);
