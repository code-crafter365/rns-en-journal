import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useApi, fmtDate } from '../api';
import { ErrorMsg, Loading, PageHead } from '../components';

export function PublishBadge({ status }) {
  if (status.deploy_target) {
    return status.deploy_up_to_date
      ? <p><span className="badge ok">Live is up to date</span> <span className="muted small">deployed {fmtDate(status.last_deploy.deployed_at)}</span></p>
      : <p><span className="badge warn">Unpublished changes</span> <span className="muted small">{status.last_deploy ? `last deploy ${fmtDate(status.last_deploy.deployed_at)}` : 'never deployed'}</span></p>;
  }
  return status.export_up_to_date
    ? <p><span className="badge ok">Package is up to date</span> <span className="muted small">built {fmtDate(status.last_export.generated_at)}</span></p>
    : <p><span className="badge warn">Changes not packaged yet</span> <span className="muted small">{status.last_export ? `last built ${fmtDate(status.last_export.generated_at)}` : 'never built'}</span></p>;
}

export default function Publish() {
  const status = useApi('/publish/status');
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState(null);
  const [log, setLog] = useState(null);
  const [error, setError] = useState('');

  const build = async () => {
    setBusy('build'); setError(''); setLog(null);
    try { setResult(await api('/publish/export', { method: 'POST' })); status.reload(); }
    catch (err) { setError(err.message); }
    setBusy('');
  };
  const deploy = async (force = false) => {
    if (!confirm(`Publish all content to ${status.data.deploy_target}?`)) return;
    setBusy('deploy'); setError(''); setResult(null);
    try {
      const r = await api('/publish/deploy', { method: 'POST', body: { force } });
      setLog(r.log); if (!r.ok) setError(r.error);
      status.reload();
    } catch (err) { setError(err.message); }
    setBusy('');
  };

  if (status.error) return <ErrorMsg error={status.error} />;
  if (!status.data) return <Loading />;
  const s = status.data;

  return (
    <>
      <PageHead title="Publish" />
      <section className="panel">
        <PublishBadge status={s} />
        <p className="muted">
          Publishing sends <code>journal.sql</code> (all metadata, no login data) and the <code>uploads/</code> folder
          (only PDFs and covers that are in use) to the live site. Article IDs and URLs stay the same, and live view counts are kept.
        </p>
        <div className="row">
          {s.deploy_target && (
            <button className="btn" onClick={() => deploy(false)} disabled={Boolean(busy)}>
              {busy === 'deploy' ? 'Deploying…' : `Deploy to live`}
            </button>
          )}
          <button className={s.deploy_target ? 'btn ghost' : 'btn'} onClick={build} disabled={Boolean(busy)}>
            {busy === 'build' ? 'Building…' : 'Build package only'}
          </button>
        </div>
        {error && <p className="error">{error}</p>}
        {error?.startsWith('Files missing') && <button className="btn small danger" onClick={() => deploy(true)}>Deploy anyway</button>}
      </section>

      {result && (
        <section className="panel">
          <h2>Package built</h2>
          <p>Folder: <code>{result.dir}</code></p>
          <p>{Object.entries(result.counts).map(([k, v]) => `${v} ${k}`).join(' · ')} · {result.files.length} file(s)</p>
          {result.missing_files.length > 0 && <p className="error">Missing from cms/uploads: {result.missing_files.join(', ')}. Re-upload these files.</p>}
          {result.articles_without_pdf.length > 0 && (
            <p><Link to="/articles?missing_pdf=1">{result.articles_without_pdf.length} article(s) have no PDF</Link> (they will be published without one).</p>
          )}
          {!s.deploy_target && (
            <ol className="steps">
              <li>Copy the <code>deploy</code> folder above into the project folder on the live server (next to <code>server/</code>).</li>
              <li>On the live server run: <code>cd server && npm run db:import -- ../deploy --prune</code></li>
            </ol>
          )}
        </section>
      )}

      {log && (
        <section className="panel">
          <h2>Deploy log</h2>
          <pre className="log">{log.join('\n')}</pre>
        </section>
      )}

      {!s.deploy_target && (
        <section className="panel muted small">
          <strong>One-click deploy:</strong> add <code>DEPLOY_HOST=user@server</code> and <code>DEPLOY_PATH=/path/to/journal-rns</code> to{' '}
          <code>cms/.env</code> and restart the CMS. This needs ssh key login to the server and <code>rsync</code> on both machines.
        </section>
      )}
    </>
  );
}
