# Adding Bagha content

Bagha only teaches phrases a native speaker has given us. **Do not invent Sylheti, English translations, or “close enough” spellings.** If a word is missing, leave it out until family record it.

The app is a local iOS build. New units ship in a new TestFlight build — they are not downloaded from the web.

## Files

| File | What it is |
| --- | --- |
| `src/content/phrases.js` | Every teachable phrase: English, when you’d say it, draft romanisation, kids or grown-up track |
| `src/content/units.js` | The path: units, daily lessons, and end-of-unit conversations |
| `src/content/recordings.js` | Bundled `audio/*.mp3` paths and family spelling overrides (`rom`) |
| `public/audio/{id}.mp3` | Native-speaker clips, same id as the phrase (`k1`, `a9`, …) |
| `public/img/` | Bagha art. Do not replace unless you have new drawings |

Progress is stored on the phone as `bagha-v6`. Keep existing phrase **ids** stable so learners do not lose their place.

## Phrase shape

```js
k1: {
  track: 'kids',          // or 'adults'
  en: 'Hi! What’s new?',  // English the learner sees
  when: 'Greeting anyone',
  rom: 'Kita khobor?',    // draft spelling; Studio / recordings.js can override
}
```

Ids are `k` + number (kids) or `a` + number (grown-ups). Never reuse an id for a different phrase.

`…` in a phrase becomes the learner’s name in lessons (`Amar nam Yusuf`).

## Adding a phrase (native speaker required)

1. Agree English, situation (`when`), and how the family actually says it.
2. Add the entry to `phrases.js`.
3. Record one clear take (about 1 second of quiet before and after, under ~10 seconds).
4. Save as `public/audio/{id}.mp3`.
5. Add to `recordings.js`:

```js
k21: { audio: 'audio/k21.mp3', mime: 'audio/mpeg', rom: 'Family spelling if it differs from the draft' }
```

6. Put the id into a lesson in `units.js` (see below).
7. Run `npm test` and play the clip in the app.

Studio in Settings is for **this iPhone only**. Clips added there are not in the git repo. To ship a recording to everyone, put the mp3 in `public/audio/` and list it in `recordings.js`.

## Adding a unit

A unit is a titled group of lessons. The last item is usually a `chat` that recycles phrases already taught.

```js
{
  t: 'Hello!',
  items: [
    { t: 'Saying hello', ids: ['k1', 'k2', 'k3', 'k4'] },
    chat('Say hello to Nani', 'Nani', [
      ['them', 'k1'],
      ['you', 'k2'],
    ]),
  ],
}
```

- `ids` must already exist in `phrases.js`.
- Conversations: `them` is heard, `you` is a multiple-choice reply.
- One new lesson unlocks per day. Do not make a lesson huge; young children already get fewer quiz questions from the same list.
- After the last lesson the app shows a course-complete screen and switches to **review**. It does not silently restart at lesson 1.

## Spellings

`phrases.js` `rom` is a draft. If Studio or `recordings.js` sets `rom`, that version is what learners see. **The app never labels a spelling as “draft” on the learner screens.**

## Leftovers on purpose

| Id | Status |
| --- | --- |
| `a18` | Family spelling `Amar bari` is saved in `recordings.js`. There is **no** phrase entry and **no** audio. It is not in lessons or the phrasebook until a native speaker adds English + a recording. |
| `a3`, `a13` | Skipped numbers. Do not invent phrases to fill the gap. |

## Tracks and age

- **Kids** and **grown-ups** are separate paths (`UNITS.kids`, `UNITS.adults`).
- Age is used only to shorten the quiz (very young children: fewer questions and fewer “I said it” taps). It does not invent easier words.

## Checklist before a TestFlight build

- [ ] Every new id has English, `when`, `rom`, a lesson slot, and an mp3
- [ ] `npm test` passes
- [ ] You listened to each new clip on a phone
- [ ] You did not copy phrases from a translator or an AI
