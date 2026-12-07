// Apply a deploy package built by the CMS.
//   npm run db:import -- ../deploy --prune
import path from 'node:path';
import 'dotenv/config';
import { importBundle } from './bundle.js';

const args = process.argv.slice(2);
const dirArg = args.find((a) => !a.startsWith('--')) || '../deploy';
const dir = path.resolve(process.env.INIT_CWD || process.cwd(), dirArg);
try {
  const r = importBundle(dir, { prune: args.includes('--prune') });
  console.log(`Imported ${dir}`);
  console.log('  ' + Object.entries(r.counts).map(([k, v]) => `${k}: ${v}`).join(', '));
  console.log(`  files copied: ${r.files_copied}, removed: ${r.files_removed}`);
} catch (err) {
  console.error(`Import failed: ${err.message}`);
  process.exit(1);
}
