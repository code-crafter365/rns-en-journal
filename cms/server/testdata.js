// Replaces all CMS content with generated test data (10 journals, 120 articles with PDFs, images, board, ...).
//   npm run testdata              only if the database is empty or holds the old sample content
//   npm run testdata -- --force   replace whatever is there (a backup of the database is made first)
// Content lives in cms/testdata/content.js, images in cms/testdata/images/. PDFs are generated.
import fs from 'node:fs';
import path from 'node:path';
import { db, dbFile, dataDir, uploadsDir, cmsRoot } from './db.js';
import * as T from '../testdata/content.js';

const force = process.argv.includes('--force');
const SAMPLE_SLUGS = ['biology', 'chemistry', 'economics', 'education', 'environmental-science', 'sociology'];
const TEST_SLUGS = T.journals.map((j) => j.slug).sort();
const current = db.prepare('SELECT slug FROM journals ORDER BY slug').all().map((r) => r.slug);
const replaceable = current.length === 0 || [SAMPLE_SLUGS, TEST_SLUGS].some((s) => s.join() === current.join());
if (!replaceable && !force) {
  console.error('The database already has your own content. Run with --force to replace it (a backup is made first).');
  process.exit(1);
}

if (current.length) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const backup = path.join(dataDir, `backup-${stamp}.db`);
  await db.backup(backup);
  console.log(`Backup: ${backup}`);
}

// ---- deterministic random numbers, so every run produces the same data ----
let seed = 20261122;
const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = (a) => a[Math.floor(rand() * a.length)];
const sample = (a, n) => { const c = [...a]; const out = []; while (out.length < n && c.length) out.push(c.splice(Math.floor(rand() * c.length), 1)[0]); return out; };

