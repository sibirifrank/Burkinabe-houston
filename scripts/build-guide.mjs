// Builds docs/build-guide into one PDF (ABH-build-guide.pdf) in the folder given as argument.
// Used by .github/workflows/build-guide.yml. Needs: npm install marked playwright.
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { marked } from 'marked';
import { chromium } from 'playwright';

const SRC = 'docs/build-guide';
const OUT = process.argv[2] || 'dist';
const WEBMASTER = 'Sibiri Frank Sanou';

const files = ['README.md', ...(await readdir(SRC)).filter((f) => /^\d\d-.*\.md$/.test(f)).sort()];
const sections = [];
for (const f of files) {
  let md = await readFile(path.join(SRC, f), 'utf-8');
  md = md.replace(/\]\((\d\d-[\w-]+)\.md\)/g, '](#$1)');            // links between steps jump inside the PDF
  sections.push(`<section id="${f.replace(/\.md$/, '')}">${marked.parse(md)}</section>`);
}
const updated = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Chicago' });
const css = `body{font-family:Inter,Arial,sans-serif;color:#1d1b19;line-height:1.5;font-size:11pt;margin:0}
h1{font-family:Georgia,serif;color:#b71c1c;border-bottom:3px solid #009a44;padding-bottom:6px;font-size:20pt}
h2{color:#00733a;font-size:14pt;margin-top:18px}
section{page-break-before:always}
table{border-collapse:collapse;width:100%;margin:10px 0;font-size:9.5pt}th,td{border:1px solid #d8cfbf;padding:5px 7px;text-align:left;vertical-align:top}th{background:#f4efe4}
code{background:#f4efe4;padding:1px 4px;border-radius:3px;font-size:9pt}
pre{background:#f4efe4;padding:10px;border-radius:6px;font-size:6.2pt;white-space:pre;overflow:hidden;page-break-inside:avoid}pre code{background:none;padding:0;font-size:inherit}
a{color:#00733a}.cover{text-align:center;padding-top:200px}.cover h1{border:0;font-size:30pt}
.flag{display:inline-block;width:120px;height:80px;background:linear-gradient(#d32f2f 0 50%,#009a44 50% 100%);position:relative;border-radius:6px}
.flag svg{position:absolute;left:35px;top:15px}`;
const flag = '<span class="flag"><svg width="50" height="50" viewBox="16 16 28 28"><polygon fill="#fcd116" points="30,17 33.5,26.5 43.5,26.5 35.5,32.5 38.5,42 30,36 21.5,42 24.5,32.5 16.5,26.5 26.5,26.5"/></svg></span>';
const cover = `<div class="cover">${flag}<h1>Association des Burkinabè de Houston</h1>
<p style="font-size:16pt">How the website burkinabehouston.org was built<br>Step-by-step guide</p>
<p style="margin-top:40px;font-size:14pt">Webmaster : <b>${WEBMASTER}</b></p><p>Updated ${updated}</p></div>`;
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>ABH build guide</title><style>${css}</style></head><body>${cover}${sections.join('')}</body></html>`;

await mkdir(OUT, { recursive: true });
await writeFile(path.join(OUT, 'guide.html'), html);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: 'load' });
await page.pdf({
  path: path.join(OUT, 'ABH-build-guide.pdf'), format: 'Letter', printBackground: true,
  margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
  displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: `<div style="font-size:8px;width:100%;text-align:center;color:#888">ABH website build guide · Webmaster: ${WEBMASTER} · page <span class="pageNumber"></span> / <span class="totalPages"></span></div>`,
});
await browser.close();
console.log(`Built ${path.join(OUT, 'ABH-build-guide.pdf')} from ${files.length} files`);
