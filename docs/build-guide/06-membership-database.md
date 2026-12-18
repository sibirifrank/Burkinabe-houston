# Step 6: Membership form and private member list

```
Form on burkinabehouston.org ──► Cloudflare Worker "abh-adhesions" ──► private repo sibirifrank/abh-membres / members.csv
```
Member data is **never** stored in the public website repository.

1. **Private repository**: GitHub → New repository → `abh-membres` → **Private** → add a README → Create.
2. **Access key limited to that repository**: GitHub → Settings → Developer settings →
   Personal access tokens → **Fine-grained tokens** → Generate:
   repository access **Only select repositories → abh-membres**; permission **Contents: Read and write**;
   expiration 1 year (set a reminder to renew). Copy it (`github_pat_…`) and give it to no one.
3. **Deploy the relay from the website repository** (Cloudflare → Workers & Pages → Create →
   **Import a repository** → `Burkinabe-houston`). The file `wrangler.jsonc` tells Cloudflare to use
   `worker/abh-join-worker.js`, the name `abh-adhesions`, the settings `GITHUB_REPO`,
   `ALLOWED_ORIGINS` and `MAIL_FROM`, and the per-visitor rate limits. Each change to the repository
   redeploys it automatically.
   - Pitfall met: importing `abh-membres` instead gave "Could not detect a directory containing
     static files". Import **Burkinabe-houston**.
4. **Add the key as a secret**: Cloudflare → abh-adhesions → **Settings → Variables and Secrets →
   Add** → type **Secret**, name `GITHUB_TOKEN`, value the token → Deploy.
   - Pitfall met: put it under the Worker's **Variables and Secrets** (runtime), not under
     "Build variables".
5. **Connect the form**: in `index.html` the membership form's `data-endpoint` holds the relay's
   address, `https://abh-adhesions.<cloudflare-subdomain>.workers.dev` (shown at the top of the Worker in Cloudflare).
6. **Check**: open the relay's address in a browser. It shows `"ready": true`.
   Adding `?check=1` also reports whether `members.csv` is reachable. Then send a test application
   and look for the new row in `members.csv`.

## Using the list
Open `members.csv` in `abh-membres` (GitHub shows a table), or *Download raw file* for Excel/Google
Sheets. Columns: date, prénom, nom, courriel, téléphone, formule, ville, message, nouvelles, langue,
statut. Change `statut` (nouveau → payé → actif) with the pencil icon. Details: [`worker/SETUP.md`](../../worker/SETUP.md).

## If an application doesn't appear
- Wait a minute and refresh `members.csv` (GitHub caches pages).
- Open the relay address: `missing` lists any setting not yet added.
- In Cloudflare → abh-adhesions → **Logs**, each application shows "Saved application from…",
  "Ignored as spam…" or "Refused…".
- A visitor with an old installed copy of the site: raising `VERSION` in `sw.js` fixes it.

## Members counter on the homepage
The first figure of the homepage (« membres & familles ») is the real number of members: the relay answers
`https://abh-adhesions.fsanou43.workers.dev/?count` with `{"members": N}`, where N is the number of different
email addresses in `members.csv`. It gives only the number, never names or emails, and keeps it for
5 minutes. Clicking the figure opens the membership form. If the relay can't be reached, a dash (—) is shown.
To leave someone out of the count, delete their row in `members.csv`.
