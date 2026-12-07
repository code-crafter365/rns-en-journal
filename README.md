# Open Scholar Press: journal publishing platform

Two parts, for two machines:

| Folder | Runs on | What it is |
|---|---|---|
| `cms/` | **local machine only** | The CMS: edit journals, issues, articles, announcements and pages, upload PDFs, publish |
| `server/` + `client/` | **live server** (and locally for preview) | The public website: read-only, no login, no admin |

```
LOCAL MACHINE                                         LIVE SERVER
cms/  ── edit metadata + PDFs                         server/ + client/  (public site)
  data/journal.db   (master database)                   data/journal.db  (copy)
  uploads/          (master PDFs, covers)               uploads/         (copy)
        │  Publish
        ▼
  deploy/journal.sql + deploy/uploads/  ── rsync / copy ──►  npm run db:import
```

Everything is Node 18+ and SQLite. No database server is needed.

## Quick start (local machine)
After installing dependencies (`npm install` in `cms/`, `server/` and `client/`), run from the project root:
```bash
npm run dev
```
This starts all four parts: CMS API (4100), CMS editor http://localhost:5174, public API (4000) and public site http://localhost:5173.
If a page shows "proxy error" or no data, one of these is not running.

## 1. CMS (local machine)
```bash
cd cms
npm install
npm run setup        # creates cms/.env (random password) and the database; add -- --sample for demo content
npm run testdata     # optional: full test content (10 journals, 120 articles with PDFs, images); -- --force replaces existing content after a backup
npm start            # builds the UI and opens the CMS at http://localhost:4100
```
Log in with `ADMIN_USERNAME` / `ADMIN_PASSWORD` from `cms/.env`. The CMS listens on 127.0.0.1 only.

| Section | What you manage |
|---|---|
| Dashboard | Counts, articles missing a PDF, whether live is up to date |
| Articles | Search and filter by journal, issue or missing PDF; edit metadata; upload, replace or remove the PDF |
| Issues | Volume, number, year, cover image |
| Categories | Subject areas (e.g. Social Science, Natural Science); each one is a home page section |
| Journals | Name, category, URL slug, ISSN, aims and scope |
| Announcements, Pages | News items; About / For Authors / Editorial Board / Contact |
| Editorial board | Editor in Chief and Editors (name, job title, email), shown in the footer |
| Site settings | Banner title, description, logo, publisher building image; home cover image and caption; reviewer count; publisher name, address, emails; copyright line |
| Publish | Build the deploy package, or deploy to live in one click |

Replaced or deleted PDFs are removed from `cms/uploads` automatically.
For UI development: `npm run dev:api` and `npm run dev:ui` (http://localhost:5174).

### PDF import (folder of article PDFs → metadata → ZIP)
1. **PDF import** → choose a folder such as `2026-12` → *Import and read PDFs*.
   Each PDF is read automatically: title, authors, abstract, keywords, DOI, pages, journal (by ISSN or name),
   volume/number/year. A folder named `YYYY-MM` sets the year and the publication date (1st of the month).
   Optionally pick the journal / volume / number on the import form to apply them to every PDF.
2. Review the list. *Missing: …* marks details needed for export; open an article to edit it next to the PDF
   (✓ marks values read from the PDF), or set journal / issue / date / section for several articles at once.
   Scanned PDFs without a text layer have to be filled in by hand.
3. **Export ZIP (SQL + PDFs)** downloads `2026-12.zip`:
   ```
   2026-12.sql        MySQL script (creates journals/issues/articles tables if missing, adds missing journals/issues,
                      inserts the articles; re-running it updates instead of duplicating, matched by pdf_path)
   2026-12/*.pdf      the PDFs; pdf_path in the SQL is "2026-12/<file>.pdf"
   ```
   On the target server: copy the `2026-12` folder into the uploads directory, then `mysql -u USER -p DATABASE < 2026-12.sql`.
4. Optional: **Add to journals** puts the articles into the CMS as well (creating issues when needed), so they go live with the next *Publish*. Running it again updates them.

Imported PDFs are kept in `cms/data/imports/` until the import is deleted. Importing the same folder name again adds only new files.

### DB export (whole database → ZIP)
**DB export** in the sidebar downloads `journal-db-<date>.zip`: `journal.sql` (MySQL: DROP + CREATE + INSERT for all content tables,
including view/download counts) and `uploads/` with every PDF and image the content uses.
On the target: copy `uploads/*` into the uploads directory, then `mysql -u USER -p DATABASE < journal.sql`.
This replaces the content tables; to add only newly imported articles, use *Export ZIP* on a PDF import.

### Home page layout
1. Header (orange, dark-red title): logo and site title, description below, navigation; the publisher building image fades in on the right (Site settings)
2. Journal cover image with an optional caption (e.g. "7 Journals in English / Published Annually"), Articles / Authors / Reviewers counts, and the latest announcements. Articles and authors are counted automatically; the reviewer count is set in Site settings.
3. Journals: the list of journal names as links
4. One section per category (e.g. Social Science, Natural Science), each with Popular / Recent tabs showing 10 articles in two columns from all journals in that category
5. Footer: Editorial board · Journals · total views and downloads with the publisher's contact details; copyright bar below (text set in Site settings)

PDF links go through `/api/articles/:id/download`, which counts downloads. View and download counts on live are kept across deploys.

## 2. Preview the public site locally (optional)
`server/.env` on the local machine points at the CMS data, so the preview shows your edits right away:
```
DB_FILE=../cms/data/journal.db
UPLOADS_DIR=../cms/uploads
```
```bash
cd client && npm install && npm run build
cd ../server && npm install && npm start     # http://localhost:4000
```

## 3. Live server: first-time setup
Copy only `server/` and `client/` (not `cms/`). Then:
```bash
cd client && npm install && npm run build
cd ../server && npm install
echo "PORT=4000" > .env      # no DB_FILE / UPLOADS_DIR: uses server/data and server/uploads
npm start                    # keep it running with pm2 or systemd
```

## 4. Publishing (local → live)
The package is `cms/deploy/`:
- `journal.sql`: all content as SQL (no login data)
- `uploads/`: only the PDFs and covers in use
- `manifest.json`

Article IDs, slugs and file names are kept, so every live URL matches local. Live view counts are kept.
The import runs as one transaction while the site is running, so there is no restart or downtime.

**One click.** In `cms/.env` set:
```
DEPLOY_HOST=user@your-live-server
DEPLOY_PATH=/var/www/journal-rns      # folder on live that contains server/
```
Restart the CMS, then go to **Publish → Deploy to live** (or run `npm run deploy` in `cms/`).
This needs ssh key login (no password prompt), `rsync` on both machines, and `npm` on the live server's
non-interactive PATH.

**Manual** (FTP, scp, hosting panel):
1. CMS → Publish → **Build package only** (or `npm run export` in `cms/`)
2. Copy `cms/deploy/` to the live server as `<project>/deploy/`
3. On live: `cd server && npm run db:import -- ../deploy --prune`

`--prune` deletes PDFs on live that are no longer used.

## Rebranding
- Site name/tagline: `client/src/config.js` and `<title>` in `client/index.html`
- Colors/fonts: CSS variables at the top of `client/src/styles.css`
- Journals, issues, articles, announcements, About/Guidelines/Board/Contact pages: the CMS

