import { Link } from 'react-router-dom';
import { useApi } from '../api';
import { DeleteButton, ErrorMsg, Flash, Loading, PageHead, ResourceForm } from '../components';

export function CategoryList() {
  const list = useApi('/categories');
  return (
    <>
      <PageHead title="Categories"><Link className="btn" to="/categories/new">+ New category</Link></PageHead>
      <Flash />
      <p className="muted small">Each category is a section on the public home page (Popular / Recent articles from all its journals), in sort order.</p>
      {list.error && <ErrorMsg error={list.error} />}
      {!list.data ? <Loading /> : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Slug</th><th>Order</th><th>Journals</th><th /></tr></thead>
            <tbody>
              {list.data.length === 0 && <tr><td colSpan={5} className="muted empty">No categories yet.</td></tr>}
              {list.data.map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/categories/${c.id}`} className="title">{c.name}</Link></td>
                  <td className="small"><code>{c.slug}</code></td>
                  <td className="small">{c.sort_order}</td>
                  <td><Link to="/journals">{c.journal_count}</Link></td>
                  <td className="nowrap right">
                    <Link className="btn small ghost" to={`/categories/${c.id}`}>Edit</Link>{' '}
                    <DeleteButton path={`/categories/${c.id}`} what={`"${c.name}" (its journals are kept, without a category)`} onDone={list.reload} />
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

export function CategoryForm() {
  return (
    <ResourceForm
      resource="categories"
      noun="Category"
      back="/categories"
      defaults={{ sort_order: 0 }}
      fields={[
        { name: 'name', label: 'Name', required: true, placeholder: 'Social Science' },
        { name: 'slug', label: 'Slug', required: true, half: true, placeholder: 'social-science' },
        { name: 'sort_order', label: 'Sort order', type: 'number', half: true, hint: 'Lower numbers appear first on the home page.' },
      ]}
    />
  );
}
