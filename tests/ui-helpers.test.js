import { describe, expect, it } from 'vitest';
import { audioFailMessage, keepLastWord } from '../src/util.js';
import { emptyAll, loadAll, saveAll } from '../src/state.js';
import { LS_KEY } from '../src/util.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

describe('audioFailMessage', () => {
  it('stays quiet when a clip is interrupted by another tap', () => {
    expect(audioFailMessage(new DOMException('x', 'AbortError'))).toBe('');
  });
  it('asks for another tap when autoplay is blocked', () => {
    expect(audioFailMessage(new DOMException('x', 'NotAllowedError'))).toBe('Tap again to play');
  });
  it('explains when the clip cannot play at all', () => {
    expect(audioFailMessage(new DOMException('x', 'NotSupportedError'))).toBe('This clip will not play here');
    expect(audioFailMessage(null)).toBe('This clip will not play here');
    expect(audioFailMessage(new TypeError('Audio is not a constructor'))).toBe('This clip will not play here');
  });
});

describe('keepLastWord', () => {
  it('glues a trailing emoji to the word before it', () => {
    expect(keepLastWord('Keep your 3-day streak, Yusuf! 🔥')).toBe('Keep your 3-day streak, Yusuf!&nbsp;🔥');
  });
  it('escapes HTML and leaves one-word text alone', () => {
    expect(keepLastWord('<b>Hi</b>')).toBe('&lt;b&gt;Hi&lt;/b&gt;');
    expect(keepLastWord('Tom & <Jo>')).toBe('Tom &amp;&nbsp;&lt;Jo&gt;');
  });
});

describe('saveAll', () => {
  it('round-trips progress and reports success', () => {
    const s = memory();
    const all = emptyAll();
    all.profiles.push({ id: 'p1', name: 'Yusuf', streak: 4, lessons: { kids: 2, adults: 0 }, done: [1, 2], scores: [] });
    expect(saveAll(s, all)).toBe(true);
    const back = loadAll(s);
    expect(back.profiles[0].name).toBe('Yusuf');
    expect(back.profiles[0].streak).toBe(4);
  });
  it('reports failure instead of throwing when storage is full', () => {
    const full = { getItem: () => null, setItem: () => { throw new DOMException('full', 'QuotaExceededError'); } };
    expect(saveAll(full, emptyAll())).toBe(false);
  });
  it('falls back to a fresh start when saved data is corrupt', () => {
    const s = memory();
    s.setItem(LS_KEY, '{not json');
    expect(loadAll(s).profiles).toEqual([]);
  });
});
