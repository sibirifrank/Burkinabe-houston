# Step 15: Daily website check

Every day at about 6:23 AM Houston time, the workflow **Daily website check**
(`.github/workflows/site-check.yml`, script `scripts/site-check.mjs`) checks the whole site:

| Area | What is checked |
|---|---|
| Pages and files | The 5 pages, CSS, scripts, app files, icons, share image, robots.txt, sitemap and Android link file are online |
| Domain and HTTPS | `http://` and `www.` redirect to `https://burkinabehouston.org`; the HTTPS certificate is valid (GitHub renews it) |
| Daily content | News (updated within 36 h), RTB TV news (48 h), slideshow photos (3 days), music (10 days) |
| Membership | The Cloudflare relay is ready and the welcome email is on |
| Culture Shorts | Each YouTube Short in `data/shorts.json` still exists and allows embedding (⚠️ warning naming the one to replace) |
| Automatic jobs | The last runs of the daily news, RTB and guide jobs succeeded and are not late |
| Pages in a browser | Each page opens on a phone-size screen with no script error, no blocked content, no broken image and nothing wider than the screen; FR/EN switch works |
| Links | Every internal link on the pages works |

## When something is wrong
- The run turns red and GitHub **emails the repository owner**.
- An issue **"Website check: problem found"** is opened in the repository's **Issues** tab with the
  full report (each further failing day adds a comment). It closes by itself when everything works again.
- ⚠️ warnings (for example a late automatic job) appear in the report but don't open an issue.

## Reading the report
Actions → **Daily website check** → the latest run → **Summary**. Run it at any time with **Run workflow**.

## Known limit
GitHub delays or skips scheduled jobs when its servers are busy. The "hourly" RTB job sometimes runs only
every 10–17 hours, so new RTB bulletins can appear on the site late. The check reports this as a warning
when the RTB job is more than 12 hours late.
