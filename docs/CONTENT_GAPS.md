# Content gaps for Tausif to review

Found during the App Store polish pass on 16 Dec 2026. **No phrase, translation, spelling or audio was changed.** Every item needs a native speaker's decision. See CONTENT.md.

Current content: children 20 phrases (k1–k20) in 8 lessons (3 conversations); grown-ups 16 phrases (a1, a2, a4–a12, a14–a17, a19) in 6 lessons (2 conversations). Every phrase has a bundled mp3, and every phrase is used in at least one lesson.

## 1. Family spellings that differ from the draft (learners see the family version)

`recordings.js` overrides these. Please confirm the family spelling is right and that it matches what the clip says. If it is, consider copying it into `phrases.js` so there's one source of truth.

| Id | English | Draft (`phrases.js`) | Family (`recordings.js`, shown) | Why check |
| --- | --- | --- | --- | --- |
| k2 | All good! | Khobor bála | **Khoob bála** | Different words. Does the English “All good!” still fit the family spelling? |
| k18 | I love you | Ami tumare bala fai | **Ami tumare bala boshi** | Last word completely different. Confirm which the clip says. |
| k19 | Come here | Ao | **Onor ao** | Longer form. Fine if that's what's recorded. |
| a1 | How are you? (respectful) | Bála asoin ni? | **Afne bála asoin ni?** | k3 (children, “asking an elder”) still uses the shorter `Bála asoin ni?`. Is that intended? |
| a4 | Father-in-law | Xoxur | **Hor** | Different romanisation scheme (X vs H). |
| a5 | Mother-in-law | Xoṛi | **Hori** | Same as a4. |
| a15 | I speak a little Sylheti | Ami ektu ektu Sylheti mati | **Ami ektu Sylheti mati** | Repeated `ektu` dropped. |

## 2. Draft spellings nobody has confirmed yet

These 29 phrases show the **draft** `rom` from `phrases.js` because no family spelling exists. Please listen to each clip and confirm the spelling matches:

k1, k3, k4, k5, k6, k7, k8, k9, k10, k11, k12, k13, k14, k15, k16, k17, k20, a2, a6, a7, a8, a9, a10, a11, a12, a14, a16, a17, a19.

## 3. Romanisation consistency

- **á vs a**: `bála` (k2, k3, k4, a1) but `bala` (k18 `bala boshi`, a6 `bala kori`). Decide whether the accent is used everywhere or nowhere. The build-a-sentence quiz compares words exactly, so mixed spellings make the same word look different.
- **óise / bóri** (a11, a12) use ó. Is that the family convention?
- **X / Ṛ** in drafts (a4, a5) vs **H** in the family versions. Pick one scheme for future phrases.

## 4. Conversations test phrases that path never teaches

Grown-up conversations reuse **children's** phrases that the grown-up path never teaches before asking for them:

| Conversation | Uses | Phrase |
| --- | --- | --- |
| Nani on the phone (adults unit 1) | k4 | I'm fine, `Ami bála asi` |
| Nani on the phone | k6 | My name is…, `Amar nam…` |
| Nani on the phone | k7 | Goodbye (I’m off now), `Zayram gi` |
| Dinner with the in-laws (adults unit 2) | k13 | Rice, `Bat` |
| Dinner with the in-laws | k7 | Goodbye, `Zayram gi` |

A grown-up meets these for the first time as a multiple-choice answer. Options (native speaker to decide):

- (a) add them to a grown-up teaching lesson (rearranging existing ids is allowed by CONTENT.md),
- (b) give grown-ups their own phrases for these, if the respectful or adult form differs (e.g. is `Ami bála asi` right when answering an in-law?).

## 5. Audio to listen to on a phone

- **k6 “My name is…”**: the screen shows the learner's own name (`Amar nam Yusuf`), but the clip can't. Check what the clip says after `Amar nam` (a pause? a sample name?) and that it makes sense next to any name.
- **Slow playback**: the Slowly button plays at 0.7× speed. Check it sounds natural on iPhone for the longest clip (a6, 43KB).
- All 36 clips are 13–43KB, none empty or suspiciously long. Volume levels haven't been checked; listen for one that's much quieter.

## 6. Leftovers already documented in CONTENT.md (unchanged)

- **a18** `Amar bari`: family spelling with no English, no audio, no lesson. Still hidden.
- **a3, a13**: skipped ids. Do not fill.

## 7. Missing phrases families will likely want (ideas only, not written)

Not invented here. A native speaker should supply English, Sylheti and a recording before any of these exist:

- Grown-ups: **My husband** (only “My wife”, a19, exists), **Thank you**, **Please**, **Yes / No** for grown-ups, **See you soon**, **Where are you?** (phone calls).
- Children: **Mum's mum / Dad's dad** forms besides Nani and Dadi, **Good night**, **I'm thirsty** (only “Water”), **Thank you**, **Sorry**, counting to five.
- The app's own Sylheti: the lesson intro bubble says `Kita khobor, <name>?` (from k1) and the done-screen fallback uses `Kita khobor?`. If k1's spelling changes, update `src/app.js` too.

## 8. Store-listing claims that depend on content

- “Every phrase recorded by a native Sylheti speaker”: confirm for all 36 clips before you submit (docs/ios/APP_STORE_LISTING.md).
- Apple may judge 36 phrases / 14 lessons as thin (guideline 4.2). More native-speaker units would help most.
