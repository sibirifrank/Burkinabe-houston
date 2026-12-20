# Step 17: Archives (documents and photos)

**Blog & Vlog → Archives** (direct link: https://burkinabehouston.org/blog.html#archives) lists every document and
photo the association publishes on the site, newest first, grouped by year, with buttons Tout / Documents / Photos.
Documents open in a new tab; photos open full size with ‹ › to browse.

## Adding a document or a photo
1. Put the file in the repository:
   - documents (PDF, Word, Excel, PowerPoint, text): `archives/documents/`
   - photos (JPG, PNG, WebP, under about 2 MB): `archives/photos/`
   - communiqués: `communiques/` (also listed)
   On GitHub: open the folder → **Add file → Upload files** → drop the files → **Commit changes**.
2. Name each file with the date first: `2026-12-27-match-de-gala-equipe.jpg`. The date and a title come from the name.
3. A minute later the workflow **Archives list** (`.github/workflows/archives.yml`, script `scripts/build-archives.mjs`)
   adds it to `data/archives.json` and it appears on the site. Titles can be corrected there (`title`, `title_en`, `date`).

Removing a file from those folders removes it from the Archives. Everything in these folders is public: only add photos
of people who agree, and never member lists, phone numbers or bank details.

The homepage communiqué card has a « Toutes nos archives » button.
