# Association des Burkinabè de Houston: website

Static website (no server or database needed) in French and English.

| File | What it is |
|---|---|
| `index.html` | Homepage (about, programs, events, culture, membership, contact) |
| `organigramme.html` | Organization chart (board and committees) |
| `data/team.json` | **Names of board members**: edit this to update the organigram |
| `blog.html` | Blog & Vlog page: community videos/articles plus daily Burkina Faso news |
| `data/posts.json` | **Your vlogs and articles**: edit this to publish |
| `data/news.json` | Burkina Faso headlines: **updated automatically every day**, don't edit by hand |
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

Headlines come from the RSS feeds listed at the top of `scripts/fetch-news.mjs`: Lefaso.net, Burkina24, Sidwaya, RFI Afrique (Burkina stories only) and Google News ("Burkina Faso"). Only the headline, a short excerpt and a link to the original article are shown. The page keeps the last 7 days (at most 60 headlines, 15 per source). If a source is down, the others still update and the previous headlines are kept. To add or remove a source, edit the `FEEDS` list.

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