// ---- minimal one-page PDF (Helvetica, ASCII text) ----
const pdfText = (s) => String(s).replace(/·/g, '-').normalize('NFKD').replace(/[^\x20-\x7E]/g, '').replace(/[\\()]/g, '\\$&');
const wrap = (s, max) => {
  const lines = []; let line = '';
  for (const w of String(s).split(/\s+/)) {
    if ((line + ' ' + w).trim().length > max) { lines.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  return lines;
};
function makePdf({ title, authors, source, abstract, keywords }) {
  const ops = []; let y = 780;
  const text = (s, font, size, gap) => { ops.push(`BT /${font} ${size} Tf 56 ${y} Td (${pdfText(s)}) Tj ET`); y -= gap; };
  text(source, 'F1', 9, 34);
  for (const l of wrap(title, 52)) text(l, 'F2', 17, 22);
  y -= 6; text(authors, 'F1', 11, 34);
  text('Abstract', 'F2', 12, 18);
  for (const l of wrap(abstract, 92)) text(l, 'F1', 10.5, 15);
  y -= 10; text(`Keywords: ${keywords}`, 'F3', 10, 40);
  for (const l of wrap('1. Introduction. This is a test PDF generated for the journal CMS. It stands in for the full text of the article and can be replaced by uploading the real PDF on the article page in the CMS.', 92)) text(l, 'F1', 10.5, 15);
  const stream = ops.join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let out = '%PDF-1.4\n'; const offsets = [];
  objs.forEach((o, i) => { offsets.push(Buffer.byteLength(out)); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return out;
}

const ABSTRACTS = [
  (t, f) => `This paper examines ${t}. Building on recent work in ${f}, we combine a review of the literature with new data collected between 2022 and 2025. The results show clear and consistent patterns, and we discuss their implications for further research and practice.`,
  (t, f) => `We present a study on ${t}. A new analytical framework is proposed and tested against existing approaches in ${f}. Comparative results indicate that the proposed approach is both more accurate and easier to apply, and its limitations are discussed.`,
  (t, f) => `The aim of this article is to clarify ${t}. Drawing on case studies and quantitative evidence, the paper identifies the main factors involved and evaluates how they interact. The findings contribute to the ongoing discussion in ${f}.`,
];
// Title Case -> sentence case for use inside a sentence (keeps acronyms such as CNN).
const lowerFirst = (s) => s.split(' ').map((w) => (/^[A-Z][a-z]+$/.test(w) ? w.toLowerCase() : w)).join(' ');

// ---- copy images ----
const imgDir = path.join(cmsRoot, 'testdata', 'images');
const copyImage = (name) => { fs.copyFileSync(path.join(imgDir, name), path.join(uploadsDir, `test-${name}`)); return `test-${name}`; };

// ---- load ----
const load = db.transaction(() => {
  for (const t of ['articles', 'issues', 'journals', 'categories', 'announcements', 'pages', 'board_members', 'settings']) db.prepare(`DELETE FROM ${t}`).run();
  db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('articles','issues','journals','categories','announcements','board_members')").run();

  const catId = {};
  T.categories.forEach((c, i) => { catId[c.slug] = Number(db.prepare('INSERT INTO categories (slug, name, sort_order) VALUES (?, ?, ?)').run(c.slug, c.name, i + 1).lastInsertRowid); });

  const insJournal = db.prepare('INSERT INTO journals (slug, name, description, issn, sort_order, category_id) VALUES (?, ?, ?, ?, ?, ?)');
  const insIssue = db.prepare('INSERT INTO issues (journal_id, volume, number, year, title, cover_path, published_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const insArticle = db.prepare(`INSERT INTO articles (issue_id, title, authors, abstract, keywords, section, pages, doi, pdf_path, views, downloads, published_at)
    VALUES (@issue_id, @title, @authors, @abstract, @keywords, @section, @pages, @doi, @pdf_path, @views, @downloads, @published_at)`);
  let articleCount = 0;

  T.journals.forEach((j, ji) => {
    const description = `${j.name} publishes original research articles, reviews and short communications in ${j.field}. All papers are peer-reviewed by at least two independent experts and published open access.\n\nTopics include ${j.keywords.join(', ')}.`;
    const jid = Number(insJournal.run(j.slug, j.name, description, j.issn, ji + 1, catId[j.category]).lastInsertRowid);
    const cover = copyImage(`cover-${j.slug}.png`);
    T.issues.forEach(([volume, number, year, date], ii) => {
      const iid = Number(insIssue.run(jid, volume, number, year, null, cover, date).lastInsertRowid);
      let page = 1;
      j.titles.slice(ii * 3, ii * 3 + 3).forEach((title, k) => {
        const n = int(1, 4);
        const authors = sample(T.people, n).join(', ');
        const length = int(8, 18);
        const age = T.issues.length - ii; // older issues have more views
        const views = Math.round(int(5, 60) * age * (k === 0 ? 1.6 : 1) + int(0, 25));
        const keywords = sample(j.keywords, 4).join(', ');
        const abstract = pick(ABSTRACTS)(lowerFirst(title), j.field);
        const id = ++articleCount;
        const pdf = `test-article-${id}.pdf`;
        fs.writeFileSync(path.join(uploadsDir, pdf), makePdf({
          title, authors, abstract, keywords,
          source: `${j.name} · Vol. ${volume}, No. ${number} (${year}) · pp. ${page}-${page + length - 1}`,
        }));
        insArticle.run({
          issue_id: iid, title, authors, abstract, keywords,
          section: k === 2 && ii % 2 ? 'Short Communications' : 'Research Articles',
          pages: `${page}-${page + length - 1}`,
          doi: `10.5555/rns.${j.slug}.${year}.${String(id).padStart(3, '0')}`,
          pdf_path: pdf,
          views, downloads: Math.round(views * (0.1 + rand() * 0.25)),
          published_at: date,
        });
        page += length;
      });
    });
  });

  const insAnn = db.prepare('INSERT INTO announcements (published_at, title, body) VALUES (?, ?, ?)');
  for (const a of T.announcements) insAnn.run(...a);
  const insPage = db.prepare('INSERT INTO pages (slug, title, body) VALUES (?, ?, ?)');
  for (const [slug, [title, body]] of Object.entries(T.pages)) insPage.run(slug, title, body);
  const insBoard = db.prepare('INSERT INTO board_members (role, name, job_title, email, sort_order) VALUES (@role, @name, @job_title, @email, @sort_order)');
  T.board.forEach((m, i) => insBoard.run({ ...m, sort_order: i }));

  const insSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries({ ...T.settings, logo: copyImage('logo.svg'), banner_image: copyImage('building.png'), cover_image: copyImage('cover.png') })) insSetting.run(k, v);
  return articleCount;
});

const n = load();
const count = (t) => db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;
console.log(`Test data loaded into ${dbFile}`);
console.log(`  ${count('categories')} categories, ${count('journals')} journals, ${count('issues')} issues, ${n} articles (with PDFs),`);
console.log(`  ${count('announcements')} announcements, ${count('pages')} pages, ${count('board_members')} board members, ${count('settings')} settings`);
