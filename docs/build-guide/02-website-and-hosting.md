# Step 2: Create the website and put it online (GitHub Pages)

The site is **static**: plain HTML, CSS and JavaScript files plus data files (`data/*.json`).
There is no server or database to run, which makes it free, fast and hard to attack.

1. **Create the repository**: on GitHub, **New repository** → name `Burkinabe-houston` →
   **Public** → Create. Upload all the website files, **including the `.github` folder**.
2. **Publish it**: repository → **Settings → Pages** → *Source: Deploy from a branch* →
   branch `main`, folder `/ (root)` → Save. GitHub publishes the site within a minute after
   every change.
3. **Let the robots save their work**: **Settings → Actions → General → Workflow permissions**
   → **Read and write permissions** → Save. (The daily jobs write the news, music and photos.)
4. **First run**: **Actions → Daily Burkina Faso news, music & photos → Run workflow**.

## Main files

| File | What it is |
|---|---|
| `index.html` | Homepage: about, activities, events, slideshow, membership form, contact |
| `blog.html` | Blog & Vlog: RTB TV news, vlogs and articles, music player, Burkina news |
| `organigramme.html` | The executive board |
| `payer.html` | Paying membership dues |
| `confidentialite.html` | Privacy policy |
| `css/style.css` | All the design |
| `js/site.js`, `js/news.js` | Shared behavior: language switch, menu, install banner, helpers |
| `data/*.json` | Content: posts, team, payments, news, music, photos, RTB |
| `scripts/*.mjs` | The robots that collect news, music, photos and RTB videos |
| `.github/workflows/*.yml` | When the robots run |
| `worker/` | The membership relay (Cloudflare) |
| `android/` | The Android app |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installable app and offline mode |

## Changing something

On github.com open a file → pencil icon ✏️ → edit → **Commit changes**. The site updates in
about a minute. Phones that installed the site may keep an old copy until their next visit;
see "Service worker" in [04-pages-and-design.md](04-pages-and-design.md).
