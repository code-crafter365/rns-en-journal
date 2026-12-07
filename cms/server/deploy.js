// One-click deploy: build package → rsync to live → run the import on live over ssh.
// Requires key-based ssh login from this machine to DEPLOY_HOST.
import { spawn } from 'node:child_process';
import { exportBundle, markDeployed } from './bundle.js';

const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

function run(bin, args, log) {
  return new Promise((resolve, reject) => {
    log(`$ ${bin} ${args.join(' ')}`);
    const p = spawn(bin, args);
    p.stdout.on('data', (d) => log(String(d).trimEnd()));
    p.stderr.on('data', (d) => log(String(d).trimEnd()));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${bin} exited with code ${code}`))));
  });
}

export async function deploy({ force = false, log = console.log } = {}) {
  const host = process.env.DEPLOY_HOST, remote = process.env.DEPLOY_PATH, port = process.env.DEPLOY_SSH_PORT;
  if (!host || !remote) throw new Error('Deploy target not set: add DEPLOY_HOST and DEPLOY_PATH to cms/.env');

  const result = exportBundle();
  log(`Package built: ${Object.entries(result.counts).map(([k, v]) => `${v} ${k}`).join(', ')}, ${result.files.length} files`);
  if (result.missing_files.length && !force) {
    throw new Error(`Files missing from cms/uploads: ${result.missing_files.join(', ')}. Re-upload them or deploy with force.`);
  }
  const sshOpts = ['-o', 'BatchMode=yes', ...(port ? ['-p', port] : [])];
  await run('rsync', ['-az', '--delete', '-e', `ssh ${sshOpts.join(' ')}`, `${result.dir}/`, `${host}:${remote}/deploy/`], log);
  await run('ssh', [...sshOpts, host, `cd ${shq(`${remote}/server`)} && npm run --silent db:import -- ../deploy --prune`], log);
  markDeployed(result.sql_hash);
  log('Live site updated.');
  return result;
}
