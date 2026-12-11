# Step 7: Welcome email to new members (Resend)

Each new member receives a thank-you email, in French or English (the language they used on the
site), with the motto and a green **"Régler ma cotisation"** button to `payer.html`. One email per
address: a repeat application is saved but not emailed again. Preview:
[`worker/welcome-email-preview.png`](../../worker/welcome-email-preview.png).

1. Create a free account at **resend.com**.
2. **Domains → Add domain** → `burkinabehouston.org`. Resend shows the DNS records to add.
3. In Namecheap **Advanced DNS**, add each record exactly as shown. Namecheap adds the domain
   itself, so for `resend._domainkey.burkinabehouston.org` type only `resend._domainkey`, and for
   `send.burkinabehouston.org` type only `send`. A `_dmarc` TXT record `v=DMARC1; p=none;` was also added.
4. Back in Resend → **Verify DNS records**.
5. **API Keys → Create API key** → *Sending access*, domain `burkinabehouston.org`. Copy it (`re_…`).
6. Cloudflare → abh-adhesions → **Settings → Variables and Secrets → Add** → **Secret**
   `RESEND_API_KEY` = the key → Deploy.
7. Optional: add a Text variable `MAIL_REPLY_TO` with the board's mailbox, so replies reach someone.
8. **Check**: the relay address shows `"welcome_email": "on"`. Sent emails are listed in Resend → Emails.

The sender is set in `wrangler.jsonc` (`MAIL_FROM`). The text is in `welcomeMessage()` in
`worker/abh-join-worker.js`.
