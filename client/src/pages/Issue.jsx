import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../useFetch';
import { issueLabel, fmtDate } from '../util';
import Status from '../components/Status';

export default function Issue() {
  const { id } = useParams();
  const { data: i, ...st } = useFetch(`/issues/${id}`);
  if (!i) return <Status {...st} />;

  const sections = {};
  for (const a of i.articles) (sections[a.section || 'Articles'] ||= []).push(a);

  return (
    <>
      <nav className="crumbs">
        <Link to="/journals">Journals</Link> / <Link to={`/journals/${i.journal_slug}`}>{i.journal_name}</Link> / {issueLabel(i)}
      </nav>
      <h1>{issueLabel(i)}</h1>
      {i.title && <p className="lead">{i.title}</p>}
      {i.published_at && <p className="muted">Published {fmtDate(i.published_at)}</p>}

      {Object.entries(sections).map(([name, list]) => (
        <section key={name}>
          <h2>{name}</h2>
          <ul className="toc">
            {list.map((a) => (
              <li key={a.id}>
                <div>
                  <Link to={`/articles/${a.id}`}>{a.title}</Link>
                  <div className="muted small">{a.authors}</div>
                </div>
                <div className="toc-meta">
                  {a.pages && <span className="muted small">pp. {a.pages}</span>}
                  {a.pdf_path && <a className="btn btn-small" href={`/api/articles/${a.id}/download`} target="_blank" rel="noreferrer">PDF</a>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {i.articles.length === 0 && <p className="muted">No articles in this issue yet.</p>}
    </>
  );
}
