import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import { applySchema } from './schema.js';

export const serverRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// On the live server these default to server/data and server/uploads (filled by `npm run db:import`).
// On the local machine point them at the CMS for a live preview:
//   DB_FILE=../cms/data/journal.db   UPLOADS_DIR=../cms/uploads
export const dbFile = path.resolve(serverRoot, process.env.DB_FILE || 'data/journal.db');
export const uploadsDir = path.resolve(serverRoot, process.env.UPLOADS_DIR || 'uploads');

fs.mkdirSync(path.dirname(dbFile), { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });

export const db = new Database(dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');
applySchema(db);

// mysql2-style async interface used by the routes:  SELECT -> [rows], others -> [{ insertId, affectedRows }]
export const pool = {
  async query(sql, params = []) {
    const stmt = db.prepare(sql);
    if (stmt.reader) return [stmt.all(...params)];
    const info = stmt.run(...params);
    return [{ insertId: Number(info.lastInsertRowid), affectedRows: info.changes }];
  },
};
