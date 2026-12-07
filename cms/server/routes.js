import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, uploadsDir } from './db.js';
import { login, requireAuth } from './auth.js';
import { exportBundle, publishStatus, articlesWithoutPdf } from './bundle.js';
import { deploy } from './deploy.js';
import { SETTING_FILES } from '../../server/src/schema.js';
import importRoutes from './imports.js';

const r = Router();

// ---- uploads -------------------------------------------------------------
const IMAGES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const ACCEPT = {
  pdf: { 'application/pdf': '.pdf' },
  cover: IMAGES,
  logo: { ...IMAGES, 'image/svg+xml': '.svg' },
  banner_image: IMAGES,
  cover_image: IMAGES,
};
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, f, cb) => cb(null, crypto.randomUUID() + ACCEPT[f.fieldname][f.mimetype]),
  }),
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_req, f, cb) => (ACCEPT[f.fieldname]?.[f.mimetype]
    ? cb(null, true)
    : cb(Object.assign(new Error(`Unsupported file for "${f.fieldname}": ${f.mimetype}`), { status: 400 }))),
});

// Files a row (and anything it cascades to) points at — collected before a change, cleaned after.
const FILES_SQL = {
  articles: 'SELECT pdf_path f FROM articles WHERE id = @id',
  issues: `SELECT cover_path f FROM issues WHERE id = @id
           UNION ALL SELECT pdf_path FROM articles WHERE issue_id = @id`,
  journals: `SELECT cover_path f FROM issues WHERE journal_id = @id
             UNION ALL SELECT a.pdf_path FROM articles a JOIN issues i ON i.id = a.issue_id WHERE i.journal_id = @id`,
};
const filesOf = (table, id) => (FILES_SQL[table] ? db.prepare(FILES_SQL[table]).all({ id }).map((x) => x.f) : []);
const isUsed = db.prepare(`SELECT 1 FROM articles WHERE pdf_path = @f UNION SELECT 1 FROM issues WHERE cover_path = @f
  UNION SELECT 1 FROM settings WHERE value = @f AND key IN (${SETTING_FILES.map((k) => `'${k}'`).join(',')})`);
function removeUnused(files) {
  for (const f of files) if (f && !isUsed.get({ f })) fs.rmSync(path.join(uploadsDir, path.basename(f)), { force: true });
}

const clean = (v) => (v === undefined || (typeof v === 'string' && v.trim() === '') ? null : typeof v === 'string' ? v.trim() : v);
const notFound = (res) => res.status(404).json({ error: 'Not found' });

// ---- auth ----------------------------------------------------------------
r.post('/login', login);
r.use(requireAuth);
r.use(importRoutes);

