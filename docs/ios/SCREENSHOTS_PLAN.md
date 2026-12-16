# Bagha — App Store screenshots plan

Bagha is iPhone-only (`TARGETED_DEVICE_FAMILY = 1`), so only iPhone screenshots are needed.

| Size | Pixels (portrait) | Required? |
| --- | --- | --- |
| 6.9" (iPhone 16/17 Pro Max) | 1320 × 2868 | **Yes.** App Store Connect scales these down for smaller iPhones. |
| 6.5" | 1284 × 2778 | Optional if 6.9" is supplied. |

## The set (in order)

Use the seeded family (Yusuf, child 7–8; Sam, grown-up) so names look real. Never show a real child’s name.

| # | Screen | How to reach it | Caption idea (overlay, ≤ ~30 chars) |
| --- | --- | --- | --- |
| 1 | Home with a happy Bagha and today’s lesson | Home after seeding | **Keep Bagha happy, 3 minutes a day** |
| 2 | Lesson: Listen card with Play / Slowly | Start lesson → first step | **Native-speaker audio** |
| 3 | Conversation with Nani | Path → a conversation step | **Practise real conversations** |
| 4 | Quiz (match / build) with the correct answer | Lesson quiz | **Quick quizzes that stick** |
| 5 | Done screen: streak, score, happiness | Finish a lesson | **Streaks and daily rewards** |
| 6 | Path | Path tab | **A path for kids and grown-ups** |
| 7 (optional) | Family league / Switch learner | League tab | **Everyone learns on one iPhone** |

Rules:

- Screens must show the real app. Captions and a coloured frame are fine; don’t show features that don’t exist.
- No status-bar clutter: use the simulator’s clean status bar (`xcrun simctl status_bar booted override --time 9:41 --batteryLevel 100 --cellularBars 4`).
- No “Demo” tab in shots. Use a `build:store` build, or hide Demo tools first.

## Getting the images

**Best (needs a Mac):** run the store build in the iPhone 16 Pro Max simulator, seed a family (or do real lessons), and use `⌘S` in Simulator. Simulator screenshots come out at exactly 1320 × 2868.

**Draft (any machine):** `scripts/store-screenshots.mjs` renders the web build at 440 × 956 @3x = 1320 × 2868 into `screenshots/appstore/` (gitignored). These are good for layout and caption planning. Use simulator shots for the final upload, because the Capacitor web view, safe areas and status bar can differ slightly on a real device.

```bash
npm run build
npm run screenshots:store      # BAGHA_BROWSER_CHANNEL=msedge if Playwright's Chromium isn't installed
```

## App preview video (optional)

A 15–30 s screen recording: open app → Bagha waves → one Listen step with audio → a correct quiz answer → done screen with happiness going up. Record in Simulator (`xcrun simctl io booted recordVideo`).
