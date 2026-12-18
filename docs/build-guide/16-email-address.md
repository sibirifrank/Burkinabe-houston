# Step 16: The association's email address (Zoho Mail)

**Address:** contact@burkinabehouston.org. Messages are forwarded to the webmaster's personal mailbox
(a copy stays in Zoho).

## What was done (December 18, 2026)
1. **Zoho Mail Lite**, 1 user, 5 GB, $12 per year (zoho.com/mail). The free plan was not chosen because it
   cannot forward mail and has no IMAP/POP.
2. **Domain verified** in Zoho with a TXT record in Namecheap (Advanced DNS → Host Records):
   Host `@`, value `zoho-verification=…zmverify.zoho.com`.
3. **Mailbox created:** `contact@burkinabehouston.org` (it is also the Zoho super administrator).
4. **Mail records** in Namecheap → Advanced DNS → Mail Settings → **Custom MX**:

   | Host | Value | Priority |
   |---|---|---|
   | `@` | `mx.zoho.com` | 10 |
   | `@` | `mx2.zoho.com` | 20 |
   | `@` | `mx3.zoho.com` | 50 |

   Tip: add one row, click the green ✓, refresh the page, then add the next one.
5. **SPF:** TXT, Host `@`, value `v=spf1 include:zohomail.com ~all` (only one `v=spf1` record per host).
6. **DKIM:** Zoho Admin Console (mailadmin.zoho.com) → Domains → burkinabehouston.org → Email Configuration →
   DKIM → selector `zmail` → TXT record in Namecheap, Host `zmail._domainkey`, value `v=DKIM1; k=rsa; p=…`.
7. **Forwarding:** mail.zoho.com → Settings → Mail Forwarding → personal address (confirmed with a code),
   "keep a copy in Zoho".
8. **Tested:** an email sent to contact@ arrived in the personal mailbox, and a reply from Zoho arrived without
   going to spam.

## DNS records that must stay
`google-site-verification` (Google Search Console), `resend._domainkey` and any `send` records (Resend,
welcome emails), `_dmarc`, the Zoho records above, and the GitHub Pages records for `@` and `www`.

## On the website
Contact section of the homepage, the privacy page, and the association's structured data for Google.

## Good to know
- Extra addresses for free: Admin Console → Users → contact → **Email aliases** (for example `info@`,
  `bureau@`); they arrive in the same mailbox. A separate mailbox for another person costs $12 per year.
- Reply as contact@ from Gmail: Gmail → Settings → Accounts → Send mail as → `smtp.zoho.com`, port 465 (SSL),
  user `contact@burkinabehouston.org`, password = a Zoho **app password** (My Account → Security → App Passwords).
- Turn on two-step sign-in: accounts.zoho.com → Security → MFA.
- Welcome email replies: in Cloudflare (Workers → `abh-adhesions` → Settings → Variables), set
  `MAIL_REPLY_TO` to contact@burkinabehouston.org.
- Renewal: yearly in Zoho (billing). Never put the Zoho password or app passwords in this repository.