// ---- generic CRUD --------------------------------------------------------
function crud(table, fields, { list, file, defaults = {} }) {
  const mw = file ? upload.single(file.input) : upload.none();
  const data = (req) => Object.fromEntries(fields.map((f) => [f, clean(req.body[f]) ?? defaults[f] ?? null]));

  r.get(`/${table}`, (req, res) => res.json(list(req.query)));
  r.get(`/${table}/:id`, (req, res) => {
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id);
    row ? res.json(row) : notFound(res);
  });
  r.post(`/${table}`, mw, (req, res) => {
    const d = data(req);
    if (file && req.file) d[file.column] = req.file.filename;
    const cols = Object.keys(d);
    const info = db.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((c) => '@' + c).join(', ')})`).run(d);
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  });
  r.put(`/${table}/:id`, mw, (req, res) => {
    const d = data(req);
    let replaced = [];
    if (file && (req.file || req.body[`remove_${file.input}`])) {
      replaced = filesOf(table, req.params.id);
      d[file.column] = req.file ? req.file.filename : null;
    }
    const sets = Object.keys(d).map((c) => `${c} = @${c}`).join(', ');
    const info = db.prepare(`UPDATE ${table} SET ${sets} WHERE id = @id`).run({ ...d, id: req.params.id });
    if (!info.changes) { if (req.file) removeUnused([req.file.filename]); return notFound(res); }
    removeUnused(replaced);
    res.json({ ok: true });
  });
  r.delete(`/${table}/:id`, (req, res) => {
    const files = filesOf(table, req.params.id);
    const info = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
    if (!info.changes) return notFound(res);
    removeUnused(files);
    res.json({ ok: true });
  });
}

crud('categories', ['name', 'slug', 'sort_order'], {
  defaults: { sort_order: 0 },
  list: () => db.prepare(
    `SELECT c.*, (SELECT COUNT(*) FROM journals WHERE category_id = c.id) journal_count
     FROM categories c ORDER BY c.sort_order, c.name`).all(),
});

crud('journals', ['name', 'slug', 'category_id', 'issn', 'description', 'sort_order'], {
  defaults: { sort_order: 0 },
  list: () => db.prepare(
    `SELECT j.*, c.name category_name, (SELECT COUNT(*) FROM issues WHERE journal_id = j.id) issue_count
     FROM journals j LEFT JOIN categories c ON c.id = j.category_id
     ORDER BY c.sort_order IS NULL, c.sort_order, j.sort_order, j.name`).all(),
});

crud('issues', ['journal_id', 'volume', 'number', 'year', 'title', 'published_at'], {
  file: { input: 'cover', column: 'cover_path' },
  list: (q) => db.prepare(
    `SELECT i.*, j.name journal_name, (SELECT COUNT(*) FROM articles WHERE issue_id = i.id) article_count
     FROM issues i JOIN journals j ON j.id = i.journal_id
     WHERE (@journal IS NULL OR i.journal_id = @journal)
     ORDER BY j.sort_order, j.name, i.year DESC, i.volume DESC, i.number DESC`).all({ journal: clean(q.journal_id) }),
});

crud('articles', ['issue_id', 'title', 'authors', 'section', 'abstract', 'keywords', 'pages', 'doi', 'published_at'], {
  file: { input: 'pdf', column: 'pdf_path' },
  list: (q) => {
    const s = clean(q.q);
    return db.prepare(
      `SELECT a.id, a.title, a.authors, a.section, a.pages, a.pdf_path, a.published_at,
              i.id issue_id, i.volume, i.number, i.year, j.id journal_id, j.name journal_name
       FROM articles a JOIN issues i ON i.id = a.issue_id JOIN journals j ON j.id = i.journal_id
       WHERE (@issue IS NULL OR a.issue_id = @issue)
         AND (@journal IS NULL OR j.id = @journal)
         AND (@missing IS NULL OR a.pdf_path IS NULL)
         AND (@like IS NULL OR a.title LIKE @like OR a.authors LIKE @like OR a.doi LIKE @like OR a.keywords LIKE @like)
       ORDER BY i.year DESC, i.volume DESC, i.number DESC, a.section, a.id
       LIMIT 1000`).all({
      issue: clean(q.issue_id), journal: clean(q.journal_id),
      missing: q.missing_pdf ? 1 : null, like: s ? `%${s}%` : null,
    });
  },
});

crud('announcements', ['title', 'published_at', 'body'], {
  list: () => db.prepare('SELECT * FROM announcements ORDER BY published_at DESC, id DESC').all(),
});

crud('board_members', ['role', 'name', 'job_title', 'email', 'sort_order'], {
  defaults: { role: 'editor', sort_order: 0 },
  list: () => db.prepare("SELECT * FROM board_members ORDER BY role = 'chief' DESC, sort_order, name").all(),
});

// ---- site settings (key/value; some values are uploaded images) ----------
const SETTING_TEXT = ['site_title', 'site_description', 'publisher_name', 'publisher_address',
  'publisher_email', 'submission_email', 'reviewers_count', 'cover_caption', 'copyright_text'];
const allSettings = () => Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map((r) => [r.key, r.value]));

r.get('/settings', (_req, res) => res.json(allSettings()));
r.put('/settings', upload.fields(SETTING_FILES.map((name) => ({ name, maxCount: 1 }))), (req, res) => {
  const current = allSettings();
  const put = db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?)
                          ON CONFLICT(key) DO UPDATE SET value = excluded.value`);
  const replaced = [];
  db.transaction(() => {
    for (const k of SETTING_TEXT) if (k in req.body) put.run(k, clean(req.body[k]));
    for (const k of SETTING_FILES) {
      const file = req.files?.[k]?.[0];
      if (file || req.body[`remove_${k}`]) {
        replaced.push(current[k]);
        put.run(k, file ? file.filename : null);
      }
    }
  })();
  removeUnused(replaced);
  res.json({ ok: true });
});

// ---- static pages (keyed by slug) ----------------------------------------
r.get('/pages', (_req, res) => res.json(db.prepare('SELECT slug, title FROM pages ORDER BY slug').all()));
r.get('/pages/:slug', (req, res) => {
  const p = db.prepare('SELECT * FROM pages WHERE slug = ?').get(req.params.slug);
  p ? res.json(p) : notFound(res);
});
r.put('/pages/:slug', upload.none(), (req, res) => {
  const title = clean(req.body.title), body = clean(req.body.body) ?? '';
  if (!title) return res.status(400).json({ error: 'Title is required' });
  db.prepare(`INSERT INTO pages (slug, title, body) VALUES (?, ?, ?)
              ON CONFLICT(slug) DO UPDATE SET title = excluded.title, body = excluded.body`).run(req.params.slug, title, body);
  res.json({ ok: true });
});

// ---- dashboard & publishing ----------------------------------------------
r.get('/dashboard', (_req, res) => {
  const count = (t) => db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;
  res.json({
    counts: Object.fromEntries(['categories', 'journals', 'issues', 'articles', 'announcements', 'pages'].map((t) => [t, count(t)])),
    articles_without_pdf: articlesWithoutPdf().length,
    recent: db.prepare(
      `SELECT a.id, a.title, j.name journal_name FROM articles a
       JOIN issues i ON i.id = a.issue_id JOIN journals j ON j.id = i.journal_id ORDER BY a.id DESC LIMIT 6`).all(),
    publish: publishStatus(),
  });
});

r.get('/publish/status', (_req, res) => res.json(publishStatus()));
r.post('/publish/export', (_req, res) => res.json(exportBundle()));
r.post('/publish/deploy', async (req, res) => {
  const log = [];
  try {
    await deploy({ force: Boolean(req.body?.force), log: (l) => log.push(l) });
    res.json({ ok: true, log });
  } catch (err) {
    log.push(`ERROR: ${err.message}`);
    res.json({ ok: false, error: err.message, log });
  }
});

export default r;
