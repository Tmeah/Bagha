import { describe, expect, it } from 'vitest';
import { planReminders, reminderCopy, REMINDER_BASE_ID, REMINDER_MAX } from '../src/reminders.js';

const TODAY = 20000;
const morning = new Date(2026, 11, 16, 9, 0); // 9am, before a 4pm reminder
const evening = new Date(2026, 11, 16, 18, 0); // 6pm, after a 4pm reminder
const learner = (o) => Object.assign({ name: 'Yusuf', happy: 70, streak: 0, shields: 1, lastDone: null, startDay: TODAY }, o);
const plan = (profile, now = morning) => planReminders({ profile, today: TODAY, now, hour: 16, minute: 0, next: 'Little chats' });

describe('planReminders', () => {
  it('does not remind on a day the lesson is already done', () => {
    const list = plan(learner({ lastDone: TODAY, streak: 3 }));
    expect(list[0].at.getDate()).toBe(17);
    expect(list.every((n) => n.at.getDate() !== 16 || n.at.getMonth() !== 11)).toBe(true);
  });

  it('includes today when the lesson is not done and the time is still ahead', () => {
    const list = plan(learner({ lastDone: TODAY - 1, streak: 2 }));
    expect(list[0].at.getDate()).toBe(16);
    expect(list[0].at.getHours()).toBe(16);
  });

  it('skips today when the reminder time has passed', () => {
    const list = plan(learner({ lastDone: TODAY - 1, streak: 2 }), evening);
    expect(list[0].at.getDate()).toBe(17);
  });

  it('protects the streak the day after a lesson', () => {
    const list = plan(learner({ lastDone: TODAY, streak: 4 }));
    expect(list[0].title).toContain('4-day streak');
    expect(list[0].body).toContain('Little chats');
  });

  it('copy gets sadder the longer the learner is away, then stops', () => {
    const list = plan(learner({ lastDone: TODAY, streak: 1 }));
    const missed = list.map((n) => n.missed);
    expect(missed.slice(0, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(missed).toContain(10);
    expect(missed).toContain(14);
    expect(missed).not.toContain(8);
    expect(Math.max(...missed)).toBe(14);
    expect(list.find((n) => n.missed === 2).title).toContain('misses you');
    expect(list.find((n) => n.missed === 5).title).toContain('crying');
  });

  it('uses unique ids in Bagha’s range and stays under the cap', () => {
    const list = plan(learner({ lastDone: TODAY }));
    const ids = list.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Math.min(...ids)).toBe(REMINDER_BASE_ID);
    expect(list.length).toBeLessThanOrEqual(REMINDER_MAX);
  });

  it('a brand-new learner gets a friendly first reminder', () => {
    const list = plan(learner({}));
    expect(list[0].missed).toBe(0);
    expect(list[0].title).toBe('Bagha’s ready for you, Yusuf!');
  });

  it('returns nothing without a learner', () => {
    expect(planReminders({ profile: null, today: TODAY, now: morning, hour: 16, minute: 0 })).toEqual([]);
  });
});

describe('reminderCopy', () => {
  it('uses singular day wording', () => {
    expect(reminderCopy({ name: 'Sam', missed: 0, happy: 80, streak: 0, next: '' }).body).toContain('a quick review');
  });
});
