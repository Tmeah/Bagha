// Layout / safe-area / offline / audio QA across iPhone sizes, from the web build.
// Usage: npm run build && npm run qa:layout
// Optional: BAGHA_BROWSER_CHANNEL=msedge|chrome to use an installed browser.
//
// Chromium can't emulate iOS safe areas, so the local server rewrites every
// env(safe-area-inset-*) in the served CSS/JS to the real inset of each device.
// For every screen it checks: no horizontal overflow, header clear of the status
// bar, fixed CTAs clear of the home indicator and the tab bar, and the last bit
// of scrolled content not hidden behind a fixed CTA. It also runs the app
// offline and with audio playback broken, and fails on any console error or
// unhandled promise rejection.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('Run npm run build first (this script needs the e2e hook, so not build:store).');
  process.exit(1);
}

export const DEVICES = [
  { name: 'iPhone SE', width: 375, height: 667, top: 20, bottom: 0 },
  { name: 'iPhone 15 Pro', width: 393, height: 852, top: 59, bottom: 34 },
  { name: 'iPhone 15 Pro Max', width: 430, height: 932, top: 59, bottom: 34 },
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
const base = `http://127.0.0.1:${server.address().port}/`;

// QA_SHOTS=1 also saves a screenshot of every checked screen to screenshots/qa/ (gitignored).
const shotDir = process.env.QA_SHOTS ? join(root, 'screenshots', 'qa') : null;
if (shotDir) mkdirSync(shotDir, { recursive: true });

const channel = process.env.BAGHA_BROWSER_CHANNEL;
const browser = await chromium.launch(channel ? { channel } : {});
const problems = [];
const flag = (dev, where, msg) => problems.push(`[${dev.name}] ${where}: ${msg}`);

// Runs in the page: geometry checks for the current screen.
function measure({ top, bottom }) {
  const out = [];
  const W = window.innerWidth;
  const H = window.innerHeight;
  const doc = document.scrollingElement;
  if (doc.scrollWidth > W + 1) out.push(`horizontal overflow (${doc.scrollWidth} > ${W})`);
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  for (const el of document.querySelectorAll('#app *, #tabs *')) {
    if (!visible(el) || el.closest('.toast')) continue;
    // Off-screen file inputs and the toggle's touch-area pseudo-element are intentional.
    if (el.classList.contains('file')) continue;
    const r = el.getBoundingClientRect();
    if (r.right > W + 1 || r.left < -1) {
      out.push(`element sticks out sideways: <${el.tagName.toLowerCase()} class="${el.className}"> ${Math.round(r.left)}..${Math.round(r.right)}`);
      break;
    }
  }
  // Text clipped inside its own box (e.g. a button label cut off).
  for (const el of document.querySelectorAll('#app button, #app .btn, #app .chip, #app .label, #app h1, #app h2, #app h3')) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    if ((cs.overflowX === 'hidden' || cs.overflow === 'hidden') && el.scrollWidth > el.clientWidth + 2) {
      out.push(`clipped text in <${el.tagName.toLowerCase()}> "${el.textContent.trim().slice(0, 30)}"`);
    }
  }
  window.scrollTo(0, 0);
  const lock = document.querySelector('.lock');
  const first = lock ? lock.firstElementChild : document.querySelector('#app > *');
  if (first) {
    const r = first.getBoundingClientRect();
    if (r.top < top) out.push(`top content under the status bar (top ${Math.round(r.top)} < inset ${top})`);
  }
  const tabs = document.getElementById('tabs');
  const tabsOn = tabs && getComputedStyle(tabs).display !== 'none';
  const tabsTop = tabsOn ? tabs.getBoundingClientRect().top : H;
  if (tabsOn) {
    const btn = tabs.querySelector('button:not([hidden])');
    if (btn && btn.getBoundingClientRect().bottom > H - bottom + 1) out.push('tab buttons under the home indicator');
  }
  const fixed = [...document.querySelectorAll('#app .cta, #app .ctabar')].filter(visible);
  const outer = fixed.filter((el) => !fixed.some((o) => o !== el && o.contains(el)));
  let ctaTop = H;
  for (const el of outer) {
    if (getComputedStyle(el).position !== 'fixed') continue;
    const r = el.getBoundingClientRect();
    ctaTop = Math.min(ctaTop, r.top);
    if (r.bottom > H - bottom + 1) out.push(`fixed CTA under the home indicator (bottom ${Math.round(r.bottom)} > ${H - bottom})`);
    if (tabsOn && r.bottom > tabsTop + 1) out.push('fixed CTA overlaps the tab bar');
    if (r.top < top) out.push('fixed CTA reaches the status bar (screen too short)');
  }
  // Scroll to the very end: the last in-flow element must sit above the fixed CTA / tab bar.
  window.scrollTo(0, doc.scrollHeight);
  const limit = Math.min(ctaTop, tabsTop);
  const flow = [...document.querySelectorAll('#app > *')].filter((el) => visible(el) && getComputedStyle(el).position !== 'fixed');
  const last = flow[flow.length - 1];
  if (last) {
    const r = last.getBoundingClientRect();
    if (r.bottom > limit + 1) out.push(`last content hidden behind fixed bar (${Math.round(r.bottom)} > ${Math.round(limit)}): "${last.textContent.trim().slice(0, 40)}"`);
  }
  window.scrollTo(0, 0);
  // Touch targets: every control must offer at least 44x44pt (Apple HIG).
  // An absolutely positioned ::after (the toggle's invisible hit area) counts.
  for (const el of document.querySelectorAll('#app button, #app a, #app input, #app textarea, #app label.btn, #app [data-act], #tabs button')) {
    if (!visible(el) || el.classList.contains('file')) continue;
    const r = el.getBoundingClientRect();
    let w = r.width;
    let h = r.height;
    const after = getComputedStyle(el, '::after');
    if (after.content !== 'none' && after.position === 'absolute') {
      const px = (v) => (v.endsWith('px') ? -parseFloat(v) : 0);
      w += Math.max(0, px(after.left)) + Math.max(0, px(after.right));
      h += Math.max(0, px(after.top)) + Math.max(0, px(after.bottom));
    }
    if (w < 43.5 || h < 43.5) {
      const label = (el.getAttribute('aria-label') || el.textContent || el.id || el.className).trim().slice(0, 30);
      out.push(`small touch target ${Math.round(w)}x${Math.round(h)}: <${el.tagName.toLowerCase()}> "${label}"`);
    }
  }
  // Fonts: Baloo 2 and Nunito must actually load (bundled, so offline too).
  const fontsOk = document.fonts.check('800 20px "Baloo 2"') && document.fonts.check('700 16px Nunito');
  if (!fontsOk) out.push('bundled fonts not loaded');
  return out;
}

