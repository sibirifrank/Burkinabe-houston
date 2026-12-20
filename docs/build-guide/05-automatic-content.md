# Step 5: Automatic daily content

Robots (GitHub Actions) keep the site fresh without anyone touching it. They only use public feeds
and official players, so nothing is copied illegally (see "Copyright & credits" in the main README).

| Workflow (Actions tab) | When | Script | Updates |
|---|---|---|---|
| **Daily Burkina Faso news, music & photos** (`daily-news.yml`) | Every day, 11:17 UTC (about 5:17 AM Houston) | `fetch-news.mjs` | `data/news.json`: headlines from Lefaso.net, Burkina24, Sidwaya, RFI (title, source, date, link only) |
| | | `fetch-music.mjs` | `data/music.json`: newest clips from the artists listed in `data/music-artists.json` (official YouTube channels, embeddable videos only) |
| | | `fetch-facebook.mjs` | `data/facebook.json` + `images/facebook/`: photos of the association's Facebook page (only if the page key is set, see the main README) |
| | | `fetch-presidence.mjs` | `data/presidence.json` + `images/presidence/`: news photos of presidencedufaso.bf, credited "© Présidence du Faso" and linked |
| **RTB TV news (hourly)** (`rtb-journal.yml`) | Every hour at :41 | `fetch-rtb.mjs` | `data/rtb.json`: the RTB JT 13H, 19H and 20H bulletins from RTB's YouTube channel; about a month (90 bulletins) is kept and searchable |

## How each piece was set up
1. **News**: the publishers' RSS feeds are listed in `FEEDS` at the top of `fetch-news.mjs`.
2. **Music**: `data/music-artists.json` lists each artist with their official channel ID (starts with `UC`).
   The player in `blog.html` plays one clip after another with YouTube's official player.
3. **Homepage slideshow**: shows Facebook photos if available, otherwise the Presidency photos,
   newest first, with date, caption, credit and link; it falls back to the Faso Dan Fani pattern.
4. **RTB TV news**: the script reads RTB's channel feed, keeps titles like "JT de 13H/19H/20H", checks
   the video can be embedded, reads the date in the title and drops duplicate uploads.
   The blog plays it with YouTube's privacy-enhanced player and the credit "Vidéos © RTB".

## Running or stopping a robot
- **Run now**: Actions → choose the workflow → **Run workflow**.
- **Stop**: Actions → choose the workflow → ⋯ → **Disable workflow**.
- A failed run sends an email to the repository owner; the site keeps the previous data.

## Daily videos by topic (Blog & Vlog → Vlogs)
`scripts/fetch-vlogs.mjs` runs in the daily job. Topics and channels are in `data/vlog-topics.json`:
Informatique (Underscore_, Micode, Cookie connecté), Cuisine (Le bon mange burkinabé, Cuisine Burkinabè et
D'Ailleurs), Philosophie (Le Précepteur, Monsieur Phi), Figures historiques africaines (Alain Foka – Les Immortels,
Quelle Histoire – TV5MONDE, Histoire Géo, César – Culture G, with a title filter on African figures) and Géographie
des États-Unis (Mappack FR, César – Culture G, Histoire Géo, Le Dessous des Cartes, with a filter on U.S. places
that leaves out politics). `seeds` are chosen videos added by hand.
The script reads each channel's public feed, skips Shorts and videos that can't be played on other sites, and
remembers everything it found in `data/vlogs.json` (`pool`, up to 80 per topic). Each day it shows 3 videos per
topic: the newest one if it is less than 10 days old, then a daily rotation through the pool, so the page changes
every day. Videos play with YouTube's player and show "© channel · Voir sur YouTube".
To add a channel: copy its id (starts with `UC`) into the topic's `channels`. To add one video: put its 11-character
id in `seeds`. To remove a video for good: delete it from `pool` in `data/vlogs.json` and from `seeds`.
YouTube's feeds sometimes answer "busy"; the script retries, and a channel missed today is read again tomorrow.
