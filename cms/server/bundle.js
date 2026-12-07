// Builds the deploy package for the live site:
//   journal.sql    every content table as INSERT statements (views/downloads reset; live keeps its own counts)
//   uploads/       only the PDFs / covers the content references
//   manifest.json  counts, file list, hash of the SQL
// The live site applies it with:  cd server && npm run db:import -- ../deploy --prune
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, uploadsDir, bundleDir, dataDir } from './db.js';
import { referencedFiles as filesIn } from '../../server/src/schema.js';

// Parent tables first (insert order); deleted in reverse.
const TABLES = ['categories', 'journals', 'issues', 'articles', 'announcements', 'pages', 'settings', 'board_members'];
const lastDeployFile = path.join(dataDir, 'last-deploy.json');

const sqlValue = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number' || typeof v === 'bigint') return String(v);
  return `'${String(v).replace(/'/g, "''")}'`;
};

export const referencedFiles = () => filesIn(db);

// Deterministic SQL (no timestamp), so its hash tells whether content changed.
export function buildSql() {
  const lines = ['-- Journal content. Apply on the live site with: npm run db:import', ''];
  lines.push(...[...TABLES].reverse().map((t) => `DELETE FROM ${t};`), '');
  const counts = {};
  for (const table of TABLES) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    const rows = db.prepare(`SELECT * FROM ${table} ORDER BY 1`).all();
    counts[table] = rows.length;
    for (const row of rows) {
      const vals = cols.map((c) => (table === 'articles' && (c === 'views' || c === 'downloads') ? 0 : row[c]));
      lines.push(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${vals.map(sqlValue).join(', ')});`);
    }
    lines.push('');
  }
  const sql = lines.join('\n');
  return { sql, counts, hash: crypto.createHash('sha256').update(sql).digest('hex') };
}

export function exportBundle(outDir = bundleDir) {
  const { sql, counts, hash } = buildSql();
  const outUploads = path.join(outDir, 'uploads');
  fs.mkdirSync(outUploads, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'journal.sql'), sql);

  const files = referencedFiles();
  const missing = [];
  for (const f of files) {
    const src = path.join(uploadsDir, f), dst = path.join(outUploads, f);
    if (!fs.existsSync(src)) { missing.push(f); continue; }
    if (!sameFile(src, dst)) fs.copyFileSync(src, dst);
  }
  const keep = new Set(files);
  for (const f of fs.readdirSync(outUploads)) if (!keep.has(f)) fs.rmSync(path.join(outUploads, f));

  const manifest = {
    generated_at: new Date().toISOString(),
    sql_hash: hash,
    counts,
    files: files.filter((f) => !missing.includes(f)),
    missing_files: missing,
  };
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return { dir: path.resolve(outDir), ...manifest, articles_without_pdf: articlesWithoutPdf() };
}

export const articlesWithoutPdf = () =>
  db.prepare('SELECT id, title FROM articles WHERE pdf_path IS NULL ORDER BY id').all();

export function markDeployed(hash) {
  fs.writeFileSync(lastDeployFile, JSON.stringify({ deployed_at: new Date().toISOString(), sql_hash: hash }, null, 2));
}

const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

export function publishStatus() {
  const { hash } = buildSql();
  const manifest = readJson(path.join(bundleDir, 'manifest.json'));
  const lastDeploy = readJson(lastDeployFile);
  return {
    bundle_dir: bundleDir,
    last_export: manifest && { generated_at: manifest.generated_at, counts: manifest.counts, files: manifest.files.length },
    export_up_to_date: manifest?.sql_hash === hash,
    last_deploy: lastDeploy,
    deploy_up_to_date: lastDeploy?.sql_hash === hash,
    deploy_target: process.env.DEPLOY_HOST && process.env.DEPLOY_PATH
      ? `${process.env.DEPLOY_HOST}:${process.env.DEPLOY_PATH}` : null,
  };
}

function sameFile(a, b) {
  if (!fs.existsSync(b)) return false;
  const sa = fs.statSync(a), sb = fs.statSync(b);
  return sa.size === sb.size && sa.mtimeMs <= sb.mtimeMs;
}
