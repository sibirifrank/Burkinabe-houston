# How the ABH website was built: step by step

**Webmaster: Sibiri Frank Sanou**

**Download the latest version:** [PDF](https://github.com/sibirifrank/Burkinabe-houston/releases/download/guide/ABH-build-guide.pdf) · [zip](https://github.com/sibirifrank/Burkinabe-houston/releases/download/guide/ABH-build-guide.zip) (rebuilt automatically every time this guide changes).

This folder records **every step** used to build and run **https://burkinabehouston.org**,
the website of the Association des Burkinabè de Houston (ABH), in the order they were done.
With it, someone new can understand, maintain or rebuild the whole site.

> Never write passwords, keys or tokens in these files: this repository is **public**.
> Secrets live only in Cloudflare, GitHub "Secrets" and Resend (see each step).

## The steps

| # | Step | File |
|---|---|---|
| 1 | Accounts and tools you need | [01-accounts-and-tools.md](01-accounts-and-tools.md) |
| 2 | Create the website and put it online (GitHub Pages) | [02-website-and-hosting.md](02-website-and-hosting.md) |
| 3 | Custom domain burkinabehouston.org (Namecheap) | [03-domain.md](03-domain.md) |
| 4 | Pages, design, French/English, installable app | [04-pages-and-design.md](04-pages-and-design.md) |
| 5 | Automatic daily content: news, music, photos, RTB TV news | [05-automatic-content.md](05-automatic-content.md) |
| 6 | Membership form and private member list (Cloudflare + GitHub) | [06-membership-database.md](06-membership-database.md) |
| 7 | Welcome email to new members (Resend) | [07-welcome-email.md](07-welcome-email.md) |
| 8 | Paying dues: card, Cash App, Zelle | [08-payments.md](08-payments.md) |
| 9 | Organigramme (executive board) | [09-organigramme.md](09-organigramme.md) |
| 10 | Security hardening | [10-security.md](10-security.md) |
| 11 | Android app for Google Play | [11-android-app.md](11-android-app.md) |
| 12 | Google search: flag icon, sitemap, Search Console | [12-google-search.md](12-google-search.md) |
| 13 | Everyday maintenance and troubleshooting | [13-maintenance.md](13-maintenance.md) |
| 14 | Timeline of the project | [14-timeline.md](14-timeline.md) |
| 15 | Daily website check | [15-daily-check.md](15-daily-check.md) |
| 16 | The association's email address (Zoho Mail) | [16-email-address.md](16-email-address.md) |
| 17 | Archives (documents and photos) | [17-archives.md](17-archives.md) |

## How it all fits together

```
                       ┌──────────────── GitHub (public repo sibirifrank/Burkinabe-houston) ───────────────┐
 Visitors ──► burkinabehouston.org ──► GitHub Pages  serves the pages, CSS, JS, data/*.json, images     │
                       │   GitHub Actions (robots) update data/*.json every day / every hour:            │
                       │   news, music, Presidency photos, RTB TV news                                     │
                       └──────────────────────────────────────────────────────────────────────────────────┘
 Membership form ──► Cloudflare Worker "abh-adhesions" ──► private repo sibirifrank/abh-membres / members.csv
                                     └──► Resend ──► welcome email to the new member
 Dues ──► payer.html ──► Stripe (card) · Cash App · Zelle   (the website never sees money or card numbers)
 Android app ──► opens burkinabehouston.org full screen (built by GitHub Actions, published on Google Play)
```

Costs: GitHub, Cloudflare, Resend (up to 3,000 emails a month) and Google Search Console are free.
Paid: the domain name (Namecheap, about $10–15 a year) and, if used, the Google Play account ($25 once).

The other guides in the repository give more detail on each part:
[`README.md`](../../README.md), [`worker/SETUP.md`](../../worker/SETUP.md) and [`android/README.md`](../../android/README.md).
