# Association des Burkinabè de Houston: website

Static website (no server or database needed) in French and English.

**Step-by-step guide of how the whole site was built and is run: [`docs/build-guide/`](docs/build-guide/README.md).**

| File | What it is |
|---|---|
| `index.html` | Homepage (about, programs, events, culture, membership, contact) |
| `organigramme.html` | Organization chart (board and committees) |
| `data/team.json` | **Names of board members**: edit this to update the organigram |
| `blog.html` | Blog & Vlog page: community videos/articles plus daily Burkina Faso news |
| `data/posts.json` | **Your vlogs and articles**: edit this to publish |
| `data/news.json` | Burkina Faso headlines: **updated automatically every day**, don't edit by hand |
| `worker/` | **Membership database**: relay that saves each application to a private GitHub repo (see `worker/SETUP.md`) |
| `scripts/fetch-news.mjs` | Script that collects the headlines |
| `.github/workflows/daily-news.yml` | Runs that script every morning on GitHub |
| `css/style.css`, `js/*.js` | Shared design and behavior |

## Put the site online (free, with GitHub Pages)

1. Create a GitHub account and a new repository (e.g. `burkinabe-houston`), then upload all these files, **including the `.github` folder**.
2. In the repository: **Settings → Pages → Source: Deploy from a branch → `main` / root**. The site is served at **https://burkinabehouston.org** (see *Custom domain* below).
3. In **Settings → Actions → General → Workflow permissions**, choose **Read and write permissions** (so the daily job can save the news).
4. Go to **Actions → Daily Burkina Faso news & music → Run workflow** once to load the first headlines right away. After that it runs by itself every day at about 5:17 AM Houston time.

> The pages load their data with `fetch()`, so opening `index.html` by double-clicking won't show the news or posts. Use the online site, or preview locally with `python3 -m http.server` and open http://localhost:8000.

## Publish a vlog

1. Upload the video to the association's YouTube channel.
2. Copy its ID: in `https://www.youtube.com/watch?v=AbC123xYz_0` it is `AbC123xYz_0`.
3. Edit `data/posts.json` on GitHub (pencil icon) and add an entry at the top of `posts`:

```json
{
  "id": "soiree-culturelle-2027",
  "type": "video",
  "date": "2027-02-28",
  "youtube": "AbC123xYz_0",
  "title": "Vlog : soirée culturelle",
  "title_en": "Vlog: cultural night",
  "summary": "Résumé en français…",
  "summary_en": "English summary…",
  "author": "Équipe communication"
}
```

For a written article use `"type": "article"` and add `"body"` (and optionally `"body_en"`); separate paragraphs with a blank line (`\n\n`). The `_en` fields are optional: if missing, the French text is shown in English mode too. Each `id` must be unique; it becomes the link to the article (`blog.html#id`).

## Membership applications (database)

Applications from the membership form are saved as rows of `members.csv` in a **private** repository (`sibirifrank/abh-membres`), through a small free Cloudflare Worker that holds the GitHub key. Member data is never stored in this public repository. Setup and day-to-day use: **[`worker/SETUP.md`](worker/SETUP.md)**. Until the Worker address is set in `index.html` (`data-endpoint`), the form tells visitors that online membership opens soon.

## Musique du Faso (music player)

The **Musique** tab of the Blog & Vlog page (`blog.html#musique`) plays the newest music videos of Burkinabè artists right on the site, one after another. Every morning the same GitHub job that collects the news also runs `scripts/fetch-music.mjs`: it reads each artist's official YouTube channel, keeps songs released in the last 12 months (up to 4 per artist), skips YouTube Shorts, teasers and videos whose owner blocks playback on other websites, and saves the list in `data/music.json`.

To add or remove an artist, edit `data/music-artists.json`: each line has the artist's name and the ID of their **official** YouTube channel (starts with `UC`; on the channel page: *… → Share channel → Copy channel ID*).

## Update the organigram

Edit `data/team.json` on GitHub (pencil icon) and type each person's name between the quotes of `"name"`, for example `"name": "Awa Ouédraogo"`. An empty name shows *À confirmer / To be confirmed*. Put the board's term in `"term"` (e.g. `"Mandat 2025 – 2027"`) and `"term_en"`.

Photos are optional: upload a square photo to an `images/` folder (Add file → Upload files) and write its path in `"photo"`, e.g. `"photo": "images/president.jpg"`. Without a photo, the person's initials are shown. Committees can be added, removed or renamed in `"commissions"`; positions without a deputy simply have no `"deputy"`.

## Mobile app (Android & iPhone)

The site is a *Progressive Web App*: visitors can install it on their phone's home screen, with the ABH icon, without any app store.

