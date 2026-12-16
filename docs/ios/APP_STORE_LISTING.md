# Bagha — App Store listing (draft)

Draft for Tausif to review. Nothing here has been submitted. Character counts are for App Store Connect limits.

## Identity

| Field | Draft | Notes |
| --- | --- | --- |
| Bundle ID | `com.tmeah.bagha` | Already in the project. |
| App name (≤30) | **Bagha: Learn Sylheti** (20) | Search weight is highest on the name. “Bagha” alone is fine if you prefer, but loses the keyword. |
| Subtitle (≤30) | **3-minute lessons for families** (29) | Alternative: `Daily Sylheti for UK families` (29). |
| Primary language | English (UK) | |
| Primary category | **Education** | |
| Secondary category | Reference (optional) | Do **not** opt into the Kids category (see below). |
| Price | Your call | No in-app purchases exist. |
| Age rating | **4+** | See questionnaire answers below. |
| Privacy policy URL | `https://tmeah.github.io/Bagha/privacy.html` | Works once GitHub Pages serves `docs/` (see “Hosting”). Must be live before you submit. |
| Support URL | `https://tmeah.github.io/Bagha/support.html` | Same. |
| Marketing URL | `https://tmeah.github.io/Bagha/` (optional) | |
| Copyright | `2026 Tausif Meah` | Or the legal entity on the developer account. |

## Promotional text (≤170)

> Bagha the tiger cub gets happier every day you practise. Three-minute Sylheti lessons with native-speaker audio, for children and grown-ups learning together.

(158 characters. Promotional text can be changed without a new build.)

## Description (≤4000)

> Learn Sylheti together, three minutes a day.
>
> Bagha is a tiger cub who loves helping your family learn Sylheti. Do a short lesson and he jumps for joy. Skip a few days and he starts to miss you. It’s a gentle, daily habit for children and grown-ups who want to talk with Nani, Dada, in-laws and family back home.
>
> MADE FOR FAMILIES
> • Separate paths for children and grown-ups, with everyday phrases for home, meals, bedtime, meeting the in-laws and phone calls.
> • Several learners on one iPhone, each with their own Bagha, streak and progress.
> • A friendly family league for everyone learning on the same iPhone.
>
> SHORT, REAL PRACTICE
> • Listen to every phrase recorded by a native Sylheti speaker, at normal speed or slowly.
> • Say it out loud, then test yourself with quick quizzes and sentence building.
> • Finish each unit with a pretend conversation, such as dinner at Nani’s or a phone call.
> • Younger children get shorter quizzes with the same phrases.
>
> KEEP THE HABIT
> • Daily streaks, streak shields and a happiness meter.
> • An optional daily reminder at a time you choose.
> • A phrasebook of everything you’ve learned, with audio.
> • After the last lesson, daily review keeps your streak going.
>
> PRIVATE BY DESIGN
> • No account, no adverts, no tracking, no analytics.
> • Progress stays on your iPhone. Lessons and audio work offline.
> • Settings and outside links sit behind a grown-up check.
>
> Every phrase in Bagha comes from a native speaker. We never use machine translation, so new units arrive in updates once they’ve been recorded.

Before submitting, check the claims against the build:

- “recorded by a native Sylheti speaker”: true for all 36 phrases if every clip in `public/audio/` is from a native speaker. Confirm.
- Content size today: children 20 phrases in 8 lessons (3 conversations), grown-ups 16 phrases in 6 lessons (2 conversations). The copy avoids naming numbers, so it stays true as units are added.

## Keywords (≤100, comma-separated, no spaces)

```
sylheti,bangla,bengali,sylhet,bangladeshi,heritage,language,learn,kids,family,phrases,nani,dadi
```

95 characters. Don’t repeat words already in the name or subtitle. `bangla`/`bengali` are search terms families use. The app teaches Sylheti, so the description never claims it teaches standard Bangla. If you think that is misleading, swap them for `london,uk,diaspora`.

## What’s New (first release)

> Hello from Bagha! Three-minute Sylheti lessons for families, with native-speaker audio, streaks and daily reminders.

## Age rating questionnaire (answers to give)

| Question | Answer |
| --- | --- |
| Violence, sexual content, profanity, horror, drugs, gambling, medical, mature themes | None |
| Contests | None |
| Unrestricted web access | **No**. The app has no browser. The only outside link opens WhatsApp. |
| User-generated content shared with others | **No**. Family studio clips stay on the device. |
| Messaging or chat with other users | **No** |
| Advertising | **No** |
| Parental controls / age assurance | No. The grown-up check is a parental gate, not a parental-controls feature. |
| Made for Kids | **No.** Do not choose the Kids category. |

Expected result: **4+**.

### Why not the Kids category

Kids-category apps may not link out of the app or to third-party services without strict rules, and Apple reviews them more strictly (guideline 1.3). Bagha opens WhatsApp for feedback, so it belongs in Education at 4+, with the grown-up gate kept in front of Settings, Family studio and WhatsApp. If you ever want the Kids category, remove the WhatsApp feedback (or swap it for an email form behind the gate) first.

## App privacy (“nutrition label”)

Answer **“No, we do not collect data from this app.”** That gives **Data Not Collected**.

Why that is accurate:

- No servers, analytics, crash reporting, ads or third-party SDKs that send data.
- Learner names and progress never leave the device (WKWebView local storage).
- WhatsApp feedback is sent by the user from WhatsApp, with content they can see. Apple doesn’t count data that goes straight from the user to a third party they choose, outside your servers, as collected by you. Keep it that way: never route feedback through a server of yours without updating these answers.

Matches `ios/App/App/PrivacyInfo.xcprivacy` (no tracking, no collected data types).

## Export compliance

`ITSAppUsesNonExemptEncryption = false` is already in Info.plist. Answer “No” to proprietary/non-exempt encryption.

## Hosting the privacy and support pages

The pages live in `docs/` (`index.html`, `privacy.html`, `support.html`). To publish them, a human turns on **GitHub Pages → Deploy from a branch → main → /docs** after this work is merged. The README says not to deploy Pages from feature branches, so nothing has been deployed. Before publishing:

1. Replace the `[support email — Tausif to add before publishing]` placeholders in `docs/privacy.html` and `docs/support.html`.
2. If the repo is private, check that your GitHub plan allows Pages on it, or host the same three files anywhere with stable HTTPS.
3. Put the final URLs into App Store Connect and update the table above.
