import { useFetch } from '../useFetch';
import { fmtDate } from '../util';
import Status from '../components/Status';

export default function Announcements() {
  const { data, ...st } = useFetch('/announcements');
  return (
    <>
      <h1>Announcements</h1>
      <Status {...st} />
      <div className="stack">
        {data?.map((n) => (
          <article key={n.id} className="card">
            <div className="muted small">{fmtDate(n.published_at)}</div>
            <h3>{n.title}</h3>
            <p className="prewrap">{n.body}</p>
          </article>
        ))}
      </div>
    </>
  );
}
