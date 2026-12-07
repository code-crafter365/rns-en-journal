import { Router } from 'express';
import { pool } from '../db.js';

const r = Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

// Distinct author names across all articles ("A. Author, B. Researcher; C. Scholar and D. Writer").
function countAuthors(rows) {
  const names = new Set();
  for (const { authors } of rows) {
    for (const n of String(authors || '').split(/\s*(?:,|;|\band\b|&)\s*/i)) {
      const key = n.trim().toLowerCase().replace(/\s+/g, ' ');
      if (key) names.add(key);
    }
  }
  return names.size;
}

const settingsMap = async () => {
  const [rows] = await pool.query('SELECT key, value FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
};

r.get('/stats', wrap(async (_req, res) => {
  const [[s]] = await pool.query(
    `SELECT (SELECT COUNT(*) FROM journals) journals, (SELECT COUNT(*) FROM issues) issues,
            (SELECT COUNT(*) FROM articles) articles,
            (SELECT COALESCE(SUM(views), 0) FROM articles) views,
            (SELECT COALESCE(SUM(downloads), 0) FROM articles) downloads`);
  const [authorRows] = await pool.query('SELECT authors FROM articles');
  const settings = await settingsMap();
  res.json({ ...s, authors: countAuthors(authorRows), reviewers: Number(settings.reviewers_count) || 0 });
}));

// Everything the header and footer need, in one request.
r.get('/site', wrap(async (_req, res) => {
  const settings = await settingsMap();
  const [board] = await pool.query(
    "SELECT id, role, name, job_title, email FROM board_members ORDER BY role = 'chief' DESC, sort_order, name");
  const [journals] = await pool.query('SELECT id, slug, name, category_id FROM journals ORDER BY sort_order, name');
  const [categories] = await pool.query('SELECT id, slug, name FROM categories ORDER BY sort_order, name');
  const [[totals]] = await pool.query(
    'SELECT COALESCE(SUM(views), 0) views, COALESCE(SUM(downloads), 0) downloads FROM articles');
  const [[latestCover]] = await pool.query(
    'SELECT cover_path FROM issues WHERE cover_path IS NOT NULL ORDER BY year DESC, volume DESC, number DESC LIMIT 1');
  res.json({
    settings: { ...settings, cover_image: settings.cover_image || latestCover?.cover_path || null },
    board: { chief: board.filter((b) => b.role === 'chief'), editors: board.filter((b) => b.role !== 'chief') },
    journals,
    categories: categories.map((c) => ({ ...c, journals: journals.filter((j) => j.category_id === c.id) })),
    totals,
  });
}));

r.get('/journals', wrap(async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM journals ORDER BY sort_order, name');
  res.json(rows);
}));

r.get('/journals/:slug', wrap(async (req, res) => {
  const [[journal]] = await pool.query('SELECT * FROM journals WHERE slug = ?', [req.params.slug]);
  if (!journal) return res.status(404).json({ error: 'Not found' });
  const [issues] = await pool.query(
    `SELECT i.*, COUNT(a.id) article_count FROM issues i LEFT JOIN articles a ON a.issue_id = i.id
     WHERE i.journal_id = ? GROUP BY i.id ORDER BY i.year DESC, i.volume DESC, i.number DESC`,
    [journal.id]
  );
  res.json({ ...journal, issues });
}));

r.get('/issues/:id', wrap(async (req, res) => {
  const [[issue]] = await pool.query(
    `SELECT i.*, j.slug journal_slug, j.name journal_name FROM issues i
     JOIN journals j ON j.id = i.journal_id WHERE i.id = ?`, [req.params.id]);
  if (!issue) return res.status(404).json({ error: 'Not found' });
  const [articles] = await pool.query(
    'SELECT id, title, authors, section, pages, doi, pdf_path FROM articles WHERE issue_id = ? ORDER BY section, id',
    [issue.id]
  );
  res.json({ ...issue, articles });
}));

r.get('/articles', wrap(async (req, res) => {
  const order = req.query.sort === 'popular' ? 'a.views DESC, a.published_at DESC, a.id DESC' : 'a.published_at DESC, a.id DESC';
  const limit = Math.min(Number(req.query.limit) || 6, 50);
  const params = [];
  let where = '';
  if (req.query.journal) { where = 'WHERE j.slug = ?'; params.push(String(req.query.journal)); }
  else if (req.query.category) { where = 'WHERE c.slug = ?'; params.push(String(req.query.category)); }
  const [rows] = await pool.query(
    `SELECT a.id, a.title, a.authors, a.views, a.downloads, a.published_at, j.slug journal_slug, j.name journal_name
     FROM articles a JOIN issues i ON i.id = a.issue_id JOIN journals j ON j.id = i.journal_id
     LEFT JOIN categories c ON c.id = j.category_id
     ${where} ORDER BY ${order} LIMIT ?`, [...params, limit]);
  res.json(rows);
}));

// Counts the download, then sends the PDF.
r.get('/articles/:id/download', wrap(async (req, res) => {
  const [[a]] = await pool.query('SELECT pdf_path FROM articles WHERE id = ?', [req.params.id]);
  if (!a?.pdf_path) return res.status(404).json({ error: 'Not found' });
  await pool.query('UPDATE articles SET downloads = downloads + 1 WHERE id = ?', [req.params.id]);
  res.redirect(302, `/uploads/${encodeURIComponent(a.pdf_path)}`);
}));

r.get('/articles/:id', wrap(async (req, res) => {
  await pool.query('UPDATE articles SET views = views + 1 WHERE id = ?', [req.params.id]);
  const [[article]] = await pool.query(
    `SELECT a.*, i.volume, i.number, i.year, j.slug journal_slug, j.name journal_name
     FROM articles a JOIN issues i ON i.id = a.issue_id JOIN journals j ON j.id = i.journal_id
     WHERE a.id = ?`, [req.params.id]);
  if (!article) return res.status(404).json({ error: 'Not found' });
  res.json(article);
}));

r.get('/search', wrap(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json([]);
  const like = `%${q}%`;
  const params = [like, like, like, like];
  let where = '(a.title LIKE ? OR a.authors LIKE ? OR a.abstract LIKE ? OR a.keywords LIKE ?)';
  if (req.query.journal) { where += ' AND j.slug = ?'; params.push(req.query.journal); }
  const [rows] = await pool.query(
    `SELECT a.id, a.title, a.authors, a.pages, i.volume, i.number, i.year, j.name journal_name
     FROM articles a JOIN issues i ON i.id = a.issue_id JOIN journals j ON j.id = i.journal_id
     WHERE ${where} ORDER BY i.year DESC, a.id DESC LIMIT 100`, params);
  res.json(rows);
}));

r.get('/announcements', wrap(async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM announcements ORDER BY published_at DESC');
  res.json(rows);
}));

r.get('/pages/:slug', wrap(async (req, res) => {
  const [[page]] = await pool.query('SELECT * FROM pages WHERE slug = ?', [req.params.slug]);
  if (!page) return res.status(404).json({ error: 'Not found' });
  res.json(page);
}));

export default r;
