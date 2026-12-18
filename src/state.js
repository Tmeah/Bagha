import { PH } from './content/phrases.js';
import { LESSONS } from './content/units.js';
import { BUNDLED_REC } from './content/recordings.js';
import { COLORS, LS_KEY, REC_KEY, daysWord, defaultReminder } from './util.js';

export function freshProfile() {
  return {
    id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4),
    name: '',
    age: '',
    track: 'kids',
    lastDone: null,
    streak: 0,
    best: 0,
    happy: 70,
    shields: 1,
    done: [],
    scores: [],
    lessons: { kids: 0, adults: 0 },
    pathCelebrate: false,
  };
}

export function defaultSettings(track) {
  const t = defaultReminder(track || 'kids');
  return {
    reminderOn: true,
    reminderHour: t.hour,
    reminderMinute: t.minute,
    sound: true,
    reminderAsked: false,
  };
}

export function emptyAll() {
  return { offset: 0, active: null, profiles: [], settings: defaultSettings('kids'), dev: false };
}

export function migrateAll(raw) {
  const base = emptyAll();
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.profiles)) return base;
  const settings = Object.assign(defaultSettings('kids'), raw.settings || {});
  const profiles = raw.profiles.map((p) => Object.assign(freshProfile(), p, {
    lessons: Object.assign({ kids: 0, adults: 0 }, p.lessons || {}),
    done: Array.isArray(p.done) ? p.done : [],
    scores: Array.isArray(p.scores) ? p.scores : [],
  }));
  return Object.assign(base, raw, { profiles, settings, dev: !!raw.dev });
}

export function loadAll(storage) {
  try {
    const v = JSON.parse(storage.getItem(LS_KEY));
    return migrateAll(v);
  } catch {
    return emptyAll();
  }
}

// Returns false when the write failed (storage full or unavailable).
export function saveAll(storage, all) {
  try {
    storage.setItem(LS_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}

export function loadLocalRec(storage) {
  try {
    const v = JSON.parse(storage.getItem(REC_KEY));
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

export function mergeRec(local) {
  return Object.assign({}, BUNDLED_REC, local || {});
}

export function realDay() {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
}

export function todayOf(all) {
  return realDay() + (all.offset || 0);
}

export function dayName(n) {
  return new Date(n * 864e5).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

export function dow(n) {
  return ['T', 'F', 'S', 'S', 'M', 'T', 'W'][(((n % 7) + 7) % 7)];
}

export function curOf(all, profile) {
  const Q = profile;
  const t = todayOf(all);
  const base = Q.lastDone != null ? Q.lastDone : Q.startDay != null ? Q.startDay - 1 : null;
  const gap = base == null ? null : t - base;
  const missed = gap == null ? 0 : Math.max(0, gap - 1);
  const happy = Math.max(5, Math.min(100, Q.happy - 15 * missed));
  const streak = gap === 0 || gap === 1 || (gap === 2 && Q.shields > 0) ? Q.streak : 0;
  return { t, gap, missed, happy, streak: Q.lastDone == null ? 0 : streak, doneToday: Q.lastDone === t };
}

export function moodName(h) {
  return h < 25 ? 'Very sad' : h < 45 ? 'Sad' : h < 70 ? 'Okay' : h < 90 ? 'Happy' : 'Overjoyed';
}

export function moodColor(h) {
  return h < 25 ? '#8AA0B8' : h < 45 ? '#F28C28' : h < 70 ? '#FFC845' : '#2E8A62';
}

export function moodOf(c, profile) {
  const Q = profile;
  const hr = new Date().getHours();
  const night = hr >= 21 || hr < 6;
  if (c.doneToday && night) return { img: 'sleepy', t: 'Shh, Bagha is asleep', m: 'Lesson done. He’ll be up for tomorrow’s.' };
  if (c.doneToday && c.happy >= 90) return { img: 'cheer', t: 'Bagha is over the moon!', m: 'You learned today. Look at him go!' };
  if (c.doneToday) return { img: 'happy', t: 'Bagha is happy', m: 'Lesson done. See you tomorrow!' };
  if (c.missed >= 4 || c.happy < 25) {
    return { img: 'tears', t: 'Bagha is sad', m: 'No lesson for ' + daysWord(c.missed) + '. A quick one will cheer him up.' };
  }
  if (c.missed >= 2 || c.happy < 45) {
    return { img: 'sad', t: 'Bagha misses you', m: 'He hasn’t seen you for ' + daysWord(c.missed) + '.' };
  }
  if (Q.lastDone == null && c.missed === 0) return { img: 'ready', t: 'Bagha is ready', m: 'Do your first lesson to make him happy.' };
  return { img: 'waiting', t: 'Bagha is waiting', m: 'Today’s lesson will make him smile.' };
}

export function lessonNoOf(all, profile) {
  const Q = profile;
  return Math.max(0, (Q.lessons[Q.track] || 0) - (curOf(all, Q).doneToday ? 1 : 0));
}

export function pathDoneOf(profile) {
  const ls = LESSONS[profile.track] || [];
  return (profile.lessons[profile.track] || 0) >= ls.length;
}

export function nextLessonOf(all, profile) {
  const ls = LESSONS[profile.track] || [];
  const n = lessonNoOf(all, profile);
  if (n >= ls.length) return null;
  return ls[n];
}

export function learnedIdsOf(profile) {
  const ls = LESSONS[profile.track] || [];
  const doneN = Math.min(profile.lessons[profile.track] || 0, ls.length);
  const ids = [];
  const seen = new Set();
  for (let i = 0; i < doneN; i++) {
    for (const id of ls[i].ids || []) {
      if (PH[id] && !seen.has(id)) {
        seen.add(id);
        ids.push(id);
      }
    }
  }
  return ids;
}

export function colorOf(all, p) {
  return COLORS[Math.max(0, all.profiles.indexOf(p)) % COLORS.length];
}

export function xpOf(profile) {
  const lessons = (profile.lessons.kids || 0) + (profile.lessons.adults || 0);
  const days = (profile.done || []).length;
  return 40 * days + 80 * lessons + 10 * (profile.best || 0);
}

export { PH, LESSONS };
