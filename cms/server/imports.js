// PDF import: upload a folder of article PDFs, read their metadata, review/edit, then
//  - export a ZIP (one MySQL .sql file + the PDFs), and/or
//  - add the articles to the CMS journals (so they are published with the next deploy).
import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import yazl from 'yazl';
import { db, importsDir, uploadsDir } from './db.js';
import { extractMetadata } from './pdfmeta.js';
import { buildMysql, buildMysqlDump, DUMP_TABLES } from './mysql.js';
import { referencedFiles } from '../../server/src/schema.js';

const r = Router();
const incoming = path.join(importsDir, '.incoming');
fs.mkdirSync(incoming, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({ destination: incoming, filename: (_q, _f, cb) => cb(null, crypto.randomUUID()) }),
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_q, f, cb) => cb(null, /\.pdf$/i.test(f.originalname) || f.mimetype === 'application/pdf'),
});

const FIELDS = ['title', 'authors', 'abstract', 'keywords', 'section', 'pages', 'doi', 'journal_id', 'volume', 'number', 'year', 'published_at'];
const INTS = new Set(['journal_id', 'volume', 'number', 'year']);
const REQUIRED = ['title', 'authors', 'journal_id', 'volume', 'number', 'year'];
const LABEL = { title: 'title', authors: 'authors', journal_id: 'journal', volume: 'volume', number: 'number', year: 'year', abstract: 'abstract', keywords: 'keywords' };

const value = (k, v) => {
  if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) return null;
  if (INTS.has(k)) { const n = Number(v); return Number.isInteger(n) ? n : null; }
  return typeof v === 'string' ? v.trim() : v;
};
const batchDir = (id) => path.join(importsDir, String(id));
const safeName = (s) => String(s).normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f]+/g, '-').replace(/^\.+/, '').trim().slice(0, 180) || 'file';
const folderName = (s) => safeName(s).replace(/\s+/g, '-');
const withStatus = (it) => ({
  ...it,
  missing: REQUIRED.filter((k) => it[k] == null).map((k) => LABEL[k]),
  check: ['abstract', 'keywords'].filter((k) => it[k] == null).map((k) => LABEL[k]),
  added: Boolean(it.article_id && db.prepare('SELECT 1 FROM articles WHERE id = ?').get(it.article_id)),
});
const getBatch = (id) => db.prepare('SELECT * FROM import_batches WHERE id = ?').get(id);
const getItem = (batch, id) => db.prepare('SELECT * FROM import_items WHERE batch_id = ? AND id = ?').get(batch, id);

// ---- batches -------------------------------------------------------------
r.get('/imports', (_req, res) => {
  const rows = db.prepare(`SELECT b.*, COUNT(i.id) items,
      SUM(CASE WHEN i.title IS NULL OR i.authors IS NULL OR i.journal_id IS NULL OR i.volume IS NULL OR i.number IS NULL OR i.year IS NULL THEN 1 ELSE 0 END) incomplete,
      SUM(CASE WHEN i.article_id IN (SELECT id FROM articles) THEN 1 ELSE 0 END) added
    FROM import_batches b LEFT JOIN import_items i ON i.batch_id = b.id GROUP BY b.id ORDER BY b.id DESC`).all();
  res.json(rows);
});

// Upload a folder. Fields: name (folder name), files: pdfs[]. A batch with the same name gets the new files added.
// Express 4 does not catch rejected promises: pass errors on explicitly.
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

r.post('/imports', upload.array('pdfs'), wrap(async (req, res) => {
  const files = req.files || [];
  try {
    if (!files.length) return res.status(400).json({ error: 'No PDF files in the selected folder.' });
    const name = folderName(req.body.name || new Date().toISOString().slice(0, 7));
    let batch = db.prepare('SELECT * FROM import_batches WHERE name = ?').get(name);
    if (!batch) batch = getBatch(db.prepare('INSERT INTO import_batches (name) VALUES (?)').run(name).lastInsertRowid);
    fs.mkdirSync(batchDir(batch.id), { recursive: true });

    const journals = db.prepare('SELECT id, name, issn FROM journals').all();
    const defaults = Object.fromEntries(['journal_id', 'volume', 'number', 'year'].map((k) => [k, value(k, req.body[k])]));
    const exists = db.prepare('SELECT 1 FROM import_items WHERE batch_id = ? AND file_name = ?');
    const insert = db.prepare(`INSERT INTO import_items (batch_id, file_name, ${FIELDS.join(', ')}, page_count, found, note)
      VALUES (@batch_id, @file_name, ${FIELDS.map((f) => '@' + f).join(', ')}, @page_count, @found, @note)`);
    let added = 0; const skipped = [];
    for (const f of files) {
      // busboy reports UTF-8 names as latin1
      const original = safeName(path.basename(Buffer.from(f.originalname, 'latin1').toString('utf8')));
      if (exists.get(batch.id, original)) { skipped.push(original); fs.rmSync(f.path, { force: true }); continue; }
      const dest = path.join(batchDir(batch.id), original);
      fs.renameSync(f.path, dest);
      const m = await extractMetadata(dest, { journals, folder: name });
      const row = { batch_id: batch.id, file_name: original, page_count: m.page_count, note: m.error || null, section: null };
      for (const k of FIELDS) if (k !== 'section') row[k] = m[k] ?? null;
      for (const [k, v] of Object.entries(defaults)) if (v != null) row[k] = v; // choices made on the import form win
      row.found = m.found.join(',');
      insert.run(row);
      added++;
    }
    res.status(201).json({ id: batch.id, name, added, skipped });
  } finally {
    for (const f of files) fs.rmSync(f.path, { force: true });
  }
}));

