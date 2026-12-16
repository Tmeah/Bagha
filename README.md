# Bagha

A daily Sylheti language app for UK families. A tiger cub called Bagha gets happier when you do a ~3 minute lesson. Kids and grown-up tracks, streaks, and several learners on one iPhone.

This repository is **Tausif Meah’s iOS app** (`Tmeah/Bagha`). It is not a website. Do not deploy GitHub Pages from this branch.

**Bundle ID:** `com.tmeah.bagha`

## Run the web build (development only)

The UI is a Vite app bundled into the iOS shell. You can run it in a browser while changing screens. That is not a shipping web app.

```bash
npm install
npm test
npm run build
npm run preview
```

`npm run screenshots` needs the preview server running and Playwright’s Chromium.

## iOS

The app is a Capacitor iOS project. The web build is copied into the native app (`npx cap sync ios`). There is no remote URL.

```bash
npm run build
npx cap sync ios
```

Open `ios/App/App.xcworkspace` on a Mac if you have one. This repo is set up so GitHub Actions on macOS can archive and upload to TestFlight instead.

Orientation: iPhone, portrait. Encryption export: `ITSAppUsesNonExemptEncryption = false`.

## Daily reminders

Onboarding asks for notification permission. If the family skips it, the app asks once more after the first finished lesson. Settings can turn the reminder off or change the time. Scheduling uses Capacitor Local Notifications on-device (not a push server).

`src/reminders.js` plans one-shot reminders for the coming days rather than one repeating notification, so the text always matches Bagha's mood on that day ("keep your 3-day streak", "Bagha misses you") and no reminder fires on a day the lesson is already done. The plan is rebuilt when the app opens, returns to the foreground, a lesson finishes, or the learner switches. It reminds daily for the first week away, again at 10 and 14 days, then stops. Reminders follow the active learner on the device.

## TestFlight (internal only)

The workflow `.github/workflows/testflight.yml` is **manual** (`workflow_dispatch`) so it does not spend macOS minutes on every push. It builds, signs, and uploads to TestFlight. It does **not** submit to App Review.

### Apple steps (Tausif)

Do these in a browser on developer.apple.com and App Store Connect. The GitHub Action cannot create the App ID or the app record for you.

1. **Apple Developer Program**  
   Enrol the account that should own Bagha (individual is fine for a family app).

2. **App ID**  
   [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources/identifiers/list) → Identifiers → +  
   - App ID prefix: your Team ID  
   - Bundle ID: **explicit** `com.tmeah.bagha`  
   - Description: Bagha  
   - Capabilities: none required (local notifications do not need the Push Notifications capability)

3. **App Store Connect app record**  
   [App Store Connect](https://appstoreconnect.apple.com) → My Apps → +  
   - Name: Bagha  
   - Primary language: English (UK)  
   - Bundle ID: `com.tmeah.bagha`  
   - SKU: `bagha` (any unique string)  
   - User access: full  
   Do **not** submit for review. Internal testers only.

4. **App Store Connect API key**  
   Users and Access → Integrations → App Store Connect API → Generate API Key  
   - Name: `Bagha GitHub Actions`  
   - Access: **App Manager** (needed to upload builds)  
   Download the `.p8` once. Note **Key ID** and **Issuer ID**. You cannot download the file again.

5. **GitHub secrets** on `Tmeah/Bagha` (Settings → Secrets and variables → Actions):

   | Secret | Value |
   | --- | --- |
   | `ASC_KEY_ID` | Key ID from step 4 |
   | `ASC_ISSUER_ID` | Issuer ID from step 4 |
   | `ASC_KEY_P8` | Entire `.p8` PEM **or** base64 of that file. Never commit it. |
   | `ASC_TEAM_ID` | 10-character Team ID (developer.apple.com membership) |

   The workflow never prints these values.

6. **First signing**  
   Automatic signing with that API key creates an Apple Distribution certificate and App Store profile on the first run. Apple limits how many distribution certificates a team may have.

7. **Run the workflow**  
   Actions → “TestFlight (internal)” → Run workflow.  
   When processing finishes, add yourself (and family Apple IDs that are in App Store Connect → Users) as **Internal** testers. Internal TestFlight does not go through App Review.

8. **Never** use “Submit for Review” or external TestFlight until you have decided on Kids category, privacy policy URL, and age rating with a human.

### If the upload fails

- Confirm the app record’s bundle ID is exactly `com.tmeah.bagha`
- Confirm the API key is App Manager and not revoked
- Confirm `ASC_TEAM_ID` matches the App ID’s team
- Open the failed job logs (they must not contain the `.p8` body)

## What Apple may reject later (App Review — not this PR)

This project does not submit to App Review. When someone does:

- **Kids Category** is a poor fit. WhatsApp feedback is an external link; Kids Category apps cannot generally send users to third-party social apps. Use a 4+ age rating **without** Kids Category, keep the grown-up gate, and do not collect accounts.
- **Minimum functionality.** A thin wrapper around a website is often rejected. This build bundles the lessons, audio, and fonts offline. Keep it that way — do not point Capacitor at a remote URL.
- **Privacy policy URL.** Internal TestFlight does not need a public URL. App Review does. The in-app Privacy screen is the source of truth; host the same text on a stable HTTPS page before any store submission.
- **Microphone / recording copy.** Lessons do not record the child. Do not add `NSMicrophoneUsageDescription` unless you ship real recording.
- **Made for Kids / COPPA.** No ads, no tracking, no third-party analytics. Keep it that way.
- **Support URL.** App Review wants a support URL; the in-app Support screen is not enough on its own.

## App Store preparation

- `docs/ios/APP_STORE_LISTING.md`: name, subtitle, description, keywords, age rating and privacy answers (draft)
- `docs/ios/REVIEW_NOTES.md`: notes for App Review and likely questions
- `docs/ios/SCREENSHOTS_PLAN.md`: screenshot set; `npm run screenshots:store` renders 1320×2868 drafts
- `docs/privacy.html`, `docs/support.html`: public pages to host (GitHub Pages from `main` → `/docs`, once a human decides to). Fill in the support email first.
- `npm run build:store`: App Store build without the hidden Demo tools. Use it for submission.
- `ios/App/App/PrivacyInfo.xcprivacy`: privacy manifest (no tracking, no data collected)

## Content

See [CONTENT.md](CONTENT.md) and the open questions in [docs/CONTENT_GAPS.md](docs/CONTENT_GAPS.md). Do not add phrases without a native speaker.
