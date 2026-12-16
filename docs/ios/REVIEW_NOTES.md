# Bagha — App Review notes (draft)

Paste the block below into App Store Connect → App Review Information → Notes. Sign-in required: **No**. No demo account is needed.

Build the submission with **`npm run build:store`** (not `npm run build`) before `npx cap sync ios`. The store build compiles out the hidden Demo tools and the e2e test hook. `.github/workflows/testflight.yml` currently runs `npm run build`. Change that step (or add a separate release workflow) before an App Store submission.

---

```
Bagha is a daily Sylheti language app for families. Sylheti is spoken in the Sylhet region of Bangladesh and by a large community in the UK. Lessons show Sylheti in Latin letters with audio recorded by a native speaker.

No sign-in. No account, ads, analytics, tracking or in-app purchases. All lessons, audio and fonts are bundled, and the app works fully offline.

HOW TO TRY IT
1. Tap "Let's make Bagha happy", choose A child or A grown-up, pick an age band, and type any name.
2. Choose "Set a reminder" (local notification permission) or "Look around first".
3. Start the lesson: Listen (tap Play / Slowly), Say it (speak aloud, then tap "I said it"), then a short quiz.
4. One new lesson unlocks per day. Bonus rounds, practice of past lessons (Path tab) and the Phrasebook are available any time. Each unit ends with a pretend conversation (for example "Say hello to Nani").

GROWN-UP CHECK
The gear icon (Settings) and Support > Send feedback ask a times-table question (for example 7 x 13 = 91) to keep young children out. The answer is shown as a sum on screen; any adult can pass it.

MICROPHONE
The app does not use the microphone. "Say it" steps are a self-report tap. There is no NSMicrophoneUsageDescription.

NOTIFICATIONS
Optional daily reminders are iOS local notifications scheduled on the device. No push server.

FAMILY STUDIO (Settings > Family studio)
Lets a grown-up replace a phrase's audio with a clip picked from the Files app, or adjust the spelling, for their own iPhone. Nothing is uploaded or shared.

FEEDBACK
Settings > Support > Send feedback opens WhatsApp (wa.me) with a pre-filled message the user can review. The user picks the chat to send it to. It sits behind the grown-up check. Copy is offered as an alternative.

AGE / CATEGORY
Rated 4+ in Education. It is not in the Kids category because of the WhatsApp link.
```

---

## Things a reviewer may question, and our answer

| Risk | Answer / mitigation |
| --- | --- |
| **4.2 Minimum functionality**: “just a web view” | Everything is bundled (no remote URL). Native local notifications, a multi-step lesson engine, quizzes, conversations, streaks, several learners, phrasebook. The content set is still small (36 phrases, 14 lessons). If it’s rejected as thin, the fix is more native-speaker units, not more features. |
| **2.3.1 Hidden features** | The normal build has hidden Demo tools (About → tap the version 5 times: time travel, reset everyone) for family testers. `npm run build:store` removes them. Use it for the submission. |
| **1.3 / Kids** | Not in the Kids category. Parental gate in front of Settings, Studio and WhatsApp. |
| **5.1.1 Privacy** | Privacy policy URL must be live (see APP_STORE_LISTING.md). In-app Privacy screen matches it. |
| **Support URL** | `docs/support.html` must be hosted and have a real contact email. |
| **WhatsApp not installed** | wa.me opens in Safari and offers WhatsApp or WhatsApp Web, so it isn’t a dead end. “Copy my feedback” also works. Test on a device without WhatsApp. |
| **Feedback has no recipient** | `wa.me/?text=` lets the user pick the chat. If you want feedback to reach you, add your WhatsApp business number (`wa.me/<number>?text=`) or switch to `mailto:`. Then update the privacy page (still not “collected” by the app, but say where it goes). |
