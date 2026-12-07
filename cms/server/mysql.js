// MySQL script for one import batch. Safe to run more than once:
//  - tables are created only if missing
//  - journals and issues are added only if missing (existing ones are not changed)
//  - an article is matched by its PDF path: updated if it exists (views/downloads kept), inserted otherwise

const q = (v) => {
  if (v === null || v === undefined || v === '') return 'NULL';
  if (typeof v === 'number') return String(v);
  return `'${String(v).replace(/[\0\n\r\x1a\\']/g, (c) => ({ '\0': '\\0', '\n': '\\n', '\r': '\\r', '\x1a': '\\Z', '\\': '\\\\', "'": "\\'" })[c])}'`;
};

const SCHEMA = `CREATE TABLE IF NOT EXISTS \`journals\` (
  \`id\` INT NOT NULL AUTO_INCREMENT,
  \`slug\` VARCHAR(64) NOT NULL,
  \`name\` VARCHAR(255) NOT NULL,
  \`description\` TEXT,
  \`issn\` VARCHAR(32),
  \`sort_order\` INT NOT NULL DEFAULT 0,
  \`category_id\` INT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uq_journals_slug\` (\`slug\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`issues\` (
  \`id\` INT NOT NULL AUTO_INCREMENT,
  \`journal_id\` INT NOT NULL,
  \`volume\` INT NOT NULL,
  \`number\` INT NOT NULL,
  \`year\` INT NOT NULL,
  \`title\` VARCHAR(255),
  \`cover_path\` VARCHAR(255),
  \`published_at\` DATE,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uq_issues\` (\`journal_id\`, \`volume\`, \`number\`),
  CONSTRAINT \`fk_issues_journal\` FOREIGN KEY (\`journal_id\`) REFERENCES \`journals\` (\`id\`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`articles\` (
  \`id\` INT NOT NULL AUTO_INCREMENT,
  \`issue_id\` INT NOT NULL,
  \`title\` VARCHAR(500) NOT NULL,
  \`authors\` VARCHAR(500) NOT NULL,
  \`abstract\` TEXT,
  \`keywords\` VARCHAR(500),
  \`section\` VARCHAR(128),
  \`pages\` VARCHAR(32),
  \`doi\` VARCHAR(128),
  \`pdf_path\` VARCHAR(255),
  \`views\` INT NOT NULL DEFAULT 0,
  \`downloads\` INT NOT NULL DEFAULT 0,
  \`published_at\` DATE,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_articles_pdf\` (\`pdf_path\`),
  CONSTRAINT \`fk_articles_issue\` FOREIGN KEY (\`issue_id\`) REFERENCES \`issues\` (\`id\`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`;

/**
 * @param {string} name   batch / folder name, e.g. "2026-12" (PDFs are referenced as "<name>/<file>")
 * @param {object[]} items  import items with title, authors, ..., journal_id, volume, number, year
 * @param {Map<number, object>} journals  journal rows by id (slug, name, issn, description, sort_order)
 */
