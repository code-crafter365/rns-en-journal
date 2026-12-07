-- Subject areas shown as home page sections (e.g. Social Science, Natural Science)
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS journals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  issn VARCHAR(32),
  sort_order INT NOT NULL DEFAULT 0,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS issues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  journal_id INT NOT NULL,
  volume INT NOT NULL,
  number INT NOT NULL,
  year INT NOT NULL,
  title VARCHAR(255),
  cover_path VARCHAR(255),
  published_at DATE,
  UNIQUE (journal_id, volume, number),
  FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  issue_id INT NOT NULL,
  title VARCHAR(500) NOT NULL,
  authors VARCHAR(500) NOT NULL,
  abstract TEXT,
  keywords VARCHAR(500),
  section VARCHAR(128),
  pages VARCHAR(32),
  doi VARCHAR(128),
  pdf_path VARCHAR(255),
  views INT NOT NULL DEFAULT 0,
  downloads INT NOT NULL DEFAULT 0,
  published_at DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  published_at DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS pages (
  slug VARCHAR(64) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL
);

-- Site-wide settings shown on the public site (title, description, images, publisher contact, ...)
CREATE TABLE IF NOT EXISTS settings (
  key VARCHAR(64) PRIMARY KEY,
  value TEXT
);

-- Editorial board shown in the footer. role: 'chief' (Editor in Chief) or 'editor'
CREATE TABLE IF NOT EXISTS board_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role VARCHAR(16) NOT NULL DEFAULT 'editor',
  name VARCHAR(255) NOT NULL,
  job_title VARCHAR(255),
  email VARCHAR(255),
  sort_order INT NOT NULL DEFAULT 0
);
