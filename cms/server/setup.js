// First-time setup: creates cms/.env (random JWT secret) and the database.
//   npm run setup               empty database
//   npm run setup -- --sample   with sample journals/articles (only if the database is empty)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');
if (!fs.existsSync(envFile)) {
  const env = fs.readFileSync(path.join(root, '.env.example'), 'utf8')
    .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(32).toString('hex')}`)
    .replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${crypto.randomBytes(9).toString('base64url')}`);
  fs.writeFileSync(envFile, env);
  console.log('Created cms/.env. Your editor password is ADMIN_PASSWORD in that file.');
}

const { db, dbFile } = await import('./db.js');
if (process.argv.includes('--sample')) {
  if (db.prepare('SELECT COUNT(*) n FROM journals').get().n === 0) {
    db.exec(fs.readFileSync(path.join(root, 'sample.sql'), 'utf8'));
    console.log('Sample content added.');
  } else console.log('Database already has content; sample not added.');
}
console.log(`Database ready: ${dbFile}`);
