import { Link } from 'react-router-dom';
import { useApi } from '../api';
import { ErrorMsg, Loading, PageHead } from '../components';
import { PublishBadge } from './Publish';

export default function Dashboard() {
  const { data, error } = useApi('/dashboard');
  if (error) return <ErrorMsg error={error} />;
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="Dashboard">
        <Link className="btn" to="/articles/new">+ New article</Link>
      </PageHead>
      <div className="stats">
        {Object.entries(data.counts).map(([k, v]) => (
          <Link key={k} to={`/${k}`} className="stat panel"><strong>{v}</strong><span>{k}</span></Link>
        ))}
      </div>
      <div className="grid-2">
        <section className="panel">
          <h2>Live site</h2>
          <PublishBadge status={data.publish} />
          <p><Link className="btn" to="/publish">Go to Publish</Link></p>
        </section>
        <section className="panel">
          <h2>Needs attention</h2>
          {data.articles_without_pdf
            ? <p><Link to="/articles?missing_pdf=1">{data.articles_without_pdf} article(s) without a PDF</Link></p>
            : <p className="muted">All articles have a PDF.</p>}
          <h2>Recently added</h2>
          <ul className="plain">
            {data.recent.map((a) => <li key={a.id}><Link to={`/articles/${a.id}`}>{a.title}</Link> <span className="muted small">· {a.journal_name}</span></li>)}
          </ul>
        </section>
      </div>
    </>
  );
}
