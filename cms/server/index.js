import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { cmsRoot, uploadsDir, dbFile, importsDir } from './db.js';
import routes from './routes.js';

if (!process.env.JWT_SECRET || !process.env.ADMIN_PASSWORD) {
  console.error('cms/.env is missing JWT_SECRET or ADMIN_PASSWORD. Run: npm run setup');
  process.exit(1);
}

const app = express();
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));
app.use('/import-files', express.static(importsDir)); // PDF preview while reviewing an import (CMS listens on 127.0.0.1 only)
app.use('/api', routes);

const dist = path.join(cmsRoot, 'ui', 'dist');
app.use(express.static(dist));
app.get(/^\/(?!api|uploads|import-files).*/, (_req, res) => {
  const index = path.join(dist, 'index.html');
  fs.existsSync(index) ? res.sendFile(index) : res.status(503).send('CMS UI is not built. Run: npm run build');
});

app.use((err, req, res, _next) => {
  for (const f of [req.file, ...Object.values(req.files || {}).flat()]) if (f) fs.rmSync(f.path, { force: true });
  const code = String(err.code || '');
  let status = err.status || 500, message = err.message;
  if (err instanceof multer.MulterError) status = 400;
  else if (code === 'SQLITE_CONSTRAINT_UNIQUE' || code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
    status = 400; message = `Already exists (${message.replace(/^UNIQUE constraint failed: /, '')} must be unique)`;
  } else if (code === 'SQLITE_CONSTRAINT_NOTNULL') {
    status = 400; message = `Required field missing: ${message.replace(/^NOT NULL constraint failed: \w+\./, '')}`;
  } else if (code.startsWith('SQLITE_CONSTRAINT')) {
    status = 400;
  }
  if (status >= 500) { console.error(err); message = 'Server error'; }
  res.status(status).json({ error: message });
});

const port = Number(process.env.PORT) || 4100;
const host = process.env.HOST || '127.0.0.1';
app.listen(port, host, () => {
  console.log(`Journal CMS on http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
  console.log(`  database: ${dbFile}\n  uploads:  ${uploadsDir}`);
});
