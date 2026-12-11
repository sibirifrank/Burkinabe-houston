# Step 3: Custom domain burkinabehouston.org (Namecheap)

1. Buy `burkinabehouston.org` at Namecheap. Turn on **Auto-renew**, **Registrar Lock** and
   two-step verification for the Namecheap account.
2. In the repository, the file **`CNAME`** contains just `burkinabehouston.org`. It tells
   GitHub Pages which domain to serve.
3. In **Namecheap → Domain List → Manage → Advanced DNS**, remove the parking records and add:

| Type | Host | Value |
|---|---|---|
| A Record | `@` | `185.199.108.153` |
| A Record | `@` | `185.199.109.153` |
| A Record | `@` | `185.199.110.153` |
| A Record | `@` | `185.199.111.153` |
| CNAME Record | `www` | `sibirifrank.github.io.` |

4. GitHub → **Settings → Pages**: the custom domain shows `burkinabehouston.org`. Once the
   certificate is ready (up to a day), tick **Enforce HTTPS**.
5. Check: `http://` and `www.` addresses both redirect to `https://burkinabehouston.org`.

Other DNS records added later in the same screen (keep them):

| Type | Host | Purpose | Step |
|---|---|---|---|
| TXT | `resend._domainkey` | Signature for the welcome emails | [07](07-welcome-email.md) |
| TXT | `_dmarc` | Email anti-spoofing policy | [07](07-welcome-email.md) |
| MX / TXT | `send` | Any other record Resend's Domains page lists for sending | [07](07-welcome-email.md) |
| TXT | `@` | `google-site-verification=…` proves ownership to Google | [12](12-google-search.md) |
