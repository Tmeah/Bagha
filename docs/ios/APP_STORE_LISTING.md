# Bagha — App Store listing

Final copy for App Store Connect. Character counts were measured (Unicode code points, as App Store Connect counts them) on 18 December 2026. Re-measure if you edit any field.

## Identity

| Field | Value | Length / limit |
| --- | --- | --- |
| Bundle ID | `com.tmeah.bagha` | — |
| App name | **Bagha: Learn Sylheti** | 20 / 30 |
| Subtitle | **3-minute lessons for families** | 29 / 30 |
| Primary language | English (UK) | — |
| Primary category | **Education** | — |
| Secondary category | Reference | Do **not** opt into the Kids category (see below). |
| Price | Free (or your choice) | No in-app purchases exist. |
| Age rating | **4+** | See questionnaire below. |
| Privacy policy URL | `https://tmeah.github.io/Bagha/privacy.html` | Must be live before you submit (see “Hosting”). |
| Support URL | `https://tmeah.github.io/Bagha/support.html` | Same. |
| Marketing URL (optional) | `https://tmeah.github.io/Bagha/` | |
| Support / contact email | `tausifmeah01@gmail.com` | Also on the support and privacy pages. |
| Copyright | `2026 Tausif Meah` | Or the legal entity on the developer account. |
| Devices | iPhone only (`TARGETED_DEVICE_FAMILY = 1`), iOS 15+ | — |

## Promotional text (≤170)

> Bagha the tiger cub gets happier every day you practise. Three-minute Sylheti lessons with native-speaker audio, for children and grown-ups learning together.

**158 / 170 characters.** Promotional text can be changed at any time without a new build.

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

1,538 / 4,000 characters. Claims checked against the build:

- “recorded by a native Sylheti speaker”: all 36 phrases have a bundled clip in `public/audio/` (Family studio shows “36 of 36 phrases recorded”). Confirm every clip is the native speaker’s before submitting.
- Content today: children 20 phrases in 8 lessons (3 conversations), grown-ups 16 phrases in 6 lessons (2 conversations). The copy names no numbers, so it stays true as units are added.
- “work offline”: verified by `npm run qa:layout`, which blocks every outside request and still runs every screen, lesson, font and image.

## Keywords (≤100, comma-separated, no spaces)

```
bangla,bengali,sylhet,bangladeshi,heritage,language,kids,children,phrases,nani,dadi,speak,talk,uk
```

**97 / 100 characters.** No word repeats the name or subtitle (Apple already indexes `bagha`, `learn`, `sylheti`, `lessons`, `families`). `bangla`/`bengali` are what families search for; the description only claims to teach Sylheti. If you think those two are misleading, swap them for `diaspora,london` (keep the total ≤100).

## What’s New (first release, ≤4000)

> Hello from Bagha! Three-minute Sylheti lessons for families, with native-speaker audio, streaks, a family league and gentle daily reminders. Works offline.

155 characters.

## Age rating questionnaire

Answers for the current App Store Connect questionnaire.

| Question | Answer |
| --- | --- |
| Parental controls | No (the grown-up check is a parental gate, not a parental-controls feature) |
| Age assurance | No |
| Unrestricted web access | **No.** There is no in-app browser. The only outside link (Support → Send feedback, behind the gate) hands off to WhatsApp. |
| User-generated content | **No.** Family studio clips and spellings stay on the device and are never shared. |
| Messaging and chat | **No** |
| Advertising | **No** |
| Violence (cartoon, realistic, graphic) | None |
| Sexual content or nudity | None |
| Profanity or crude humour | None |
| Horror / fear themes | None |
| Alcohol, tobacco or drug use | None |
| Mature or suggestive themes | None |
| Medical or treatment information | None |
| Health or wellness topics | None |
| Simulated gambling / contests / loot boxes | None |
| Guns or weapons | None |
| Made for Kids (Kids category) | **No** |

Expected result: **4+**.

### Why not the Kids category

Kids-category apps may not link out of the app or to third-party services without strict rules, and Apple reviews them more strictly (guideline 1.3). Bagha hands off to WhatsApp for feedback and checks a self-hosted update server, so it belongs in Education at 4+, with the grown-up gate kept in front of Settings, Family studio and WhatsApp. To move to the Kids category later, remove the WhatsApp feedback (or replace it with an email link behind the gate) and review the update check against guideline 1.3 first.

## App Privacy (“nutrition label”)

Answer **“No, we do not collect data from this app.”** The label then shows **Data Not Collected**.

Why that is accurate:

- No analytics, crash reporting, advertising or third-party SDKs that send data. No account.
- Learner names, progress, settings and Family studio clips never leave the device (WKWebView local storage).
- **Self-hosted update check:** on launch, `@capgo/capacitor-updater` asks `https://ota.baseerah.ai/update/bagha` whether a newer web bundle exists. The request carries the app version, iOS version, platform and a random install UUID that the plugin creates and keeps in the Keychain. It contains no personal data, no learner data and no Apple identifier (no IDFA or IDFV). `statsUrl` is empty, so no usage events are sent. Apple’s definition of “collect” excludes data that is used only to service the request in real time and not kept. **This answer stays true only while the OTA server does not log or store the install UUID or IP addresses.** Confirm that on the worker before you submit. If it does keep them, answer “Yes”, then choose Identifiers → Device ID, Not linked to the user, Not used for tracking, Purpose: App Functionality.
- WhatsApp feedback is sent by the user from WhatsApp, with content they can see. Data that goes straight from the user to a third party they choose, outside your servers, does not count as collected.

Tracking: **No.** `PrivacyInfo.xcprivacy` sets `NSPrivacyTracking = false`, with no tracking domains and no collected data types. It declares these required-reason APIs, which the updater uses only on the device:

| API category | Reason |
| --- | --- |
| UserDefaults | CA92.1 (the app’s own storage) |
| File timestamp | C617.1 (files inside the app container) |
| Disk space | E174.1 (check there is room before writing a bundle) |
| System boot time | 35F9.1 (measure elapsed time) |

## Export compliance

`ITSAppUsesNonExemptEncryption = false` is set in `ios/App/App/Info.plist`. Bagha only uses encryption built into iOS (HTTPS for the update check), which is exempt. App Store Connect won’t ask the question for builds with this key.

## Screenshots

The curated set is in `docs/app-store/screenshots/` (6.9″, 1320 × 2868). See `SCREENSHOTS_PLAN.md`.

## Hosting the privacy and support pages

The pages live in `docs/` (`index.html`, `privacy.html`, `support.html`, `style.css`, `img/`). They have no trackers, no external fonts and no scripts. Nothing has been deployed from this branch. To publish:

1. Merge this branch into `main`.
2. In the GitHub repo, go to **Settings → Pages → Deploy from a branch → `main` → `/docs`**. If the repo is private, check that your plan allows Pages, or host the same files on any stable HTTPS host.
3. Open the three URLs above in Safari on an iPhone and check that they load.
4. Put the final URLs into App Store Connect (App Information → Privacy Policy URL, and Version → Support URL).