r.get('/imports/:id', (req, res) => {
  const batch = getBatch(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Not found' });
  const items = db.prepare(`SELECT i.id, i.file_name, i.title, i.authors, i.journal_id, j.name journal_name, i.volume, i.number, i.year,
      i.published_at, i.pages, i.doi, i.abstract IS NOT NULL has_abstract, i.keywords, i.abstract, i.page_count, i.note, i.article_id
    FROM import_items i LEFT JOIN journals j ON j.id = i.journal_id WHERE i.batch_id = ? ORDER BY i.file_name`).all(batch.id);
  res.json({ ...batch, items: items.map((it) => { const s = withStatus(it); delete s.abstract; return s; }) });
});

r.delete('/imports/:id', (req, res) => {
  const info = db.prepare('DELETE FROM import_batches WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Not found' });
  fs.rmSync(batchDir(Number(req.params.id)), { recursive: true, force: true });
  res.json({ ok: true });
});

// Set the same journal / issue / date / section on several items (ids) or on all items of the batch.
r.put('/imports/:id/bulk', (req, res) => {
  if (!getBatch(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const set = Object.fromEntries(['journal_id', 'volume', 'number', 'year', 'published_at', 'section']
    .map((k) => [k, value(k, req.body[k])]).filter(([, v]) => v != null));
  if (!Object.keys(set).length) return res.status(400).json({ error: 'Nothing to change.' });
  const ids = Array.isArray(req.body.ids) && req.body.ids.length ? req.body.ids.map(Number) : null;
  const sql = `UPDATE import_items SET ${Object.keys(set).map((k) => `${k} = @${k}`).join(', ')} WHERE batch_id = @batch`
    + (ids ? ` AND id IN (${ids.map((n) => Number.isInteger(n) ? n : 0).join(',')})` : '');
  const info = db.prepare(sql).run({ ...set, batch: req.params.id });
  res.json({ changed: info.changes });
});

// ---- items ---------------------------------------------------------------
r.get('/imports/:id/items/:item', (req, res) => {
  const it = getItem(req.params.id, req.params.item);
  if (!it) return res.status(404).json({ error: 'Not found' });
  const ids = db.prepare('SELECT id FROM import_items WHERE batch_id = ? ORDER BY file_name').all(req.params.id).map((x) => x.id);
  const at = ids.indexOf(it.id);
  res.json({ ...withStatus(it), batch_name: getBatch(req.params.id).name, prev: ids[at - 1] ?? null, next: ids[at + 1] ?? null, position: at + 1, total: ids.length });
});

r.put('/imports/:id/items/:item', multer().none(), (req, res) => {
  const it = getItem(req.params.id, req.params.item);
  if (!it) return res.status(404).json({ error: 'Not found' });
  const d = Object.fromEntries(FIELDS.filter((k) => k in req.body).map((k) => [k, value(k, req.body[k])]));
  if (Object.keys(d).length) db.prepare(`UPDATE import_items SET ${Object.keys(d).map((k) => `${k} = @${k}`).join(', ')} WHERE id = @id`).run({ ...d, id: it.id });
  res.json(withStatus(getItem(req.params.id, it.id)));
});

r.delete('/imports/:id/items/:item', (req, res) => {
  const it = getItem(req.params.id, req.params.item);
  if (!it) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM import_items WHERE id = ?').run(it.id);
  fs.rmSync(path.join(batchDir(it.batch_id), it.file_name), { force: true });
  res.json({ ok: true });
});

// Items that cannot be exported/added yet, as a readable error.
function incomplete(items) {
  const bad = items.map(withStatus).filter((i) => i.missing.length);
  if (!bad.length) return null;
  return `${bad.length} article${bad.length === 1 ? ' is' : 's are'} missing required details: `
    + bad.slice(0, 5).map((i) => `${i.file_name} (${i.missing.join(', ')})`).join('; ') + (bad.length > 5 ? '; …' : '');
}

// ---- add to the CMS journals ---------------------------------------------
r.post('/imports/:id/add', (req, res) => {
  const batch = getBatch(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Not found' });
  const items = db.prepare('SELECT * FROM import_items WHERE batch_id = ? ORDER BY file_name').all(batch.id);
  const err = incomplete(items);
  if (err) return res.status(400).json({ error: err });

  const findIssue = db.prepare('SELECT id FROM issues WHERE journal_id = ? AND volume = ? AND number = ?');
  const addIssue = db.prepare('INSERT INTO issues (journal_id, volume, number, year, published_at) VALUES (?, ?, ?, ?, ?)');
  const cols = ['issue_id', 'title', 'authors', 'abstract', 'keywords', 'section', 'pages', 'doi', 'published_at'];
  const insert = db.prepare(`INSERT INTO articles (${cols.join(', ')}, pdf_path) VALUES (${cols.map((c) => '@' + c).join(', ')}, @pdf_path)`);
  const update = db.prepare(`UPDATE articles SET ${cols.map((c) => `${c} = @${c}`).join(', ')} WHERE id = @id`);
  const copied = [];
  let created = 0, updated = 0, issues = 0;
  try {
    db.transaction(() => {
      for (const it of items) {
        let issue = findIssue.get(it.journal_id, it.volume, it.number)?.id;
        if (!issue) { issue = Number(addIssue.run(it.journal_id, it.volume, it.number, it.year, it.published_at).lastInsertRowid); issues++; }
        const row = { ...it, issue_id: issue };
        const existing = it.article_id && db.prepare('SELECT id, pdf_path FROM articles WHERE id = ?').get(it.article_id);
        if (existing) { update.run({ ...row, id: existing.id }); updated++; continue; }
        const pdf = `${crypto.randomUUID()}.pdf`;
        fs.copyFileSync(path.join(batchDir(batch.id), it.file_name), path.join(uploadsDir, pdf));
        copied.push(pdf);
        const id = Number(insert.run({ ...row, pdf_path: pdf }).lastInsertRowid);
        db.prepare('UPDATE import_items SET article_id = ? WHERE id = ?').run(id, it.id);
        created++;
      }
    })();
  } catch (e) {
    for (const f of copied) fs.rmSync(path.join(uploadsDir, f), { force: true });
    throw e;
  }
  res.json({ created, updated, issues });
});

// ---- ZIP export: <name>.sql (MySQL) + <name>/<file>.pdf --------------------
r.get('/imports/:id/export', (req, res) => {
  const batch = getBatch(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Not found' });
  const items = db.prepare('SELECT * FROM import_items WHERE batch_id = ? ORDER BY file_name').all(batch.id);
  if (!items.length) return res.status(400).json({ error: 'This import has no PDFs.' });
  const err = incomplete(items);
  if (err) return res.status(400).json({ error: err });

  const journals = new Map(db.prepare('SELECT * FROM journals').all().map((j) => [j.id, j]));
  const zip = new yazl.ZipFile();
  zip.addBuffer(Buffer.from(buildMysql(batch.name, items, journals), 'utf8'), `${batch.name}.sql`);
  for (const it of items) zip.addFile(path.join(batchDir(batch.id), it.file_name), `${batch.name}/${it.file_name}`, { compress: false });
  zip.end();
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(batch.name)}.zip"; filename*=UTF-8''${encodeURIComponent(batch.name)}.zip`);
  zip.outputStream.pipe(res);
});

// ---- whole database: journal.sql (MySQL) + uploads/ (every file the content uses) ----
r.get('/db-export/summary', (_req, res) => {
  const counts = Object.fromEntries(DUMP_TABLES.map((t) => [t, db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n]));
  const files = referencedFiles(db);
  const present = files.filter((f) => fs.existsSync(path.join(uploadsDir, path.basename(f))));
  const bytes = present.reduce((s, f) => s + fs.statSync(path.join(uploadsDir, path.basename(f))).size, 0);
  res.json({ counts, files: present.length, missing: files.length - present.length, bytes });
});

r.get('/db-export', (_req, res) => {
  const zip = new yazl.ZipFile();
  zip.addBuffer(Buffer.from(buildMysqlDump(db), 'utf8'), 'journal.sql');
  for (const f of referencedFiles(db)) {
    const file = path.join(uploadsDir, path.basename(f));
    if (fs.existsSync(file)) zip.addFile(file, `uploads/${path.basename(f)}`, { compress: !/\.(pdf|jpe?g|png|webp)$/i.test(f) });
  }
  zip.end();
  const name = `journal-db-${new Date().toISOString().slice(0, 10)}.zip`;
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  zip.outputStream.pipe(res);
});

export default r;
