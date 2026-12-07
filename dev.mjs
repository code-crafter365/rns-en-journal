// Starts everything needed on the local machine, with labelled output. Stop with Ctrl+C.
//   npm run dev   (from the project root)
import { spawn } from 'node:child_process';

const procs = [
  ['cms-api ', 'cms', ['run', 'dev:api'], '\x1b[35m'],   // CMS API         http://127.0.0.1:4100
  ['cms-ui  ', 'cms', ['run', 'dev:ui'], '\x1b[34m'],    // CMS editor      http://localhost:5174
  ['site-api', 'server', ['run', 'dev'], '\x1b[32m'],    // public API      http://localhost:4000
  ['site-ui ', 'client', ['run', 'dev'], '\x1b[33m'],    // public site     http://localhost:5173
];
const children = procs.map(([name, cwd, args, color]) => {
  const child = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, { cwd, env: { ...process.env, FORCE_COLOR: '1' } });
  const out = (buf) => buf.toString().split('\n').filter(Boolean).forEach((l) => console.log(`${color}[${name}]\x1b[0m ${l}`));
  child.stdout.on('data', out);
  child.stderr.on('data', out);
  child.on('exit', (code) => console.log(`${color}[${name}]\x1b[0m stopped (${code ?? 'signal'})`));
  return child;
});
console.log('\nCMS:          http://localhost:5174   (login from cms/.env)\nPublic site:  http://localhost:5173\n');
const stop = () => { for (const c of children) c.kill(); setTimeout(() => process.exit(0), 300); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
