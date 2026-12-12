# Working on this repository

- Website of the Association des Burkinabè de Houston, served at https://burkinabehouston.org by GitHub Pages.
- **Keep the build guide up to date.** With every change to the website, also update `docs/build-guide/`:
  add a line to `14-timeline.md` (date and what was done) and update the step file that covers the
  part you changed (or add a new numbered step and list it in `docs/build-guide/README.md`).
  Pushing to `docs/build-guide/` rebuilds the PDF and zip automatically (`.github/workflows/build-guide.yml`),
  and the webmaster's computer downloads them every day.
- Webmaster: Sibiri Frank Sanou (keep the "Webmaster" line in the guide).
- Never put passwords, keys, tokens or member data in this public repository or in the guide.
- After a large change to pages, raise `VERSION` in `sw.js`.
