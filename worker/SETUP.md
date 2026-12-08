# Membership database: setup (about 15 minutes)

New members fill in the form on **burkinabehouston.org** → a small free relay on **Cloudflare** checks the application → it is added as a new row to **`members.csv` in a PRIVATE GitHub repository** that only the board can see. The website never contains any password.

```
Website form  ──►  Cloudflare Worker (abh-join-worker.js)  ──►  private repo  sibirifrank/abh-membres / members.csv
```

## 1. Create the private repository (GitHub)

1. Go to **https://github.com/new**.
2. Repository name: **`abh-membres`**.
3. Choose **Private** (important!).
4. Tick **Add a README file**, then **Create repository**.

`members.csv` is created automatically with the first application.

## 2. Create a GitHub access key limited to that repository

1. GitHub → your photo → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Token name: `ABH adhésions`. Expiration: **1 year** (put a reminder in your calendar to renew it).
3. **Repository access** → **Only select repositories** → choose **`abh-membres`** only.
4. **Permissions** → **Repository permissions** → **Contents** → **Read and write**. (Leave everything else on "No access".)
5. **Generate token** and copy it (it starts with `github_pat_`). Do not send it to anyone and do not paste it in the website.

## 3. Create the relay (Cloudflare, free)

1. Create a free account at **https://dash.cloudflare.com/sign-up**.
2. **Workers & Pages** → **Create** → **Create Worker** → name it **`abh-adhesions`** → **Deploy**.
3. Click **Edit code**, delete the sample code, paste the whole content of [`abh-join-worker.js`](abh-join-worker.js), then **Deploy**.
4. Go back to the Worker → **Settings** → **Variables and Secrets** → **Add**:

| Type | Name | Value |
|---|---|---|
| **Secret** | `GITHUB_TOKEN` | the token from step 2 |
| Text | `GITHUB_REPO` | `sibirifrank/abh-membres` |
| Text | `ALLOWED_ORIGINS` | `https://burkinabehouston.org,https://www.burkinabehouston.org` |

   Click **Deploy** to save.
5. Copy the Worker's address, shown at the top: `https://abh-adhesions.<your-name>.workers.dev`.

## 4. Connect the website

In `index.html`, find `data-endpoint=""` on the membership form and put the Worker address between the quotes:

```html
<form id="joinForm" class="reveal" novalidate data-endpoint="https://abh-adhesions.<your-name>.workers.dev">
```

(Or just send the address to whoever maintains the site.) Then submit a test application on the site and check that a row appears in `members.csv` in `abh-membres`.

## Using the member list

- **View**: open `members.csv` in the private repository — GitHub shows it as a table.
- **Excel / Google Sheets**: open the file → **Download raw file**, then open it (accents display correctly).
- **Columns**: date, prénom, nom, courriel, téléphone, formule, ville, message, nouvelles (wants news: oui/non), langue, statut. Edit `statut` (e.g. `nouveau` → `payé` → `actif`) with the pencil icon on GitHub.
- **Who can see it**: only people you add in `abh-membres` → **Settings** → **Collaborators**. Never make this repository public.
- **A member asks to be deleted**: edit `members.csv` and remove their line (their data then stays only in the file's history; for a full purge, ask GitHub support or recreate the repository).
- **Be notified of new members**: in `abh-membres`, click **Watch** → **Custom** → tick what you want, or check the repository's commit list ("Nouvelle adhésion : …").

## Security notes

- The token can only touch `abh-membres` (nothing else in your account). If it leaks, delete it on GitHub and create a new one (step 2), then update the secret (step 3.4).
- The relay only accepts applications sent from burkinabehouston.org, ignores bots (hidden trap field, too-fast submissions), limits field sizes, and neutralises spreadsheet formulas.
- Phone numbers that start with `+` are saved with a leading `'` so Excel shows them as text, not as a formula.
