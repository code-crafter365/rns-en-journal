import { useState } from 'react';
import { session, useApi } from '../api';
import { ErrorMsg, Loading, PageHead } from '../components';

const size = (b) => (b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.ceil(b / 1e3)} KB`);
const LABELS = { categories: 'Categories', journals: 'Journals', issues: 'Issues', articles: 'Articles', announcements: 'Announcements', pages: 'Pages', settings: 'Settings', board_members: 'Board members' };

export default function DbExport() {
  const { data, error } = useApi('/db-export/summary');
  const [state, setState] = useState({ busy: false, msg: null });
  if (error) return <ErrorMsg error={error} />;
  if (!data) return <Loading />;

  const download = async () => {
    setState({ busy: true, msg: null });
    try {
      const res = await fetch('/api/db-export', { headers: { Authorization: `Bearer ${session.get()}` } });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Export failed (${res.status})`);
      const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || 'journal-db.zip';
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement('a'), { href: url, download: name });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setState({ busy: false, msg: { ok: true, text: `${name} downloaded.` } });
    } catch (err) {
      setState({ busy: false, msg: { ok: false, text: err.message } });
    }
  };

  return (
    <>
      <PageHead title="DB export" />
      <div className="panel">
        <h2>Export the whole database as a ZIP</h2>
        <p className="muted">One MySQL file with all content, plus every PDF and image the content uses.</p>
        <pre className="log">{`journal-db-${new Date().toISOString().slice(0, 10)}.zip
├── journal.sql      MySQL: creates the tables and inserts all rows
└── uploads/         ${data.files} file${data.files === 1 ? '' : 's'} (${size(data.bytes)}) — article PDFs, issue covers, site images`}</pre>
        <div className="stats">
          {Object.entries(data.counts).map(([t, n]) => (
            <div className="panel stat" key={t}><strong>{n}</strong><span>{LABELS[t] || t}</span></div>
          ))}
        </div>
        {data.missing > 0 && <p className="error">{data.missing} file(s) referenced by the content are missing from cms/uploads and will not be in the ZIP.</p>}
        <div className="actions">
          <button className="btn" onClick={download} disabled={state.busy}>{state.busy ? 'Preparing ZIP…' : 'Export ZIP (SQL + files)'}</button>
          {state.msg && <span className={state.msg.ok ? 'ok-text' : 'error'}>{state.msg.text}</span>}
        </div>
      </div>
      <div className="panel">
        <h2>Loading it into MySQL</h2>
        <ol className="steps">
          <li>Unzip, then copy the files in <code>uploads/</code> into the website&apos;s uploads directory.</li>
          <li>Run <code>mysql -u USER -p DATABASE &lt; journal.sql</code></li>
        </ol>
        <p className="muted small">
          This <b>replaces</b> the tables {Object.keys(data.counts).join(', ')} in the target database (DROP + CREATE), including view and download counts.
          To add only newly imported articles without touching the rest, use <b>Export ZIP</b> on a <b>PDF import</b> instead.
        </p>
      </div>
    </>
  );
}
