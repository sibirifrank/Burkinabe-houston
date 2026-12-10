# ABH Android app (Google Play)

The app is a **Trusted Web Activity**: it opens https://burkinabehouston.org full screen,
with the ABH icon, a splash screen and no browser bar. Everything in it comes from the
website, so **any change to the site shows up in the app at once**; no new app version is
needed. Rebuild only to change the icon, the name or the colors (files in `android/`).

- Package name: `org.burkinabehouston.app` (never change it once published)
- Builds: GitHub → Actions → **Android app (Google Play)** → *Run workflow*. The files go to the
  [android release](https://github.com/sibirifrank/Burkinabe-houston/releases/tag/android):
  `.aab` for Google Play, `.apk` to install directly on a phone.
- Signing key: kept as two repository secrets, `ANDROID_KEYSTORE_BASE64` and
  `ANDROID_KEYSTORE_PASSWORD`. Without them the workflow makes a TEST build that must not go to Play.
- Website link check: `/.well-known/assetlinks.json` lists the fingerprints of the keys allowed to
  open the site full screen. If a fingerprint is missing, the app still works but shows a small
  address bar at the top.

## Publishing, step by step

1. **Save the signing key as GitHub secrets.** Repository → Settings → Secrets and variables →
   Actions → *New repository secret*, twice:
   - `ANDROID_KEYSTORE_BASE64` = the whole content of `ANDROID_KEYSTORE_BASE64.txt`
   - `ANDROID_KEYSTORE_PASSWORD` = the content of `ANDROID_KEYSTORE_PASSWORD.txt`

   Also keep `abh-upload.jks` and the password somewhere safe (a USB key, a password manager),
   never in this public repository. If they are lost, Google can reset the upload key on request.
2. **Build:** Actions → *Android app (Google Play)* → *Run workflow*. After about 3 minutes the
   release holds `ABH-1.0.N-release.aab`.
3. **Google Play developer account:** https://play.google.com/console, $25 once.
   - As an *Organization* account you need the association's D-U-N-S number (free from Dun & Bradstreet).
   - As a *Personal* account, Google requires a closed test with at least 12 testers for 14 days
     before the app can be public.
4. **Create the app** in Play Console: name "Burkinabè de Houston", default language French,
   App, Free.
5. **Upload** the `.aab` (Testing → Closed testing, or Production → Create new release). Accept
   *Play App Signing*.
6. **Link the website to Google's key:** Play Console → Test and release → App integrity →
   App signing → copy *SHA-256 certificate fingerprint* of the **App signing key**, and add it to
   `sha256_cert_fingerprints` in `/.well-known/assetlinks.json` (keep the one already there).
7. **Store listing and forms:** use `store/LISTING.md` (texts, Data safety answers, content
   rating) and the images in `store/`.

## Images for the store listing (`store/`)

| File | Play Console field |
|---|---|
| `icon-512.png` | App icon (512 × 512) |
| `feature-graphic-1024x500.png` | Feature graphic |
| `phone-1-accueil.png` … `phone-5-actualites.png` | Phone screenshots (1080 × 1920) |
