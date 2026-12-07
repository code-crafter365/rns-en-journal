import { Link } from 'react-router-dom';
import { useApi } from '../api';
import { DeleteButton, ErrorMsg, Flash, Loading, PageHead, ResourceForm } from '../components';

const ROLES = [{ value: 'chief', label: 'Editor in Chief' }, { value: 'editor', label: 'Editor' }];
const roleLabel = (r) => ROLES.find((x) => x.value === r)?.label || r;

export function BoardList() {
  const list = useApi('/board_members');
  return (
    <>
      <PageHead title="Editorial board"><Link className="btn" to="/board/new">+ Add member</Link></PageHead>
      <Flash />
      <p className="muted small">Shown in the footer of every page: the Editor in Chief first, then Editors in sort order.</p>
      {list.error && <ErrorMsg error={list.error} />}
      {!list.data ? <Loading /> : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Role</th><th>Name</th><th>Job title</th><th>Email</th><th /></tr></thead>
            <tbody>
              {list.data.length === 0 && <tr><td colSpan={5} className="muted empty">No members yet.</td></tr>}
              {list.data.map((m) => (
                <tr key={m.id}>
                  <td className="small nowrap">{roleLabel(m.role)}</td>
                  <td><Link to={`/board/${m.id}`} className="title">{m.name}</Link></td>
                  <td className="small">{m.job_title || '—'}</td>
                  <td className="small">{m.email || '—'}</td>
                  <td className="nowrap right">
                    <Link className="btn small ghost" to={`/board/${m.id}`}>Edit</Link>{' '}
                    <DeleteButton path={`/board_members/${m.id}`} what={m.name} onDone={list.reload} />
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

export function BoardForm() {
  return (
    <ResourceForm
      resource="board_members"
      noun="Member"
      back="/board"
      defaults={{ role: 'editor', sort_order: 0 }}
      fields={[
        { name: 'role', label: 'Role', options: ROLES, required: true, half: true },
        { name: 'sort_order', label: 'Sort order', type: 'number', half: true },
        { name: 'name', label: 'Name', required: true, placeholder: 'Prof. Jane Doe' },
        { name: 'job_title', label: 'Job title', placeholder: 'Professor of Sociology, Example University' },
        { name: 'email', label: 'Email', type: 'email' },
      ]}
    />
  );
}
