// Master database for the CMS. The schema is shared with the public site (server/schema.sql, server/src/schema.js).
import Database from 'better-sqlite3';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applySchema } from '../../server/src/schema.js';

export const cmsRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(cmsRoot, '.env') });

const fromRoot = (p, fallback) => path.resolve(cmsRoot, p || fallback);
export const dbFile = fromRoot(process.env.DB_FILE, 'data/journal.db');
export const uploadsDir = fromRoot(process.env.UPLOADS_DIR, 'uploads');
export const bundleDir = fromRoot(process.env.BUNDLE_DIR, 'deploy');
export const dataDir = path.dirname(dbFile);

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });

export const db = new Database(dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');
applySchema(db);

// PDF import batches (CMS only — never part of the deploy package).
// Each batch is one imported folder (e.g. "2026-12"); its PDFs are kept in data/imports/<batch id>/.
export const importsDir = path.join(dataDir, 'imports');
fs.mkdirSync(importsDir, { recursive: true });
db.exec(`
CREATE TABLE IF NOT EXISTS import_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(128) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS import_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INT NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  title VARCHAR(500), authors VARCHAR(500), abstract TEXT, keywords VARCHAR(500), section VARCHAR(128),
  pages VARCHAR(32), doi VARCHAR(128),
  journal_id INT REFERENCES journals(id) ON DELETE SET NULL,
  volume INT, number INT, year INT, published_at DATE,
  page_count INT,
  found TEXT,          -- fields filled automatically from the PDF (comma separated)
  note TEXT,           -- extraction problems, e.g. scanned PDF
  article_id INT,      -- set once added to the journals
  UNIQUE (batch_id, file_name)
);`);
