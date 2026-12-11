# Step 12: Google search: flag icon, sitemap, Search Console

## On the website
- **Flag icon in Google's sizes**: `favicon.ico` (16/32/48 px) at the root, plus
  `icons/favicon-48.png`, `favicon-96.png` and `favicon.svg`, linked from every page.
- **Name and logo for Google** ("structured data" in `index.html`): site name "Association des
  Burkinabè de Houston" (also "ABH"), logo `icons/icon-512.png`.
- **Share card** for Facebook/WhatsApp: `images/og-abh.png`, with title and description on each page.
- **`robots.txt`** (everything allowed) and **`sitemap.xml`** (the 5 pages).

## In Google Search Console (done on Dec 11, 2026)
1. search.google.com/search-console → **Add property → Domain** → `burkinabehouston.org`.
2. Copy the `google-site-verification=…` line and add it in Namecheap **Advanced DNS** as a
   **TXT Record**, host `@`. Click **Verify**. Keep this record forever.
3. **Sitemaps** → `sitemap.xml` → Submit. Result: *Success, 5 pages discovered*.
4. URL Inspection of `https://burkinabehouston.org/` → live test: crawl allowed, page fetched,
   indexing allowed → **Request indexing**.

Google refreshes the icon on its own schedule, usually within a few days to a few weeks. Until then
it shows a generic globe. For a richer "About the source" panel, create a free **Google Business
Profile** (category Non-profit organization, website burkinabehouston.org) and link the Facebook page
to the site.
