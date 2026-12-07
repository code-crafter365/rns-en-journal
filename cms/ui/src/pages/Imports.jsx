import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, session, useApi, fmtDate } from '../api';
import { DeleteButton, ErrorMsg, Field, Flash, Loading, PageHead } from '../components';

const journalOptions = (journals) => journals.map((j) => ({ value: j.id, label: j.name }));

// Upload with progress (fetch has no upload progress).
function uploadForm(form, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/imports');
    const token = session.get();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      xhr.status < 300 ? resolve(data) : reject(new Error(data.error || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('Upload failed: the CMS server is not reachable.'));
    xhr.send(form);
  });
}

async function downloadZip(batch) {
  const res = await fetch(`/api/imports/${batch.id}/export`, { headers: { Authorization: `Bearer ${session.get()}` } });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Export failed (${res.status})`);
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: `${batch.name}.zip` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ---------------------------------------------------------------------------
export function ImportList() {
  const list = useApi('/imports');
  const journals = useApi('/journals');
  const navigate = useNavigate();
  const [pdfs, setPdfs] = useState([]);
  const [name, setName] = useState('');
  const [state, setState] = useState({ busy: false, progress: 0, error: '' });

  const pick = (e) => {
    const files = [...e.target.files].filter((f) => /\.pdf$/i.test(f.name));
    setPdfs(files);
    const folder = e.target.files[0]?.webkitRelativePath?.split('/')[0];
    if (folder) setName(folder);
    setState({ busy: false, progress: 0, error: files.length ? '' : 'No PDF files in this folder.' });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!pdfs.length) return;
    const fd = new FormData(e.target);
    fd.delete('folder');
    for (const f of pdfs) fd.append('pdfs', f, f.name);
    setState({ busy: true, progress: 0, error: '' });
    try {
      const r = await uploadForm(fd, (p) => setState((s) => ({ ...s, progress: p })));
      const note = `${r.added} PDF${r.added === 1 ? '' : 's'} imported and read.` + (r.skipped.length ? ` ${r.skipped.length} already imported and skipped.` : '');
      navigate(`/imports/${r.id}`, { state: { flash: note } });
    } catch (err) {
      setState({ busy: false, progress: 0, error: err.message });
    }
  };

  return (
    <>
      <PageHead title="PDF import" />
      <Flash />
      <form className="panel form" onSubmit={submit}>
        <h2 className="full">Import a folder of article PDFs</h2>
        <p className="full muted small" style={{ margin: 0 }}>
          Choose a folder such as <code>2026-12</code>. Each PDF is read automatically: title, authors, abstract, keywords, DOI, pages,
          journal and volume/number. A folder named <code>YYYY-MM</code> also sets the year and publication date. You can review and correct everything afterwards.
        </p>
        <label className="full">
          <span>Folder <em>*</em></span>
          <input type="file" name="folder" webkitdirectory="" directory="" multiple onChange={pick} />
          {pdfs.length > 0 && <small className="muted">{pdfs.length} PDF file{pdfs.length === 1 ? '' : 's'} found.</small>}
        </label>
        <label className="half">
          <span>Import name</span>
          <input name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="2026-12" />
          <small className="muted">Used for the ZIP and the PDF folder on the website. Importing into an existing name adds new files to it.</small>
        </label>
        {journals.data && (
          <Field f={{ name: 'journal_id', label: 'Journal', half: true, options: journalOptions(journals.data),
            hint: 'Leave empty to detect it from each PDF.' }} />
        )}
        <Field f={{ name: 'volume', label: 'Volume', type: 'number', half: true, hint: 'Optional — overrides what is found in the PDFs.' }} />
        <Field f={{ name: 'number', label: 'Number', type: 'number', half: true }} />
        <div className="full actions">
          <button className="btn" disabled={!pdfs.length || state.busy}>
            {state.busy ? (state.progress < 1 ? `Uploading… ${Math.round(state.progress * 100)}%` : 'Reading PDFs…') : 'Import and read PDFs'}
          </button>
          {state.error && <span className="error">{state.error}</span>}
        </div>
      </form>

      <h2>Imports</h2>
      <p className="muted small">Open an import to review and correct the metadata. <b>Export ZIP</b> (MySQL .sql file + PDFs) is enabled once every article has a title, authors, journal, volume, number and year.</p>
      {list.error && <ErrorMsg error={list.error} />}
      {!list.data ? <Loading /> : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Name</th><th>PDFs</th><th>Status</th><th>Imported</th><th /></tr></thead>
            <tbody>
              {list.data.length === 0 && <tr><td colSpan={5} className="muted empty">No imports yet.</td></tr>}
              {list.data.map((b) => (
                <tr key={b.id}>
                  <td><Link className="title" to={`/imports/${b.id}`}>{b.name}</Link></td>
                  <td>{b.items}</td>
                  <td className="small">
                    {b.incomplete ? <span className="badge warn">{b.incomplete} need details</span> : <span className="badge ok">Ready</span>}
                    {b.added > 0 && <span className="badge ok">{b.added} in journals</span>}
                  </td>
                  <td className="small nowrap">{fmtDate(b.created_at && `${b.created_at.replace(' ', 'T')}Z`)}</td>
                  <td className="nowrap right">
                    <Link className="btn small ghost" to={`/imports/${b.id}`}>Open</Link>{' '}
                    <button className="btn small" disabled={b.incomplete > 0 || !b.items}
                      title={b.incomplete ? 'Fill in the missing details first' : `Download ${b.name}.zip (SQL + PDFs)`}
                      onClick={() => downloadZip(b).catch((err) => alert(err.message))}>Export ZIP</button>{' '}
                    <DeleteButton path={`/imports/${b.id}`} what={`the import "${b.name}" and its ${b.items} PDFs (articles already added to journals are kept)`} onDone={list.reload} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
function Status({ it }) {
  return (
    <>
      {it.missing.length
        ? <span className="badge warn" title="Required before export">Missing: {it.missing.join(', ')}</span>
        : <span className="badge ok">Ready</span>}
      {it.check.length > 0 && !it.missing.length && <span className="badge info" title="Not found in the PDF">No {it.check.join(', ')}</span>}
      {it.added && <span className="badge ok">In journals</span>}
      {it.note && <div className="small error">{it.note}</div>}
    </>
  );
}

export function ImportBatch() {
  const { id } = useParams();
  const batch = useApi(`/imports/${id}`);
  const journals = useApi('/journals');
  const navigate = useNavigate();
  const [selected, setSelected] = useState(new Set());
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState('');
  const [bulkKey, setBulkKey] = useState(0);

  if (batch.error) return <ErrorMsg error={batch.error} />;
  if (!batch.data || !journals.data) return <Loading />;
  const b = batch.data;
  const ready = b.items.filter((i) => !i.missing.length).length;
  const toggle = (itemId) => setSelected((s) => { const n = new Set(s); n.has(itemId) ? n.delete(itemId) : n.add(itemId); return n; });
  const allOn = selected.size === b.items.length && b.items.length > 0;

  const run = async (label, fn) => {
    setBusy(label); setMsg(null);
    try { await fn(); } catch (err) { setMsg({ ok: false, text: err.message }); }
    setBusy('');
  };
  const bulk = (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    body.ids = [...selected];
    run('bulk', async () => {
      const r = await api(`/imports/${id}/bulk`, { method: 'PUT', body });
      setMsg({ ok: true, text: `Updated ${r.changed} article${r.changed === 1 ? '' : 's'}.` });
      setBulkKey((k) => k + 1); batch.reload();
    });
  };
  const add = () => run('add', async () => {
    const r = await api(`/imports/${id}/add`, { method: 'POST' });
    setMsg({ ok: true, text: `Journals updated: ${r.created} article(s) added, ${r.updated} updated${r.issues ? `, ${r.issues} new issue(s)` : ''}. Publish to put them on the live site.` });
    batch.reload();
  });
  const exportZip = () => run('zip', async () => {
    await downloadZip(b);
    setMsg({ ok: true, text: `${b.name}.zip downloaded: ${b.name}.sql (MySQL) and ${b.items.length} PDF(s) in the folder ${b.name}/.` });
  });

  return (
    <>
      <PageHead title={`Import: ${b.name}`}>
        <Link to="/imports" className="btn ghost">← Imports</Link>
        <button className="btn ghost" onClick={add} disabled={!!busy || ready !== b.items.length || !b.items.length}
          title="Create/update these articles in the CMS journals">{busy === 'add' ? 'Adding…' : 'Add to journals'}</button>
        <button className="btn" onClick={exportZip} disabled={!!busy || ready !== b.items.length || !b.items.length}>
          {busy === 'zip' ? 'Preparing…' : 'Export ZIP (SQL + PDFs)'}
        </button>
      </PageHead>
      <Flash />
      {msg && <p className={msg.ok ? 'flash' : 'error'}>{msg.text}</p>}
      <p className="muted small">
        {b.items.length} PDF{b.items.length === 1 ? '' : 's'}, {ready} ready.
        {ready < b.items.length && ' Fill in the missing details (open an article, or set them for several at once below) to enable export.'}
      </p>

      <form className="panel bulk" onSubmit={bulk} key={bulkKey}>
        <strong className="small">Set for {selected.size ? `${selected.size} selected` : 'all'} articles:</strong>
        <select name="journal_id" defaultValue=""><option value="">Journal…</option>{journalOptions(journals.data).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        <input name="volume" type="number" placeholder="Volume" />
        <input name="number" type="number" placeholder="Number" />
        <input name="year" type="number" placeholder="Year" />
        <input name="published_at" type="date" title="Publication date" />
        <input name="section" placeholder="Section" />
        <button className="btn small" disabled={!!busy}>Apply</button>
      </form>

      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th><input type="checkbox" checked={allOn} onChange={() => setSelected(allOn ? new Set() : new Set(b.items.map((i) => i.id)))} aria-label="Select all" /></th>
              <th>File / title</th><th>Authors</th><th>Journal</th><th>Issue</th><th>Status</th><th />
            </tr>
          </thead>
          <tbody>
            {b.items.length === 0 && <tr><td colSpan={7} className="muted empty">No PDFs.</td></tr>}
            {b.items.map((it) => (
              <tr key={it.id}>
                <td><input type="checkbox" checked={selected.has(it.id)} onChange={() => toggle(it.id)} aria-label={`Select ${it.file_name}`} /></td>
                <td>
                  <div className="small muted">{it.file_name}</div>
                  <Link className="title" to={`/imports/${id}/items/${it.id}`}>{it.title || <em className="muted">No title found</em>}</Link>
                </td>
                <td className="small">{it.authors || '—'}</td>
                <td className="small">{it.journal_name || '—'}</td>
                <td className="small nowrap">{it.volume != null || it.number != null ? `Vol. ${it.volume ?? '?'}, No. ${it.number ?? '?'}` : '—'}{it.year ? ` (${it.year})` : ''}</td>
                <td className="small"><Status it={it} /></td>
                <td className="nowrap right">
                  <Link className="btn small ghost" to={`/imports/${id}/items/${it.id}`}>Edit</Link>{' '}
                  <DeleteButton path={`/imports/${id}/items/${it.id}`} what={`${it.file_name} from this import`} onDone={batch.reload} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">
        <button className="btn small danger" onClick={async () => {
          if (!confirm(`Delete the import "${b.name}" and its PDFs? Articles already added to journals are kept.`)) return;
          await api(`/imports/${id}`, { method: 'DELETE' });
          navigate('/imports', { state: { flash: `Import "${b.name}" deleted.` } });
        }}>Delete this import</button>
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------
export function ImportItem() {
  const { id, item } = useParams();
  const { data, error } = useApi(`/imports/${id}/items/${item}`);
  const journals = useApi('/journals');
  const navigate = useNavigate();
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  if (error) return <ErrorMsg error={error} />;
  if (!data || !journals.data) return <Loading />;
  const found = new Set((data.found || '').split(',').filter(Boolean));
  const tag = (k) => (found.has(k) ? ' ✓' : '');

  const submit = async (e) => {
    e.preventDefault();
    const goNext = e.nativeEvent.submitter?.value === 'next';
    setSaving(true); setMsg(null);
    try {
      await api(`/imports/${id}/items/${item}`, { method: 'PUT', body: new FormData(e.target) });
      if (goNext && data.next) navigate(`/imports/${id}/items/${data.next}`);
      else navigate(`/imports/${id}`, { state: { flash: `Saved ${data.file_name}.` } });
    } catch (err) { setMsg(err.message); }
    setSaving(false);
  };

  return (
    <>
      <PageHead title={data.file_name}>
        <span className="muted small">{data.position} of {data.total}</span>
        {data.prev && <Link className="btn ghost small" to={`/imports/${id}/items/${data.prev}`}>← Previous</Link>}
        {data.next && <Link className="btn ghost small" to={`/imports/${id}/items/${data.next}`}>Next →</Link>}
        <Link to={`/imports/${id}`} className="btn ghost">Back to {data.batch_name}</Link>
      </PageHead>
      {data.note && <p className="error">{data.note}</p>}
      <div className="split">
        <form className="panel form" onSubmit={submit} key={item}>
          <p className="full muted small" style={{ margin: 0 }}>✓ = read from the PDF. Fields marked * are needed for export.</p>
          <Field f={{ name: 'title', label: `Title${tag('title')}`, type: 'textarea', rows: 2, required: true }} value={data.title} />
          <Field f={{ name: 'authors', label: `Authors${tag('authors')}`, required: true, hint: 'Comma separated' }} value={data.authors} />
          <Field f={{ name: 'journal_id', label: `Journal${tag('journal_id')}`, required: true, options: journalOptions(journals.data) }} value={data.journal_id} />
          <Field f={{ name: 'volume', label: `Volume${tag('volume')}`, type: 'number', required: true, half: true }} value={data.volume} />
          <Field f={{ name: 'number', label: `Number${tag('number')}`, type: 'number', required: true, half: true }} value={data.number} />
          <Field f={{ name: 'year', label: `Year${tag('year')}`, type: 'number', required: true, half: true }} value={data.year} />
          <Field f={{ name: 'published_at', label: `Published${tag('published_at')}`, type: 'date', half: true }} value={data.published_at} />
          <Field f={{ name: 'pages', label: `Pages${tag('pages')}`, half: true, placeholder: data.page_count ? `${data.page_count} pages in PDF` : '12-24' }} value={data.pages} />
          <Field f={{ name: 'doi', label: `DOI${tag('doi')}`, half: true }} value={data.doi} />
          <Field f={{ name: 'section', label: 'Section', placeholder: 'Research Articles' }} value={data.section} />
          <Field f={{ name: 'abstract', label: `Abstract${tag('abstract')}`, type: 'textarea', rows: 8 }} value={data.abstract} />
          <Field f={{ name: 'keywords', label: `Keywords${tag('keywords')}`, hint: 'Comma separated' }} value={data.keywords} />
          <div className="full actions">
            {data.next && <button className="btn" name="go" value="next" disabled={saving}>Save &amp; next</button>}
            <button className={data.next ? 'btn ghost' : 'btn'} name="go" value="back" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            {msg && <span className="error">{msg}</span>}
          </div>
        </form>
        <iframe className="pdf-frame" title="PDF preview" src={`/import-files/${id}/${encodeURIComponent(data.file_name)}`} />
      </div>
    </>
  );
}