async function newPage(dev, opts = {}) {
  insets = { top: dev.top, bottom: dev.bottom, left: 0, right: 0 };
  const ctx = await browser.newContext({
    viewport: { width: dev.width, height: dev.height },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  });
  const page = await ctx.newPage();
  const errs = [];
  // Bagha must never need the network: everything is bundled. Any request that
  // leaves the local server is blocked and reported.
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    errs.push('external request: ' + u);
    return route.abort();
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && !/favicon/i.test(m.text())) errs.push(m.text());
  });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript((o) => {
    window.__unhandled = [];
    window.addEventListener('unhandledrejection', (e) => window.__unhandled.push(String(e.reason)));
    if (o.brokenAudio === 'reject') {
      HTMLMediaElement.prototype.play = function () {
        return Promise.reject(new DOMException('blocked', 'NotAllowedError'));
      };
    }
    if (o.brokenAudio === 'missing') {
      // eslint-disable-next-line no-global-assign
      window.Audio = undefined;
    }
    if (o.brokenStorage) {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (String(k).startsWith('bagha') && String(v).length > 200) throw new DOMException('full', 'QuotaExceededError');
        return orig.call(this, k, v);
      };
    }
  }, opts);
  await page.goto(base + '?e2e=1', { waitUntil: 'networkidle' });
  return { ctx, page, errs };
}

