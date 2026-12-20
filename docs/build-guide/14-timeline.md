# Step 14: Timeline of the project

| Date | What was done |
|---|---|
| Dec 8, 2026 | Website created (French/English, homepage, blog & vlog, daily Burkina news) and published on GitHub Pages |
| Dec 8 | Domain burkinabehouston.org connected; organigramme page; Contact menu; installable app (Android/iPhone); new header |
| Dec 8 | National motto « La Patrie ou la Mort, nous vaincrons »; selectable membership tiers; Musique du Faso player |
| Dec 8 | Copyright review (headlines only, official YouTube players, credits and takedown contact) |
| Dec 8 | Membership database: private repo `abh-membres`, Cloudflare relay, `wrangler.jsonc` |
| Dec 9 | Form connected to the relay; always-fresh pages; relay logs and `?check=1` |
| Dec 9 | Welcome email through Resend (French/English) with a preview |
| Dec 9 | Dues payment page: card (Stripe), Cash App, Zelle |
| Dec 9 | Facebook link; executive board with names and photos |
| Dec 9 | Homepage slideshow: Facebook photos, then Presidency of Burkina Faso photos (credited) |
| Dec 9 | Security hardening: Content Security Policy, anti-framing, relay rate limits, stricter requests |
| Dec 9 | Full audit on computer and phones; small fixes |
| Dec 9 | RTB TV news (JT) on the blog, refreshed every hour; homepage button to watch it |
| Dec 10 | Android app for Google Play, privacy policy page, store texts and images |
| Dec 11 | Search bars for the RTB news (date, edition) and the music (title, artist); a month of RTB kept |
| Dec 11 | Google: flag icon in Google's sizes, share image, structured data, robots.txt, sitemap |
| Dec 11 | Google Search Console: domain verified, sitemap submitted (5 pages), indexing requested |
| Dec 11 | This build guide (`docs/build-guide/`) |
| Dec 12 | The guide is rebuilt automatically as a PDF and zip at fixed download addresses, and copied to the webmaster's Desktop every day |
| Dec 12 | Footer on every page: « © Association des Burkinabè de Houston. Tous droits réservés. » and « Site conçu et réalisé par Sibiri Frank Sanou, webmaster » (French/English); author tag in each page |
| Dec 12 | Footer credit shortened to « Réalisation : S. F. Sanou » |
| Dec 12 | Daily website check: pages, HTTPS, content freshness, membership relay, automatic jobs and every page in a browser; an issue is opened if something breaks |
| Dec 12 | Culture section: 3 YouTube Shorts under each topic (Faso Dan Fani, FESPACO, Cuisine, Masques & musique) with a vertical player; list in `data/shorts.json` |
| Dec 12 | The FESPACO title in the culture section links to the festival's official site (fespaco.bf) |
| Dec 12 | Culture titles link out: Faso Dan Fani → monfasodanfani.com, Cuisine → Wikipédia « Cuisine burkinabè », Masques & musique → kumakonda.com; the Shorts now scroll slowly in a loop (pause on hover) |
| Dec 18 | Communiqué of the new executive board (Dec 14, 2026) published: PDF in `communiques/`, summary card under the agenda; agenda replaced with the real events (Dec 27 gala match & Christmas gifts, Jan 16 gala dinner, monthly meeting with the board) |
| Dec 18 | Email address contact@burkinabehouston.org (Zoho Mail Lite, forwarded to the webmaster); shown in the Contact section, the privacy page and Google's structured data |
| Dec 18 | Facebook banner and footer link now open the association's page facebook.com/abhouston.org (also given to Google as the association's profile) |
| Dec 18 | Facebook photo import tried (secrets not valid) and put aside; the slideshow keeps the Presidency photos. The script now records its result in `data/facebook.json` (`status`) and the daily news job also runs when its scripts change |
| Dec 18 | Falling snow on every page for one day (Dec 18, Houston time), with a ❄ button to turn it off; it stops by itself at midnight |
| Dec 18 | New Year: 10-second countdown before midnight Dec 31 (Houston time), then a « Bonne année 2027 ! » window that plays the national anthem (Ditanyè, official DiscAfri recording, YouTube player); shown once to visitors on Jan 1. Preview: `?nouvelan` |
| Dec 18 | Homepage « membres & familles » now counts the real sign-ups (distinct emails in `members.csv`, given as a number only by the relay's `?count`) and links to the membership form |
| Dec 20 | Dec 27 gala match filled in from the flyer: Anciens joueurs vs Nouvelle génération, 1–7 PM, Burnett Bayland Park (6000 Chimney Rock Rd); « Itinéraire » (map) and « Ajouter au calendrier » (`events/*.ics`) buttons; event data for Google |
| Dec 20 | « Ce que nous faisons ensemble » (6 activity cards) replaced by one box « Faites connaître votre entreprise » for members' businesses, with a « Présenter mon entreprise » email button; menu item « Activités » renamed « Entreprises » |
| Dec 20 | Business box: arrows (→) instead of check marks in the list |
| Dec 20 | The $100 membership is now « Famille / Entreprise » (« Family / Business »): membership form, payment page and welcome email (value `family` unchanged) |
| Dec 20 | « Nos entreprises » list under the business box, read from `data/entreprises.json` (empty for now: shows an invitation to be the first), with category buttons, phone, website and Facebook links |
| Dec 20 | Blog: the sample post « le riz gras de Tantie Awa » replaced by a real riz gras recipe video (© Le bon mange burkinabé, YouTube player) |
| Dec 20 | Blog: sample post « Vlog : notre Fête nationale 2026 à Houston » (no video) removed |
| Dec 20 | Blog → Vlogs: « Vidéos du jour », 3 new videos a day per topic (Informatique, Cuisine, Philosophie, Figures historiques africaines, Géographie des États-Unis) chosen by the daily job from trusted channels; sample cuisine post removed |
| Dec 20 | Blog → Archives tab: every document and photo put in `communiques/` or `archives/` is listed automatically (step 17) |
| Dec 20 | Dec 27 match flyer added (Facebook icons removed): « Voir l'affiche » button on the event, image in the event data, and in Archives with the flag-and-logo picture |
| Dec 20 | The flag logo is replaced by the ABH emblem everywhere: top of every page, browser tab icon, phone/app icons, Android app icon and splash, sharing picture |

The full list of changes is in the repository's history: GitHub → **Commits**.
