import { PH, AGES } from './content/phrases.js';
import { UNITS, LESSONS } from './content/units.js';
import { UNUSED_SPELLINGS } from './content/recordings.js';
import {
  APP_VERSION,
  BUNDLE_ID,
  IMG,
  PRAISE,
  REC_KEY,
  agePlan,
  audioFailMessage,
  daysWord,
  defaultReminder,
  esc,
  keepLastWord,
  formatTime,
  oneOf,
  pickFace,
  reminderLabel,
  shuffle,
  streakWord,
  words,
} from './util.js';
import {
  colorOf,
  curOf,
  dayName,
  dow,
  emptyAll,
  freshProfile,
  learnedIdsOf,
  loadAll,
  loadLocalRec,
  mergeRec,
  moodColor,
  moodName,
  moodOf,
  nextLessonOf,
  pathDoneOf,
  saveAll,
  todayOf,
  xpOf,
} from './state.js';
import {
  cancelDailyReminder,
  notificationsNative,
  onNotificationTap,
  reminderPermission,
  requestReminderPermission,
  scheduleReminders,
} from './notify.js';
import { planReminders, reminderCopy } from './reminders.js';

// `npm run build:store` (vite --mode store) is the App Store build: hidden Demo
// tools and the e2e test hook are switched off there (guideline 2.3.1).
const DEMO_ALLOWED = import.meta.env.MODE !== 'store';

const storage = window.localStorage;
let ALL = loadAll(storage);
let S = ALL.profiles.find((p) => p.id === ALL.active) || ALL.profiles[0] || null;
let REC = mergeRec(loadLocalRec(storage));
let seed = Math.floor(Math.random() * 1000);
let view = !S ? 'meet' : 'home';
let L = null;
let lastResult = null;
let OB = null;
let FB = { stars: 0, text: '' };
let lastKey = '';
let player = null;
let petTaps = [];
let gate = { a: 0, b: 0, typed: '', next: null, until: 0 };
let confirmDlg = null;
let editId = null;
let pendingNotify = false;
let wiggle = false;
let reviewPick = null;
let obFrom = null;
let notifyFrom = null;
let prevView = null;

const app = document.getElementById('app');
const tabs = document.getElementById('tabs');

let warnedStorage = false;
const save = () => {
  if (S) ALL.active = S.id;
  if (saveAll(storage, ALL)) warnedStorage = false;
  else if (!warnedStorage) {
    // Progress keeps working for this session; tell the family once.
    warnedStorage = true;
    toast('This iPhone is full, so progress may not be saved');
  }
};

const recOf = (id) => REC[id] || {};
const romOf = (id) => recOf(id).rom || (PH[id] && PH[id].rom) || '';
const withName = (t) => (S && S.name ? t.replace(/\s*…/g, ' ' + S.name) : t);
const sayOf = (id) => withName(romOf(id));
const enOf = (id) => (PH[id] ? withName(PH[id].en) : '');
const hasAudio = (id) => !!recOf(id).audio;
const cur = (P) => curOf(ALL, P || S);
const mood = (c, P) => moodOf(c, P || S);
const nextLesson = (P) => nextLessonOf(ALL, P || S);
const pathDone = (P) => pathDoneOf(P || S);
const avatar = (p, size) =>
  `<span class="ava" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px;background:${colorOf(ALL, p)}">${esc((p.name || '?').trim().charAt(0).toUpperCase())}</span>`;
const face =
  '<span style="width:34px;height:34px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;flex:none"><img src="img/face.webp" alt="" style="width:31px;height:31px"></span>';
const wave =
  '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const hearBtn = (id, label, slow, cls) =>
  `<button class="btn ${cls || ''}" data-act="${slow ? 'slow' : 'play'}" data-v="${id}">${face}${wave}<span>${label}</span></button>`;

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  for (const old of document.querySelectorAll('.toast')) old.remove();
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

function soundOn() {
  return ALL.settings.sound !== false;
}

function play(id, slow) {
  if (!soundOn()) {
    toast('Sound is off in Settings');
    return;
  }
  const a = recOf(id).audio;
  if (!a) {
    toast('No recording for this phrase yet.');
    return;
  }
  try {
    if (player) player.pause();
    const p = new Audio(a);
    player = p;
    p.playbackRate = slow ? 0.7 : 1;
    // Older WebKit returns undefined from play(); newer returns a promise.
    const r = p.play();
    if (r && r.catch)
      r.catch((err) => {
        // Only the clip the learner last tapped may complain.
        const msg = player === p ? audioFailMessage(err) : '';
        if (msg) toast(msg);
      });
  } catch {
    toast(audioFailMessage(null));
  }
}

async function saveRec(id, patch) {
  const v = Object.assign({}, recOf(id), patch, { at: Date.now() });
  REC[id] = v;
  try {
    const local = loadLocalRec(storage);
    local[id] = v;
    storage.setItem(REC_KEY, JSON.stringify(local));
  } catch {
    toast('This phone is out of storage space');
  }
}

function weekRow(c) {
  let h = '';
  for (let i = 6; i >= 0; i--) {
    const d = c.t - i;
    let cls = 'd-none';
    let mark = '';
    if (S.done.includes(d)) {
      cls = 'd-done';
      mark = '✓';
    } else if (i === 0) cls = 'd-today';
    else if (S.lastDone != null && d > Math.min(...S.done) && d < c.t) {
      cls = 'd-miss';
      mark = '×';
    }
    h += '<div><div class="dot ' + cls + '">' + mark + '</div><span class="label">' + dow(d) + '</span></div>';
  }
  return h;
}

// Title of the lesson the learner will meet next time (tomorrow's if today's is done).
function upcomingTitle(P) {
  const ls = LESSONS[P.track] || [];
  const n = P.lessons[P.track] || 0;
  return n < ls.length ? ls[n].t : '';
}

// Preview of today's reminder (Demo > lock screen preview).
function notifCopy() {
  const c = cur();
  const r = reminderCopy({ name: S ? S.name : '', missed: c.missed, happy: c.happy, streak: c.streak, next: upcomingTitle(S) });
  return { t: r.title, b: r.body };
}

async function applyReminder() {
  const set = ALL.settings;
  if (!set.reminderOn || !S) {
    await cancelDailyReminder();
    return { scheduled: false };
  }
  // Demo "skip days" moves the app's calendar; don't schedule real reminders from fake dates.
  if (ALL.offset) return { scheduled: false };
  const list = planReminders({
    profile: S,
    today: todayOf(ALL),
    now: new Date(),
    hour: set.reminderHour,
    minute: set.reminderMinute,
    next: upcomingTitle(S),
  });
  return scheduleReminders(list);
}

function go(v) {
  if (v !== view) prevView = view;
  view = v;
  render();
  window.scrollTo(0, 0);
  // Move VoiceOver to the new screen's heading instead of re-reading the whole page.
  const h = app.querySelector('h1, h2');
  if (h) {
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }
}

// Grown-up gate: a times-table sum with a two-digit answer (e.g. 7 × 13).
// Single-digit addition is too easy for the 5–8 year olds this app is for.
function newGateSum() {
  gate.a = 3 + Math.floor(Math.random() * 7);
  gate.b = 12 + Math.floor(Math.random() * 8);
  gate.typed = '';
}

function gated(nextView) {
  if (Date.now() < gate.until) {
    go(nextView);
    return;
  }
  newGateSum();
  gate.next = nextView;
  gate.from = view;
  go('gate');
}

function askConfirm(opts) {
  confirmDlg = Object.assign({ back: view }, opts);
  go('confirm');
}

