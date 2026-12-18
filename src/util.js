export const IMG = (n) => 'img/' + n + '.webp';

export const POOLS = {
  talk: ['talk', 't_talk1', 't_talk2', 't_talk4', 't_talk5'],
  happy: ['happy', 'p_smile1', 'p_smile2', 'cute', 'ready'],
  ready: ['ready', 'cute', 'p_smile2'],
  waiting: ['waiting', 'w_wait2', 'p_smile1'],
  cheer: ['cheer', 'c_squint'],
  sad: ['sad'],
  tears: ['tears'],
  back: ['back'],
  sleepy: ['sleepy'],
};

export const COLORS = ['#F28C28', '#0B7A55', '#7A4FD0', '#D2366E', '#1F6FB2', '#8A6A00'];

export const PRAISE = [
  'Yes! Bagha is proud of you.',
  'Brilliant!',
  'Bagha is doing a happy dance!',
  'Spot on!',
];

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);

export const daysWord = (n) => {
  const count = Number(n) || 0;
  return count + ' day' + (count === 1 ? '' : 's');
};

// "3-day streak" (adjective form); daysWord gives "3 days".
export const streakWord = (n) => (Number(n) || 0) + '-day streak';

export const oneOf =(list, seed = 0) => {
  if (!Array.isArray(list) || list.length === 0) return '';
  const i = ((seed % list.length) + list.length) % list.length;
  const v = list[i];
  return typeof v === 'string' ? v : String(v);
};

export const pickFace = (pool, seed, n) => {
  const p = POOLS[pool] || [pool];
  return p[(seed + (n || 0)) % p.length];
};

export const shuffle = (a) => a.slice().sort(() => Math.random() - 0.5);

export const words = (text) =>
  String(text)
    .replace(/[?!.,]/g, '')
    .split(/\s+/)
    .filter(Boolean);

export function agePlan(age, track) {
  if (track === 'kids' && (age === '3–4' || age === '5–6')) {
    return { sayTaps: 1, quizLimit: 2, includeBuild: false, includePickrom: false };
  }
  if (track === 'kids' && (age === '7–8' || age === '9–10')) {
    return { sayTaps: 2, quizLimit: 4, includeBuild: false, includePickrom: false };
  }
  if (track === 'kids') {
    return { sayTaps: 3, quizLimit: 4, includeBuild: true, includePickrom: true };
  }
  return { sayTaps: 2, quizLimit: 4, includeBuild: true, includePickrom: true };
}

export function defaultReminder(track) {
  return track === 'adults'
    ? { hour: 19, minute: 0, label: 'Evening, 7pm' }
    : { hour: 16, minute: 0, label: 'After school, 4pm' };
}

export function formatTime(hour, minute) {
  const h = ((Number(hour) % 24) + 24) % 24;
  const m = Number(minute) || 0;
  const suffix = h >= 12 ? 'pm' : 'am';
  const hr = h % 12 || 12;
  return m ? `${hr}:${String(m).padStart(2, '0')}${suffix}` : `${hr}${suffix}`;
}

export function reminderLabel(settings, track) {
  if (!settings || settings.reminderOn === false) return 'Off';
  const def = defaultReminder(track);
  const hour = settings.reminderHour ?? def.hour;
  const minute = settings.reminderMinute ?? def.minute;
  return formatTime(hour, minute);
}

export const APP_VERSION = '1.0.0';
export const BUNDLE_ID = 'com.tmeah.bagha';
export const LS_KEY = 'bagha-v6';
export const REC_KEY = 'bagha-rec-v1';

// What to tell the learner when a clip fails to play. Returns '' when nothing
// should be shown (the clip was simply interrupted by another tap).
export function audioFailMessage(err) {
  const name = err && err.name;
  if (name === 'AbortError') return '';
  if (name === 'NotAllowedError') return 'Tap again to play';
  return 'This clip will not play here';
}

// Escape `s` and glue its last word (often an emoji) to the one before, so a
// lone "🔥" never wraps onto a line by itself. Returns HTML.
export function keepLastWord(s) {
  return esc(s).replace(/ (\S+)$/, '&nbsp;$1');
}
