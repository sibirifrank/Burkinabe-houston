# Step 10: Security hardening

| Threat | Protection in place |
|---|---|
| Overloading the website (DDoS) | Static site on GitHub Pages' worldwide network; nothing to overload |
| Overloading / spamming the membership relay | Cloudflare protection; per-visitor limits (3 applications and 20 status checks per minute, `wrangler.jsonc`); hidden trap field; minimum time to fill the form; size limit (8 KB); one welcome email per address |
| SQL injection | There is no SQL database. The relay only accepts JSON, checks every field, and neutralises spreadsheet formulas (`=`, `+`, `-`, `@`) before writing the CSV |
| Malicious scripts / page hijacking | A strict Content Security Policy on every page (only this site, YouTube, Google Fonts and the relay may load content or receive data); all text from data files is inserted as text, never as HTML |
| Showing the site inside another site (clickjacking) | `js/site.js` refuses to be displayed in a frame |
| Domain or URL hijacking | HTTPS enforced; Namecheap Registrar Lock, auto-renew and 2FA; 2FA on GitHub, Cloudflare and Resend |
| Leaked keys | Keys exist only as secrets in Cloudflare / GitHub; the GitHub key can only touch `abh-membres` and expires after a year |
| Member privacy | Member data only in the **private** repository; privacy policy at `confidentialite.html` |

Checklist to keep doing:
- Renew the GitHub key before it expires (Step 6) and update the Cloudflare secret.
- Keep 2FA on every account; remove board members' access when they leave.
- Never make `abh-membres` public; never paste a key into the website or into these docs.