function backSvg() {
  return `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="#4A5D54" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function closeSvg() {
  return `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="#4A5D54" stroke-width="2.5" stroke-linecap="round"/></svg>`;
}

const ICON = {
  check: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lock: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>',
  chat: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="currentColor"/></svg>',
  clock: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M12 7.5V12l3 2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
  gear: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z" stroke="currentColor" stroke-width="2" fill="none"/><path d="M19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7.6 7.6 0 0 1-1.9 1.1l-.3 2H11l-.3-2a7.6 7.6 0 0 1-1.9-1.1l-1.9.7-2-3.4 1.6-1.2a7.4 7.4 0 0 1 0-3l-1.6-1.2 2-3.4 1.9.7a7.6 7.6 0 0 1 1.9-1.1l.3-2h4l.3 2a7.6 7.6 0 0 1 1.9 1.1l1.9-.7 2 3.4-1.6 1.2a7.4 7.4 0 0 1 0 3z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>',
  play: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>',
};

const obTop = (n) =>
  `<div class="obtop"><button class="x" data-act="obback" aria-label="Back">${backSvg()}</button><div class="steps">${[1, 2, 3]
    .map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`)
    .join('')}</div><span style="width:44px"></span></div>`;

const V = {};

V.meet = () => `
  <div class="col center" style="padding-top:12px">
    <div class="pet" style="width:260px;height:260px"><img src="${IMG('cute')}" alt="Bagha the tiger cub smiling with big eyes" style="width:216px"></div>
    <h1 style="font-size:44px">Meet Bagha</h1>
    <p style="font-size:19px;font-weight:700">Bagha loves helping others learn new languages, but he gets sad when you don't.</p>
    <button class="btn yellow cta" data-act="ob" data-v="who" style="margin-top:14px">Let's make Bagha happy</button>
    <p class="mute" style="font-size:13px">Learn Sylheti in 3 minutes a day</p>
  </div>`;

V.who = () => `${obTop(1)}
  <h1 style="font-size:32px;margin-top:6px">${ALL.profiles.length ? 'Who else is learning?' : 'Who’s learning with Bagha?'}</h1>
  <p class="mute">Everyone gets their own Bagha to look after.</p>
  <button class="who" data-act="obtrack" data-v="kids"><span class="lpet"><img src="${IMG('cheer')}" alt=""></span>
    <span class="col" style="gap:4px"><h3>A child</h3><span class="mute" style="font-size:14px">Fun first words for home, Nani and Dada</span></span></button>
  <button class="who" data-act="obtrack" data-v="adults"><span class="lpet"><img src="${IMG('p_smile2')}" alt=""></span>
    <span class="col" style="gap:4px"><h3>A grown-up</h3><span class="mute" style="font-size:14px">Everyday Sylheti for family, in-laws and phone calls</span></span></button>`;

V.age = () => `${obTop(2)}
  <h1 style="font-size:32px;margin-top:6px">${OB.track === 'kids' ? 'How old is your child?' : 'How old are you?'}</h1>
  <p class="mute">${OB.track === 'kids' ? 'Younger children get shorter lessons — fewer questions, same phrases.' : 'So Bagha can pitch the lessons right.'}</p>
  <div class="ages">${AGES[OB.track].map((a) => `<button class="age ${OB.age === a ? 'on' : ''}" data-act="obage" data-v="${a}">${a}</button>`).join('')}</div>`;

V.name = () => `${obTop(3)}
  <h1 style="font-size:32px;margin-top:6px">${OB.track === 'kids' ? 'What’s your child’s name?' : 'What should Bagha call you?'}</h1>
  <div class="col center" style="margin-top:8px;gap:14px">
    <p class="bubble" id="hi">${OB.name ? 'Hi ' + esc(OB.name) + '!' : 'Hi there!'}</p>
    <div class="pet" style="width:170px;height:170px"><img src="${IMG('talk')}" alt="Bagha waving hello" style="width:142px"></div>
  </div>
  <label class="label" for="nm">${OB.track === 'kids' ? 'CHILD’S NAME' : 'YOUR NAME'}</label>
  <input type="text" id="nm" class="name" maxlength="18" autocomplete="off" placeholder="${OB.track === 'kids' ? 'e.g. Yusuf' : 'e.g. Sam'}" value="${esc(OB.name || '')}">
  <button class="btn yellow cta" data-act="obname" id="nmgo" style="margin-top:auto" ${OB.name ? '' : 'disabled'}>Continue</button>`;

V.hello = () => {
  const def = defaultReminder(S.track);
  const label = S.track === 'kids' ? 'After school, ' + formatTime(def.hour, def.minute) : 'Evening, ' + formatTime(def.hour, def.minute);
  return `
  <div class="col center" style="padding-top:18px">
    <div class="pet" style="width:240px;height:240px"><img src="${IMG('cheer')}" alt="Bagha jumping for joy" style="width:200px"></div>
    <h1 style="font-size:38px">Bagha can’t wait to learn with ${esc(S.name)}!</h1>
    <p style="font-weight:700;font-size:17px">One 3-minute lesson a day keeps him happy. Next, we’ll set a daily reminder — you can change it any time in Settings.</p>
  </div>
  <div class="card row" style="gap:12px"><span class="appicon"><img src="img/face.webp" alt=""></span><div><p style="font-weight:900">Daily reminder</p><p class="mute" style="font-size:14px">${label} · change any time</p></div></div>
  <div class="ctabar"><button class="btn yellow" data-act="go" data-v="notify">Set a reminder</button>
  <button class="btn ghost" data-act="skipnotify">Look around first</button></div>`;
};

V.notify = () => {
  const set = ALL.settings;
  const hh = String(set.reminderHour).padStart(2, '0');
  const mm = String(set.reminderMinute).padStart(2, '0');
  const native = notificationsNative();
  return `
  <div class="row"><button class="x" data-act="go" data-v="${notifyFrom || (S ? 'hello' : 'settings')}" aria-label="Back">${backSvg()}</button><h1 style="font-size:28px">Daily reminder</h1></div>
  <div class="col center">
    <div class="pet" style="width:180px;height:180px"><img src="${IMG('waiting')}" alt="Bagha waiting" style="width:150px"></div>
    <p class="bubble">I’ll nudge you at lesson time</p>
  </div>
  <p style="font-weight:700">Bagha sends a local reminder on this iPhone. Nothing is sent to a server. A grown-up should allow notifications.</p>
  <div class="card col">
    <label class="label" for="rtime">REMINDER TIME</label>
    <input type="time" id="rtime" value="${hh}:${mm}">
    <p class="mute" style="font-size:13px">${native ? 'This uses your iPhone’s notification permission.' : 'On iPhone, this schedules a real daily notification. In a browser it only saves the time.'}</p>
  </div>
  <div class="ctabar">
    <button class="btn yellow" data-act="allownotif">Allow reminders</button>
    <button class="btn ghost" data-act="skipnotify">Not now</button>
  </div>`;
};

V.lock = () => {
  const d = new Date();
  const nt = notifCopy();
  return `<div class="lock">
    <p style="font-weight:800;font-size:18px">${esc(d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
    <p class="clock">${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</p>
    <button class="notif" data-act="notif">
      <span class="appicon"><img src="img/face.webp" alt=""></span>
      <span class="col" style="gap:2px;flex:1"><span class="row between"><span class="label" style="color:#4A5D54">BAGHA</span><span class="label" style="font-weight:700">now</span></span>
      <span style="font-weight:900;font-size:16px">${keepLastWord(nt.t)}</span><span style="font-size:15px">${esc(nt.b)}</span></span>
    </button>
    <p style="margin-top:auto;font-weight:800;opacity:.85">This is a preview of Bagha’s reminder</p>
    <button class="chip" data-act="go" data-v="home" style="margin-top:12px;background:rgba(255,255,255,.18);color:#fff">Open the app</button>
  </div>`;
};

V.path = () => {
  const c = cur();
  const ls = LESSONS[S.track];
  const doneN = Math.min(S.lessons[S.track] || 0, ls.length);
  const pctAll = Math.round((doneN / ls.length) * 100);
  const finished = doneN >= ls.length;
  let k = 0;
  const units = UNITS[S.track]
    .map((u, ui) => {
      const first = k;
      const total = u.items.length;
      const doneU = Math.max(0, Math.min(total, doneN - first));
      const open = first <= doneN;
      const complete = doneU === total;
      const rows = u.items
        .map((it) => {
          const n = k++;
          const isChat = it.kind === 'chat';
          const st = n < doneN ? 'done' : n === doneN ? (c.doneToday ? 'wait' : 'now') : 'locked';
          const sub = isChat ? 'Conversation with ' + it.who : it.ids.length + ' phrases';
          const dot =
            st === 'done'
              ? ICON.check
              : st === 'locked'
                ? ICON.lock
                : st === 'wait'
                  ? ICON.clock
                  : isChat
                    ? ICON.chat
                    : `<b>${n - first + 1}</b>`;
          const right =
            st === 'done'
              ? `<button class="chip" data-act="replay" data-v="${n}" style="flex:none">Practise</button>`
              : st === 'now'
                ? `<button class="btn yellow" data-act="go" data-v="intro" style="min-height:44px;padding:6px 20px;font-size:16px;width:auto;flex:none">Start</button>`
                : st === 'wait'
                  ? `<span class="label" style="color:var(--rust)">TOMORROW</span>`
                  : '';
          return `<div class="step ${st}"><span class="sdot">${dot}</span>
        <div class="col" style="gap:1px;flex:1;min-width:0"><span class="stitle">${esc(it.t)}</span><span class="mute" style="font-size:13px">${esc(sub)}</span></div>${right}</div>`;
        })
        .join('');
      return `<section class="ucard ${open ? '' : 'ulocked'}">
      <div class="row between" style="align-items:flex-start"><div><span class="label" style="color:${complete ? 'var(--green)' : 'var(--mute)'}">UNIT ${ui + 1}${complete ? ' · COMPLETE' : ''}</span><h2 style="font-size:23px">${esc(u.t)}</h2></div>
        <span class="mute" style="font-weight:800;font-size:14px">${doneU}/${total}</span></div>
      <span class="bar" style="height:8px"><i style="width:${Math.round((doneU / total) * 100)}%;background:var(--green)"></i></span>
      <div class="steps2">${rows}</div></section>`;
    })
    .join('');
  const end = finished
    ? `<div class="card col center" style="background:#0B7A55;color:#fff">
        <p class="big" style="font-size:26px">Path complete</p>
        <p style="font-weight:700;font-size:14px">You’ve learned every phrase in this track. Keep reviewing to keep Bagha happy — new units arrive in app updates.</p>
        <button class="btn yellow" data-act="go" data-v="phrases" style="margin-top:6px">Open phrasebook</button>
      </div>`
    : `<div class="card col center" style="border:2px dashed var(--line);background:transparent;box-shadow:none">
        <p style="font-weight:900">More units are on the way</p>
        <p class="mute" style="font-size:14px">Every new phrase is recorded by a native Sylheti speaker before it’s added, so new units arrive in app updates.</p>
      </div>`;
  return `<div class="card row" style="gap:14px">
      <span class="lpet" style="width:84px;height:84px;background:var(--mint)"><img src="${IMG(doneN ? 'happy' : 'ready')}" alt="" style="width:74px"></span>
      <div class="col" style="gap:4px;flex:1"><span class="label">YOUR PATH</span><h1 style="font-size:26px">${pctAll}% complete</h1>
      <span class="bar" style="height:8px"><i style="width:${pctAll}%;background:var(--green)"></i></span>
      <span class="mute" style="font-size:13px">${doneN} of ${ls.length} done · one new lesson a day</span></div></div>
    ${units}
    ${end}`;
};

V.intro = () => {
  const c = cur();
  const finished = pathDone();
  if (finished && (!reviewPick || reviewPick.who !== S.id)) {
    // Pick the review phrases once, so the lesson uses the same ones listed here.
    const learned = learnedIdsOf(S);
    const n = Math.max(2, Math.min(agePlan(S.age, S.track).quizLimit, learned.length));
    reviewPick = { who: S.id, ids: shuffle(learned).slice(0, n) };
  }
  const les = finished ? { t: 'Review with Bagha', kind: 'review', ids: reviewPick.ids, unit: 0 } : nextLesson();
  const sad = c.missed >= 2 || c.happy < 45;
  const ids = les.kind === 'chat' ? [...new Set(les.lines.filter((l) => l[0] === 'you').map((l) => l[1]))] : les.ids;
  return `
  <div class="row between"><button class="x" data-act="go" data-v="home" aria-label="Close">${closeSvg()}</button>
  <span class="row" style="gap:6px">${avatar(S, 30)}<span style="font-weight:900">${esc(S.name)}</span></span></div>
  <div class="col center" style="gap:8px">
    <p class="bubble">${sad ? 'You came back!' : 'Kita khobor, ' + esc(S.name) + '?'}</p>
    <div class="pet" style="width:210px;height:210px"><img src="${IMG(sad ? 'back' : pickFace('talk', seed))}" alt="Bagha" style="width:176px"></div>
    <div class="row" style="justify-content:center"><span class="pill" style="background:#FFF1C9;color:#5A3A10;align-self:center">+${c.doneToday ? 5 : sad ? 15 : 12}% happiness for Bagha</span></div>
    <span class="label" style="color:var(--green)">${c.doneToday ? 'BONUS ROUND' : finished ? 'REVIEW' : (les.kind === 'chat' ? 'CONVERSATION · ' : 'TODAY’S LESSON · ') + (c.streak ? 'DAY ' + (c.streak + 1) : 'DAY 1')}</span>
    <h1 style="font-size:36px">${esc(les.t)}</h1>
    <p class="mute">${ids.length} phrases · about 3 minutes</p>
  </div>
  <div class="col" style="gap:8px"><span class="label">${les.kind === 'chat' ? 'A REAL CHAT WITH ' + esc(les.who.toUpperCase()) + ' · YOU’LL SAY' : finished ? 'YOU’LL REVIEW' : 'YOU’LL LEARN TO SAY'}</span>
    ${ids.map((id, i) => `<div class="learn"><b>${i + 1}</b>${esc(enOf(id))}</div>`).join('')}</div>
  <button class="btn yellow cta" data-act="start" style="font-size:20px;min-height:60px;margin-top:auto">Let’s go!</button>`;
};

V.learners = () => `
  <div class="row"><button class="x" data-act="go" data-v="home" aria-label="Back">${backSvg()}</button><h1 style="font-size:30px">Who’s learning?</h1></div>
  <p class="mute">Each learner has their own Bagha, streak and lessons.</p>
  <div class="col">${ALL.profiles
    .map((p) => {
      const c = cur(p);
      const m = mood(c, p);
      return `
    <button class="prof ${p === S ? 'on' : ''}" data-act="switch" data-v="${p.id}">${avatar(p, 46)}
      <span class="col" style="gap:2px;flex:1"><span style="font-weight:900;font-size:18px">${esc(p.name)}</span>
      <span class="mute" style="font-size:13px">${p.track === 'kids' ? 'Child' : 'Grown-up'}${p.age ? ' · ' + esc(p.age) : ''} · ${streakWord(c.streak)}</span>
      <span class="bar" style="height:6px"><i style="width:${c.happy}%;background:${moodColor(c.happy)}"></i></span></span>
      <img src="${IMG(m.img)}" alt="${esc(p.name)}’s Bagha: ${esc(m.t)}"></button>`;
    })
    .join('')}</div>
  <button class="btn ghost" data-act="ob" data-v="who">+ Add a learner</button>`;

const homeScore = (c) => {
  const main = (d) => {
    const xs = S.scores.filter((x) => x.d === d);
    return xs.find((x) => !x.bonus) || xs[0];
  };
  const t = main(c.t);
  const bon = S.scores.filter((x) => x.d === c.t && x !== t);
  const days = [...new Set(S.scores.map((x) => x.d))].map(main);
  const avg = days.length ? Math.round((days.reduce((n, x) => n + x.sc / x.of, 0) / days.length) * 100) : null;
  const bars = [6, 5, 4, 3, 2, 1, 0]
    .map((i) => {
      const x = main(c.t - i);
      // Pixel height inside a 62px track so a full-marks bar never covers its day letter.
      const h = x ? Math.max(8, Math.round((x.sc / x.of) * 62)) : 6;
      return `<span class="sbar"><i style="height:${h}px;background:${x ? (x.sc === x.of ? 'var(--green)' : x.sc >= x.of / 2 ? 'var(--orange)' : 'var(--red)') : 'var(--line)'}"></i><b>${esc(new Date((c.t - i) * 864e5).toLocaleDateString('en-GB', { weekday: 'narrow', timeZone: 'UTC' }))}</b></span>`;
    })
    .join('');
  return `<button class="card row" data-act="go" data-v="streak" style="border:0;text-align:left;width:100%;gap:14px;align-items:stretch">
    <div class="col" style="gap:2px;flex:1"><span class="label">TODAY’S SCORE</span>
      <span class="big" style="font-size:40px;line-height:1.1;color:${t ? (t.sc === t.of ? 'var(--green)' : 'var(--rust)') : 'var(--mute)'}">${t ? t.sc + '/' + t.of : '–'}</span>
      <span class="mute" style="font-size:13px">${t ? (bon.length ? 'Bonus: ' + bon.map((x) => x.sc + '/' + x.of).join(', ') : t.sc === t.of ? 'Full marks!' : 'Beat it in the bonus round') : 'Finish today’s lesson to score'}${avg != null ? ' · average ' + avg + '%' : ''}</span></div>
    <div class="sbars" aria-label="Scores for the last 7 days">${bars}</div>
  </button>`;
};

V.home = () => {
  const c = cur();
  const m = mood(c);
  const finished = pathDone();
  const next = nextLesson();
  const reviewIds = learnedIdsOf(S);
  const recCount = next ? next.ids.filter(hasAudio).length : 0;
  return `
  <div class="row between" style="align-items:flex-start"><div style="flex:1;min-width:0;padding-top:2px"><h1 style="font-size:${S.name.length > 9 ? 24 : 28}px">Hi ${esc(S.name)}</h1><span class="mute" style="font-size:13px">${esc(dayName(c.t))}${ALL.offset ? ' (test)' : ''}</span></div>
  <span class="row" style="gap:6px;flex:none">
    <button class="chip surface row" data-act="go" data-v="learners" style="gap:0;padding:4px 12px 4px 5px" aria-label="Switch learner">${ALL.profiles
      .slice(0, 3)
      .map((p, i) => `<span style="margin-left:${i ? -10 : 0}px;border:2px solid #fff;border-radius:50%">${avatar(p, 30)}</span>`)
      .join('')}<span style="margin-left:6px">Switch</span></button>
    <button class="chip surface icon" data-act="settings" aria-label="Settings">${ICON.gear}</button>
  </span></div>
  <button class="pet ${wiggle ? 'wiggle' : ''}" data-act="pettap" aria-label="Pat Bagha. ${esc(m.t)}" style="border:0;padding:0;width:200px;height:200px"><img src="${IMG(pickFace(wiggle ? (c.doneToday || c.happy >= 70 ? 'cheer' : m.img) : m.img, seed))}" alt="" style="width:162px"></button>
  <div class="col center" style="gap:2px"><h2 style="font-size:26px">${esc(m.t)}</h2><p class="mute">${esc(m.m)}</p></div>
  ${
    c.doneToday
      ? `
  <div class="lcard" style="background:#FFC845;color:#3B2314">
    <div class="col" style="gap:6px;flex:1">
      <span class="label" style="color:#5A3A10">BONUS ROUND</span>
      <h3 style="font-size:26px">${S.lastScore != null && S.lastScore < (S.lastQs || 4) ? 'Can you get ' + (S.lastQs || 4) + ' out of ' + (S.lastQs || 4) + '?' : 'Keep the fun going!'}</h3>
      <p style="font-weight:700;font-size:14px">${S.lastScore != null ? 'Last time: ' + S.lastScore + ' of ' + (S.lastQs || 4) + ' right' : 'A quick replay of today’s words'}</p>
      <span class="pill" style="background:#0B7A55;color:#fff">+5% happiness for Bagha</span>
    </div>
    <span class="lpet"><img src="${IMG(pickFace('cheer', seed, 7))}" alt=""></span>
  </div>
  <button class="btn" data-act="go" data-v="intro">Play bonus round</button>`
      : finished
        ? `
  <div class="lcard" style="background:#0B7A55;color:#fff">
    <div class="col" style="gap:6px;flex:1">
      <span class="label" style="color:#CDEBDD">PATH COMPLETE · REVIEW</span>
      <h3 style="font-size:26px">Review with Bagha</h3>
      <p style="font-weight:700;font-size:14px;color:#E3F4EC">${reviewIds.length} phrases you know · keep the streak going</p>
      <span class="pill" style="background:#FFC845;color:#3B2314">+${c.missed >= 2 ? 15 : 12}% happiness for Bagha</span>
    </div>
    <span class="lpet"><img src="${IMG(pickFace('cheer', seed, 3))}" alt=""></span>
  </div>
  <button class="btn yellow" data-act="go" data-v="intro">Start review</button>`
        : `
  <div class="lcard" style="background:#0B7A55;color:#fff">
    <div class="col" style="gap:6px;flex:1">
      <span class="label" style="color:#CDEBDD">${c.missed >= 2 ? 'BAGHA NEEDS YOU' : 'UNIT ' + (next.unit + 1) + ' · ' + (next.kind === 'chat' ? 'CONVERSATION' : 'TODAY’S LESSON')}</span>
      <h3 style="font-size:26px">${esc(next.t)}</h3>
      <p style="font-weight:700;font-size:14px;color:#E3F4EC">${next.ids.length} phrases · 3 minutes${recCount < next.ids.length ? ' · ' + recCount + ' of ' + next.ids.length + ' recorded' : ''}</p>
      <span class="pill" style="background:#FFC845;color:#3B2314">+${c.missed >= 2 ? 15 : 12}% happiness for Bagha</span>
    </div>
    <span class="lpet"><img src="${IMG(pickFace('talk', seed, 3))}" alt=""></span>
  </div>
  <button class="btn yellow" data-act="go" data-v="intro">${c.missed >= 2 ? 'Cheer him up' : 'Start lesson'}</button>`
  }
  ${homeScore(c)}
  ${ALL.dev && c.missed >= 2 ? `<div class="warn">Demo: today’s nudge would say “${esc(m.t)}. ${esc(m.m)}”</div>` : ''}
  <div class="card">
    <div class="row between"><span class="label">HAPPINESS</span><span class="big" style="font-size:22px;color:${c.happy >= 70 ? '#2E8A62' : c.happy >= 45 ? '#9A6B00' : c.happy >= 25 ? '#B34E00' : '#5B7590'}">${c.happy}% · ${moodName(c.happy)}</span></div>
    <div class="bar" style="margin-top:8px"><i style="width:${c.happy}%;background:${moodColor(c.happy)}"></i></div>
    <p class="mute" style="font-size:12px;margin-top:6px">+12% for each day's lesson · −15% for each day missed</p>
  </div>
  <button class="card col" data-act="go" data-v="streak" style="border:0;text-align:left;width:100%">
    <div class="row between"><span class="row" style="gap:6px"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 0-6 0-9z" fill="#F28C28"/></svg><span class="big" style="font-size:22px">${streakWord(c.streak)}</span></span><span style="font-size:13px;font-weight:800;color:var(--green)">Streak details</span></div>
    <div class="week">${weekRow(c)}</div>
  </button>`;
};

const scoreCard = () => {
  const by = {};
  S.scores.forEach((x) => (by[x.d] = by[x.d] || []).push(x));
  const days = Object.keys(by)
    .map(Number)
    .sort((a, b) => b - a)
    .slice(0, 14);
  const main = days.map((d) => by[d].find((x) => !x.bonus) || by[d][0]);
  const pct = main.length ? Math.round((main.reduce((t, x) => t + x.sc / x.of, 0) / main.length) * 100) : 0;
  const rows = days
    .map((d) => {
      const m = by[d].find((x) => !x.bonus) || by[d][0];
      const bon = by[d].filter((x) => x !== m);
      const good = m.sc === m.of ? 'var(--green)' : m.sc >= m.of / 2 ? '#B34E00' : 'var(--red)';
      return `<div class="row between" style="padding:10px 0;border-top:1px solid var(--line)">
      <div><p style="font-weight:900">${esc(d === todayOf(ALL) ? 'Today' : d === todayOf(ALL) - 1 ? 'Yesterday' : dayName(d))}</p>
      <p class="mute" style="font-size:13px">${esc(m.t || 'Lesson')}${bon.length ? ' · bonus: ' + bon.map((x) => x.sc + '/' + x.of).join(', ') : ''}</p></div>
      <span style="font-family:'Baloo 2',sans-serif;font-weight:800;font-size:24px;color:${good}">${m.sc}/${m.of}</span></div>`;
    })
    .join('');
  return `<div class="card col" style="gap:0"><div class="row between"><span class="label">DAILY SCORES</span>${main.length ? `<span class="pill" style="background:var(--mint);color:var(--green-d)">Average ${pct}%</span>` : ''}</div>
    ${rows || '<p class="mute" style="padding-top:8px">Finish today’s lesson and your score will show here.</p>'}</div>`;
};

V.streak = () => {
  const c = cur();
  let cells = '';
  for (let i = 27; i >= 0; i--) {
    const d = c.t - i;
    const done = S.done.includes(d);
    const st = done
      ? 'background:#F28C28;color:#fff'
      : i === 0
        ? 'border:3px dashed #F28C28;color:#B34E00;background:#fff'
        : 'background:#E4EAE4;color:#4A5D54';
    cells += `<div style="${st}">${new Date(d * 864e5).getUTCDate()}</div>`;
  }
  return `
  <div class="row"><button class="x" data-act="go" data-v="home" aria-label="Back">${backSvg()}</button><h1 style="font-size:28px">Your streak</h1></div>
  <div class="card" style="background:#B34E00;color:#fff"><p class="big" style="font-size:48px">${daysWord(c.streak)}</p><p style="font-weight:800">Your best: ${daysWord(S.best)}</p></div>
  <div class="card col"><span class="label">LAST 4 WEEKS</span><div class="grid28">${cells}</div></div>
  ${scoreCard()}
  <div class="card row"><svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="#0B7A55"/><path d="M8 12l3 3 5-6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>
  <p style="font-weight:700"><strong>${S.shields} streak shield${S.shields === 1 ? '' : 's'} ready.</strong> A shield saves your streak if you miss one day. You earn one every 7 days.</p></div>`;
};

V.lesson = () => {
  const st = L.steps[L.i];
  const id = st.id;
  const p = PH[id] || { when: '' };
  const pct = Math.round((L.i / L.steps.length) * 100);
  const top = `<div class="row"><button class="x" data-act="quit" aria-label="Leave lesson">${closeSvg()}</button><div class="progress"><i style="width:${pct}%"></i></div><span class="label">${L.i + 1} of ${L.steps.length}</span></div>`;
  const noAudio = !hasAudio(id) ? `<p class="warn">No recording yet for this phrase. Read it aloud for now.</p>` : '';
  const nextBtn = (on) =>
    `<button class="btn yellow cta" data-act="next" style="margin-top:auto" ${on ? '' : 'disabled'}>${L.i === L.steps.length - 1 ? 'Finish' : 'Next'}</button>`;
  if (st.k === 'listen')
    return (
      top +
      `
    <p class="label" style="color:var(--green)">LISTEN</p>
    <div class="card col center">
      <img src="${IMG(pickFace('talk', seed, L.i))}" alt="Bagha" style="width:140px">
      <p class="rom">${esc(sayOf(id))}</p>
      <p style="font-weight:800;font-size:18px">${esc(enOf(id))}</p>
      <p class="mute" style="font-size:14px">${esc(p.when)}</p>
    </div>${noAudio}
    <div class="row">${hearBtn(id, 'Play')}${hearBtn(id, 'Slowly', true, 'ghost')}</div>
    <button class="btn yellow cta" data-act="next" style="margin-top:auto">Next</button>`
    );
  if (st.k === 'say')
    return (
      top +
      `
    <p class="label" style="color:var(--green)">SAY IT</p>
    <h2 style="font-size:28px">Your turn! Say it out loud like Bagha.</h2>
    <div class="card col center"><p class="rom">${esc(sayOf(id))}</p><p class="mute">${esc(enOf(id))}</p></div>
    ${hearBtn(id, 'Hear Bagha say it', false, 'ghost')}
    <div class="taps" aria-label="Times said">${Array.from({ length: L.needTaps }, (_, i) => `<span class="${i < L.taps ? 'on' : ''}"></span>`).join('')}</div>
    <button class="btn" data-act="said">${L.taps >= L.needTaps ? 'Great! You said it' : 'I said it'}</button>
    <p class="mute" style="font-size:13px;text-align:center">Say it ${L.needTaps} time${L.needTaps === 1 ? '' : 's'}, then tap each time you do.</p>
    <button class="btn yellow cta" data-act="next" style="margin-top:auto" ${L.taps ? '' : 'disabled'}>Next</button>`
    );
  if (st.k === 'chat') {
    const C = L.chat;
    const past = L.steps.slice(0, L.i).filter((x) => x.k === 'chat');
    const bub = (x) =>
      x.who === 'them'
        ? `<div class="msg them"><span class="ava" style="width:34px;height:34px;font-size:15px;background:#7A4FD0">${esc(C.who.charAt(0))}</span><div><p class="rom" style="font-size:21px">${esc(sayOf(x.id))}</p><p class="mute" style="font-size:13px">${esc(enOf(x.id))}</p></div>${hasAudio(x.id) ? `<button class="x play" data-act="play" data-v="${x.id}" aria-label="Hear ${esc(C.who)} say it">${wave}</button>` : ''}</div>`
        : `<div class="msg you"><div><p class="rom" style="font-size:21px;color:#fff">${esc(sayOf(x.id))}</p><p style="font-size:13px;color:#E3F4EC">${esc(enOf(x.id))}</p></div></div>`;
    const log = past.map((x) => bub(x)).join('');
    if (st.who === 'them')
      return (
        top +
        `
      <p class="label" style="color:var(--green)">CONVERSATION WITH ${esc(C.who.toUpperCase())}</p>
      <div class="chatlog">${log}${bub(st)}</div>
      <p class="mute" style="text-align:center;font-size:14px">${esc(C.who)} says this.${hasAudio(st.id) ? ' Tap the speaker to hear it.' : ''}</p>
      ${nextBtn(true)}`
      );
    const opts = st.opts
      .map((o) => {
        let cls = '';
        if (L.pick) {
          if (o === st.id) cls = 'right';
          else if (o === L.pick) cls = 'wrong';
        }
        return `<button class="opt ${cls}" data-act="pick" data-v="${o}" ${L.pick ? 'disabled' : ''} style="font-family:'Baloo 2',sans-serif;font-size:20px;color:#0B7A55">${esc(sayOf(o))}</button>`;
      })
      .join('');
    return (
      top +
      `
      <p class="label" style="color:var(--green)">CONVERSATION WITH ${esc(C.who.toUpperCase())}</p>
      <div class="chatlog">${log}${L.pick === st.id ? bub(st) : ''}</div>
      ${L.pick === st.id ? '' : `<div class="card" style="background:#FFF1C9"><span class="label" style="color:#6B4200">YOUR TURN · SAY</span><p style="font-weight:900;font-size:19px">“${esc(enOf(st.id))}”</p></div><div class="col">${opts}</div>`}
      ${L.pick && L.pick !== st.id ? `<div class="card" style="background:#FFF5F4;color:#8A2318;font-weight:800">Not quite. It’s “${esc(sayOf(st.id))}”.</div>` : ''}
      ${nextBtn(L.pick)}`
    );
  }
  if (st.k === 'quiz')
    return (
      top +
      `
    <div class="col center" style="margin-top:10px;gap:12px">
      <div class="pet" style="width:200px;height:200px"><img src="${IMG(pickFace('cheer', seed))}" alt="Bagha cheering" style="width:168px"></div>
      <span class="label" style="color:var(--green)">QUIZ TIME</span>
      <h1 style="font-size:36px">Let’s see what you remember!</h1>
      <p class="mute">${L.qs} quick questions on today’s words.</p>
    </div>
    <button class="btn yellow cta" data-act="next" style="margin-top:auto">Start the quiz</button>`
    );
  const tag = st.review ? `<span class="tag" style="background:#FFF1C9;color:#6B4200;align-self:flex-start">From an earlier lesson</span>` : '';
  const right = `<div class="card" style="background:#E6F3EC;color:#075C40;font-weight:800">${esc(oneOf(PRAISE, seed + L.i))}</div>`;
  if (st.k === 'build') {
    const target = words(sayOf(id));
    const done = L.checked !== null;
    const ans = L.built.map((ti, j) => `<button class="tile" data-act="unbuild" data-v="${j}" ${done ? 'disabled' : ''}>${esc(st.tiles[ti])}</button>`).join('');
    const bank = st.tiles
      .map((w, ti) => `<button class="tile ${L.built.includes(ti) ? 'used' : ''}" data-act="build" data-v="${ti}" ${L.built.includes(ti) || done ? 'disabled' : ''}>${esc(w)}</button>`)
      .join('');
    const fb = !done ? '' : L.checked ? right : `<div class="card" style="background:#FFF5F4;color:#8A2318;font-weight:800">Nearly! It’s “${esc(target.join(' '))}”.</div>`;
    return (
      top +
      `${tag}
      <p class="label" style="color:var(--green)">BUILD IT</p>
      <h2 style="font-size:28px">Tap the words to say “${esc(enOf(id))}”</h2>
      <div class="answer ${done ? (L.checked ? 'ok' : 'bad') : ''}">${ans || '<span class="mute" style="font-size:14px">Your sentence goes here</span>'}</div>
      <div class="bank">${bank}</div>${fb}
      ${done ? nextBtn(true) : `<button class="btn cta" data-act="check" ${L.built.length ? '' : 'disabled'}>Check</button>`}`
    );
  }
  const rev = st.k === 'pickrom';
  const opts = st.opts
    .map((o) => {
      let cls = '';
      if (L.pick) {
        if (o === id) cls = 'right';
        else if (o === L.pick) cls = 'wrong';
      }
      return `<button class="opt ${cls}" data-act="pick" data-v="${o}" ${L.pick ? 'disabled' : ''} ${rev ? 'style="font-family:\'Baloo 2\',sans-serif;font-size:21px;color:#0B7A55"' : ''}>${esc(rev ? sayOf(o) : enOf(o))}</button>`;
    })
    .join('');
  const fb = L.pick ? (L.pick === id ? right : `<div class="card" style="background:#FFF5F4;color:#8A2318;font-weight:800">Not quite. ${rev ? 'It’s “' + esc(sayOf(id)) + '”.' : 'It means “' + esc(enOf(id)) + '”.'}</div>`) : '';
  if (rev)
    return (
      top +
      `${tag}
    <p class="label" style="color:var(--green)">HOW DO YOU SAY IT?</p>
    <h2 style="font-size:28px">“${esc(enOf(id))}”</h2>
    <div class="col">${opts}</div>${fb}${nextBtn(L.pick)}`
    );
  return (
    top +
    `${tag}
    <p class="label" style="color:var(--green)">WHAT DOES IT MEAN?</p>
    <h2 style="font-size:28px">${hasAudio(id) ? 'Listen, then pick what it means' : 'What does this mean?'}</h2>
    ${hasAudio(id) ? hearBtn(id, 'Hear Bagha', false, 'ghost') : `<div class="card"><p class="rom" style="text-align:center">${esc(sayOf(id))}</p></div>`}
    <div class="col">${opts}</div>${fb}${nextBtn(L.pick)}`
  );
};

V.done = () => {
  const r = lastResult || { wasSad: false, usedShield: false, before: 70, after: 82 };
  const c = cur();
  const img = pickFace(r.wasSad ? 'back' : c.happy >= 90 ? 'cheer' : 'happy', seed);
  const title = r.wasSad ? 'You came back!' : 'Well done!';
  const msg = r.wasSad ? 'Bagha missed you so much. These are happy tears.' : 'Bagha loved learning with you today.';
  const score = L && L.qs ? L.score + '/' + L.qs : '–';
  const challenge = L && L.ids && L.ids[0] ? sayOf(L.ids[0]) : 'Kita khobor?';
  const tomorrow = !c.doneToday || (L && L.practice) ? '' : upcomingTitle(S);
  // Families who skipped the reminder during onboarding get one gentle ask,
  // right after their first finished lesson.
  const askReminder = !!r.askReminder && !ALL.settings.reminderOn;
  return `
  <div class="col center" style="padding-top:10px">
    <div class="pet"><img src="${IMG(img)}" alt="Bagha: ${esc(title)}"></div>
    <h1 style="font-size:40px">${title}</h1><p class="mute" style="font-size:17px">${msg}</p>
  </div>
  <div class="row"><div class="card col center" style="flex:1"><p class="big" style="font-size:30px;color:#B34E00">${daysWord(c.streak)}</p><span class="label">streak</span></div>
  <div class="card col center" style="flex:1"><p class="big" style="font-size:30px;color:#0B7A55">${score}</p><span class="label">right answers</span></div></div>
  <button class="chip surface" data-act="go" data-v="streak" style="align-self:center">Score saved · see your daily scores</button>
  <div class="card"><div class="row between"><span class="label">HAPPINESS</span><span class="big" style="font-size:20px">${r.before}% → ${r.after}%</span></div><div class="bar" style="margin-top:8px"><i style="width:${r.after}%;background:${moodColor(r.after)}"></i></div></div>
  ${r.usedShield ? '<div class="warn">Your streak shield saved your streak!</div>' : ''}
  ${
    askReminder
      ? `<div class="card col" style="gap:8px;border:3px solid var(--green)"><p style="font-weight:900">Want Bagha to remind you tomorrow?</p>
    <p class="mute" style="font-size:14px">One nudge a day at a time you choose. A grown-up can turn it off in Settings.</p>
    <button class="btn ghost" data-act="remindask">Set a reminder</button></div>`
      : ''
  }
  <div class="card" style="background:#FFC845"><span class="label" style="color:#3B2314">TONIGHT’S CHALLENGE</span><p class="big" style="font-size:22px;margin-top:4px">Say “${esc(challenge)}” to someone at home</p></div>
  ${tomorrow ? `<div class="card row" style="gap:12px"><span class="sdot" style="background:var(--mint);color:var(--green)">${ICON.clock}</span><div><span class="label">TOMORROW</span><p style="font-weight:900">${esc(tomorrow)}</p></div></div>` : ''}
  <button class="btn cta" data-act="go" data-v="home" style="margin-top:auto">Finish</button>`;
};

V.course = () => {
  const ids = learnedIdsOf(S);
  return `
  <div class="col center" style="padding-top:10px">
    <div class="pet"><img src="${IMG('cheer')}" alt="Bagha celebrating"></div>
    <h1 style="font-size:40px">You finished the path!</h1>
    <p class="mute" style="font-size:17px">${esc(S.name)} and Bagha learned ${ids.length} phrases together.</p>
  </div>
  <div class="card col" style="background:#0B7A55;color:#fff">
    <p class="big" style="font-size:24px">What now?</p>
    <p style="font-weight:700">New units are recorded by a native speaker and arrive in app updates. Until then, a quick daily review keeps your streak going and Bagha happy.</p>
  </div>
  <div class="ctabar">
    <button class="btn yellow" data-act="go" data-v="phrases">Open phrasebook</button>
    <button class="btn ghost" data-act="go" data-v="home">Back to Bagha</button>
  </div>`;
};

V.league = () => {
  const rowsData = ALL.profiles
    .map((p) => {
      const c = cur(p);
      return { p, name: p === S ? p.name + ' (you)' : p.name, xp: xpOf(p), happy: c.happy, me: p === S };
    })
    .sort((a, b) => b.xp - a.xp);
  const rows = rowsData
    .map(
      (r, i) => `
    <div class="lg ${r.me ? 'me' : ''}"><span class="big" style="width:22px;text-align:center;font-size:20px">${i + 1}</span>
    <img src="${IMG(r.happy >= 90 ? 'cheer' : r.happy >= 70 ? 'happy' : r.happy >= 45 ? 'waiting' : r.happy >= 25 ? 'sad' : 'tears')}" alt="">
    <div style="flex:1"><p style="font-weight:900">${esc(r.name)}</p><p class="mute" style="font-size:12px">${r.me ? 'Your' : esc(r.p.name) + '’s'} Bagha · ${r.happy}% happy</p><div class="bar" style="height:6px;margin-top:4px"><i style="width:${r.happy}%;background:${moodColor(r.happy)}"></i></div></div>
    <span class="big" style="font-size:18px">${r.xp} XP</span></div>`
    )
    .join('');
  const empty = ALL.profiles.length < 2
    ? `<p class="mute" style="font-size:14px;text-align:center">Add another learner on this iPhone to turn the league into a family race.</p>`
    : '';
  return `
  <div class="row between"><h1 style="font-size:30px">Family league</h1></div>
  <p class="mute">Only people who learn on this iPhone. Progress never leaves the device.</p>
  <div class="col">${rows || '<p class="mute">Add a learner to start the league.</p>'}</div>
  ${empty}`;
};

V.phrases = () => {
  const ids = learnedIdsOf(S);
  if (!ids.length) {
    return `
    <h1 style="font-size:30px">Phrasebook</h1>
    <div class="col center" style="padding-top:20px">
      <div class="pet" style="width:180px;height:180px"><img src="${IMG('ready')}" alt="" style="width:150px"></div>
      <p class="bubble">Finish a lesson and I’ll keep the words here</p>
      <p class="mute">Phrases you learn show up in this book, with audio.</p>
    </div>`;
  }
  const ls = LESSONS[S.track];
  const doneN = Math.min(S.lessons[S.track] || 0, ls.length);
  const groups = [];
  const seen = new Set();
  UNITS[S.track].forEach((u, ui) => {
    const unitIds = [];
    u.items.forEach((it) => {
      (it.ids || []).forEach((id) => {
        if (PH[id] && ids.includes(id) && !seen.has(id)) {
          seen.add(id);
          unitIds.push(id);
        }
      });
    });
    if (unitIds.length) groups.push({ t: u.t, n: ui + 1, ids: unitIds });
  });
  const cards = groups
    .map(
      (g) => `<div class="card col" style="gap:8px"><span class="label">UNIT ${g.n} · ${esc(g.t)}</span>${g.ids
        .map(
          (id) => `<div class="phrase">
        <div class="col" style="gap:2px;flex:1"><p class="rom" style="font-size:22px">${esc(sayOf(id))}</p>
        <p style="font-weight:800">${esc(enOf(id))}</p>
        <p class="mute" style="font-size:12px">${esc(PH[id].when)}</p></div>
        <button class="btn ghost play-btn" data-act="play" data-v="${id}" ${hasAudio(id) ? '' : 'disabled'} aria-label="Play “${esc(enOf(id))}”">${ICON.play}</button>
      </div>`
        )
        .join('')}</div>`
    )
    .join('');
  return `
  <h1 style="font-size:30px">Phrasebook</h1>
  <p class="mute">${ids.length} phrases ${S.name} has learned · ${doneN} lessons</p>
  ${cards}`;
};

V.studio = () => {
  const ids = Object.keys(PH);
  const done = ids.filter(hasAudio).length;
  const unused = UNUSED_SPELLINGS.filter((id) => recOf(id).rom && !PH[id]);
  const rows = ids
    .map((id) => {
      const p = PH[id];
      const r = recOf(id);
      return `<div class="card col" style="gap:8px">
      <div class="row between"><span class="label">${p.track === 'kids' ? 'KIDS' : 'GROWN-UP'} · ${esc(p.when)}</span><span class="tag" style="${r.audio ? '' : 'background:#FFF1C9;color:#6B4200'}">${r.audio ? 'Recorded' : 'Not recorded'}</span></div>
      <p style="font-weight:900;font-size:18px">${esc(p.en)}</p>
      <label class="label" for="rom-${id}">How it's spelled (edit to match how your family says it)</label>
      <input type="text" id="rom-${id}" data-rom="${id}" value="${esc(romOf(id))}">
      <div class="row" style="flex-wrap:wrap">
        <label class="btn small" style="position:relative">${r.audio ? 'Replace clip' : 'Add clip'}<input class="file" type="file" accept="audio/*" data-file="${id}"></label>
        ${r.audio ? `<button class="btn small ghost" data-act="play" data-v="${id}">Play</button><button class="btn small ghost" data-act="unrec" data-v="${id}" style="border-color:#B3261E;color:#B3261E">Remove</button>` : ''}
      </div></div>`;
    })
    .join('');
  return `
  <div class="row"><button class="x" data-act="go" data-v="settings" aria-label="Back">${backSvg()}</button><h1 style="font-size:30px">Studio</h1></div>
  <div class="card col">
    <p style="font-weight:800">${done} of ${ids.length} phrases recorded</p>
    <div class="bar"><i style="width:${Math.round((done / ids.length) * 100)}%;background:#0B7A55"></i></div>
    <p class="mute" style="font-size:14px">Clips you add are saved on this iPhone only. Bundled recordings already ship with the app.</p>
  </div>
  ${unused.length ? `<p class="mute" style="font-size:13px">Unused family spelling kept on file (${unused.join(', ')}). It is not shown in lessons until a native speaker adds the phrase.</p>` : ''}
  <div class="warn">How to record: on iPhone, record the phrase in Voice Memos, tap Share, then Save to Files, then tap Add clip here and pick it. Say it once clearly, with a second of quiet before and after.</div>
  <button class="btn ghost" data-act="script">Copy the script for your speaker</button>
  ${rows}`;
};

V.test = () => {
  const c = cur();
  return `
  <h1 style="font-size:30px">Demo tools</h1>
  <p class="mute">Hidden family tools for testing. They are not in the tab bar for learners.</p>
  <button class="btn" data-act="go" data-v="feedback" style="background:#173B2E">Send feedback</button>
  <div class="card col"><span class="label">PRETEND TODAY IS</span><p class="big" style="font-size:24px">${esc(dayName(c.t))}</p>
  <p class="mute" style="font-size:14px">${esc(S.name)} · Last lesson: ${S.lastDone == null ? 'none yet' : esc(dayName(S.lastDone))} · Happiness ${c.happy}% · Streak ${c.streak}</p></div>
  <button class="btn yellow" data-act="go" data-v="lock">Preview ${esc(S.name)}’s lesson notification</button>
  <button class="btn" data-act="skip" data-v="1">Skip to tomorrow</button>
  <button class="btn ghost" data-act="skip" data-v="2">Skip 2 days</button>
  <button class="btn ghost" data-act="skip" data-v="5">Skip 5 days</button>
  <button class="btn ghost" data-act="finishpath">Mark path complete</button>
  <button class="btn ghost" data-act="reset" style="border-color:#B3261E;color:#B3261E">Start again from Meet Bagha</button>
  <button class="btn ghost" data-act="hiddev">Hide demo tools</button>
  <p class="mute" style="font-size:13px">Starting again removes every learner on this phone.</p>`;
};

V.feedback = () => `
  <div class="row"><button class="x" data-act="go" data-v="${prevView === 'test' ? 'test' : 'support'}" aria-label="Back">${backSvg()}</button><h1 style="font-size:30px">Feedback</h1></div>
  <div class="col center"><div class="pet" style="width:150px;height:150px"><img src="${IMG('talk')}" alt="Bagha listening" style="width:124px"></div>
  <p class="bubble">What do you think of me?</p></div>
  <span class="label">HOW MUCH DO YOU LIKE IT?</span>
  <div class="row" style="justify-content:center;gap:8px">${[1, 2, 3, 4, 5]
    .map((n) => `<button class="age ${FB.stars >= n ? 'on' : ''}" data-act="star" data-v="${n}" aria-label="${n} out of 5" style="width:56px;min-height:56px;font-size:26px">★</button>`)
    .join('')}</div>
  <label class="label" for="fbt">WHAT SHOULD WE CHANGE OR ADD?</label>
  <textarea id="fbt" class="fb" maxlength="1000" placeholder="Anything at all: lessons, Bagha, the words…">${esc(FB.text)}</textarea>
  <button class="btn yellow" data-act="sendfb">Send on WhatsApp</button>
  <button class="btn ghost" data-act="copyfb">Copy my feedback</button>
  <p class="mute" style="font-size:13px;text-align:center">A grown-up must unlock the gate first. WhatsApp opens with your message ready.</p>`;

V.settings = () => {
  const set = ALL.settings;
  const time = `${String(set.reminderHour).padStart(2, '0')}:${String(set.reminderMinute).padStart(2, '0')}`;
  return `
  <div class="row"><button class="x" data-act="go" data-v="home" aria-label="Back">${backSvg()}</button><h1 style="font-size:30px">Settings</h1></div>
  <p class="mute">A grown-up area. Reminders, sound, and learners.</p>
  <div class="card col" style="gap:0;padding:8px 10px">
    <div class="srow"><span>Daily reminder</span><button class="toggle ${set.reminderOn ? 'on' : ''}" data-act="togglerem" role="switch" aria-checked="${!!set.reminderOn}" aria-label="Daily reminder"><i></i></button></div>
    <div class="srow" style="${set.reminderOn ? '' : 'opacity:.45'}"><label for="stime">Time</label><input type="time" id="stime" value="${time}" style="width:auto" ${set.reminderOn ? '' : 'disabled'}></div>
    <p class="mute" style="font-size:13px;padding:0 6px 10px">${set.reminderOn ? 'Bagha nudges at ' + reminderLabel(set, S.track) + '.' : 'Reminders are off.'}</p>
    <div class="srow"><span>Lesson sound</span><button class="toggle ${set.sound !== false ? 'on' : ''}" data-act="togglesound" role="switch" aria-checked="${set.sound !== false}" aria-label="Lesson sound"><i></i></button></div>
  </div>
  <span class="label">LEARNERS</span>
  <div class="col">${ALL.profiles
    .map(
      (p) => `<button class="srow" data-act="editlearner" data-v="${p.id}">${avatar(p, 36)}<span class="col" style="gap:0;flex:1;text-align:left"><span>${esc(p.name)}</span><span class="mute" style="font-size:12px">${p.track === 'kids' ? 'Child' : 'Grown-up'}${p.age ? ' · ' + esc(p.age) : ''}</span></span><span class="chev">›</span></button>`
    )
    .join('')}</div>
  <button class="btn ghost" data-act="ob" data-v="who">+ Add a learner</button>
  <span class="label">BAGHA</span>
  <div class="col" style="gap:8px">
    <button class="srow" data-act="go" data-v="about"><span>About</span><span class="chev">›</span></button>
    <button class="srow" data-act="go" data-v="privacy"><span>Privacy</span><span class="chev">›</span></button>
    <button class="srow" data-act="go" data-v="support"><span>Support</span><span class="chev">›</span></button>
    <button class="srow" data-act="go" data-v="studio"><span>Family studio</span><span class="chev">›</span></button>
  </div>`;
};

V.editLearner = () => {
  const p = ALL.profiles.find((x) => x.id === editId) || S;
  return `
  <div class="row"><button class="x" data-act="go" data-v="settings" aria-label="Back">${backSvg()}</button><h1 style="font-size:28px">Edit ${esc(p.name)}</h1></div>
  <label class="label" for="enm">NAME</label>
  <input type="text" id="enm" maxlength="18" value="${esc(p.name)}">
  <span class="label">AGE</span>
  <div class="ages">${(AGES[p.track] || []).map((a) => `<button class="age ${p.age === a ? 'on' : ''}" data-act="setage" data-v="${a}">${a}</button>`).join('')}</div>
  <span class="label">TRACK</span>
  <div class="row">
    <button class="chip ${p.track === 'kids' ? 'on' : ''}" data-act="settrack" data-v="kids">Child</button>
    <button class="chip ${p.track === 'adults' ? 'on' : ''}" data-act="settrack" data-v="adults">Grown-up</button>
  </div>
  <p class="mute" style="font-size:13px">Each track has its own path. Changing track does not delete the other path’s progress.</p>
  <button class="btn yellow" data-act="savename">Save name</button>
  <button class="btn ghost" data-act="resetone">Reset this learner’s progress</button>
  <button class="btn danger" data-act="deleteone">Delete learner</button>`;
};

V.privacy = () => `
  <div class="row"><button class="x" data-act="go" data-v="settings" aria-label="Back">${backSvg()}</button><h1 style="font-size:30px">Privacy</h1></div>
  <div class="legal col">
    <p>Bagha is a family language app. It is built to work on this iPhone without an account and without sending your lessons to a server.</p>
    <h2>What we store on this device</h2>
    <ul>
      <li>Learner names, ages, tracks and progress (streaks, scores, happiness)</li>
      <li>Your reminder time and sound preference</li>
      <li>Optional audio clips and spellings a grown-up adds in Family studio</li>
    </ul>
    <p>This lives in on-device storage and is not sent to us. Deleting a learner, resetting progress, or deleting the app removes it.</p>
    <h2>What we do not collect</h2>
    <ul>
      <li>No sign-in, no email, no analytics, no advertising</li>
      <li>No location, contacts, photos or microphone recording in lessons</li>
      <li>Say-it steps are a tap to tell Bagha you practised — the app does not record your voice</li>
    </ul>
    <h2>Notifications</h2>
    <p>Daily reminders are scheduled on this iPhone with local notifications. They are not push messages from a server. You can turn them off in Settings or in iOS Settings.</p>
    <h2>App updates</h2>
    <p>When this iPhone is online, Bagha checks our update server for newer lessons and screens. The check sends only the app and iOS version and a random install number — never names, progress or anything you type. It is not used for analytics or tracking. Offline, Bagha keeps the version it has.</p>
    <h2>Leaving the app</h2>
    <p>Sending feedback is optional and sits behind the grown-up check. It opens WhatsApp with a message for you to check before sending: your star rating, your comments, child or grown-up, age band, and number of lessons done. Nothing is sent unless you send it in WhatsApp.</p>
    <h2>Children</h2>
    <p>Settings, Family studio and the WhatsApp link sit behind a grown-up check. Bagha is meant for families learning together, not as a social network.</p>
    <p>Questions: use Support in Settings. The full policy is linked from Bagha’s App Store page.</p>
  </div>`;

V.support = () => `
  <div class="row"><button class="x" data-act="go" data-v="settings" aria-label="Back">${backSvg()}</button><h1 style="font-size:30px">Support</h1></div>
  <div class="col center"><div class="pet" style="width:150px;height:150px"><img src="${IMG('talk')}" alt="" style="width:124px"></div></div>
  <div class="legal col">
    <h2>How a day works</h2>
    <p>Each learner gets one new lesson a day (about 3 minutes). Bonus rounds and reviews keep Bagha happy after that. Younger children get fewer quiz questions.</p>
    <h2>Reminders</h2>
    <p>A grown-up can set the time in Settings. If nothing arrives, check iOS Settings → Bagha → Notifications.</p>
    <h2>Several people on one iPhone</h2>
    <p>Use Switch on the home screen. The family league only uses learners on this device.</p>
    <h2>Where progress lives</h2>
    <p>Progress is saved on this iPhone, not in an account. Deleting Bagha deletes everyone’s progress.</p>
    <h2>Something’s wrong</h2>
    <p>Send us a note with the button below (it opens WhatsApp with your message ready), or use the support link on Bagha’s App Store page.</p>
  </div>
  <button class="btn yellow" data-act="feedbackgate">Send feedback</button>`;

V.about = () => `
  <div class="row"><button class="x" data-act="go" data-v="settings" aria-label="Back">${backSvg()}</button><h1 style="font-size:30px">About</h1></div>
  <div class="col center">
    <div class="pet" style="width:180px;height:180px"><img src="${IMG('cute')}" alt="Bagha" style="width:150px"></div>
    <h2 style="font-size:28px">Bagha</h2>
    <p class="mute">A daily Sylheti app for UK families.</p>
  </div>
  <div class="card col">
    <p style="font-weight:800">Bagha is a tiger cub who gets happier when you keep up a short lesson, and sadder when you skip days.</p>
    <p class="mute" style="font-size:14px">Phrases come from the family. New lessons need a native speaker — we do not invent Sylheti.</p>
  </div>
  <div class="card col">
    <span class="label">VERSION</span>
    <button class="srow" data-act="abouttap" style="padding:8px 0"><span>${APP_VERSION}</span><span class="mute">${BUNDLE_ID}</span></button>
    <p class="mute" style="font-size:13px">Made for Culture Clash Family. Progress is stored only on this iPhone.</p>
  </div>`;

V.gate = () => {
  if (!gate.a) newGateSum();
  const back = gate.from && gate.from !== 'gate' ? gate.from : 'home';
  return `
  <div class="row"><button class="x" data-act="go" data-v="${back}" aria-label="Back">${backSvg()}</button><h1 style="font-size:28px">Grown-ups only</h1></div>
  <div class="col center">
    <div class="pet" style="width:150px;height:150px"><img src="${IMG('wink')}" alt="" style="width:124px"></div>
    <p class="bubble">Ask a grown-up</p>
    <h2 style="font-size:34px" aria-label="What is ${gate.a} times ${gate.b}?">${gate.a} × ${gate.b} = ?</h2>
    <p class="mute">This keeps Settings and WhatsApp away from little fingers.</p>
  </div>
  <div class="card col center"><p class="big" style="font-size:40px;min-height:48px" aria-live="polite">${esc(gate.typed) || ' '}</p></div>
  <div class="keys">
    ${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'OK']
      .map((k) => `<button class="key" data-act="gatekey" data-v="${k}"${k === '⌫' ? ' aria-label="Delete"' : ''}>${k}</button>`)
      .join('')}
  </div>`;
};

V.confirm = () => {
  const d = confirmDlg || {
    title: 'Are you sure?',
    body: 'This cannot be undone.',
    ok: 'Confirm',
    cancel: 'Cancel',
    danger: true,
    img: 'sad',
  };
  return `
  <div class="col center" style="padding-top:24px">
    <div class="pet" style="width:160px;height:160px"><img src="${IMG(d.img || 'sad')}" alt="" style="width:134px"></div>
    <h1 style="font-size:32px">${esc(d.title)}</h1>
    <p class="mute">${esc(d.body)}</p>
  </div>
  <div class="ctabar">
    <button class="btn ${d.danger ? 'danger' : 'yellow'}" data-act="confirmyes">${esc(d.ok || 'Confirm')}</button>
    <button class="btn ghost" data-act="confirmno">${esc(d.cancel || 'Cancel')}</button>
  </div>`;
};

function completeLesson() {
  const c = cur();
  if (L.practice) {
    S.scores.push({ d: c.t, t: L.title, sc: L.score, of: L.qs, bonus: true });
    save();
    return { wasSad: false, usedShield: false, before: c.happy, after: c.happy };
  }
  const wasSad = !c.doneToday && (c.happy < 45 || c.missed >= 2);
  let usedShield = false;
  const before = c.happy;
  if (c.doneToday) S.happy = Math.min(100, c.happy + 5);
  else {
    let st;
    if (S.lastDone != null && c.gap === 1) st = S.streak + 1;
    else if (S.lastDone != null && c.gap === 2 && S.shields > 0) {
      S.shields--;
      usedShield = true;
      st = S.streak + 1;
    } else st = 1;
    S.streak = st;
    S.best = Math.max(S.best, st);
    if (st % 7 === 0) S.shields = Math.min(2, S.shields + 1);
    S.happy = Math.min(100, c.happy + (wasSad ? 15 : 12));
    S.lastDone = c.t;
    if (!S.done.includes(c.t)) S.done.push(c.t);
    if (!L.review) {
      const cap = LESSONS[L.track].length;
      S.lessons[L.track] = Math.min(cap, (S.lessons[L.track] || 0) + 1);
    }
  }
  S.lastScore = L.score;
  S.lastQs = L.qs;
  S.scores.push({ d: c.t, t: L.title, sc: L.score, of: L.qs, bonus: c.doneToday || L.review });
  save();
  return { wasSad, usedShield, before, after: cur().happy };
}

function startLesson(idx) {
  const ls = LESSONS[S.track];
  const practice = idx != null;
  const finished = pathDone() && !practice;
  const n = practice ? idx : Math.min(ls.length - 1, Math.max(0, (S.lessons[S.track] || 0) - (cur().doneToday ? 1 : 0)));
  const les = practice ? ls[n] : finished ? null : ls[n];
  const plan = agePlan(S.age, S.track);
  const pool = Object.keys(PH).filter((k) => PH[k].track === S.track);
  const review = finished && !practice;
  let sourceIds;
  let title;
  let chatLes = null;
  if (review) {
    const learned = learnedIdsOf(S);
    sourceIds =
      reviewPick && reviewPick.who === S.id
        ? reviewPick.ids
        : shuffle(learned).slice(0, Math.max(2, Math.min(plan.quizLimit, learned.length)));
    reviewPick = null;
    title = 'Review with Bagha';
  } else {
    sourceIds = les.ids;
    title = les.t;
    chatLes = les.kind === 'chat' ? les : null;
  }
  const others = (id, key) => shuffle(pool.filter((k) => k !== id && PH[k] && PH[k][key] !== PH[id][key])).slice(0, 2);
  const match = (id) => ({ k: 'match', id, opts: shuffle([id, ...others(id, 'en')]) });
  const pickrom = (id) => ({ k: 'pickrom', id, opts: shuffle([id, ...others(id, 'rom')]) });
  const build = (id) => {
    const w = words(sayOf(id));
    if (w.length < 2) return pickrom(id);
    const extra = shuffle(pool.filter((k) => k !== id).flatMap((k) => words(sayOf(k))).filter((x) => !w.includes(x)))[0];
    return { k: 'build', id, tiles: shuffle(extra ? [...w, extra] : w) };
  };
  const steps = [];
  if (chatLes) {
    chatLes.lines.forEach(([who, id]) =>
      steps.push(who === 'them' ? { k: 'chat', who, id } : { k: 'chat', who, id, opts: shuffle([id, ...others(id, 'rom')]) })
    );
  } else {
    sourceIds.forEach((id) => steps.push({ k: 'listen', id }, { k: 'say', id }));
    const quizIds = sourceIds.slice(0, plan.quizLimit);
    if (quizIds.length) steps.push({ k: 'quiz' });
    shuffle(quizIds).forEach((id) => {
      steps.push(match(id));
      if (plan.includePickrom) steps.push(pickrom(id));
      if (plan.includeBuild) steps.push(build(id));
    });
  }
  L = {
    practice,
    review,
    chat: chatLes,
    track: S.track,
    title,
    ids: sourceIds,
    steps,
    i: 0,
    taps: 0,
    needTaps: plan.sayTaps,
    pick: null,
    built: [],
    checked: null,
    score: 0,
    qs: steps.filter((x) => x.opts || x.k === 'build').length,
  };
  go('lesson');
}

function readFile(id, file) {
  if (!file) return;
  if (!/^audio\/|^video\/mp4/.test(file.type || 'audio/')) {
    toast('Please pick an audio clip');
    return;
  }
  if (file.size > 900000) {
    toast('That clip is too long. Keep it under about 10 seconds.');
    return;
  }
  const fr = new FileReader();
  fr.onload = async () => {
    await saveRec(id, { audio: fr.result, mime: file.type || 'audio/mp4' });
    toast('Clip saved');
    render();
  };
  fr.onerror = () => toast('Could not read that file');
  fr.readAsDataURL(file);
}

function feedbackMessage() {
  const learner = S ? (S.track === 'kids' ? 'Child' : 'Grown-up') + (S.age ? ', ' + S.age : '') : 'not set up';
  return `Bagha app feedback\nRating: ${FB.stars ? FB.stars + '/5' : 'not given'}\nLearner: ${learner}\nLessons done: ${S ? S.done.length : 0}\n\n${FB.text.trim() || '(no comments)'}`;
}

function sendWhatsApp() {
  const msg = feedbackMessage();
  const url = 'https://wa.me/?text=' + encodeURIComponent(msg);
  window.open(url, '_blank', 'noopener');
}

function unlockDev() {
  if (!DEMO_ALLOWED) return;
  ALL.dev = true;
  save();
  toast('Demo tools unlocked');
  render();
}

function readTimeInput(id) {
  const el = document.getElementById(id);
  if (!el || !el.value) return;
  const [h, m] = el.value.split(':').map(Number);
  if (Number.isFinite(h)) ALL.settings.reminderHour = h;
  if (Number.isFinite(m)) ALL.settings.reminderMinute = m;
}

async function allowReminders() {
  readTimeInput('rtime');
  ALL.settings.reminderOn = true;
  ALL.settings.reminderAsked = true;
  save();
  const perm = await requestReminderPermission();
  if (perm.native && !perm.granted) {
    toast('Notifications are off. You can allow them in iOS Settings.');
    ALL.settings.reminderOn = false;
    save();
  } else {
    const res = await applyReminder();
    toast(res.scheduled || !perm.native ? 'Reminder saved' : 'Could not schedule reminder');
  }
  go(pendingNotify ? 'intro' : S ? 'home' : 'meet');
  pendingNotify = false;
  notifyFrom = null;
}

function finishOnboarding() {
  const def = defaultReminder(S.track);
  if (!ALL.settings.reminderAsked) {
    ALL.settings.reminderHour = def.hour;
    ALL.settings.reminderMinute = def.minute;
    ALL.settings.reminderOn = true;
  }
  save();
}

function render() {
  const key = view + (L ? ':' + L.i : '');
  const moved = key !== lastKey;
  if (moved) {
    seed++;
    lastKey = key;
  }
  if (!S && !['meet', 'who', 'age', 'name'].includes(view)) view = 'meet';
  const fn = V[view] || V.home;
  app.innerHTML = fn();
  if (moved) {
    app.classList.remove('enter');
    void app.offsetWidth; // restart the fade
    app.classList.add('enter');
  }
  document.getElementById('t-test').hidden = !ALL.dev;
  const tabViews = ['home', 'path', 'phrases', 'league', 'test', 'streak'];
  const showTabs = tabViews.includes(view);
  tabs.style.display = showTabs ? '' : 'none';
  document.body.classList.toggle('tabs-on', showTabs);
  const extra = app.querySelector('.ctabar') ? 150 : app.querySelector('.cta') ? 90 : 0;
  app.style.paddingBottom = `calc(${(showTabs ? 112 : 24) + extra}px + env(safe-area-inset-bottom))`;
  const tabOn = view === 'streak' ? 'home' : view === 'test' ? 'test' : view;
  for (const b of tabs.querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === tabOn);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const a = b.dataset.act;
  const v = b.dataset.v;
  if (a === 'tab' || a === 'go') go(v);
  else if (a === 'ob') {
    OB = { track: null, age: '', name: '' };
    obFrom = view;
    go(v);
  } else if (a === 'obtrack') {
    OB.track = v;
    OB.age = '';
    go('age');
  } else if (a === 'obage') {
    OB.age = v;
    render();
    setTimeout(() => {
      go('name');
      const i = document.getElementById('nm');
      if (i) i.focus();
    }, 250);
  } else if (a === 'obback') {
    view = view === 'name' ? 'age' : view === 'age' ? 'who' : S ? (obFrom === 'settings' ? 'settings' : 'learners') : 'meet';
    render();
  } else if (a === 'obname') {
    const nm = (OB.name || '').trim();
    if (!nm) return;
    const p = Object.assign(freshProfile(), { name: nm, age: OB.age, track: OB.track, startDay: todayOf(ALL) });
    ALL.profiles.push(p);
    S = p;
    finishOnboarding();
    OB = null;
    pendingNotify = true;
    go('hello');
  } else if (a === 'switch') {
    S = ALL.profiles.find((p) => p.id === v) || S;
    save();
    applyReminder();
    go('home');
    toast('Now learning: ' + S.name);
  } else if (a === 'settings') gated('settings');
  else if (a === 'feedbackgate') gated('feedback');
  else if (a === 'skipnotify') {
    ALL.settings.reminderOn = false;
    ALL.settings.reminderAsked = true;
    pendingNotify = false;
    notifyFrom = null;
    save();
    cancelDailyReminder();
    go(S ? 'home' : 'meet');
  } else if (a === 'allownotif') allowReminders();
  else if (a === 'remindask') {
    notifyFrom = 'done';
    pendingNotify = false;
    go('notify');
  }
  else if (a === 'notif') go(cur().doneToday ? 'home' : 'intro');
  else if (a === 'start') startLesson();
  else if (a === 'replay') startLesson(Number(v));
  else if (a === 'play') play(v, false);
  else if (a === 'slow') play(v, true);
  else if (a === 'said') {
    L.taps = Math.min(L.needTaps, L.taps + 1);
    render();
  } else if (a === 'build') {
    L.built.push(Number(v));
    render();
  } else if (a === 'unbuild') {
    L.built.splice(Number(v), 1);
    render();
  } else if (a === 'check') {
    const st = L.steps[L.i];
    L.checked = L.built.map((ti) => st.tiles[ti]).join(' ').toLowerCase() === words(sayOf(st.id)).join(' ').toLowerCase();
    if (L.checked) L.score++;
    render();
  } else if (a === 'pick') {
    L.pick = v;
    if (v === L.steps[L.i].id) L.score++;
    render();
  } else if (a === 'next') {
    if (L.i < L.steps.length - 1) {
      L.i++;
      L.taps = 0;
      L.pick = null;
      L.built = [];
      L.checked = null;
      render();
      window.scrollTo(0, 0);
    } else {
      const beforeLessons = S.lessons[S.track] || 0;
      lastResult = completeLesson();
      if (!ALL.settings.reminderOn && !ALL.settings.reminderNudged && !L.practice) {
        lastResult.askReminder = true;
        ALL.settings.reminderNudged = true;
        save();
      }
      applyReminder();
      const justFinished = !L.practice && !L.review && beforeLessons < LESSONS[S.track].length && (S.lessons[S.track] || 0) >= LESSONS[S.track].length;
      if (justFinished && !S.pathCelebrate) {
        S.pathCelebrate = true;
        save();
        go('course');
      } else go('done');
    }
  } else if (a === 'quit') {
    L = null;
    go('home');
  } else if (a === 'skip') {
    ALL.offset += Number(v);
    save();
    toast('Skipped ' + daysWord(v));
    render();
  } else if (a === 'reset') {
    askConfirm({
      title: 'Start again?',
      body: 'This removes every learner on this iPhone.',
      ok: 'Remove everyone',
      danger: true,
      img: 'tears',
      run: () => {
        ALL = emptyAll();
        S = null;
        save();
        go('meet');
      },
    });
  } else if (a === 'unrec') saveRec(v, { audio: null, mime: null }).then(render);
  else if (a === 'script') {
    const txt =
      'Bagha recording script\nSay each phrase once, clearly, the way your family says it. Leave a second of quiet before and after.\n\n' +
      Object.keys(PH)
        .map((id, i) => i + 1 + '. ' + PH[id].en + ' (' + PH[id].when + ')\n   Say: ' + romOf(id))
        .join('\n');
    navigator.clipboard.writeText(txt).then(
      () => toast('Script copied'),
      () => toast('Copy did not work here')
    );
  } else if (a === 'star') {
    FB.stars = Number(v);
    render();
  } else if (a === 'sendfb' || a === 'copyfb') {
    const ta = document.getElementById('fbt');
    if (ta) FB.text = ta.value;
    if (a === 'copyfb') {
      navigator.clipboard.writeText(feedbackMessage()).then(
        () => toast('Copied. Paste it in a message.'),
        () => toast('Couldn’t copy on this phone')
      );
    } else {
      if (Date.now() < gate.until) sendWhatsApp();
      else gated('feedback');
    }
  } else if (a === 'togglerem') {
    ALL.settings.reminderOn = !ALL.settings.reminderOn;
    ALL.settings.reminderAsked = true;
    save();
    if (ALL.settings.reminderOn) {
      requestReminderPermission().then((perm) => {
        if (perm.native && !perm.granted) {
          ALL.settings.reminderOn = false;
          save();
          render();
          toast('Notifications are off for Bagha. Turn them on in iOS Settings.');
        } else applyReminder();
      });
    } else cancelDailyReminder();
    render();
  } else if (a === 'togglesound') {
    ALL.settings.sound = ALL.settings.sound === false;
    save();
    render();
  } else if (a === 'editlearner') {
    editId = v;
    go('editLearner');
  } else if (a === 'savename') {
    const p = ALL.profiles.find((x) => x.id === editId);
    const el = document.getElementById('enm');
    if (p && el && el.value.trim()) {
      p.name = el.value.trim();
      save();
      toast('Saved');
      render();
    }
  } else if (a === 'setage') {
    const p = ALL.profiles.find((x) => x.id === editId);
    if (p) {
      p.age = v;
      save();
      render();
    }
  } else if (a === 'settrack') {
    const p = ALL.profiles.find((x) => x.id === editId);
    if (p) {
      p.track = v;
      // Age bands differ per track; clear an age that does not belong to the new one.
      if (!(AGES[v] || []).includes(p.age)) p.age = '';
      if (p === S) S = p;
      save();
      render();
    }
  } else if (a === 'resetone') {
    const p = ALL.profiles.find((x) => x.id === editId);
    askConfirm({
      title: 'Reset ' + (p ? p.name : 'this learner') + '?',
      body: 'Streak, happiness and lessons for this person go back to the start. Their name stays.',
      ok: 'Reset progress',
      danger: true,
      img: 'sad',
      run: () => {
        const curP = ALL.profiles.find((x) => x.id === editId);
        if (!curP) return;
        Object.assign(curP, freshProfile(), { id: curP.id, name: curP.name, age: curP.age, track: curP.track });
        if (S && S.id === curP.id) S = curP;
        save();
        go('editLearner');
        toast('Progress reset');
      },
    });
  } else if (a === 'deleteone') {
    const p = ALL.profiles.find((x) => x.id === editId);
    askConfirm({
      title: 'Delete ' + (p ? p.name : 'this learner') + '?',
      body: 'Their Bagha, streak and lessons will be removed from this iPhone.',
      ok: 'Delete',
      danger: true,
      img: 'tears',
      run: () => {
        ALL.profiles = ALL.profiles.filter((x) => x.id !== editId);
        if (S && S.id === editId) S = ALL.profiles[0] || null;
        save();
        if (!S) go('meet');
        else go('settings');
      },
    });
  } else if (a === 'gatekey') {
    if (v === '⌫') gate.typed = gate.typed.slice(0, -1);
    else if (v === 'OK') {
      if (Number(gate.typed) === gate.a * gate.b) {
        gate.until = Date.now() + 5 * 60 * 1000;
        // Open the next screen only. WhatsApp opens when the grown-up taps Send,
        // never straight after the gate with an empty message.
        go(gate.next || 'settings');
      } else {
        newGateSum();
        toast('Not quite. Ask a grown-up.');
        render();
      }
    } else if (gate.typed.length < 3) gate.typed += v;
    if (v !== 'OK') render();
  } else if (a === 'confirmyes') {
    const run = confirmDlg && confirmDlg.run;
    confirmDlg = null;
    if (run) run();
  } else if (a === 'confirmno') {
    const back = (confirmDlg && confirmDlg.back) || 'settings';
    confirmDlg = null;
    go(back);
  } else if (a === 'pettap') {
    // Children tap Bagha a lot. It only makes him wiggle; hidden tools are
    // unlocked from About, which sits behind the grown-up gate.
    wiggle = true;
    seed++;
    render();
    wiggle = false;
  } else if (a === 'abouttap') {
    petTaps = petTaps.filter((t) => Date.now() - t < 4000);
    petTaps.push(Date.now());
    if (petTaps.length >= 5) {
      petTaps = [];
      unlockDev();
    }
  } else if (a === 'hiddev') {
    ALL.dev = false;
    save();
    go('home');
  } else if (a === 'finishpath') {
    S.lessons[S.track] = LESSONS[S.track].length;
    S.pathCelebrate = false;
    save();
    go('course');
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'fbt') FB.text = e.target.value;
  if (e.target.id === 'nm') {
    OB.name = e.target.value;
    const n = e.target.value.trim();
    const hi = document.getElementById('hi');
    const goBtn = document.getElementById('nmgo');
    if (hi) hi.textContent = n ? 'Hi ' + n + '!' : 'Hi there!';
    if (goBtn) goBtn.disabled = !n;
  }
  if (e.target.id === 'stime' || e.target.id === 'rtime') {
    readTimeInput(e.target.id);
    save();
    if (e.target.id === 'stime' && ALL.settings.reminderOn) applyReminder();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'nm') document.getElementById('nmgo').click();
});

document.addEventListener('change', (e) => {
  const f = e.target.closest('[data-file]');
  if (f) {
    readFile(f.dataset.file, e.target.files[0]);
    return;
  }
  const r = e.target.closest('[data-rom]');
  if (r) {
    const val = r.value.trim();
    saveRec(r.dataset.rom, { rom: val && PH[r.dataset.rom] && val !== PH[r.dataset.rom].rom ? val : val || null }).then(() =>
      toast('Spelling saved')
    );
  }
});

function exposeTest() {
  if (!DEMO_ALLOWED) return;
  const q = new URLSearchParams(location.search);
  if (q.has('e2e') || storage.getItem('bagha-e2e')) {
    window.__bagha = {
      go: (v) => go(v),
      startLesson,
      setDev: (on) => {
        ALL.dev = !!on;
        save();
        render();
      },
      getState: () => ({ ALL, S, view, L }),
      setState: (next) => {
        if (next.ALL) ALL = next.ALL;
        if (next.S) S = next.S;
        if (next.view) view = next.view;
        save();
        render();
      },
      seedFamily,
      render,
    };
  }
}

function seedFamily() {
  const y = Object.assign(freshProfile(), {
    id: 'p-yusuf',
    name: 'Yusuf',
    age: '7–8',
    track: 'kids',
    lastDone: todayOf(ALL) - 1,
    streak: 3,
    best: 5,
    happy: 82,
    shields: 1,
    done: [todayOf(ALL) - 3, todayOf(ALL) - 2, todayOf(ALL) - 1],
    scores: [{ d: todayOf(ALL) - 1, t: 'Saying hello', sc: 3, of: 4 }],
    lessons: { kids: 2, adults: 0 },
  });
  const sam = Object.assign(freshProfile(), {
    id: 'p-sam',
    name: 'Sam',
    age: '25–34',
    track: 'adults',
    lastDone: todayOf(ALL),
    streak: 1,
    best: 1,
    happy: 88,
    shields: 1,
    done: [todayOf(ALL)],
    scores: [{ d: todayOf(ALL), t: 'Meeting the in-laws', sc: 4, of: 4 }],
    lessons: { kids: 0, adults: 1 },
  });
  ALL.profiles = [y, sam];
  ALL.active = y.id;
  ALL.settings.reminderAsked = true;
  S = y;
  save();
  go('home');
}

// Called when the app comes back to the foreground. The day may have changed
// overnight, so refresh calm screens (never mid-lesson) and rebuild reminders.
export function resume() {
  if (S && ['home', 'path', 'phrases', 'league', 'streak'].includes(view)) render();
  reminderPermission().then((p) => {
    if (p.granted && ALL.settings.reminderOn) applyReminder();
  });
}

export function boot() {
  exposeTest();
  const q = new URLSearchParams(location.search);
  if (!DEMO_ALLOWED && ALL.dev) {
    ALL.dev = false;
    ALL.offset = 0;
    save();
  }
  if (DEMO_ALLOWED && q.get('dev') === '1') {
    ALL.dev = true;
    save();
  }
  render();
  reminderPermission().then((p) => {
    if (p.granted && ALL.settings.reminderOn) applyReminder();
  });
  onNotificationTap(() => {
    if (S) go(cur().doneToday ? 'home' : 'intro');
  });
}
