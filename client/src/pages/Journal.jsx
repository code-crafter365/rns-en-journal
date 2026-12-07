import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../useFetch';
import { issueLabel, fmtDate } from '../util';
import Status from '../components/Status';

export default function Journal() {
  const { slug } = useParams();
  const { data: j, ...st } = useFetch(`/journals/${slug}`);
  if (!j) return <Status {...st} />;
  const [current, ...past] = j.issues;
  return (
    <>
      <nav className="crumbs"><Link to="/journals">Journals</Link> / {j.name}</nav>
      <h1>{j.name}</h1>
      {j.issn && <p className="muted">ISSN {j.issn}</p>}
      <p>{j.description}</p>

      <h2>Current issue</h2>
      {current ? <IssueTile i={current} /> : <p className="muted">No issues published yet.</p>}

      {past.length > 0 && (
        <>
          <h2>Archive</h2>
          <div className="grid-cards">{past.map((i) => <IssueTile key={i.id} i={i} />)}</div>
        </>
      )}
    </>
  );
}

function IssueTile({ i }) {
  return (
    <Link to={`/issues/${i.id}`} className="card issue-tile">
      {i.cover_path ? <img src={`/uploads/${i.cover_path}`} alt="" /> : <div className="cover-placeholder">{i.volume}·{i.number}</div>}
      <div>
        <h3>{issueLabel(i)}</h3>
        {i.title && <div>{i.title}</div>}
        <div className="muted small">{i.article_count} articles{i.published_at && ` · ${fmtDate(i.published_at)}`}</div>
      </div>
    </Link>
  );
}
