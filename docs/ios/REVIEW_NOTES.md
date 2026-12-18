# Bagha — App Review notes

Paste the block below into App Store Connect → App Review Information → Notes.

- Sign-in required: **No** (no demo account needed)
- Contact: Tausif Meah, `tausifmeah01@gmail.com`

**Build for review:** the binary must contain the App Store web build. `npm run build:store` compiles out the hidden Demo tools and the e2e test hook. `.github/workflows/testflight.yml` now defaults to it (input `web_build: store`); only choose `dev` for family-only TestFlight builds that will never be submitted. `npm run ota:publish` also always uses `build:store` and refuses to upload a dev `dist/`.

---

```
Bagha is a daily Sylheti language app for families. Sylheti is spoken in the Sylhet region of Bangladesh and by a large community in the UK. Lessons show Sylheti in Latin letters with audio recorded by a native speaker.

No sign-in. No account, ads, analytics, tracking or in-app purchases. All lessons, audio and fonts are bundled, and the app works fully offline (try it in Airplane Mode).

HOW TO TRY IT
1. Tap "Let's make Bagha happy", choose "A child" or "A grown-up", pick an age band, and type any name.
2. Choose "Set a reminder" (asks for local notification permission) or "Look around first".
3. Tap "Start lesson": Listen (tap Play or Slowly), Say it (speak aloud, then tap "I said it"), then a short quiz.
4. One new lesson unlocks per day. Bonus rounds, practice of past lessons (Path tab) and the Phrasebook are available any time. Units end with a pretend conversation (for example "Say hello to Nani").

GROWN-UP CHECK (parental gate)
The gear icon at the top right of the home screen (Settings) and Support > "Send feedback" show a times-table question, e.g. "4 x 14 = ?". Type the answer on the keypad (56 in that example) and tap OK. A wrong answer shows a new question. Once passed, the gate stays open for 5 minutes. It keeps young children out of Settings, Family studio and the WhatsApp link.

WEB CONTENT UPDATES (guideline 2.5.2)
Bagha is built with Capacitor. Its lessons and screens are HTML/CSS/JavaScript that run in WKWebView. It uses the open-source @capgo/capacitor-updater plugin with our own self-hosted server (https://ota.baseerah.ai/update/bagha) to deliver updated web bundles of that same content: new native-speaker lesson audio, phrase corrections and bug fixes.
- Updates contain only Bagha's own web assets, run by WebKit's built-in JavaScript engine in the existing sandbox. No native code, frameworks or binaries are ever downloaded.
- Updates do not change the app's primary purpose, add features inconsistent with this description, open a storefront, or expose any native capability beyond the plugins already compiled into this build. Any native change ships through App Store review.
- This follows the Apple Developer Program License Agreement's provision allowing interpreted code to be downloaded when it does not change the app's primary purpose.
- The update check sends only the app/iOS version and a random install ID created by the plugin. It sends no personal data and is not used for analytics or tracking. If the device is offline or the server is unreachable, the app keeps working with the bundled version.

MICROPHONE
The app does not use the microphone. "Say it" steps are a self-report tap. There is no NSMicrophoneUsageDescription.

NOTIFICATIONS
Optional daily reminders are iOS local notifications scheduled on the device. No push server.

FAMILY STUDIO (Settings > Family studio, behind the grown-up check)
Lets a grown-up replace a phrase's audio with a clip picked from the Files app, or adjust the spelling, for their own iPhone. Nothing is uploaded or shared.

FEEDBACK
Settings > Support > "Send feedback" opens WhatsApp (wa.me) with a pre-filled message the user can review and send to a chat of their choice. "Copy my feedback" is offered as an alternative, and the support page lists an email address. It sits behind the grown-up check.

AGE / CATEGORY
Rated 4+ in Education. Not in the Kids category, because of the WhatsApp hand-off and the update check.
```

---

## Things a reviewer may question, and our answer

| Risk | Answer / mitigation |
| --- | --- |
| **2.5.2 Software requirements** (downloaded code) | Explained in the notes above. Only web assets for the same experience. Native code only through App Store. OTA bundles are always the store build (`ota:publish` enforces it). Don’t use OTA to add a major new feature before Apple has reviewed it; ship that in a store build. |
| **4.2 Minimum functionality** (“just a web view”) | Everything is bundled (no remote URL is loaded as the app). Native local notifications, a multi-step lesson engine, quizzes, conversations, streaks, several learners, phrasebook, parental gate. The content set is still small (36 phrases, 14 lessons). If it’s rejected as thin, the fix is more native-speaker units, not more features. |
| **2.3.1 Hidden features** | The dev build has hidden Demo tools (About → tap the version 5 times: time travel, reset everyone) for family testers. `npm run build:store` removes them and the TestFlight workflow defaults to it. |
| **1.3 / Kids** | Not in the Kids category. Parental gate in front of Settings, Studio and WhatsApp. |
| **5.1.1 Privacy** | Privacy policy URL must be live (see APP_STORE_LISTING.md → Hosting). The in-app Privacy screen and `docs/privacy.html` both disclose the update check. |
| **5.1.2 Data use / nutrition label** | “Data Not Collected” is correct only while the OTA worker does not store the install UUID or IPs. Confirm on the server first (see APP_STORE_LISTING.md → App Privacy). |
| **Support URL** | `docs/support.html` has a real contact email (`tausifmeah01@gmail.com`). It must be hosted before submission. |
| **WhatsApp not installed** | wa.me opens in Safari and offers WhatsApp or WhatsApp Web, so it isn’t a dead end. “Copy my feedback” and the support email also work. Test on a device without WhatsApp. |
| **Feedback has no recipient** | `wa.me/?text=` lets the user pick the chat. If you want feedback to reach you directly, add your WhatsApp business number (`wa.me/<number>?text=`) or switch to `mailto:`, then update the privacy page. |

## Pre-submission checklist

- [ ] `npm test`, `npm run build:store`, `npx cap sync ios` all green (and `npm run build && npm run qa:layout` for layout QA).
- [ ] TestFlight build made with `web_build: store`, tested on a real iPhone: onboarding, a lesson with audio, reminder permission, grown-up gate, Airplane Mode.
- [ ] Privacy, support and marketing pages live over HTTPS, and their URLs entered in App Store Connect.
- [ ] OTA worker confirmed not to store install IDs or IPs (or the privacy label changed as described).
- [ ] Every bundled audio clip confirmed as the native speaker’s recording.
- [ ] Screenshots uploaded from `docs/app-store/screenshots/` (6.9″).
- [ ] Age rating questionnaire, App Privacy and export compliance answered as in `APP_STORE_LISTING.md`.
