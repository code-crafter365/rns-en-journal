import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, useApi } from '../api';
import { ErrorMsg, Flash, Loading, PageHead } from '../components';

// Pages linked from the public site's navigation.
const BUILT_IN = [
  ['about', 'About'],
  ['guidelines', 'For Authors'],
  ['editorial-board', 'Editorial Board'],
  ['contact', 'Contact'],
];

export function PageList() {
  const list = useApi('/pages');
  if (list.error) return <ErrorMsg error={list.error} />;
  if (!list.data) return <Loading />;
  const existing = new Map(list.data.map((p) => [p.slug, p]));
  const extra = list.data.filter((p) => !BUILT_IN.some(([s]) => s === p.slug));
  return (
    <>
      <PageHead title="Pages" />
      <Flash />
      <div className="panel table-wrap">
        <table>
          <thead><tr><th>Page</th><th>Public URL</th><th /></tr></thead>
          <tbody>
            {[...BUILT_IN.map(([slug, nav]) => ({ slug, nav, title: existing.get(slug)?.title })), ...extra].map((p) => (
              <tr key={p.slug}>
                <td><Link to={`/pages/${p.slug}`} className="title">{p.title || p.nav}</Link>{!p.title && <span className="badge warn">Not written</span>}</td>
                <td className="small"><code>/page/{p.slug}</code></td>
                <td className="right"><Link className="btn small ghost" to={`/pages/${p.slug}`}>Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function PageForm() {
  const { slug } = useParams();
  const page = useApi(`/pages/${slug}`);
  const navigate = useNavigate();
  const [msg, setMsg] = useState('');
  if (page.loading) return <Loading />;
  const record = page.data || { title: BUILT_IN.find(([s]) => s === slug)?.[1] || '', body: '' };
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api(`/pages/${slug}`, { method: 'PUT', body: new FormData(e.target) });
      navigate('/pages', { state: { flash: 'Page saved.' } });
    } catch (err) { setMsg(err.message); }
  };
  return (
    <>
      <PageHead title={`Edit page: /page/${slug}`}><Link to="/pages" className="btn ghost">← Back</Link></PageHead>
      <form className="panel form" onSubmit={submit}>
        <label className="full"><span>Title <em>*</em></span><input name="title" defaultValue={record.title} required /></label>
        <label className="full"><span>Content</span><textarea name="body" rows={18} defaultValue={record.body} /></label>
        <div className="full actions">
          <button className="btn">Save</button>
          <Link to="/pages" className="btn ghost">Cancel</Link>
          {msg && <span className="error">{msg}</span>}
        </div>
      </form>
    </>
  );
}
