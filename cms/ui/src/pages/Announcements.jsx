import { Link } from 'react-router-dom';
import { useApi } from '../api';
import { DeleteButton, ErrorMsg, Flash, Loading, PageHead, ResourceForm } from '../components';

export function AnnouncementList() {
  const list = useApi('/announcements');
  return (
    <>
      <PageHead title="Announcements"><Link className="btn" to="/announcements/new">+ New announcement</Link></PageHead>
      <Flash />
      {list.error && <ErrorMsg error={list.error} />}
      {!list.data ? <Loading /> : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Title</th><th /></tr></thead>
            <tbody>
              {list.data.length === 0 && <tr><td colSpan={3} className="muted empty">No announcements yet.</td></tr>}
              {list.data.map((n) => (
                <tr key={n.id}>
                  <td className="small nowrap">{String(n.published_at).slice(0, 10)}</td>
                  <td><Link to={`/announcements/${n.id}`} className="title">{n.title}</Link></td>
                  <td className="nowrap right">
                    <Link className="btn small ghost" to={`/announcements/${n.id}`}>Edit</Link>{' '}
                    <DeleteButton path={`/announcements/${n.id}`} what={`"${n.title}"`} onDone={list.reload} />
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

export function AnnouncementForm() {
  return (
    <ResourceForm
      resource="announcements"
      noun="Announcement"
      back="/announcements"
      defaults={{ published_at: new Date().toISOString().slice(0, 10) }}
      fields={[
        { name: 'title', label: 'Title', required: true },
        { name: 'published_at', label: 'Date', type: 'date', required: true, half: true },
        { name: 'body', label: 'Text', type: 'textarea', rows: 10, required: true },
      ]}
    />
  );
}
