import { describe, expect, it } from 'vitest';
import { PH } from '../src/content/phrases.js';
import { LESSONS, UNITS } from '../src/content/units.js';
import { BUNDLED_REC, UNUSED_SPELLINGS } from '../src/content/recordings.js';
import { agePlan, daysWord, formatTime, oneOf, PRAISE } from '../src/util.js';
import {
  emptyAll,
  learnedIdsOf,
  migrateAll,
  nextLessonOf,
  pathDoneOf,
} from '../src/state.js';

describe('formatTime', () => {
  it('uses friendly 12-hour labels', () => {
    expect(formatTime(16, 0)).toBe('4pm');
    expect(formatTime(19, 0)).toBe('7pm');
    expect(formatTime(16, 30)).toBe('4:30pm');
  });
});

describe('daysWord', () => {
  it('uses singular for 1', () => {
    expect(daysWord(1)).toBe('1 day');
  });
  it('uses plural otherwise', () => {
    expect(daysWord(0)).toBe('0 days');
    expect(daysWord(2)).toBe('2 days');
  });
});

describe('praise copy', () => {
  it('returns one phrase, never a comma-joined list of all options', () => {
    for (let i = 0; i < PRAISE.length; i++) {
      const s = oneOf(PRAISE, i);
      expect(PRAISE).toContain(s);
      expect(s.includes(PRAISE.join(','))).toBe(false);
    }
    expect(oneOf(PRAISE, 0)).toBe('Yes! Bagha is proud of you.');
  });
});

describe('age plan', () => {
  it('gives younger kids fewer quiz questions and taps', () => {
    expect(agePlan('3–4', 'kids').quizLimit).toBe(2);
    expect(agePlan('3–4', 'kids').sayTaps).toBe(1);
    expect(agePlan('7–8', 'kids').quizLimit).toBe(4);
    expect(agePlan('25–34', 'adults').includeBuild).toBe(true);
  });
});

describe('path completion', () => {
  it('does not wrap back to lesson 1', () => {
    const all = emptyAll();
    const p = {
      track: 'kids',
      lessons: { kids: LESSONS.kids.length, adults: 0 },
      lastDone: null,
      done: [],
    };
    expect(pathDoneOf(p)).toBe(true);
    expect(nextLessonOf(all, p)).toBe(null);
  });

  it('keeps the next unlearned lesson while in progress', () => {
    const all = emptyAll();
    const p = {
      track: 'kids',
      lessons: { kids: 2, adults: 0 },
      lastDone: null,
      done: [],
    };
    expect(nextLessonOf(all, p).t).toBe(LESSONS.kids[2].t);
  });
});

describe('bagha-v6 compatibility', () => {
  it('fills missing settings without dropping profiles', () => {
    const migrated = migrateAll({
      offset: 0,
      active: 'p1',
      profiles: [{ id: 'p1', name: 'Yusuf', age: '7–8', track: 'kids', lessons: { kids: 1 } }],
    });
    expect(migrated.profiles[0].name).toBe('Yusuf');
    expect(migrated.profiles[0].age).toBe('7–8');
    expect(migrated.settings.reminderHour).toBe(16);
    expect(migrated.profiles[0].done).toEqual([]);
  });
});

describe('content integrity', () => {
  it('every unit id has a phrase', () => {
    for (const track of Object.keys(UNITS)) {
      for (const unit of UNITS[track]) {
        for (const item of unit.items) {
          for (const id of item.ids) {
            expect(PH[id], id).toBeTruthy();
          }
        }
      }
    }
  });

  it('keeps a18 as unused spelling, not a lesson phrase', () => {
    expect(UNUSED_SPELLINGS).toContain('a18');
    expect(PH.a18).toBeUndefined();
    expect(BUNDLED_REC.a18.rom).toBe('Amar bari');
    expect(BUNDLED_REC.a18.audio).toBeUndefined();
  });

  it('does not invent phrase entries without audio or copy', () => {
    expect(PH.a3).toBeUndefined();
    expect(PH.a13).toBeUndefined();
  });

  it('phrasebook only uses learned lesson ids', () => {
    const p = { track: 'kids', lessons: { kids: 1, adults: 0 } };
    expect(learnedIdsOf(p)).toEqual(['k1', 'k2', 'k3', 'k4']);
  });
});