async function check(dev, page, where) {
  await page.waitForTimeout(120);
  // Ask for both families explicitly (fonts load lazily); with the network
  // blocked this proves the bundled files work offline.
  await page.evaluate(() => Promise.all([document.fonts.load('800 20px "Baloo 2"'), document.fonts.load('700 16px Nunito')]).then(() => document.fonts.ready));
  const out = await page.evaluate(measure, { top: dev.top, bottom: dev.bottom });
  for (const m of out) flag(dev, where, m);
  if (shotDir) {
    // Let the screen fade finish so the picture is what a person sees.
    await page.waitForTimeout(250);
    const name = `${dev.width}-${where}`.replace(/[^\w.-]+/g, '_');
    await page.screenshot({ path: join(shotDir, name + '.png') });
  }
}

const go = (page, v) => page.evaluate((x) => window.__bagha.go(x), v);
const state = (page) =>
  page.evaluate(() => {
    const s = window.__bagha.getState();
    const st = s.L && s.L.steps[s.L.i];
    return { view: s.view, k: st && st.k, who: st && st.who, id: st && st.id, kind: s.L && s.L.chat ? 'chat' : 'lesson' };
  });

async function walkLesson(dev, page, label, seen) {
  for (let i = 0; i < 60; i++) {
    const s = await state(page);
    if (s.view !== 'lesson') return;
    const tag = `${label} ${s.k}${s.who ? '/' + s.who : ''}`;
    if (!seen.has(tag)) {
      seen.add(tag);
      await check(dev, page, tag);
    }
    if (s.k === 'listen') {
      // Audio buttons must never throw, whatever state the media stack is in.
      const play = await page.$('[data-act="play"]');
      if (play) await play.click();
      const slow = await page.$('[data-act="slow"]');
      if (slow) await slow.click();
    }
    if (s.k === 'say') await page.click('[data-act="said"]');
    if (s.k === 'match' || s.k === 'pickrom' || (s.k === 'chat' && s.who === 'you')) {
      await page.click(`.opt[data-v="${s.id}"]`);
      if (!seen.has(tag + ' answered')) {
        seen.add(tag + ' answered');
        await check(dev, page, tag + ' answered');
      }
    }
    if (s.k === 'build') {
      const tiles = await page.$$('.bank .tile:not(.used)');
      if (tiles.length) await tiles[0].click();
      await page.click('[data-act="check"]');
      if (!seen.has(tag + ' checked')) {
        seen.add(tag + ' checked');
        await check(dev, page, tag + ' checked');
      }
    }
    await page.click('[data-act="next"]');
  }
  flag(dev, label, 'lesson did not finish in 60 steps');
}

