import { Link } from 'react-router-dom';
import { useApi } from '../api';
import { DeleteButton, ErrorMsg, Flash, Loading, PageHead, ResourceForm } from '../components';

export function JournalList() {
  const list = useApi('/journals');
  return (
    <>
      <PageHead title="Journals"><Link className="btn" to="/journals/new">+ New journal</Link></PageHead>
      <Flash />
      {list.error && <ErrorMsg error={list.error} />}
      {!list.data ? <Loading /> : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Category</th><th>Slug</th><th>ISSN</th><th>Issues</th><th /></tr></thead>
            <tbody>
              {list.data.length === 0 && <tr><td colSpan={6} className="muted empty">No journals yet.</td></tr>}
              {list.data.map((j) => (
                <tr key={j.id}>
                  <td><Link to={`/journals/${j.id}`} className="title">{j.name}</Link></td>
                  <td className="small">{j.category_name || <span className="badge warn">None</span>}</td>
                  <td className="small"><code>/journals/{j.slug}</code></td>
                  <td className="small">{j.issn || '—'}</td>
                  <td><Link to={`/issues?journal_id=${j.id}`}>{j.issue_count}</Link></td>
                  <td className="nowrap right">
                    <Link className="btn small ghost" to={`/journals/${j.id}`}>Edit</Link>{' '}
                    <DeleteButton path={`/journals/${j.id}`} what={`"${j.name}" with all its issues and articles`} onDone={list.reload} />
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

export function JournalForm() {
  const categories = useApi('/categories');
  if (categories.error) return <ErrorMsg error={categories.error} />;
  if (!categories.data) return <Loading />;
  return (
    <ResourceForm
      resource="journals"
      noun="Journal"
      back="/journals"
      defaults={{ sort_order: 0 }}
      fields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'category_id', label: 'Category', options: categories.data.map((c) => ({ value: c.id, label: c.name })),
          hint: 'Home page section this journal\'s articles appear in.' },
        { name: 'slug', label: 'URL slug', required: true, half: true, placeholder: 'physics', hint: 'Used in the public URL: /journals/<slug>' },
        { name: 'issn', label: 'ISSN', half: true },
        { name: 'sort_order', label: 'Sort order', type: 'number', half: true },
        { name: 'description', label: 'Aims & scope', type: 'textarea', rows: 6 },
      ]}
    />
  );
}
