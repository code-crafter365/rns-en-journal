// Creates tables and applies column migrations. Used by the public site and by the CMS.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const schemaFile = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'schema.sql');

// Settings keys whose value is a file in uploads/
export const SETTING_FILES = ['logo', 'banner_image', 'cover_image'];

export function applySchema(db) {
  db.exec(fs.readFileSync(schemaFile, 'utf8'));
  const has = (table, col) => db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === col);
  if (!has('journals', 'category_id')) db.exec('ALTER TABLE journals ADD COLUMN category_id INT REFERENCES categories(id) ON DELETE SET NULL');
  if (!has('articles', 'downloads')) db.exec('ALTER TABLE articles ADD COLUMN downloads INT NOT NULL DEFAULT 0');
}

// Every upload the content points at (PDFs, issue covers, site images).
export function referencedFiles(db) {
  return db.prepare(
    `SELECT pdf_path f FROM articles WHERE pdf_path IS NOT NULL
     UNION SELECT cover_path FROM issues WHERE cover_path IS NOT NULL
     UNION SELECT value FROM settings WHERE key IN (${SETTING_FILES.map(() => '?').join(',')}) AND value IS NOT NULL`,
  ).all(...SETTING_FILES).map((r) => r.f);
}
