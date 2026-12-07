import { Link } from 'react-router-dom';
import { useApi, issueLabel } from '../api';
import { DeleteButton, ErrorMsg, Flash, Loading, PageHead, ResourceForm, useQueryParam } from '../components';

export function IssueList() {
  const [journal, setJournal] = useQueryParam('journal_id');
  const journals = useApi('/journals');
  const list = useApi(journal ? `/issues?journal_id=${journal}` : '/issues');
  return (
    <>
      <PageHead title="Issues"><Link className="btn" to="/issues/new">+ New issue</Link></PageHead>
      <Flash />
      <div className="filters">
        <select value={journal} onChange={(e) => setJournal(e.target.value)}>
          <option value="">All journals</option>
          {journals.data?.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
        </select>
      </div>
      {list.error && <ErrorMsg error={list.error} />}
      {!list.data ? <Loading /> : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Cover</th><th>Issue</th><th>Journal</th><th>Articles</th><th /></tr></thead>
            <tbody>
              {list.data.length === 0 && <tr><td colSpan={5} className="muted empty">No issues yet.</td></tr>}
              {list.data.map((i) => (
                <tr key={i.id}>
                  <td>{i.cover_path ? <img className="thumb" src={`/uploads/${i.cover_path}`} alt="" /> : <span className="thumb empty-thumb" />}</td>
                  <td><Link to={`/issues/${i.id}`} className="title">{issueLabel(i)}</Link>{i.title && <div className="muted small">{i.title}</div>}</td>
                  <td className="small">{i.journal_name}</td>
                  <td><Link to={`/articles?issue_id=${i.id}`}>{i.article_count}</Link></td>
                  <td className="nowrap right">
                    <Link className="btn small ghost" to={`/articles/new?issue_id=${i.id}`}>+ Article</Link>{' '}
                    <Link className="btn small ghost" to={`/issues/${i.id}`}>Edit</Link>{' '}
                    <DeleteButton path={`/issues/${i.id}`} what={`${issueLabel(i)} and its ${i.article_count} article(s)`} onDone={list.reload} />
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

export function IssueForm() {
  const journals = useApi('/journals');
  if (journals.error) return <ErrorMsg error={journals.error} />;
  if (!journals.data) return <Loading />;
  if (journals.data.length === 0) return <p className="panel">Create a <Link to="/journals/new">journal</Link> first.</p>;
  return (
    <ResourceForm
      resource="issues"
      noun="Issue"
      back="/issues"
      defaults={{ year: new Date().getFullYear() }}
      file={{ input: 'cover', column: 'cover_path', label: 'Cover image', accept: 'image/jpeg,image/png,image/webp', hint: 'Optional. JPG, PNG or WebP.' }}
      fields={[
        { name: 'journal_id', label: 'Journal', options: journals.data.map((j) => ({ value: j.id, label: j.name })), required: true },
        { name: 'volume', label: 'Volume', type: 'number', required: true, half: true },
        { name: 'number', label: 'Number', type: 'number', required: true, half: true },
        { name: 'year', label: 'Year', type: 'number', required: true, half: true },
        { name: 'published_at', label: 'Published', type: 'date', half: true },
        { name: 'title', label: 'Title', hint: 'Optional, e.g. "Special issue on…"' },
      ]}
    />
  );
}
