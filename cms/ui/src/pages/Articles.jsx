import { Link, useSearchParams } from 'react-router-dom';
import { useApi, issueLabel } from '../api';
import { DeleteButton, ErrorMsg, Flash, Loading, PageHead, ResourceForm, useQueryParam } from '../components';

export function ArticleList() {
  const [q, setQ] = useQueryParam('q');
  const [journal, setJournal] = useQueryParam('journal_id');
  const [issue, setIssue] = useQueryParam('issue_id');
  const [missing, setMissing] = useQueryParam('missing_pdf');
  const journals = useApi('/journals');
  const issues = useApi(journal ? `/issues?journal_id=${journal}` : '/issues');
  const qs = new URLSearchParams(Object.entries({ q, journal_id: journal, issue_id: issue, missing_pdf: missing }).filter(([, v]) => v));
  const list = useApi(`/articles?${qs}`);

  return (
    <>
      <PageHead title="Articles">
        <Link className="btn" to={`/articles/new${issue ? `?issue_id=${issue}` : ''}`}>+ New article</Link>
      </PageHead>
      <Flash />
      <div className="filters">
        <input type="search" placeholder="Search title, author, DOI, keyword…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={journal} onChange={(e) => setJournal(e.target.value, { issue_id: '' })}>
          <option value="">All journals</option>
          {journals.data?.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
        </select>
        <select value={issue} onChange={(e) => setIssue(e.target.value)}>
          <option value="">All issues</option>
          {issues.data?.map((i) => <option key={i.id} value={i.id}>{journal ? '' : `${i.journal_name} — `}{issueLabel(i)}</option>)}
        </select>
        <label className="check"><input type="checkbox" checked={Boolean(missing)} onChange={(e) => setMissing(e.target.checked ? '1' : '')} /> Missing PDF</label>
      </div>
      {list.error && <ErrorMsg error={list.error} />}
      {!list.data ? <Loading /> : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Title</th><th>Journal / issue</th><th>Pages</th><th>PDF</th><th /></tr></thead>
            <tbody>
              {list.data.length === 0 && <tr><td colSpan={5} className="muted empty">No articles match.</td></tr>}
              {list.data.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link to={`/articles/${a.id}`} className="title">{a.title}</Link>
                    <div className="muted small">{a.authors}{a.section ? ` · ${a.section}` : ''}</div>
                  </td>
                  <td className="small">{a.journal_name}<div className="muted">{issueLabel(a)}</div></td>
                  <td className="small nowrap">{a.pages || '—'}</td>
                  <td>{a.pdf_path
                    ? <a className="badge ok" href={`/uploads/${a.pdf_path}`} target="_blank" rel="noreferrer">PDF</a>
                    : <span className="badge warn">Missing</span>}</td>
                  <td className="nowrap right">
                    <Link className="btn small ghost" to={`/articles/${a.id}`}>Edit</Link>{' '}
                    <DeleteButton path={`/articles/${a.id}`} what={`"${a.title}"`} onDone={list.reload} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted small count">{list.data.length} article(s)</p>
        </div>
      )}
    </>
  );
}

export function ArticleForm() {
  const [params] = useSearchParams();
  const issues = useApi('/issues');
  if (issues.error) return <ErrorMsg error={issues.error} />;
  if (!issues.data) return <Loading />;
  if (issues.data.length === 0) {
    return <p className="panel">Create a <Link to="/journals/new">journal</Link> and an <Link to="/issues/new">issue</Link> before adding articles.</p>;
  }
  const options = issues.data.map((i) => ({ value: i.id, label: `${i.journal_name} — ${issueLabel(i)}${i.title ? ` · ${i.title}` : ''}` }));
  return (
    <ResourceForm
      resource="articles"
      noun="Article"
      back="/articles"
      defaults={{ issue_id: params.get('issue_id') || '' }}
      file={{ input: 'pdf', column: 'pdf_path', label: 'Full-text PDF', accept: 'application/pdf', hint: 'PDF only, up to 200 MB.' }}
      fields={[
        { name: 'issue_id', label: 'Issue', options, required: true },
        { name: 'title', label: 'Title', required: true },
        { name: 'authors', label: 'Authors', required: true, placeholder: 'A. Author, B. Researcher' },
        { name: 'section', label: 'Section', half: true, placeholder: 'Research Articles' },
        { name: 'pages', label: 'Pages', half: true, placeholder: '1-12' },
        { name: 'doi', label: 'DOI', half: true, placeholder: '10.xxxx/xxxxx' },
        { name: 'published_at', label: 'Published', type: 'date', half: true },
        { name: 'keywords', label: 'Keywords', hint: 'Comma-separated' },
        { name: 'abstract', label: 'Abstract', type: 'textarea', rows: 10 },
      ]}
    />
  );
}
