// Applies a deploy package (journal.sql + uploads/) produced by the CMS.
import fs from 'node:fs';
import path from 'node:path';
import { db, uploadsDir } from './db.js';
import { referencedFiles as filesIn } from './schema.js';

const referencedFiles = () => filesIn(db);

export function importBundle(bundleDir, { prune = false } = {}) {
  const sqlFile = path.join(bundleDir, 'journal.sql');
  if (!fs.existsSync(sqlFile)) throw new Error(`No journal.sql in ${bundleDir}`);
  const sql = fs.readFileSync(sqlFile, 'utf8');

  // 1. Files first, so new rows never point at a PDF that isn't there yet.
  let copied = 0;
  const src = path.join(bundleDir, 'uploads');
  if (fs.existsSync(src) && path.resolve(src) !== path.resolve(uploadsDir)) {
    for (const f of fs.readdirSync(src)) {
      const a = path.join(src, f), b = path.join(uploadsDir, f);
      if (!sameFile(a, b)) { fs.copyFileSync(a, b); copied++; }
    }
  }

  // 2. Replace all content in one transaction; the running site switches over at commit.
  //    View and download counts are live-only data, so keep them.
  const counters = db.prepare('SELECT id, views, downloads FROM articles').all();
  const setCounters = db.prepare('UPDATE articles SET views = ?, downloads = ? WHERE id = ?');
  db.transaction(() => {
    db.exec(sql);
    for (const c of counters) setCounters.run(c.views, c.downloads, c.id);
  })();

  // 3. Optionally remove files nothing references any more.
  let removed = 0;
  if (prune) {
    const keep = new Set(referencedFiles());
    for (const f of fs.readdirSync(uploadsDir)) {
      if (f.startsWith('.') || keep.has(f)) continue;
      fs.rmSync(path.join(uploadsDir, f));
      removed++;
    }
  }
  const counts = Object.fromEntries(['categories', 'journals', 'issues', 'articles', 'announcements', 'pages', 'settings', 'board_members']
    .map((t) => [t, db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n]));
  return { counts, files_copied: copied, files_removed: removed };
}

function sameFile(a, b) {
  if (!fs.existsSync(b)) return false;
  const sa = fs.statSync(a), sb = fs.statSync(b);
  return sa.size === sb.size && sa.mtimeMs <= sb.mtimeMs;
}