async function full(dev) {
  const { ctx, page, errs } = await newPage(dev);
  // Onboarding, as a brand-new family.
  await check(dev, page, 'meet');
  await page.click('[data-act="ob"]');
  await check(dev, page, 'who');
  await page.click('[data-act="obtrack"][data-v="kids"]');
  await check(dev, page, 'age');
  await page.click('[data-act="obage"][data-v="11–12"]').catch(() => page.click('[data-act="obage"]'));
  await page.waitForTimeout(400);
  await check(dev, page, 'name (empty)');
  await page.fill('#nm', 'Maryam-Khadijah');
  await check(dev, page, 'name (long)');
  await page.click('#nmgo');
  await check(dev, page, 'hello');
  await page.click('[data-act="go"][data-v="notify"]');
  await check(dev, page, 'notify');
  await page.click('[data-act="skipnotify"]');
  await check(dev, page, 'home (new learner)');
  await go(page, 'phrases');
  await check(dev, page, 'phrases (empty)');
  await go(page, 'league');
  await check(dev, page, 'league (one learner)');
  await go(page, 'intro');
  await check(dev, page, 'intro');
  // The older-child plan includes build and pick-the-Sylheti steps.
  const seen = new Set();
  await page.click('[data-act="start"]');
  await walkLesson(dev, page, 'lesson', seen);
  await check(dev, page, 'done (with reminder ask)');

  // Seeded family: every remaining screen.
  await page.evaluate(() => window.__bagha.seedFamily());
  for (const v of ['home', 'path', 'phrases', 'league', 'streak', 'learners', 'gate', 'settings', 'privacy', 'support', 'about', 'studio', 'feedback', 'confirm', 'lock']) {
    await go(page, v);
    await check(dev, page, v);
  }
  await go(page, 'settings');
  await page.click('[data-act="editlearner"]');
  await check(dev, page, 'editLearner');
  await page.evaluate(() => window.__bagha.setDev(true));
  await go(page, 'test');
  await check(dev, page, 'test (demo tools)');
  // Today's lesson for Yusuf is a conversation.
  await go(page, 'intro');
  await check(dev, page, 'intro (conversation)');
  await page.click('[data-act="start"]');
  await walkLesson(dev, page, 'chat', seen);
  await check(dev, page, 'done');
  await go(page, 'home');
  await check(dev, page, 'home (done today / bonus)');
  // Path complete → course celebration, review home and review intro.
  await go(page, 'test');
  await page.click('[data-act="finishpath"]');
  await check(dev, page, 'course');
  for (const v of ['home', 'path', 'intro']) {
    await go(page, v);
    await check(dev, page, v + ' (path complete)');
  }
  const unhandled = await page.evaluate(() => window.__unhandled);
  for (const u of unhandled) flag(dev, 'full run', 'unhandled rejection: ' + u);
  for (const e of errs) flag(dev, 'full run', 'console error: ' + e);
  await ctx.close();
}

// With broken audio (or full storage) and no outside network, lessons still work and nothing throws.
async function hostile(dev, opts, label) {
  const { ctx, page, errs } = await newPage(dev, opts);
  await page.evaluate(() => window.__bagha.seedFamily());
  await page.evaluate(() => window.__bagha.startLesson(0));
  await walkLesson(dev, page, label, new Set(['skip-geometry']));
  await go(page, 'phrases');
  const btn = await page.$('.phrase [data-act="play"]:not([disabled])');
  if (btn) await btn.click();
  await page.waitForTimeout(300);
  const toast = await page.evaluate(() => (document.querySelector('.toast') || {}).textContent || '');
  if (opts.brokenAudio && !toast) flag(dev, label, 'no feedback toast when audio cannot play');
  const imgsBroken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
  for (const s of imgsBroken) flag(dev, label, 'image failed offline: ' + s);
  const unhandled = await page.evaluate(() => window.__unhandled);
  for (const u of unhandled) flag(dev, label, 'unhandled rejection: ' + u);
  for (const e of errs) flag(dev, label, 'console error: ' + e);
  await ctx.close();
}

for (const dev of DEVICES) {
  console.log(`— ${dev.name} (${dev.width}x${dev.height}, insets ${dev.top}/${dev.bottom})`);
  await full(dev);
}
const pro = DEVICES[1];
console.log('— audio play() rejected');
await hostile(pro, { brokenAudio: 'reject' }, 'play-rejected');
console.log('— no Audio constructor');
await hostile(pro, { brokenAudio: 'missing' }, 'no-audio');
console.log('— storage full');
await hostile(pro, { brokenStorage: true }, 'storage-full');

await browser.close();
server.close();
if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n` + problems.join('\n'));
  process.exit(1);
}
console.log('\nLayout QA passed: no overflow, clipping, overlap, console errors or unhandled rejections.');
