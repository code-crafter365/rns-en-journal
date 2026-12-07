import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../useFetch';
import { issueLabel, fmtDate } from '../util';
import Status from '../components/Status';

export default function Article() {
  const { id } = useParams();
  const { data: a, ...st } = useFetch(`/articles/${id}`);
  if (!a) return <Status {...st} />;
  return (
    <div className="article-layout">
      <div>
        <nav className="crumbs">
          <Link to={`/journals/${a.journal_slug}`}>{a.journal_name}</Link> / <Link to={`/issues/${a.issue_id}`}>{issueLabel(a)}</Link>
        </nav>
        {a.section && <div className="eyebrow">{a.section}</div>}
        <h1>{a.title}</h1>
        <p className="authors">{a.authors}</p>
        <h2>Abstract</h2>
        <p className="abstract">{a.abstract || 'No abstract available.'}</p>
        {a.keywords && (
          <div className="keywords">
            {a.keywords.split(',').map((k) => k.trim()).filter(Boolean).map((k) => (
              <Link key={k} className="tag" to={`/search?q=${encodeURIComponent(k)}`}>{k}</Link>
            ))}
          </div>
        )}
      </div>
      <aside className="card meta">
        {a.pdf_path
          ? <a className="btn" href={`/api/articles/${a.id}/download`} target="_blank" rel="noreferrer">Download PDF</a>
          : <p className="muted">Full text not available.</p>}
        <dl>
          <dt>Issue</dt><dd>{issueLabel(a)}</dd>
          {a.pages && <><dt>Pages</dt><dd>{a.pages}</dd></>}
          {a.published_at && <><dt>Published</dt><dd>{fmtDate(a.published_at)}</dd></>}
          {a.doi && <><dt>DOI</dt><dd><a href={`https://doi.org/${a.doi}`}>{a.doi}</a></dd></>}
          <dt>Views</dt><dd>{a.views}</dd>
          <dt>Downloads</dt><dd>{a.downloads}</dd>
        </dl>
      </aside>
    </div>
  );
}
