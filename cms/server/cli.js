// npm run export            build the deploy package (cms/deploy)
// npm run deploy [-- --force] build + rsync + import on live
import { exportBundle } from './bundle.js';
import { deploy } from './deploy.js';

const [cmd, ...flags] = process.argv.slice(2);

function summary(r) {
  console.log(`Package: ${r.dir}`);
  console.log('  ' + Object.entries(r.counts).map(([k, v]) => `${k}: ${v}`).join(', ') + `, files: ${r.files.length}`);
  if (r.missing_files.length) console.warn(`  WARNING files missing from uploads: ${r.missing_files.join(', ')}`);
  if (r.articles_without_pdf.length) console.warn(`  note: ${r.articles_without_pdf.length} article(s) have no PDF`);
}

try {
  if (cmd === 'export') summary(exportBundle());
  else if (cmd === 'deploy') await deploy({ force: flags.includes('--force') });
  else { console.log('Usage: node server/cli.js export|deploy [--force]'); process.exit(1); }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
