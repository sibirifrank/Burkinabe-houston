# Step 1: Accounts and tools you need

| Account | What it is used for | Cost |
|---|---|---|
| **GitHub** (account `sibirifrank`) | Stores the website's files, publishes the site (GitHub Pages), runs the daily robots (GitHub Actions), keeps the private member list | Free |
| **Namecheap** | Owns the domain name `burkinabehouston.org` and its DNS records | About $10–15 a year |
| **Cloudflare** | Runs the small "relay" (Worker `abh-adhesions`) that saves membership applications | Free |
| **Resend** | Sends the welcome email from `bienvenue@burkinabehouston.org` | Free up to 3,000 emails a month |
| **Google Search Console** | Tells Google about the site (sitemap, indexing) | Free |
| Stripe, Cash App for Business, Zelle | Receiving membership dues (optional) | Fees per payment (Stripe, Cash App) |
| Google Play Console | Publishing the Android app (optional) | $25 once |

**Protect every account:** turn on two-step verification (2FA) on GitHub, Namecheap, Cloudflare,
Resend and the email address used for them. On Namecheap also keep **Registrar Lock** and
**Auto-renew** on (Domain List → Manage).

No software has to be installed: everything can be done in a web browser. To preview the
site on a computer, any simple web server works, for example `python3 -m http.server`
in the site's folder, then open http://localhost:8000.
