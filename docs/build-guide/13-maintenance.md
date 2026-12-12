# Step 13: Everyday maintenance and troubleshooting

## Common tasks
| Task | Where |
|---|---|
| Publish a vlog or article | `data/posts.json` (main README, "Publish a vlog") |
| Change the board | `data/team.json` and `images/bureau/` |
| Add / remove a music artist | `data/music-artists.json` |
| Add / remove a news source | `FEEDS` in `scripts/fetch-news.mjs` |
| Payment details and amounts | `data/payments.json` (+ homepage choices) |
| Events, texts of the homepage | `index.html` (French) and the `I18N_EN` block at the bottom (English) |
| See new members | `members.csv` in the private repo `abh-membres` |
| Welcome email text | `welcomeMessage()` in `worker/abh-join-worker.js` |

Edit on github.com with the pencil icon → **Commit changes**; the site updates in about a minute.
After a large change, raise `VERSION` in `sw.js`.

## Keeping this guide up to date
- Every change to the website adds a line to [14-timeline.md](14-timeline.md) and updates the matching step
  (rule written in `CLAUDE.md` at the root of the repository).
- When `docs/build-guide/` changes, the workflow **Build guide (PDF and zip)** rebuilds the files at:
  `https://github.com/sibirifrank/Burkinabe-houston/releases/download/guide/ABH-build-guide.pdf`
  and `…/ABH-build-guide.zip`.
- The webmaster's Linux computer downloads them to the Desktop every day with this scheduled task
  (`crontab -e`):
  ```
  30 8 * * * cd "$HOME/Desktop" && curl -fsSL -o ABH-build-guide.pdf https://github.com/sibirifrank/Burkinabe-houston/releases/download/guide/ABH-build-guide.pdf && curl -fsSL -o ABH-build-guide.zip https://github.com/sibirifrank/Burkinabe-houston/releases/download/guide/ABH-build-guide.zip
  ```

## Troubleshooting
Start with the latest **Daily website check** report (Actions tab, see [15-daily-check.md](15-daily-check.md)): it usually names the problem.

| Problem | What to check |
|---|---|
| A change doesn't show | Wait 1–2 minutes; reload; on an installed app, raise `VERSION` in `sw.js` |
| News, music or RTB not updating | Actions tab: is the workflow green? Run it manually |
| Membership application missing | Relay address (`ready`, `missing`), Cloudflare Logs, `members.csv` history (Step 6) |
| No welcome email | Relay shows `welcome_email: on`? Resend → Emails; DNS records still verified? |
| Cloudflare deploy fails | It must be connected to `Burkinabe-houston` (with `wrangler.jsonc`) |
| GitHub key expired | Create a new one (Step 6) and replace the `GITHUB_TOKEN` secret |
| Site down / certificate warning | GitHub Settings → Pages; Namecheap DNS records (Step 3); domain not expired |

## Still to provide (content)
Real figures for the homepage statistics; real events and venues; the contact email, phone and
address (contact cards are hidden until then); YouTube links for vlogs; the payment details (Step 8);
the Facebook page's exact address, WhatsApp and Instagram links; a reply-to mailbox for emails; a
destination for "Faire un don".
