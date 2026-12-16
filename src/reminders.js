// Plans Bagha's local reminders for the coming days.
//
// Instead of one repeating notification with fixed text (which goes stale and
// still fires on days the lesson is already done), we schedule one-shot
// reminders for each upcoming day. Each one's copy matches how Bagha will feel
// on that day if nothing changes. The plan is rebuilt whenever the app opens or
// a lesson finishes, so finished days drop out.
//
// To avoid nagging, reminders run daily for the first week of absence, then
// once more at 10 and 14 days, then stop until the learner comes back.

import { daysWord, streakWord } from './util.js';

export const REMINDER_BASE_ID = 1001;
export const REMINDER_MAX = 20;
const KEEP_MISSED = (m) => m <= 7 || m === 10 || m === 14;

// Copy for a learner who will have missed `missed` days by the reminder day.
export function reminderCopy({ name, missed, happy, streak, next }) {
  const n = name || 'you';
  if (missed >= 4 || happy < 25) {
    return { title: 'Bagha is crying 😢', body: `He hasn’t seen ${n} for ${daysWord(missed)}. Just 3 minutes would cheer him up.` };
  }
  if (missed >= 2 || happy < 45) {
    return { title: `Bagha misses you, ${n}`, body: `It’s been ${daysWord(missed)}. Come and say hello?` };
  }
  if (streak >= 2) {
    return { title: `Keep your ${streakWord(streak)}, ${n}! 🔥`, body: `Bagha’s waiting for today’s lesson${next ? ': ' + next : '.'}` };
  }
  return { title: `Bagha’s ready for you, ${n}!`, body: `Today: ${next || 'a quick review'}. Just 3 minutes.` };
}

/**
 * @param {object} o
 * @param {object} o.profile   learner (lastDone, startDay, happy, streak, shields, name)
 * @param {number} o.today     day number (days since epoch, local calendar)
 * @param {Date}   o.now       current time
 * @param {number} o.hour
 * @param {number} o.minute
 * @param {string} [o.next]    title of the next lesson, if any
 * @returns {{id:number, at:Date, title:string, body:string, missed:number}[]}
 */
export function planReminders({ profile, today, now, hour, minute, next }) {
  const P = profile;
  if (!P) return [];
  const base = P.lastDone != null ? P.lastDone : P.startDay != null ? P.startDay - 1 : today - 1;
  const out = [];
  for (let i = 0; i < 30 && out.length < REMINDER_MAX; i++) {
    const day = today + i;
    if (day <= P.lastDone) continue; // lesson already done that day
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute, 0, 0);
    if (at <= now) continue;
    const missed = Math.max(0, day - base - 1);
    if (!KEEP_MISSED(missed)) {
      if (missed > 14) break;
      continue;
    }
    const happy = Math.max(5, Math.min(100, (P.happy ?? 70) - 15 * missed));
    const alive = P.lastDone != null && (missed === 0 || (missed === 1 && (P.shields || 0) > 0));
    const copy = reminderCopy({ name: P.name, missed, happy, streak: alive ? P.streak || 0 : 0, next });
    out.push({ id: REMINDER_BASE_ID + out.length, at, missed, ...copy });
  }
  return out;
}
