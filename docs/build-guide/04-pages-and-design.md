# Step 4: Pages, design, French/English, installable app

## Design
- Colors of the Burkina Faso flag: red `#d32f2f`, green `#009a44`, gold star `#fcd116`, on a warm
  cream background. Fonts: Fraunces (titles) and Inter (text), from Google Fonts (free license).
- **Logo:** the association's own ABH emblem (globe, « A.B.H » banner, U.S. and Texas flags), taken from the
  picture the bureau posts on Facebook. Files: `images/logo-abh.png` (512 px), `images/logo-abh-128.png`
  (top-left of every page), the favicons and app icons in `icons/`, and the sharing picture `images/og-abh.png`.
  To replace it with a sharper original, send the file and regenerate these same files.
- The flag, star and Faso Dan Fani pattern are drawn in code (SVG), so there are no copyright problems.
- The motto **« La Patrie ou la Mort, nous vaincrons »** appears on the homepage.
- Header: logo, menu (À propos, Activités, Événements, Blog & Vlog, Contact ▾ with Organigramme),
  **Adhérer** button and **FR / EN** switch. On phones the menu folds into ☰.

## French and English
Every translatable text has a `data-i18n="key"` attribute; the French text is in the page and the
English text is in `window.I18N_EN` at the bottom of each page. `js/site.js` swaps them when the
visitor presses FR / EN and remembers the choice. Search boxes use `data-i18n-ph` for their hint text.

## Homepage sections
Hero with slideshow · À propos · Entreprises (one box inviting members to promote their business; its button opens an email to contact@ with a short form) · Événements · Actualités du Burkina (latest headlines and
a **"▶ Regarder le JT de la RTB"** button) · Culture · Adhésion (choose Étudiant $25, Individuel $60
or Famille / Entreprise $100 per year) · Contact (email contact@burkinabehouston.org and the Facebook page https://www.facebook.com/abhouston.org) · footer with credits, takedown
contact, privacy link, the copyright notice « © <year> Association des Burkinabè de Houston. Tous droits réservés. » and the credit « Réalisation : S. F. Sanou » (English: « Website by S. F. Sanou »).

### Culture Shorts
Each culture title links to a page about it (new tab): Faso Dan Fani → https://monfasodanfani.com/fr-us ·
FESPACO → https://fespaco.bf/en/welcome-to-fespaco/ · Cuisine → https://fr.wikipedia.org/wiki/Cuisine_burkinab%C3%A8 ·
Masques & musique → https://kumakonda.com/mask-ceremonies-and-festivals-in-burkina-faso/.
The Shorts scroll slowly in a loop (alternate cards scroll in opposite directions) and pause under the mouse or
keyboard focus; for visitors who turned off animations on their device, they stay still and can be swiped.
Each culture card (Faso Dan Fani, FESPACO, Cuisine, Masques & musique) shows 3 YouTube Shorts.
The list is in `data/shorts.json` (topic → `id`, `title`, `channel`). A click opens a vertical player
(`youtube-nocookie.com`, official YouTube player) with ‹ › to move between the topic's Shorts, Esc to
close, and a « © channel · Voir sur YouTube » credit. To change a Short, copy the 11-character id from
`youtube.com/shorts/ID`, check that the video allows embedding, and edit the JSON. The daily website
check tests that every Short can still be embedded.

### Agenda and communiqués
The **Événements à venir** list in `index.html` holds the real events (FR text in the page, EN text in
`I18N_EN` under `e1.*`, `e2.*`, `e3.*`). Below it, a card links to the latest communiqué of the board.
To publish a new communiqué: put the PDF in `communiques/` (name `ABH-communique-YYYY-MM-DD.pdf`),
then change the card's link, date (`cq.kicker`), title (`cq.t`) and summary (`cq.p`) in French and English.
An event can have an « Itinéraire » button (Google Maps link) and an « Ajouter au calendrier » button pointing to a
`.ics` file in `events/` (copy `events/ABH-match-de-gala-2026-12-27.ics` and change the date, times, title and place).
The `SportsEvent` block in the `<head>` of `index.html` describes the event for Google; update or remove it after the event.

### Falling snow (seasonal)
At the end of `js/site.js`, a small block shows falling snow on every page between `SNOW_FROM` and `SNOW_TO`
(Houston time), with a ❄ button (bottom left) to turn it off. Outside those dates it does nothing.
It is skipped for visitors who turned off animations on their device. To show snow again, change the two
dates, raise `VERSION` in `sw.js`, and push.

### New Year greeting with the national anthem
At the end of `js/site.js`: on every page open just before midnight on Dec 31 (Houston time), a 10-second
countdown appears, then a « Bonne année 2027 ! » / « Happy New Year 2027! » window plays the national anthem
« Ditanyè » (official recording © DiscAfri, YouTube video `fKS5kg8dHnI`, played with YouTube's player, credited
with a link). Visitors who come on Jan 1 see the window once per visit. Browsers may block sound until the
visitor taps ▶ in the player. Preview it any day: https://burkinabehouston.org/?nouvelan
For another year, change `MIDNIGHT` and `UNTIL`, raise `VERSION` in `sw.js`, and push.

### « Nos entreprises » (members' businesses)
Under the box « Faites connaître votre entreprise », the list comes from `data/entreprises.json`.
When a member sends their details (the button opens an email to contact@ with a short form), add one entry in
`businesses`, only with their agreement:

```json
{ "name": "Nom de l'entreprise", "category": "restauration",
  "activity": "Ce qu'elle fait, en français", "activity_en": "What it does, in English",
  "city": "Houston (Alief)", "phone": "(713) 555-0100",
  "website": "https://...", "facebook": "https://www.facebook.com/...",
  "logo": "images/entreprises/nom.png" }
```

Only `name` is required. Categories: restauration, beaute, transport, argent, immobilier, services, commerce,
sante, autre (their FR/EN names are in `categories`). Logos go in `images/entreprises/` (square image, about
200×200). Links must start with `https://`. The list is sorted by name; category buttons appear from two
categories on. While the list is empty, visitors see « Soyez la première ! » with the email button.
To remove a business, delete its entry.

## Blog & Vlog page (`blog.html`)
Tabs: Tout · **Journal RTB** · Vlogs · Articles · **Musique** · Actualités.
Direct links: `blog.html#journal`, `#musique`, `#actualites`.
- **Vlogs and articles** come from `data/posts.json` (see the main README, "Publish a vlog").
- **Journal RTB** and **Musique** each have a **search bar** (date or edition for the news; title or
  artist for music) and filter buttons.

## Installable app (PWA) and offline mode
- `manifest.webmanifest` gives the name, colors, icons and shortcuts (Journal RTB, Actualités,
  Adhérer, Cotisation).
- `sw.js` (the "service worker") keeps a copy of the site for offline use. Pages and data are
  always fetched fresh first. **After a big change, raise `VERSION` in `sw.js`** (e.g. `abh-v22` →
  `abh-v23`) so installed copies refresh at once.
- Android visitors see an **Installer** banner; iPhone visitors see how to use Share → Add to Home
  Screen.

The Dec 27 match card has a « Voir l'affiche » button that opens the flyer kept in `archives/photos/`
(a smaller copy, `images/affiche-match-gala-2026-12-27.jpg`, is the event picture for Google).
For a future event, put its flyer in `archives/photos/` with the date first and link it the same way.