export function buildMysql(name, items, journals) {
  const out = [];
  out.push(`-- Articles from "${name}" (${items.length} PDF${items.length === 1 ? '' : 's'}), exported by Journal CMS`);
  out.push('-- 1. Copy the folder in this ZIP into the website\'s uploads directory.');
  out.push(`-- 2. Import:  mysql -u USER -p DATABASE < ${name}.sql`);
  out.push('-- Re-running this file is safe: existing articles (matched by pdf_path) are updated, not duplicated.\n');
  out.push('SET NAMES utf8mb4;');
  out.push(SCHEMA, '');
  out.push('START TRANSACTION;\n');

  const usedJournals = [...new Set(items.map((i) => i.journal_id))].map((id) => journals.get(id));
  out.push('-- Journals (added only if missing)');
  for (const j of usedJournals) {
    out.push(`INSERT IGNORE INTO \`journals\` (\`slug\`, \`name\`, \`description\`, \`issn\`, \`sort_order\`) VALUES (${[j.slug, j.name, j.description, j.issn, j.sort_order ?? 0].map(q).join(', ')});`);
  }

  const issueKey = (i) => `${i.journal_id}:${i.volume}:${i.number}`;
  const issues = new Map();
  for (const i of items) if (!issues.has(issueKey(i))) issues.set(issueKey(i), i);
  out.push('\n-- Issues (added only if missing)');
  for (const i of issues.values()) {
    const slug = journals.get(i.journal_id).slug;
    out.push(`INSERT IGNORE INTO \`issues\` (\`journal_id\`, \`volume\`, \`number\`, \`year\`, \`published_at\`) SELECT \`id\`, ${q(i.volume)}, ${q(i.number)}, ${q(i.year)}, ${q(i.published_at)} FROM \`journals\` WHERE \`slug\` = ${q(slug)};`);
  }

  out.push('\n-- Articles');
  for (const a of items) {
    const slug = journals.get(a.journal_id).slug;
    const pdf = `${name}/${a.file_name}`;
    const issueSql = `SELECT i.\`id\` FROM \`issues\` i JOIN \`journals\` j ON j.\`id\` = i.\`journal_id\` WHERE j.\`slug\` = ${q(slug)} AND i.\`volume\` = ${q(a.volume)} AND i.\`number\` = ${q(a.number)}`;
    const cols = { title: a.title, authors: a.authors, abstract: a.abstract, keywords: a.keywords, section: a.section, pages: a.pages, doi: a.doi, published_at: a.published_at };
    out.push(`-- ${a.file_name}`);
    out.push(`UPDATE \`articles\` SET \`issue_id\` = (${issueSql}), ${Object.entries(cols).map(([k, v]) => `\`${k}\` = ${q(v)}`).join(', ')} WHERE \`pdf_path\` = ${q(pdf)};`);
    out.push(`INSERT INTO \`articles\` (\`issue_id\`, ${Object.keys(cols).map((k) => `\`${k}\``).join(', ')}, \`pdf_path\`) `
      + `SELECT i.\`id\`, ${Object.values(cols).map(q).join(', ')}, ${q(pdf)} FROM \`issues\` i JOIN \`journals\` j ON j.\`id\` = i.\`journal_id\` `
      + `WHERE j.\`slug\` = ${q(slug)} AND i.\`volume\` = ${q(a.volume)} AND i.\`number\` = ${q(a.number)} `
      + `AND NOT EXISTS (SELECT 1 FROM (SELECT \`pdf_path\` FROM \`articles\`) x WHERE x.\`pdf_path\` = ${q(pdf)});`);
  }
  out.push('\nCOMMIT;\n');
  return out.join('\n');
}

