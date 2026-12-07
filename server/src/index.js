// Public journal website (read-only). Content is managed in the CMS (../cms) and
// arrives on the live server as a deploy package: `npm run db:import -- ../deploy --prune`.
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import 'dotenv/config';
import { serverRoot, uploadsDir, dbFile } from './db.js';
import publicRoutes from './routes/public.js';

const app = express();
app.use(cors());
app.use('/uploads', express.static(uploadsDir));
app.use('/api', publicRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// Serve the built React app
const dist = path.join(serverRoot, '..', 'client', 'dist');
app.use(express.static(dist));
app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Public site on http://localhost:${port}\n  database: ${dbFile}\n  uploads:  ${uploadsDir}`));
