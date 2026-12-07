import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, useApi } from './api';

export function PageHead({ title, children }) {
  return (
    <div className="page-head">
      <h1>{title}</h1>
      <div className="row">{children}</div>
    </div>
  );
}

export function Flash() {
  const { state } = useLocation();
  return state?.flash ? <p className="flash">{state.flash}</p> : null;
}

export const Loading = () => <p className="muted">Loading…</p>;
export const ErrorMsg = ({ error }) => <p className="error">{error.message || String(error)}</p>;

export function Field({ f, value }) {
  let v = value ?? f.default ?? '';
  if (f.type === 'date' && v) v = String(v).slice(0, 10);
  const common = { name: f.name, defaultValue: v, required: f.required, placeholder: f.placeholder };
  let input;
  if (f.type === 'textarea') input = <textarea rows={f.rows || 5} {...common} />;
  else if (f.options) {
    input = (
      <select {...common}>
        <option value="">— select —</option>
        {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  } else input = <input type={f.type || 'text'} {...common} />;
  return (
    <label className={f.half ? 'half' : 'full'}>
      <span>{f.label}{f.required && <em> *</em>}</span>
      {input}
      {f.hint && <small className="muted">{f.hint}</small>}
    </label>
  );
}

function FileField({ file, current }) {
  return (
    <fieldset className="full file-field">
      <legend>{file.label}</legend>
      {current
        ? (
          <p className="row">
            <a href={`/uploads/${current}`} target="_blank" rel="noreferrer">View current file</a>
            <label className="check"><input type="checkbox" name={`remove_${file.input}`} value="1" /> Remove</label>
          </p>
        )
        : <p className="muted">No file uploaded.</p>}
      <input type="file" name={file.input} accept={file.accept} />
      <small className="muted">{current ? 'Choose a file to replace the current one.' : file.hint}</small>
    </fieldset>
  );
}

// Create/edit form for one record. `fields` describe inputs; `file` an optional upload.
export function ResourceForm({ resource, noun, fields, file, back, defaults = {} }) {
  const { id } = useParams();
  const isNew = id === 'new';
  const { data, error } = useApi(isNew ? null : `/${resource}/${id}`);
  const navigate = useNavigate();
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isNew && error) return <ErrorMsg error={error} />;
  if (!isNew && !data) return <Loading />;
  const record = isNew ? defaults : data;

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg('');
    try {
      await api(isNew ? `/${resource}` : `/${resource}/${id}`, { method: isNew ? 'POST' : 'PUT', body: new FormData(e.target) });
      navigate(back, { state: { flash: `${noun} saved.` } });
    } catch (err) {
      setMsg(err.message); setSaving(false);
    }
  };

  return (
    <>
      <PageHead title={isNew ? `New ${noun.toLowerCase()}` : `Edit ${noun.toLowerCase()}`}>
        <Link to={back} className="btn ghost">← Back</Link>
      </PageHead>
      <form className="panel form" onSubmit={submit}>
        {fields.map((f) => <Field key={f.name} f={f} value={record[f.name]} />)}
        {file && <FileField file={file} current={record[file.column]} />}
        <div className="full actions">
          <button className="btn" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          <Link to={back} className="btn ghost">Cancel</Link>
          {msg && <span className="error">{msg}</span>}
        </div>
      </form>
    </>
  );
}

export function DeleteButton({ path, what, onDone }) {
  const [busy, setBusy] = useState(false);
  const click = async () => {
    if (!confirm(`Delete ${what}? This cannot be undone.`)) return;
    setBusy(true);
    try { await api(path, { method: 'DELETE' }); onDone(); }
    catch (err) { alert(err.message); setBusy(false); }
  };
  return <button className="btn small danger" onClick={click} disabled={busy}>Delete</button>;
}

// Read/write a single URL query param (filters survive reload and Back).
export function useQueryParam(key) {
  const [params, setParams] = useSearchParams();
  const set = (v, also = {}) => {
    const p = new URLSearchParams(params);
    for (const [k, val] of Object.entries({ [key]: v, ...also })) (val ? p.set(k, val) : p.delete(k));
    setParams(p, { replace: true });
  };
  return [params.get(key) || '', set];
}
