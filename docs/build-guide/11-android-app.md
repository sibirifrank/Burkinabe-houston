# Step 11: Android app for Google Play

The app (package `org.burkinabehouston.app`) opens burkinabehouston.org full screen with the ABH logo icon
and a splash screen (a "Trusted Web Activity"). Website changes appear in the app at once; a new app
version is only needed to change its icon, name or colors.

What was built:
1. The Android project in `android/` and the workflow **Android app (Google Play)**
   (`.github/workflows/android-app.yml`), which builds it on GitHub and publishes the files on the
   [android release](https://github.com/sibirifrank/Burkinabe-houston/releases/tag/android):
   `.aab` for Google Play, `.apk` to install directly.
2. A signing key, given to the owner as files. It must be kept safe and **never** put in the repository.
   It is used through two repository secrets: `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD`
   (Settings → Secrets and variables → Actions). Without them the workflow makes a TEST build only.
3. `/.well-known/assetlinks.json` proves to Android that the app and the site belong together
   (`.nojekyll` makes GitHub Pages publish that folder).
4. The privacy policy page `confidentialite.html`, required by Google Play.
5. Store listing texts, form answers and images in `android/store/`.

Remaining steps (details in [`android/README.md`](../../android/README.md)):
add the two secrets → run the workflow → create the Google Play developer account ($25) →
upload the `.aab` → add Google's "App signing key" SHA-256 fingerprint to `assetlinks.json`.
