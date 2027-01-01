# Publishing heykoko to Google Play

**heykoko** is packaged as a Trusted Web Activity (TWA)–ready Progressive Web App so you can generate a signed Android App Bundle (`.aab`) and upload it directly to the Google Play Console.

## What is included and verified
- Complete Web App Manifest (`manifest.webmanifest`) served as `application/manifest+json` with CORS enabled.
- Exact PNG icons: `pwa-192x192.png`, `pwa-512x512.png`, safe-zone `pwa-maskable-512x512.png`, and `apple-touch-icon.png` (all solid sRGB, no transparency issues).
- Play Store listing graphics ready to upload:
  - App icon (512×512): `/pwa-512x512.png`
  - Feature graphic (1024×500): `/feature-graphic.png`
  - Phone screenshot (720×1280): `/screenshot-mobile.png`
  - Tablet / desktop screenshot (1280×720): `/screenshot-wide.png`
- Digital Asset Links endpoint at `/.well-known/assetlinks.json` (excluded from service worker interception so Google can always verify it).
- Bubblewrap TWA configuration in `twa-manifest.json` (`minSdkVersion: 21`, `appVersion: 1.0.0`, `com.heykoko.app`).
- Reachable **Privacy Policy & Data Deletion** page at `/privacy` (required by Google Play Console).

## Step 1 — Publish your live public HTTPS URL
Google Play / PWABuilder **cannot** package a login-walled preview URL. First deploy/publish **heykoko** to a public HTTPS URL (e.g., your Cloud Run production URL or custom domain).

## Step 2 — Generate your signed `.aab` bundle (easiest: PWABuilder)
1. Open [https://www.pwabuilder.com](https://www.pwabuilder.com) and paste your **published** HTTPS URL.
2. Click **Package for stores → Android → Generate Package**.
3. Set **Package ID** to `com.heykoko.app` (or your own reverse-domain ID) and download the `.zip` containing your signed `.aab` bundle and signing key.

Or use Bubblewrap CLI locally (requires Java/Android SDK):
```bash
npm install -g @bubblewrap/cli
bubblewrap build --manifest=twa-manifest.json
```

## Step 3 — Upload to Google Play Console
1. Create your app in **Google Play Console** and upload the `.aab` under **Testing / Production**.
2. Set your **Privacy Policy** URL to `https://YOUR_DOMAIN/privacy`.
3. Upload the listing graphics from `public/` (`pwa-512x512.png`, `feature-graphic.png`, `screenshot-mobile.png`, `screenshot-wide.png`).

## Step 4 — Remove the browser bar (Digital Asset Links)
1. Copy the **SHA-256 certificate fingerprint** from **Play Console → Setup → App integrity**.
2. Add it as an environment variable/secret named `ANDROID_SHA256_FINGERPRINT` (comma-separated if adding both upload key and Play App Signing key).
3. Restart/redeploy — `/.well-known/assetlinks.json` automatically serves the verified fingerprint JSON with zero code edits.

## Google Play Data Safety checklist
- **Audio / Microphone**: Optional voice input & "Hey Koko" wake-word detection; transcribed via browser or server speech-to-text, never permanently stored.
- **Photos**: Optional user-selected images sent to Gemini solely to answer visual questions; never stored in the database.
- **Location**: Optional approximate coordinates sent only when enabled in Settings for local weather/info; never stored in the database.
- **Account / Memories**: Optional Google Sign-In stores companion settings, conversation history, and learned notes strictly scoped to the user's private account; users can delete individual items or clear all history directly in the app.