- **Android (Chrome, Samsung Internet):** a banner offers **Installer** after a few seconds; or use the browser menu ⋮ → *Install app / Add to Home screen*.
- **iPhone / iPad (Safari):** tap **Share** ⎋ → **Sur l'écran d'accueil / Add to Home Screen**. A banner explains this on first visit.

Once installed it opens full screen, and pages already visited (including the latest news) work offline. Files involved: `manifest.webmanifest` (name, colors, icons), `sw.js` (offline cache), `icons/`. After a big change, raise `VERSION` in `sw.js` (e.g. `abh-v2`) so phones refresh their saved copy right away; otherwise they update on the next visit.

## News sources

Headlines come from the publishers' own public RSS feeds listed at the top of `scripts/fetch-news.mjs`: Lefaso.net, Burkina24, Sidwaya and RFI Afrique (Burkina stories only). Only the headline, the source, the date and a link to the original article are shown. The page keeps the last 7 days (at most 60 headlines, 15 per source). If a source is down, the others still update and the previous headlines are kept. To add or remove a source, edit the `FEEDS` list.

## Custom domain: burkinabehouston.org

The `CNAME` file tells GitHub Pages to serve the site at `burkinabehouston.org`. At the domain registrar, the DNS records are:

| Type | Host / Name | Value |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `sibirifrank.github.io` |

Then in **Settings → Pages**, the custom domain should read `burkinabehouston.org`; tick **Enforce HTTPS** once GitHub offers it (it can take up to a day after DNS is set).

## Copyright & credits

How the site avoids copyright problems:

- **Music videos** are never copied or downloaded. They are played with **YouTube's official embedded player**, straight from each artist's **official channel**, and only when the artist allows embedding (checked daily through YouTube's oEmbed). Views, ads and rights stay with the artists. The player is never hidden or shrunk below YouTube's 200×200 minimum, and audio is never separated from the video. The daily job uses only YouTube's public channel RSS feeds and oEmbed — no scraping.
- **News**: only the **headline, source, date and a link** to the original article, taken from the publishers' own public RSS feeds. No article text or photos are copied; readers click through to the publisher's site. (Google News is not used: its feeds are for personal use.)
- **Fonts**: Fraunces and Inter from Google Fonts (SIL Open Font License — free for websites).
- **Images**: the logo, star, flag drawing, Faso Dan Fani pattern and app icons were drawn for this site in code/SVG. National flags and mottos are not protected by copyright. Emoji are displayed by the visitor's own device.
- **Texts** on the site were written for the association. Do not paste articles, lyrics or photos from other sites into `data/posts.json`: link to them instead, or ask the author's permission and credit them.
- **Your own vlogs**: only use music you have the rights to (YouTube may mute or block videos with copyrighted songs).
- **Takedown requests**: every page footer invites rights holders to write to the association through the Contact section. If a request arrives, remove the artist from `data/music-artists.json` or the outlet from `FEEDS` in `scripts/fetch-news.mjs`.

## Paiement des cotisations (carte, Cash App, Zelle)

`payer.html` lets members pay their dues. It opens after the membership form
("Régler ma cotisation →"), from the link under the form, and from the welcome email.
All settings are in **`data/payments.json`**; an option left empty is hidden.

| Option | What to put in `data/payments.json` | How it works |
|---|---|---|
| Debit/credit card | `card.student`, `card.individual`, `card.family`: one **Stripe Payment Link** each (`https://buy.stripe.com/...`) | Opens Stripe's secure page (cards, Apple Pay, Google Pay). Stripe emails the receipt and pays out to the association's bank account. |
| Cash App | `cashapp.cashtag`, e.g. `$ABHouston` | Opens Cash App with the amount filled in. |
| Zelle | `zelle.recipient` (email or US phone registered with Zelle) and `zelle.name` | Zelle has no web link: the page shows who to pay, the amount and the memo to paste. |

The amounts are in `amounts` (also shown on the homepage tiers: change both together).
Every payment carries the memo `ABH cotisation <year> – <formule> – <name>`, so the
treasurer can match it to the row in `members.csv` and set `statut` to `payé`.
The website never sees card or bank details.

**Stripe Payment Links:** stripe.com → create an account for the association
(nonprofits can ask Stripe for reduced fees) → **Product catalog → Add product**
"Cotisation ABH – Famille / Entreprise", one-time price $100 → **Create payment link**. Repeat for
Individuel and Étudiant. Copy each `https://buy.stripe.com/...` link into the file.

**Cash App:** use a Cash App for Business account for the association
(a personal account is not meant for collecting dues).

## Photos Facebook (diaporama de l'accueil)

The "Qui sommes-nous" section shows the newest photos from the association's Facebook
page, newest to oldest. Every day the workflow runs `scripts/fetch-facebook.mjs`, which
copies the photos of the 40 latest posts (up to 30 photos) into `images/facebook/`
and lists them in `data/facebook.json`. Until there are photos, the Faso Dan Fani
pattern is shown instead.

It needs a page admin to create a token once (about 15 minutes):

1. Sign in to **developers.facebook.com** with an account that is **admin of the ABH page**.
   **My Apps → Create app** → use case **Other** → type **Business** → name it `ABH site`.
2. **Tools → Graph API Explorer**: choose the app `ABH site`, click **Get Token → Get User Access Token**,
   tick `pages_show_list` and `pages_read_engagement`, **Generate Access Token**, and allow the ABH page.
3. Make it permanent: open **Tools → Access Token Debugger**, paste the token, click
   **Extend Access Token** and copy the new one. Back in the Graph API Explorer, paste it in
   "Access Token" and run `me/accounts`. In the answer, find the ABH page: copy its **`id`**
   and its **`access_token`** (this page token does not expire).
4. In GitHub: **Burkinabe-houston → Settings → Secrets and variables → Actions → New repository secret**:
   `FB_PAGE_ID` = the id, `FB_PAGE_TOKEN` = the page access_token.
5. **Actions → Daily Burkina Faso news, music & Facebook photos → Run workflow**. The photos
   appear on the site a minute after it finishes.

If the page password changes or an admin is removed, the token can stop working: redo steps 2–4.
Only photos already public on the page are copied.

### Photos de la Présidence du Faso (used while Facebook isn't connected)

`scripts/fetch-presidence.mjs` runs daily: it reads the news feed of presidencedufaso.bf,
takes the main photo of each recent article (up to 20, newest first) into `images/presidence/`
and lists them in `data/presidence.json`. Each slide shows the date, the article title,
"© Présidence du Faso" and a link to the original article. When Facebook photos exist
(`data/facebook.json`), the slideshow shows those instead.
To stop using the Presidency's photos, delete the "Fetch Presidency news photos" step
in the workflow and empty `data/presidence.json` (`{ "photos": [] }`).

### Journal télévisé de la RTB (blog → « Journal RTB »)

`scripts/fetch-rtb.mjs` runs every hour (`.github/workflows/rtb-journal.yml`). It reads the
public YouTube feed of the RTB channel (@rtburkina), keeps the JT 13H and JT 20H bulletins
that can be embedded, and lists the last 14 in `data/rtb.json`. The blog page plays them in
YouTube's official player (privacy mode) with the credit "Vidéos © RTB" and a link to the
channel; no video is copied to this site. Direct link: `blog.html#journal`.
To stop it, disable the workflow in the Actions tab.

### Application Android (Google Play)

The `android/` folder holds the ABH Android app, which shows this website full screen. It is
built by the "Android app (Google Play)" workflow. See `android/README.md` for publishing steps
and `android/store/` for the store texts and images. Privacy policy: `confidentialite.html`.

## Security

| Threat | Protection |
|---|---|
| DDoS on the website | Static site served by GitHub Pages' global CDN (Fastly); nothing to overload. |
| DDoS / spam on the membership relay | Cloudflare network DDoS protection; per-IP rate limits (3 applications and 20 status checks per minute, `wrangler.jsonc`); honeypot field and minimum fill time; 8 KB body limit; one welcome email per address. |
| SQL injection | There is no database or SQL anywhere. Applications are stored as quoted CSV cells; cells starting with `= + - @` are neutralised so Excel can't run them. Text from news feeds, Facebook or the Presidency is always inserted as text, never as HTML. |
| Cross-site requests (CSRF) | The relay only accepts JSON from `ALLOWED_ORIGINS`, on `/`, by POST. |
| Script injection / data theft (XSS) | `Content-Security-Policy` on every page: scripts, frames and connections only to this site, YouTube, Google Fonts and the relay; no plugins; forms post only to this site. |
| Clickjacking / site shown inside a look-alike page | Pages refuse to run inside another site's frame (`js/site.js`); relay sends `X-Frame-Options: DENY`. |
| URL / domain hijacking | HTTPS enforced; DNSSEC on the domain; see the checklist below. |
| Reverse tabnabbing | Every external link opens with `rel="noopener"`. |

**Domain checklist (owner's accounts):**
1. **Namecheap:** Domain List → burkinabehouston.org → **Registrar lock ON**, DNSSEC ON, auto-renew ON; Account → Security → **two-factor authentication ON**.
2. **GitHub:** profile → Settings → **Pages → Add a verified domain** → `burkinabehouston.org` (add the TXT record it shows in Namecheap). This stops anyone else's GitHub Pages from claiming the domain or a subdomain. Then repo → Settings → Pages → **Enforce HTTPS** ticked. Account → **two-factor authentication ON**.
3. **Cloudflare and Resend:** two-factor authentication ON.
4. In Namecheap DNS, keep only the records in use (GitHub Pages A/AAAA, `www` CNAME, Resend mail records). Delete any old record pointing to a service you no longer use.