// ---- full database dump ------------------------------------------------------
// Replaces all content tables on the target (DROP + CREATE + INSERT), like mysqldump.
const T = (s) => `${s} ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`;
const FULL_SCHEMA = {
  categories: T(`CREATE TABLE \`categories\` (
  \`id\` INT NOT NULL AUTO_INCREMENT,
  \`slug\` VARCHAR(64) NOT NULL,
  \`name\` VARCHAR(255) NOT NULL,
  \`sort_order\` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uq_categories_slug\` (\`slug\`)
)`),
  journals: T(`CREATE TABLE \`journals\` (
  \`id\` INT NOT NULL AUTO_INCREMENT,
  \`slug\` VARCHAR(64) NOT NULL,
  \`name\` VARCHAR(255) NOT NULL,
  \`description\` TEXT,
  \`issn\` VARCHAR(32),
  \`sort_order\` INT NOT NULL DEFAULT 0,
  \`category_id\` INT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uq_journals_slug\` (\`slug\`),
  CONSTRAINT \`fk_journals_category\` FOREIGN KEY (\`category_id\`) REFERENCES \`categories\` (\`id\`) ON DELETE SET NULL
)`),
  issues: T(`CREATE TABLE \`issues\` (
  \`id\` INT NOT NULL AUTO_INCREMENT,
  \`journal_id\` INT NOT NULL,
  \`volume\` INT NOT NULL,
  \`number\` INT NOT NULL,
  \`year\` INT NOT NULL,
  \`title\` VARCHAR(255),
  \`cover_path\` VARCHAR(255),
  \`published_at\` DATE,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uq_issues\` (\`journal_id\`, \`volume\`, \`number\`),
  CONSTRAINT \`fk_issues_journal\` FOREIGN KEY (\`journal_id\`) REFERENCES \`journals\` (\`id\`) ON DELETE CASCADE
)`),
  articles: T(`CREATE TABLE \`articles\` (
  \`id\` INT NOT NULL AUTO_INCREMENT,
  \`issue_id\` INT NOT NULL,
  \`title\` VARCHAR(500) NOT NULL,
  \`authors\` VARCHAR(500) NOT NULL,
  \`abstract\` TEXT,
  \`keywords\` VARCHAR(500),
  \`section\` VARCHAR(128),
  \`pages\` VARCHAR(32),
  \`doi\` VARCHAR(128),
  \`pdf_path\` VARCHAR(255),
  \`views\` INT NOT NULL DEFAULT 0,
  \`downloads\` INT NOT NULL DEFAULT 0,
  \`published_at\` DATE,
  \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_articles_pdf\` (\`pdf_path\`),
  CONSTRAINT \`fk_articles_issue\` FOREIGN KEY (\`issue_id\`) REFERENCES \`issues\` (\`id\`) ON DELETE CASCADE
)`),
  announcements: T(`CREATE TABLE \`announcements\` (
  \`id\` INT NOT NULL AUTO_INCREMENT,
  \`title\` VARCHAR(255) NOT NULL,
  \`body\` TEXT NOT NULL,
  \`published_at\` DATE NOT NULL,
  PRIMARY KEY (\`id\`)
)`),
  pages: T(`CREATE TABLE \`pages\` (
  \`slug\` VARCHAR(64) NOT NULL,
  \`title\` VARCHAR(255) NOT NULL,
  \`body\` TEXT NOT NULL,
  PRIMARY KEY (\`slug\`)
)`),
  settings: T(`CREATE TABLE \`settings\` (
  \`key\` VARCHAR(64) NOT NULL,
  \`value\` TEXT,
  PRIMARY KEY (\`key\`)
)`),
  board_members: T(`CREATE TABLE \`board_members\` (
  \`id\` INT NOT NULL AUTO_INCREMENT,
  \`role\` VARCHAR(16) NOT NULL DEFAULT 'editor',
  \`name\` VARCHAR(255) NOT NULL,
  \`job_title\` VARCHAR(255),
  \`email\` VARCHAR(255),
  \`sort_order\` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (\`id\`)
)`),
};
export const DUMP_TABLES = Object.keys(FULL_SCHEMA);

/** Full MySQL dump of the content tables. File columns keep their stored names (files go in uploads/). */
export function buildMysqlDump(db) {
  const stamp = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const out = [
    `-- Journal database, exported by Journal CMS (${stamp} UTC)`,
    '-- WARNING: replaces these tables on the target database: ' + DUMP_TABLES.join(', '),
    '-- 1. Copy the files in the ZIP\'s uploads/ folder into the website\'s uploads directory.',
    '-- 2. Import:  mysql -u USER -p DATABASE < journal.sql',
    '',
    'SET NAMES utf8mb4;',
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
  ];
  for (const t of [...DUMP_TABLES].reverse()) out.push(`DROP TABLE IF EXISTS \`${t}\`;`);
  out.push('');
  for (const t of DUMP_TABLES) {
    out.push(`-- ${t}`, FULL_SCHEMA[t]);
    const rows = db.prepare(`SELECT * FROM ${t}`).all();
    if (!rows.length) { out.push(''); continue; }
    const cols = Object.keys(rows[0]);
    for (let i = 0; i < rows.length; i += 100) {
      const chunk = rows.slice(i, i + 100).map((r) => `(${cols.map((c) => q(r[c])).join(', ')})`);
      out.push(`INSERT INTO \`${t}\` (${cols.map((c) => `\`${c}\``).join(', ')}) VALUES\n${chunk.join(',\n')};`);
    }
    out.push('');
  }
  out.push('SET FOREIGN_KEY_CHECKS = 1;', '');
  return out.join('\n');
}
